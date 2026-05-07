const express = require('express');
const dns = require('dns').promises;
const net = require('net');
const { EmailValidation, BulkJob, MxCache } = require('../db');

// Dynamic import for ES module compatibility
// Store the promise so processBulkJob can await it before using PQueue
// NOTE: p-queue v6 double-wraps when imported via dynamic import() in a CJS context:
//   import('p-queue') → { __esModule: true, default: { default: PQueueClass } }
// So the real constructor is at .default.default (with fallback for future versions).
let PQueue;
const pQueueReady = (async () => {
  const pQueueModule = await import('p-queue');
  PQueue = pQueueModule.default?.default || pQueueModule.default;
})();

const router = express.Router();

// Disposable email domains list
const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com', 'tempmail.com', 'temp-mail.org', 'guerrillamail.com',
  'guerrillamail.net', 'guerrillamail.org', 'sharklasers.com', 'yopmail.com',
  'yopmail.fr', 'yopmail.net', 'throwam.com', 'throwawaymail.com',
  '10minutemail.com', '10minutemail.net', 'tempinbox.com', 'shitmail.me',
  'mailnesia.com', 'tempail.com', 'tempemail.com', 'fakeinbox.com',
  'trashmail.com', 'trashmail.net', 'getairmail.com', 'airmail.cc',
  'burnermail.io', 'burner.kiwi', 'dispostable.com', 'getnada.com',
  'getnada.cc', 'getnada.me', 'inboxbear.com', 'inboxkitten.com',
  'maildrop.cc', 'mailcatch.com', 'mailexpire.com', 'mailforspam.com',
  'mailinator.net', 'mailinator.org', 'mailnesia.com', 'mailsac.com',
  'mytrashmail.com', 'temp-mail.ru', 'tempmailaddress.com', 'throwawaymail.cc'
]);

// Email syntax regex
const EMAIL_REGEX = /^[_a-z0-9-]+(\.[a-z0-9-]+)*@[a-z0-9-]+(\.[a-z0-9-]+)*(\.[a-z]{2,})$/i;

// NOTE: No connection pool — each verifySMTP call opens its own fresh socket.
// Reusing sockets across calls caused "write after end" errors when a previous
// connection was already closed/destroyed by the remote SMTP server.

// Validate email syntax
function validateSyntax(email) {
  return EMAIL_REGEX.test(email);
}

// Check if domain is disposable
function isDisposable(domain) {
  return DISPOSABLE_DOMAINS.has(domain.toLowerCase());
}

// Get MX record with caching
async function getMXRecord(domain) {
  try {
    // Check cache first
    const cached = await MxCache.findOne({ domain: domain.toLowerCase() });
    if (cached) {
      return cached.mx;
    }

    // Resolve MX records
    const mxRecords = await dns.resolveMx(domain);
    if (!mxRecords || mxRecords.length === 0) {
      return null;
    }

    // Sort by priority (lowest first) and pick the best one
    mxRecords.sort((a, b) => a.priority - b.priority);
    const bestMx = mxRecords[0].exchange;

    // Cache the result
    await MxCache.findOneAndUpdate(
      { domain: domain.toLowerCase() },
      { domain: domain.toLowerCase(), mx: bestMx, cached_at: new Date() },
      { upsert: true }
    );

    return bestMx;
  } catch (error) {
    return null;
  }
}

// SMTP handshake to verify email.
// Always opens a FRESH socket — never reuses connections — to avoid "write after end".
// Sequence: connect → 220 banner → EHLO → MAIL FROM → RCPT TO → QUIT → destroy.
async function verifySMTP(email, mxHost) {
  return new Promise((resolve) => {
    const timeout = parseInt(process.env.SMTP_TIMEOUT) || 8000;
    let socket = null;
    let resolved = false;
    let overallTimer = null;

    // Ensure we only resolve once; always send QUIT and destroy socket in cleanup
    const done = (result) => {
      if (resolved) return;
      resolved = true;
      if (overallTimer) clearTimeout(overallTimer);
      try {
        if (socket && socket.writable) {
          socket.write('QUIT\r\n');
        }
      } catch (e) { /* ignore QUIT errors */ }
      try {
        if (socket) socket.destroy();
      } catch (e) { /* ignore destroy errors */ }
      resolve(result);
    };

    try {
      // Step tracker: 0=waiting for 220 banner, 1=waiting for EHLO, 2=waiting for MAIL FROM, 3=waiting for RCPT TO
      let step = 0;

      socket = net.createConnection({ port: 25, host: mxHost });
      socket.setTimeout(timeout);

      // Absolute deadline — catches hung connections that never timeout otherwise
      overallTimer = setTimeout(() => {
        done({ valid: false, error: 'connection_error', response: 'Overall timeout' });
      }, timeout + 2000);

      socket.on('data', (data) => {
        try {
          const response = data.toString();
          const code = parseInt(response.substring(0, 3));

          if (step === 0) {
            // Expect 220 greeting
            if (code !== 220) {
              return done({ valid: false, error: 'connection_error', response: 'Bad greeting: ' + response.trim() });
            }
            step = 1;
            if (socket.writable) {
              socket.write(`EHLO ${process.env.EHLO_NAME || 'mailprobe.io'}\r\n`);
            }

          } else if (step === 1) {
            // EHLO can be multi-line (250-...). Only advance when we see the final "250 " line.
            const lines = response.split(/\r?\n/).filter(l => l.trim());
            const isFinal = lines.some(l => /^250 /.test(l) || l === '250');
            const hasError = lines.some(l => !/^250/.test(l) && l.length > 0);

            if (hasError && !isFinal) {
              // Non-250 during EHLO — server rejected us
              return done({ valid: false, error: 'connection_error', response: response.trim() });
            }
            if (isFinal) {
              step = 2;
              if (socket.writable) {
                const fromEmail = process.env.FROM_EMAIL || 'test@mailprobe.io';
                socket.write(`MAIL FROM:<${fromEmail}>\r\n`);
              }
            }
            // else: still receiving continuation lines (250-...), wait for more data

          } else if (step === 2) {
            // MAIL FROM response
            if (code !== 250) {
              return done({ valid: false, code, response });
            }
            step = 3;
            if (socket.writable) {
              socket.write(`RCPT TO:<${email}>\r\n`);
            }

          } else if (step === 3) {
            // RCPT TO response — this is the definitive result
            done({ valid: code === 250, code, response });
          }
        } catch (e) {
          done({ valid: false, error: 'connection_error', response: e.message });
        }
      });

      socket.on('error', (err) => {
        done({ valid: false, error: 'connection_error', response: err.message });
      });

      socket.on('timeout', () => {
        done({ valid: false, error: 'connection_error', response: 'Connection timeout' });
      });

      socket.on('close', () => {
        if (!resolved) {
          done({ valid: false, error: 'connection_error', response: 'Connection closed unexpectedly' });
        }
      });

    } catch (error) {
      done({ valid: false, error: 'connection_error', response: error.message });
    }
  });
}

// Check if domain is catch-all
async function isCatchAll(domain, mxHost) {
  const randomEmail = `test${Date.now()}${Math.random().toString(36).substring(2, 8)}@${domain}`;
  const result = await verifySMTP(randomEmail, mxHost);
  return result.valid;
}

// Classify SMTP response
function classifyResponse(result, isDisposableDomain) {
  if (isDisposableDomain) {
    return 'disposable';
  }

  if (result.error === 'connection_error') {
    return 'connection_error';
  }

  const response = (result.response || '').toLowerCase();
  const code = result.code;

  // Check for specific error patterns
  if (response.includes('spamhaus')) {
    return 'spamhaus_block';
  }

  if (response.includes('sender.office.com') || response.includes('outlook') || response.includes('live.com')) {
    return 'outlook_block';
  }

  if (response.includes('banned sending ip') || response.includes('reputation') || response.includes('blacklist')) {
    return 'ip_blacklist';
  }

  // Invalid codes and messages
  if (code === 550 || code === 551 || code === 553 ||
      response.includes('no such user') || 
      response.includes('user unknown') || 
      response.includes('invalid recipient') ||
      response.includes('recipient rejected') ||
      response.includes('does not exist')) {
    return 'invalid';
  }

  // Valid response
  if (code === 250) {
    return 'valid';
  }

  return 'unknown';
}

// Main validation function
async function validateEmail(email) {
  const startTime = Date.now();
  
  // Check syntax
  if (!validateSyntax(email)) {
    return {
      email,
      status: 'syntax_error',
      mx: null,
      smtp_response: 'Invalid email syntax',
      checked_at: new Date()
    };
  }

  const domain = email.split('@')[1].toLowerCase();

  // Check disposable
  if (isDisposable(domain)) {
    return {
      email,
      status: 'disposable',
      mx: null,
      smtp_response: 'Disposable email domain detected',
      checked_at: new Date()
    };
  }

  // Get MX record
  const mxHost = await getMXRecord(domain);
  if (!mxHost) {
    return {
      email,
      status: 'invalid',
      mx: null,
      smtp_response: 'No MX record found',
      checked_at: new Date()
    };
  }

  // Verify actual email first
  const smtpResult = await verifySMTP(email, mxHost);
  const status = classifyResponse(smtpResult, false);

  // If the real email came back as valid (250), test catch-all with a random address
  if (status === 'valid') {
    const catchAllCheck = await isCatchAll(domain, mxHost);
    if (catchAllCheck) {
      return {
        email,
        status: 'catch-all',
        mx: mxHost,
        smtp_response: 'Domain accepts all addresses (catch-all)',
        checked_at: new Date()
      };
    }
  }

  return {
    email,
    status,
    mx: mxHost,
    smtp_response: smtpResult.response || 'No response',
    checked_at: new Date()
  };
}

// Save validation result
async function saveValidation(result) {
  try {
    await EmailValidation.findOneAndUpdate(
      { email: result.email },
      result,
      { upsert: true }
    );
  } catch (error) {
    console.error('Error saving validation:', error);
  }
}

// POST /api/validate/single
router.post('/single', async (req, res) => {
  try {
    const { email, tag } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const result = await validateEmail(email.toLowerCase().trim());
    
    if (tag) {
      result.tag = tag;
    }

    await saveValidation(result);

    res.json(result);
  } catch (error) {
    console.error('Single validation error:', error);
    res.status(500).json({ error: 'Validation failed', message: error.message });
  }
});

// POST /api/validate/bulk
router.post('/bulk', async (req, res) => {
  try {
    const { contacts, filename, tag } = req.body;

    if (!contacts || !Array.isArray(contacts) || contacts.length === 0) {
      return res.status(400).json({ error: 'Contacts array is required' });
    }

    // Limit bulk size
    const maxBulkSize = 10000;
    const contactList = contacts.slice(0, maxBulkSize).map(c => ({
      email: c.email ? c.email.toLowerCase().trim() : '',
      firstName: c.firstName || '',
      lastName: c.lastName || ''
    })).filter(c => c.email);

    // Create job
    const jobId = `job_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const job = new BulkJob({
      jobId,
      filename: filename || 'List',
      total: contactList.length,
      completed: 0,
      validCount: 0,
      invalidCount: 0,
      catchAllCount: 0,
      unknownCount: 0,
      results: [],
      status: 'pending'
    });
    await job.save();

    // Start processing in background
    processBulkJob(jobId, contactList, tag);

    res.json({ jobId, total: contactList.length, status: 'pending' });
  } catch (error) {
    console.error('Bulk validation error:', error);
    res.status(500).json({ error: 'Failed to create bulk job', message: error.message });
  }
});

// Process bulk job
async function processBulkJob(jobId, contacts, tag) {
  // Wait for PQueue to be dynamically imported before using it
  await pQueueReady;
  const maxConcurrency = parseInt(process.env.MAX_CONCURRENCY) || 20;
  const queue = new PQueue({ concurrency: maxConcurrency });

  try {
    await BulkJob.findOneAndUpdate(
      { jobId },
      { status: 'running' }
    );

    const results = [];
    let completed = 0;
    let validCount = 0;
    let invalidCount = 0;
    let catchAllCount = 0;
    let unknownCount = 0;

    const processContact = async (contact) => {
      try {
        const result = await validateEmail(contact.email);
        if (tag) {
          result.tag = tag;
        }
        await saveValidation(result);
        
        result.firstName = contact.firstName;
        result.lastName = contact.lastName;
        
        if (result.status === 'valid') validCount++;
        else if (result.status === 'invalid' || result.status === 'disposable') invalidCount++;
        else if (result.status === 'catch-all') catchAllCount++;
        else unknownCount++;
        
        results.push(result);
        completed++;

        // Update progress every 10 emails or on completion
        if (completed % 10 === 0 || completed === contacts.length) {
          await BulkJob.findOneAndUpdate(
            { jobId },
            { completed, results, validCount, invalidCount, catchAllCount, unknownCount }
          );
        }
      } catch (error) {
        console.error(`Error processing ${contact.email}:`, error);
        const failedResult = {
          email: contact.email,
          firstName: contact.firstName,
          lastName: contact.lastName,
          status: 'unknown',
          mx: null,
          smtp_response: error.message,
          checked_at: new Date()
        };
        if (tag) {
          failedResult.tag = tag;
        }
        unknownCount++;
        results.push(failedResult);
        completed++;
      }
    };

    // Add all emails to queue
    const promises = contacts.map(contact => queue.add(() => processContact(contact)));
    await Promise.all(promises);

    // Mark job as done
    await BulkJob.findOneAndUpdate(
      { jobId },
      { status: 'done', completed: contacts.length, results, validCount, invalidCount, catchAllCount, unknownCount }
    );

  } catch (error) {
    console.error('Bulk job error:', error);
    // Mark job as failed so the frontend stops polling
    try {
      await BulkJob.findOneAndUpdate(
        { jobId },
        { status: 'error' }
      );
    } catch (dbErr) {
      console.error('Failed to mark job as error in DB:', dbErr);
    }
  }
}

module.exports = router;

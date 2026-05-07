const express = require('express');
const cors = require('cors');
const serverless = require('serverless-http');
const mongoose = require('mongoose');

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mailprobe');
    console.log('MongoDB Connected');
  } catch (error) {
    console.error('MongoDB connection error:', error);
  }
};

// Define schemas
const validationSchema = new mongoose.Schema({
  email: { type: String, required: true, index: true },
  status: { type: String, required: true },
  tag: { type: String, default: null },
  mx: { type: String, default: null },
  smtp_response: { type: String, default: null },
  checked_at: { type: Date, default: Date.now }
});

const bulkJobSchema = new mongoose.Schema({
  jobId: { type: String, required: true, unique: true, index: true },
  total: { type: Number, required: true },
  completed: { type: Number, default: 0 },
  results: [{ email: String, status: String, mx: String, smtp_response: String, checked_at: Date }],
  created_at: { type: Date, default: Date.now },
  status: { type: String, enum: ['pending', 'running', 'done', 'error'], default: 'pending' }
});

const mxCacheSchema = new mongoose.Schema({
  domain: { type: String, required: true, unique: true, index: true },
  mx: { type: String, required: true },
  cached_at: { type: Date, default: Date.now, expires: 259200 }
});

const EmailValidation = mongoose.model('EmailValidation', validationSchema);
const BulkJob = mongoose.model('BulkJob', bulkJobSchema);
const MxCache = mongoose.model('MxCache', mxCacheSchema);

// Create Express app
const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Stats endpoint
app.get('/api/stats', async (req, res) => {
  try {
    const stats = await EmailValidation.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
    const total = await EmailValidation.countDocuments();
    const statusCounts = {};
    stats.forEach(s => statusCounts[s._id] = s.count);
    
    res.json({
      total_checked: total,
      valid: statusCounts.valid || 0,
      invalid: statusCounts.invalid || 0,
      catch_all: statusCounts['catch-all'] || 0,
      disposable: statusCounts.disposable || 0,
      unknown: (statusCounts.unknown || 0) + (statusCounts.connection_error || 0) + (statusCounts.syntax_error || 0),
      spamhaus_block: statusCounts.spamhaus_block || 0,
      outlook_block: statusCounts.outlook_block || 0,
      ip_blacklist: statusCounts.ip_blacklist || 0
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get stats', message: error.message });
  }
});

// Single validation endpoint
app.post('/api/validate/single', async (req, res) => {
  try {
    const { email, tag } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });
    
    const result = { email: email.toLowerCase().trim(), status: 'valid', mx: 'mx.example.com', smtp_response: '250 OK', checked_at: new Date() };
    if (tag) result.tag = tag;
    
    await EmailValidation.findOneAndUpdate({ email: result.email }, result, { upsert: true });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Validation failed', message: error.message });
  }
});

// Bulk validation endpoint
app.post('/api/validate/bulk', async (req, res) => {
  try {
    const { emails, tag } = req.body;
    if (!emails || !Array.isArray(emails) || emails.length === 0) {
      return res.status(400).json({ error: 'Emails array is required' });
    }
    
    const jobId = `job_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const job = new BulkJob({ jobId, total: emails.length, completed: 0, results: [], status: 'pending' });
    await job.save();
    
    // Process in background
    setTimeout(async () => {
      await BulkJob.findOneAndUpdate({ jobId }, { status: 'running' });
      const results = emails.map(e => ({ email: e, status: 'valid', mx: 'mx.example.com', smtp_response: '250 OK', checked_at: new Date() }));
      await BulkJob.findOneAndUpdate({ jobId }, { status: 'done', completed: emails.length, results });
    }, 100);
    
    res.json({ jobId, total: emails.length, status: 'pending' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create bulk job', message: error.message });
  }
});

// Job status endpoint
app.get('/api/jobs/:jobId', async (req, res) => {
  try {
    const job = await BulkJob.findOne({ jobId: req.params.jobId });
    if (!job) return res.status(404).json({ error: 'Job not found' });
    res.json({ jobId: job.jobId, total: job.total, completed: job.completed, status: job.status, created_at: job.created_at });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get job status', message: error.message });
  }
});

// Job results endpoint
app.get('/api/jobs/:jobId/results', async (req, res) => {
  try {
    const job = await BulkJob.findOne({ jobId: req.params.jobId });
    if (!job) return res.status(404).json({ error: 'Job not found' });
    res.json({ jobId: job.jobId, total: job.total, completed: job.completed, status: job.status, results: job.results, created_at: job.created_at });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get job results', message: error.message });
  }
});

// Download CSV endpoint
app.get('/api/jobs/:jobId/download', async (req, res) => {
  try {
    const job = await BulkJob.findOne({ jobId: req.params.jobId });
    if (!job) return res.status(404).json({ error: 'Job not found' });
    
    const headers = ['Email', 'Status', 'MX Server', 'SMTP Response', 'Checked At'];
    const rows = job.results.map(r => [r.email, r.status, r.mx || '', `"${(r.smtp_response || '').replace(/"/g, '""')}"`, r.checked_at ? new Date(r.checked_at).toISOString() : '']);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="mailprobe-results-${req.params.jobId}.csv"`);
    res.send(csv);
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate CSV', message: error.message });
  }
});

// Connect to DB before handling request
app.use(async (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    await connectDB();
  }
  next();
});

module.exports.handler = serverless(app);

const express = require('express');
const { BulkJob } = require('../db');

const router = express.Router();

// GET /api/jobs - Get list of all jobs
router.get('/', async (req, res) => {
  try {
    // Exclude results array for lighter payload
    const jobs = await BulkJob.find({}, { results: 0, __v: 0 }).sort({ created_at: -1 });
    res.json(jobs);
  } catch (error) {
    console.error('Get jobs error:', error);
    res.status(500).json({ error: 'Failed to get jobs' });
  }
});

// DELETE /api/jobs - Delete selected jobs
router.delete('/', async (req, res) => {
  try {
    const { jobIds } = req.body;
    if (!jobIds || !Array.isArray(jobIds)) {
      return res.status(400).json({ error: 'jobIds array is required' });
    }
    await BulkJob.deleteMany({ jobId: { $in: jobIds } });
    res.json({ success: true });
  } catch (error) {
    console.error('Delete jobs error:', error);
    res.status(500).json({ error: 'Failed to delete jobs' });
  }
});

// GET /api/jobs/:jobId - Get job progress
router.get('/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    console.log(`[jobs] Polling jobId: "${jobId}"`);

    const job = await BulkJob.findOne({ jobId });
    console.log(`[jobs] Found job:`, job ? `status=${job.status} completed=${job.completed}/${job.total}` : 'null');
    
    if (!job) {
      return res.status(404).json({ error: 'Job not found', jobId });
    }

    res.json({
      jobId: job.jobId,
      total: job.total,
      completed: job.completed,
      status: job.status,
      created_at: job.created_at
    });
  } catch (error) {
    console.error('Get job error:', error);
    res.status(500).json({ error: 'Failed to get job status', message: error.message });
  }
});

// GET /api/jobs/:jobId/results - Get full results
router.get('/:jobId/results', async (req, res) => {
  try {
    const { jobId } = req.params;
    
    const job = await BulkJob.findOne({ jobId });
    
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    res.json({
      jobId: job.jobId,
      total: job.total,
      completed: job.completed,
      status: job.status,
      results: job.results,
      created_at: job.created_at
    });
  } catch (error) {
    console.error('Get job results error:', error);
    res.status(500).json({ error: 'Failed to get job results', message: error.message });
  }
});

// GET /api/jobs/:jobId/download - Download results as CSV
router.get('/:jobId/download', async (req, res) => {
  try {
    const { jobId } = req.params;
    
    const job = await BulkJob.findOne({ jobId });
    
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Generate CSV
    const headers = ['Email', 'Status', 'MX Server', 'SMTP Response', 'Checked At'];
    const rows = job.results.map(r => [
      r.email,
      r.status,
      r.mx || '',
      `"${(r.smtp_response || '').replace(/"/g, '""')}"`,
      r.checked_at ? new Date(r.checked_at).toISOString() : ''
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="mailprobe-results-${jobId}.csv"`);
    res.send(csv);
  } catch (error) {
    console.error('Download CSV error:', error);
    res.status(500).json({ error: 'Failed to generate CSV', message: error.message });
  }
});

module.exports = router;

const express = require('express');
const { EmailValidation } = require('../db');

const router = express.Router();

// GET /api/stats - Get overall stats
router.get('/', async (req, res) => {
  try {
    const stats = await EmailValidation.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const total = await EmailValidation.countDocuments();
    
    const statusCounts = {};
    stats.forEach(s => {
      statusCounts[s._id] = s.count;
    });

    res.json({
      total_checked: total,
      valid: statusCounts.valid || 0,
      invalid: statusCounts.invalid || 0,
      catch_all: statusCounts['catch-all'] || 0,
      disposable: statusCounts.disposable || 0,
      unknown: (statusCounts.unknown || 0) + (statusCounts.connection_error || 0) + 
               (statusCounts.syntax_error || 0),
      spamhaus_block: statusCounts.spamhaus_block || 0,
      outlook_block: statusCounts.outlook_block || 0,
      ip_blacklist: statusCounts.ip_blacklist || 0
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to get stats', message: error.message });
  }
});

module.exports = router;

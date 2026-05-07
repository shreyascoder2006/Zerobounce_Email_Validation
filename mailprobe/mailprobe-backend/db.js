const mongoose = require('mongoose');

// Email Validation Schema
const validationSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    index: true
  },
  status: {
    type: String,
    required: true,
    enum: ['valid', 'invalid', 'catch-all', 'disposable', 'spamhaus_block', 
           'outlook_block', 'ip_blacklist', 'connection_error', 'syntax_error', 'unknown']
  },
  tag: {
    type: String,
    default: null
  },
  mx: {
    type: String,
    default: null
  },
  smtp_response: {
    type: String,
    default: null
  },
  checked_at: {
    type: Date,
    default: Date.now,
    index: true
  }
});

// Bulk Job Schema
const bulkJobSchema = new mongoose.Schema({
  jobId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  filename: {
    type: String,
    default: 'List'
  },
  total: {
    type: Number,
    required: true
  },
  completed: {
    type: Number,
    default: 0
  },
  validCount: {
    type: Number,
    default: 0
  },
  invalidCount: {
    type: Number,
    default: 0
  },
  catchAllCount: {
    type: Number,
    default: 0
  },
  unknownCount: {
    type: Number,
    default: 0
  },
  results: [{
    email: String,
    firstName: String,
    lastName: String,
    status: String,
    mx: String,
    smtp_response: String,
    checked_at: Date
  }],
  created_at: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['pending', 'running', 'done', 'error'],
    default: 'pending'
  }
});

// MX Cache Schema
const mxCacheSchema = new mongoose.Schema({
  domain: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  mx: {
    type: String,
    required: true
  },
  cached_at: {
    type: Date,
    default: Date.now,
    expires: 259200 // 72 hours in seconds
  }
});

// Create models
const EmailValidation = mongoose.model('EmailValidation', validationSchema);
const BulkJob = mongoose.model('BulkJob', bulkJobSchema);
const MxCache = mongoose.model('MxCache', mxCacheSchema);

// Connect to MongoDB
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`Error connecting to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

module.exports = {
  connectDB,
  EmailValidation,
  BulkJob,
  MxCache
};

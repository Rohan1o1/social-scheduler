const mongoose = require('mongoose');

const chatSessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  sessionId: {
    type: String,
    required: true,
    unique: true
  },
  messages: [{
    role: {
      type: String,
      enum: ['user', 'assistant', 'system'],
      required: true
    },
    content: {
      type: String,
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    metadata: {
      contentGenerated: Boolean,
      postCreated: Boolean,
      businessInfoUpdated: Boolean
    }
  }],
  context: {
    businessInfo: {
      extracted: Boolean,
      data: {
        name: String,
        industry: String,
        targetAudience: String,
        brandVoice: String,
        goals: [String],
        products: [String],
        competitors: [String]
      }
    },
    contentPreferences: {
      tone: String,
      style: String,
      topics: [String],
      contentTypes: [String],
      platforms: [String]
    },
    recentTopics: [String],
    generatedContent: [{
      content: String,
      contentType: String,
      timestamp: Date,
      used: Boolean
    }]
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'archived'],
    default: 'active'
  },
  lastActivity: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for faster queries
chatSessionSchema.index({ userId: 1, status: 1 });
chatSessionSchema.index({ sessionId: 1 });
chatSessionSchema.index({ lastActivity: 1 });

// Update lastActivity on save
chatSessionSchema.pre('save', function(next) {
  this.lastActivity = new Date();
  next();
});

module.exports = mongoose.model('ChatSession', chatSessionSchema);

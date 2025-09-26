const mongoose = require('mongoose');

const campaignSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['draft', 'active', 'paused', 'completed', 'cancelled'],
    default: 'draft'
  },
  platforms: [{
    type: String,
    enum: ['twitter', 'linkedin', 'instagram']
  }],
  contentTheme: {
    type: String,
    required: true
  },
  tags: [String],
  posts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post'
  }],
  analytics: {
    totalPosts: { type: Number, default: 0 },
    publishedPosts: { type: Number, default: 0 },
    totalEngagement: { type: Number, default: 0 },
    averageEngagement: { type: Number, default: 0 },
    bestPerformingPost: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Post'
    }
  },
  budget: {
    allocated: { type: Number, default: 0 },
    spent: { type: Number, default: 0 }
  }
}, {
  timestamps: true
});

// Indexes
campaignSchema.index({ userId: 1, status: 1 });
campaignSchema.index({ startDate: 1, endDate: 1 });

module.exports = mongoose.model('Campaign', campaignSchema);

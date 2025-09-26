const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    text: {
      type: String,
      required: true,
      maxlength: 2200 // Max length for most platforms
    },
    hashtags: [String],
    mentions: [String]
  },
  media: [{
    type: {
      type: String,
      enum: ['image', 'video', 'gif'],
      required: true
    },
    url: {
      type: String,
      required: true
    },
    altText: String,
    thumbnail: String // For videos
  }],
  platforms: [{
    name: {
      type: String,
      enum: ['twitter', 'linkedin', 'instagram'],
      required: true
    },
    postId: String, // Platform-specific post ID after publishing
    status: {
      type: String,
      enum: ['scheduled', 'published', 'failed'],
      default: 'scheduled'
    },
    publishedAt: Date,
    error: String,
    engagement: {
      likes: { type: Number, default: 0 },
      shares: { type: Number, default: 0 },
      comments: { type: Number, default: 0 },
      views: { type: Number, default: 0 }
    }
  }],
  scheduledFor: {
    type: Date,
    required: true
  },
  postType: {
    type: String,
    enum: ['dynamic', 'static'],
    default: 'static'
  },
  status: {
    type: String,
    enum: ['draft', 'scheduled', 'published', 'failed'],
    default: 'draft'
  },
  aiGenerated: {
    type: Boolean,
    default: false
  },
  template: {
    type: String,
    default: ''
  },
  campaignId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Campaign'
  },
  analytics: {
    totalEngagement: { type: Number, default: 0 },
    bestPerformingPlatform: String,
    engagementRate: { type: Number, default: 0 }
  }
}, {
  timestamps: true
});

// Indexes for better performance
postSchema.index({ userId: 1, scheduledFor: 1 });
postSchema.index({ status: 1, scheduledFor: 1 });
postSchema.index({ 'platforms.status': 1 });

// Pre-save hook to calculate total engagement
postSchema.pre('save', function(next) {
  if (this.platforms && this.platforms.length > 0) {
    this.analytics.totalEngagement = this.platforms.reduce((total, platform) => {
      return total + (platform.engagement.likes || 0) + 
             (platform.engagement.shares || 0) + 
             (platform.engagement.comments || 0);
    }, 0);
  }
  next();
});

module.exports = mongoose.model('Post', postSchema);

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  firstName: {
    type: String,
    required: true,
    trim: true
  },
  lastName: {
    type: String,
    required: true,
    trim: true
  },
  avatar: {
    type: String,
    default: ''
  },
  businessInfo: {
    businessName: String,
    industry: String,
    targetAudience: String,
    brandVoice: String,
    goals: [String],
    description: String
  },
  socialAccounts: {
    twitter: {
      connected: { type: Boolean, default: false },
      accessToken: String,
      accessTokenSecret: String,
      userId: String,
      username: String
    },
    linkedin: {
      connected: { type: Boolean, default: false },
      accessToken: String,
      userId: String,
      username: String
    },
    instagram: {
      connected: { type: Boolean, default: false },
      accessToken: String,
      userId: String,
      username: String
    }
  },
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'basic', 'premium'],
      default: 'free'
    },
    postsLimit: {
      type: Number,
      default: 10
    },
    accountsLimit: {
      type: Number,
      default: 1
    }
  },
  preferences: {
    timezone: {
      type: String,
      default: 'UTC'
    },
    notifications: {
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: true }
    }
  }
}, {
  timestamps: true
});

// Index for faster queries
userSchema.index({ email: 1 });
userSchema.index({ username: 1 });

module.exports = mongoose.model('User', userSchema);

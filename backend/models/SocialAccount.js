const mongoose = require('mongoose');

const socialAccountSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  platform: {
    type: String,
    enum: ['twitter', 'linkedin', 'instagram'],
    required: true
  },
  username: {
    type: String,
    required: true
  },
  displayName: {
    type: String,
    required: true
  },
  platformUserId: {
    type: String,
    default: ''
  },
  isActive: {
    type: Boolean,
    default: true
  },
  accessToken: {
    type: String,
    required: true
  },
  refreshToken: {
    type: String,
    default: ''
  },
  expiresAt: {
    type: Date,
    required: false,  // OAuth 1.0a tokens don't expire
    default: null
  },
  accountData: {
    followers: {
      type: Number,
      default: 0
    },
    following: {
      type: Number,
      default: 0
    },
    posts: {
      type: Number,
      default: 0
    },
    profileImage: {
      type: String,
      default: ''
    },
    bio: {
      type: String,
      default: ''
    },
    verified: {
      type: Boolean,
      default: false
    }
  },
  permissions: [{
    type: String,
    enum: ['read', 'write', 'publish', 'analytics']
  }],
  lastSync: {
    type: Date,
    default: Date.now
  },
  connectionStatus: {
    type: String,
    enum: ['connected', 'expired', 'error', 'revoked'],
    default: 'connected'
  },
  errorMessage: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

// Indexes
socialAccountSchema.index({ userId: 1, platform: 1 });
socialAccountSchema.index({ userId: 1, isActive: 1 });
socialAccountSchema.index({ expiresAt: 1 });

// Virtual for platform icon
socialAccountSchema.virtual('platformIcon').get(function() {
  const icons = {
    twitter: '🐦',
    linkedin: '💼',
    instagram: '📸'
  };
  return icons[this.platform] || '📱';
});

// Virtual for connection health
socialAccountSchema.virtual('isHealthy').get(function() {
  return this.connectionStatus === 'connected' && 
         this.expiresAt > new Date() && 
         this.isActive;
});

// Method to check if token is expired
socialAccountSchema.methods.isTokenExpired = function() {
  return this.expiresAt <= new Date();
};

// Method to update last sync
socialAccountSchema.methods.updateLastSync = function() {
  this.lastSync = new Date();
  return this.save();
};

// Pre-save hook to set default permissions
socialAccountSchema.pre('save', function(next) {
  if (this.isNew && (!this.permissions || this.permissions.length === 0)) {
    this.permissions = ['read', 'write', 'publish'];
  }
  next();
});

module.exports = mongoose.model('SocialAccount', socialAccountSchema);

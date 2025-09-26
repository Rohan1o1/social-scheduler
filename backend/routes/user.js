const express = require('express');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// Update user profile
router.put('/profile', auth, async (req, res) => {
  try {
    const { firstName, lastName, username, avatar } = req.body;
    const updateData = {};

    if (firstName) updateData.firstName = firstName;
    if (lastName) updateData.lastName = lastName;
    if (avatar) updateData.avatar = avatar;
    
    // Check if username is being updated and if it's available
    if (username && username !== req.user.username) {
      const existingUser = await User.findOne({ username });
      if (existingUser) {
        return res.status(400).json({ message: 'Username already taken' });
      }
      updateData.username = username;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true }
    ).select('-password');

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        avatar: user.avatar
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update business information
router.put('/business-info', auth, async (req, res) => {
  try {
    const { businessName, industry, targetAudience, brandVoice, goals, description } = req.body;

    const businessInfo = {
      businessName,
      industry,
      targetAudience,
      brandVoice,
      goals: Array.isArray(goals) ? goals : [goals].filter(Boolean),
      description
    };

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { businessInfo },
      { new: true }
    ).select('-password');

    res.json({
      message: 'Business information updated successfully',
      businessInfo: user.businessInfo
    });
  } catch (error) {
    console.error('Update business info error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get business information
router.get('/business-info', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('businessInfo');
    res.json({ businessInfo: user.businessInfo });
  } catch (error) {
    console.error('Get business info error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update preferences
router.put('/preferences', auth, async (req, res) => {
  try {
    const { timezone, notifications } = req.body;

    const preferences = {
      ...req.user.preferences,
      ...(timezone && { timezone }),
      ...(notifications && { notifications: { ...req.user.preferences.notifications, ...notifications } })
    };

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { preferences },
      { new: true }
    ).select('-password');

    res.json({
      message: 'Preferences updated successfully',
      preferences: user.preferences
    });
  } catch (error) {
    console.error('Update preferences error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user statistics
router.get('/stats', auth, async (req, res) => {
  try {
    const Post = require('../models/Post');
    
    const stats = await Post.aggregate([
      { $match: { userId: req.user._id } },
      {
        $group: {
          _id: null,
          totalPosts: { $sum: 1 },
          scheduledPosts: {
            $sum: { $cond: [{ $eq: ['$status', 'scheduled'] }, 1, 0] }
          },
          publishedPosts: {
            $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] }
          },
          totalEngagement: { $sum: '$analytics.totalEngagement' }
        }
      }
    ]);

    const userStats = stats.length > 0 ? stats[0] : {
      totalPosts: 0,
      scheduledPosts: 0,
      publishedPosts: 0,
      totalEngagement: 0
    };

    res.json({ stats: userStats });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

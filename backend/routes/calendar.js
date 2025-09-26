const express = require('express');
const Post = require('../models/Post');
const Campaign = require('../models/Campaign');
const auth = require('../middleware/auth');

const router = express.Router();

// Get calendar view of posts
router.get('/posts', auth, async (req, res) => {
  try {
    const { 
      startDate, 
      endDate, 
      view = 'month', 
      platform 
    } = req.query;

    // Calculate date range based on view
    let start, end;
    if (startDate && endDate) {
      start = new Date(startDate);
      end = new Date(endDate);
    } else {
      const now = new Date();
      switch (view) {
        case 'week':
          start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
          end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
        default:
          start = new Date(now.getFullYear(), now.getMonth(), 1);
          end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          break;
      }
    }

    const query = {
      userId: req.user._id,
      scheduledFor: {
        $gte: start,
        $lte: end
      }
    };

    // Add platform filter if specified
    if (platform) {
      query['platforms.name'] = platform;
    }

    const posts = await Post.find(query)
      .select('content scheduledFor platforms status postType media analytics')
      .sort({ scheduledFor: 1 });

    // Group posts by date
    const groupedPosts = {};
    posts.forEach(post => {
      const dateKey = post.scheduledFor.toISOString().split('T')[0];
      if (!groupedPosts[dateKey]) {
        groupedPosts[dateKey] = [];
      }
      groupedPosts[dateKey].push({
        id: post._id,
        content: {
          text: post.content.text.substring(0, 100) + (post.content.text.length > 100 ? '...' : ''),
          hashtags: post.content.hashtags
        },
        scheduledFor: post.scheduledFor,
        platforms: post.platforms.map(p => ({
          name: p.name,
          status: p.status
        })),
        status: post.status,
        postType: post.postType,
        hasMedia: post.media.length > 0,
        engagement: post.analytics.totalEngagement
      });
    });

    res.json({
      calendar: groupedPosts,
      dateRange: { start, end },
      totalPosts: posts.length
    });
  } catch (error) {
    console.error('Get calendar error:', error);
    res.status(500).json({ message: 'Error retrieving calendar data' });
  }
});

// Get posts for a specific date
router.get('/posts/:date', auth, async (req, res) => {
  try {
    const { date } = req.params;
    const { platform } = req.query;

    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const query = {
      userId: req.user._id,
      scheduledFor: {
        $gte: startOfDay,
        $lte: endOfDay
      }
    };

    if (platform) {
      query['platforms.name'] = platform;
    }

    const posts = await Post.find(query)
      .populate('campaignId', 'name')
      .sort({ scheduledFor: 1 });

    res.json({ posts, date });
  } catch (error) {
    console.error('Get posts by date error:', error);
    res.status(500).json({ message: 'Error retrieving posts for date' });
  }
});

// Move post to different date/time
router.put('/posts/:id/reschedule', auth, async (req, res) => {
  try {
    const { scheduledFor } = req.body;

    if (!scheduledFor) {
      return res.status(400).json({ message: 'New scheduled time is required' });
    }

    const post = await Post.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.status === 'published') {
      return res.status(400).json({ message: 'Cannot reschedule published posts' });
    }

    post.scheduledFor = new Date(scheduledFor);
    await post.save();

    res.json({
      message: 'Post rescheduled successfully',
      post: {
        id: post._id,
        scheduledFor: post.scheduledFor,
        status: post.status
      }
    });
  } catch (error) {
    console.error('Reschedule post error:', error);
    res.status(500).json({ message: 'Error rescheduling post' });
  }
});

// Bulk reschedule posts
router.put('/posts/bulk-reschedule', auth, async (req, res) => {
  try {
    const { postIds, timeShift } = req.body; // timeShift in hours

    if (!postIds || !Array.isArray(postIds) || !timeShift) {
      return res.status(400).json({ 
        message: 'Post IDs array and time shift are required' 
      });
    }

    const posts = await Post.find({
      _id: { $in: postIds },
      userId: req.user._id,
      status: { $ne: 'published' }
    });

    const updatedPosts = [];
    for (const post of posts) {
      const newTime = new Date(post.scheduledFor.getTime() + (timeShift * 60 * 60 * 1000));
      post.scheduledFor = newTime;
      await post.save();
      updatedPosts.push({
        id: post._id,
        scheduledFor: post.scheduledFor
      });
    }

    res.json({
      message: `${updatedPosts.length} posts rescheduled successfully`,
      updatedPosts
    });
  } catch (error) {
    console.error('Bulk reschedule error:', error);
    res.status(500).json({ message: 'Error bulk rescheduling posts' });
  }
});

// Get calendar statistics
router.get('/stats', auth, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const now = new Date();
    const start = startDate ? new Date(startDate) : new Date(now.getFullYear(), now.getMonth(), 1);
    const end = endDate ? new Date(endDate) : new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const stats = await Post.aggregate([
      {
        $match: {
          userId: req.user._id,
          scheduledFor: { $gte: start, $lte: end }
        }
      },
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
          failedPosts: {
            $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] }
          },
          dynamicPosts: {
            $sum: { $cond: [{ $eq: ['$postType', 'dynamic'] }, 1, 0] }
          },
          staticPosts: {
            $sum: { $cond: [{ $eq: ['$postType', 'static'] }, 1, 0] }
          }
        }
      }
    ]);

    // Get posts by platform
    const platformStats = await Post.aggregate([
      {
        $match: {
          userId: req.user._id,
          scheduledFor: { $gte: start, $lte: end }
        }
      },
      { $unwind: '$platforms' },
      {
        $group: {
          _id: '$platforms.name',
          count: { $sum: 1 },
          published: {
            $sum: { $cond: [{ $eq: ['$platforms.status', 'published'] }, 1, 0] }
          }
        }
      }
    ]);

    // Get posting frequency by day of week
    const dayStats = await Post.aggregate([
      {
        $match: {
          userId: req.user._id,
          scheduledFor: { $gte: start, $lte: end }
        }
      },
      {
        $project: {
          dayOfWeek: { $dayOfWeek: '$scheduledFor' }
        }
      },
      {
        $group: {
          _id: '$dayOfWeek',
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const formattedDayStats = dayStats.map(stat => ({
      day: dayNames[stat._id - 1],
      count: stat.count
    }));

    res.json({
      overview: stats[0] || {
        totalPosts: 0,
        scheduledPosts: 0,
        publishedPosts: 0,
        failedPosts: 0,
        dynamicPosts: 0,
        staticPosts: 0
      },
      byPlatform: platformStats,
      byDayOfWeek: formattedDayStats,
      dateRange: { start, end }
    });
  } catch (error) {
    console.error('Get calendar stats error:', error);
    res.status(500).json({ message: 'Error retrieving calendar statistics' });
  }
});

// Create content calendar template
router.post('/template', auth, async (req, res) => {
  try {
    const {
      name,
      startDate,
      endDate,
      frequency, // daily, weekly, custom
      platforms,
      contentThemes,
      postTimes
    } = req.body;

    if (!name || !startDate || !endDate || !platforms) {
      return res.status(400).json({ 
        message: 'Name, date range, and platforms are required' 
      });
    }

    // Create campaign for the template
    const campaign = new Campaign({
      userId: req.user._id,
      name,
      description: `Content calendar template: ${name}`,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      platforms,
      contentTheme: contentThemes?.join(', ') || 'General',
      status: 'draft'
    });

    await campaign.save();

    // Generate template posts based on frequency
    const templatePosts = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    const times = postTimes || ['09:00', '15:00']; // Default posting times

    let currentDate = new Date(start);
    while (currentDate <= end) {
      for (const time of times) {
        const [hours, minutes] = time.split(':');
        const scheduledTime = new Date(currentDate);
        scheduledTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);

        // Skip weekends if frequency is 'weekdays'
        if (frequency === 'weekdays' && (currentDate.getDay() === 0 || currentDate.getDay() === 6)) {
          continue;
        }

        const templatePost = {
          userId: req.user._id,
          content: {
            text: `[Template] Content for ${currentDate.toDateString()} at ${time}`,
            hashtags: [],
            mentions: []
          },
          platforms: platforms.map(platform => ({
            name: platform,
            status: 'scheduled'
          })),
          scheduledFor: scheduledTime,
          postType: 'static',
          status: 'draft',
          campaignId: campaign._id,
          aiGenerated: false
        };

        templatePosts.push(templatePost);
      }

      // Move to next day
      currentDate.setDate(currentDate.getDate() + 1);
    }

    res.json({
      message: 'Content calendar template created successfully',
      campaign: {
        id: campaign._id,
        name: campaign.name,
        startDate: campaign.startDate,
        endDate: campaign.endDate
      },
      postsCount: templatePosts.length
    });
  } catch (error) {
    console.error('Create template error:', error);
    res.status(500).json({ message: 'Error creating calendar template' });
  }
});

module.exports = router;

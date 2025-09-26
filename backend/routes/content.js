const express = require('express');
const multer = require('multer');
const Post = require('../models/Post');
const auth = require('../middleware/auth');
const PostService = require('../services/postService');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ 
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'video/mp4', 'video/quicktime'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, GIF, MP4, and MOV files are allowed.'));
    }
  }
});

// Create new post
router.post('/create', auth, upload.array('media', 5), async (req, res) => {
  try {
    const { 
      text, 
      hashtags, 
      mentions, 
      platforms, 
      scheduledFor, 
      postType, 
      aiGenerated 
    } = req.body;

    // Validation
    if (!text || !platforms || !scheduledFor) {
      return res.status(400).json({ 
        message: 'Text, platforms, and scheduled time are required' 
      });
    }

    // Parse platforms if it's a string
    const platformList = typeof platforms === 'string' ? JSON.parse(platforms) : platforms;
    
    // Validate platforms
    const validPlatforms = ['twitter', 'linkedin', 'instagram'];
    const invalidPlatforms = platformList.filter(p => !validPlatforms.includes(p));
    if (invalidPlatforms.length > 0) {
      return res.status(400).json({ 
        message: `Invalid platforms: ${invalidPlatforms.join(', ')}` 
      });
    }

    // Process media files if any
    let mediaFiles = [];
    if (req.files && req.files.length > 0) {
      mediaFiles = await PostService.uploadMedia(req.files);
    }

    // Create post object
    const postData = {
      userId: req.user._id,
      content: {
        text,
        hashtags: hashtags ? (typeof hashtags === 'string' ? JSON.parse(hashtags) : hashtags) : [],
        mentions: mentions ? (typeof mentions === 'string' ? JSON.parse(mentions) : mentions) : []
      },
      media: mediaFiles,
      platforms: platformList.map(platform => ({
        name: platform,
        status: 'scheduled'
      })),
      scheduledFor: new Date(scheduledFor),
      postType: postType || 'static',
      aiGenerated: aiGenerated === 'true' || aiGenerated === true,
      status: 'scheduled'
    };

    const post = new Post(postData);
    await post.save();

    res.status(201).json({
      message: 'Post created successfully',
      post: {
        id: post._id,
        content: post.content,
        platforms: post.platforms,
        scheduledFor: post.scheduledFor,
        status: post.status,
        media: post.media
      }
    });
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ message: 'Error creating post' });
  }
});

// Get user's posts
router.get('/posts', auth, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      status, 
      platform,
      startDate,
      endDate
    } = req.query;

    const query = { userId: req.user._id };
    
    // Add filters
    if (status) query.status = status;
    if (platform) query['platforms.name'] = platform;
    if (startDate || endDate) {
      query.scheduledFor = {};
      if (startDate) query.scheduledFor.$gte = new Date(startDate);
      if (endDate) query.scheduledFor.$lte = new Date(endDate);
    }

    const posts = await Post.find(query)
      .sort({ scheduledFor: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('campaignId', 'name')
      .exec();

    const total = await Post.countDocuments(query);

    res.json({
      posts,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      totalPosts: total
    });
  } catch (error) {
    console.error('Get posts error:', error);
    res.status(500).json({ message: 'Error retrieving posts' });
  }
});

// Create simple post (for frontend compatibility)
router.post('/posts', auth, async (req, res) => {
  try {
    const { content, platforms, scheduledDate, hashtags, imageUrl, status } = req.body;
    
    console.log('Create post request:', { content, platforms, scheduledDate, hashtags, imageUrl, status });

    // Validation
    if (!content) {
      return res.status(400).json({ message: 'Content is required' });
    }

    // Create new post
    const newPost = new Post({
      userId: req.user._id,
      content: {
        text: content,
        hashtags: Array.isArray(hashtags) ? hashtags : (hashtags ? hashtags.split(' ').filter(tag => tag.trim()) : [])
      },
      platforms: (platforms || []).map(platform => ({
        name: platform,
        status: status === 'published' ? 'published' : 'scheduled'
      })),
      scheduledFor: scheduledDate ? new Date(scheduledDate) : new Date(Date.now() + 60000), // Default to 1 minute from now
      status: status || 'draft',
      postType: 'static', // Valid enum value: 'dynamic' or 'static'
      aiGenerated: false,
      media: imageUrl ? [{
        type: 'image',
        url: imageUrl
      }] : []
    });

    await newPost.save();

    res.status(201).json({
      message: 'Post created successfully',
      post: newPost
    });
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ message: 'Error creating post' });
  }
});

// Get single post
router.get('/posts/:id', auth, async (req, res) => {
  try {
    const post = await Post.findOne({
      _id: req.params.id,
      userId: req.user._id
    }).populate('campaignId', 'name');

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    res.json({ post });
  } catch (error) {
    console.error('Get post error:', error);
    res.status(500).json({ message: 'Error retrieving post' });
  }
});

// Update post
router.put('/posts/:id', auth, upload.array('media', 5), async (req, res) => {
  try {
    const post = await Post.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Only allow editing if post is not published
    if (post.status === 'published') {
      return res.status(400).json({ message: 'Cannot edit published posts' });
    }

    const {
      text,
      hashtags,
      mentions,
      platforms,
      scheduledFor,
      postType
    } = req.body;

    // Update content
    if (text) post.content.text = text;
    if (hashtags) post.content.hashtags = typeof hashtags === 'string' ? JSON.parse(hashtags) : hashtags;
    if (mentions) post.content.mentions = typeof mentions === 'string' ? JSON.parse(mentions) : mentions;
    if (platforms) {
      const platformList = typeof platforms === 'string' ? JSON.parse(platforms) : platforms;
      post.platforms = platformList.map(platform => ({
        name: platform,
        status: 'scheduled'
      }));
    }
    if (scheduledFor) post.scheduledFor = new Date(scheduledFor);
    if (postType) post.postType = postType;

    // Handle new media files
    if (req.files && req.files.length > 0) {
      const newMediaFiles = await PostService.uploadMedia(req.files);
      post.media = [...post.media, ...newMediaFiles];
    }

    await post.save();

    res.json({
      message: 'Post updated successfully',
      post
    });
  } catch (error) {
    console.error('Update post error:', error);
    res.status(500).json({ message: 'Error updating post' });
  }
});

// Delete post
router.delete('/posts/:id', auth, async (req, res) => {
  try {
    const post = await Post.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Don't allow deletion of published posts
    if (post.status === 'published') {
      return res.status(400).json({ message: 'Cannot delete published posts' });
    }

    await Post.findByIdAndDelete(req.params.id);

    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ message: 'Error deleting post' });
  }
});

// Publish post immediately
router.post('/posts/:id/publish', auth, async (req, res) => {
  try {
    const post = await Post.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.status === 'published') {
      return res.status(400).json({ message: 'Post already published' });
    }

    // Publish immediately
    const result = await PostService.publishPost(post, req.user);

    res.json({
      message: 'Post publishing initiated',
      result
    });
  } catch (error) {
    console.error('Publish post error:', error);
    res.status(500).json({ message: 'Error publishing post' });
  }
});

// Get post analytics
router.get('/analytics', auth, async (req, res) => {
  try {
    const { startDate, endDate, platform } = req.query;

    const matchQuery = { userId: req.user._id };
    
    if (startDate || endDate) {
      matchQuery.scheduledFor = {};
      if (startDate) matchQuery.scheduledFor.$gte = new Date(startDate);
      if (endDate) matchQuery.scheduledFor.$lte = new Date(endDate);
    }

    const analytics = await Post.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: null,
          totalPosts: { $sum: 1 },
          publishedPosts: {
            $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] }
          },
          totalEngagement: { $sum: '$analytics.totalEngagement' },
          avgEngagement: { $avg: '$analytics.totalEngagement' }
        }
      }
    ]);

    const platformAnalytics = await Post.aggregate([
      { $match: matchQuery },
      { $unwind: '$platforms' },
      ...(platform ? [{ $match: { 'platforms.name': platform } }] : []),
      {
        $group: {
          _id: '$platforms.name',
          totalPosts: { $sum: 1 },
          publishedPosts: {
            $sum: { $cond: [{ $eq: ['$platforms.status', 'published'] }, 1, 0] }
          },
          totalEngagement: {
            $sum: {
              $add: [
                '$platforms.engagement.likes',
                '$platforms.engagement.shares',
                '$platforms.engagement.comments'
              ]
            }
          }
        }
      }
    ]);

    res.json({
      overview: analytics[0] || {
        totalPosts: 0,
        publishedPosts: 0,
        totalEngagement: 0,
        avgEngagement: 0
      },
      byPlatform: platformAnalytics
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({ message: 'Error retrieving analytics' });
  }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const SocialAccount = require('../models/SocialAccount');
const twitterService = require('../services/twitterService');
const instagramService = require('../services/instagramService');
const socialAccountsController = require('../controllers/socialAccountsController');

// Get all connected social accounts for user
router.get('/accounts', auth, socialAccountsController.getSocialAccounts);

// Clear OAuth sessions (for debugging)
router.post('/clear-sessions', auth, (req, res) => {
  global.twitterOAuthSessions = {};
  res.json({ message: 'OAuth sessions cleared' });
});

// Connect platform (demo for non-OAuth platforms like LinkedIn)
router.post('/connect/:platform', auth, socialAccountsController.connectAccount);

// Disconnect social media account
router.delete('/disconnect/:id', auth, socialAccountsController.disconnectAccount);

// Update account status (activate/deactivate)
router.patch('/accounts/:accountId/status', auth, async (req, res) => {
  try {
    const { isActive } = req.body;
    
    const account = await SocialAccount.findOne({
      _id: req.params.accountId,
      userId: req.user._id
    });

    if (!account) {
      return res.status(404).json({ message: 'Social account not found' });
    }

    account.isActive = isActive;
    await account.save();

    // Return account without sensitive data
    const { accessToken, refreshToken, ...accountData } = account.toObject();

    res.json({
      message: `Account ${isActive ? 'activated' : 'deactivated'} successfully`,
      account: accountData
    });
  } catch (error) {
    console.error('Update account status error:', error);
    res.status(500).json({ message: 'Error updating account status' });
  }
});

// Get account analytics/stats
router.get('/accounts/:accountId/analytics', auth, async (req, res) => {
  try {
    const account = await SocialAccount.findOne({
      _id: req.params.accountId,
      userId: req.user._id
    });

    if (!account) {
      return res.status(404).json({ message: 'Social account not found' });
    }

    // Simulate analytics data
    const analytics = {
      engagement: {
        likes: Math.floor(Math.random() * 1000) + 50,
        shares: Math.floor(Math.random() * 100) + 10,
        comments: Math.floor(Math.random() * 200) + 20,
        impressions: Math.floor(Math.random() * 10000) + 1000
      },
      growth: {
        newFollowers: Math.floor(Math.random() * 50) + 5,
        unfollowers: Math.floor(Math.random() * 20) + 1,
        netGrowth: Math.floor(Math.random() * 30) + 4
      },
      bestPostingTimes: ['9:00 AM', '12:00 PM', '6:00 PM'],
      topHashtags: ['#socialmedia', '#marketing', '#content', '#engagement'],
      period: 'Last 30 days'
    };

    res.json({ analytics });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({ message: 'Error retrieving analytics' });
  }
});

// Real Twitter OAuth Integration
// Initiate Twitter OAuth
router.get('/twitter/auth', auth, async (req, res) => {
  try {
    console.log('Twitter auth - user ID:', req.user._id);
    console.log('Twitter Consumer Key available:', !!process.env.TWITTER_CONSUMER_KEY);
    console.log('Twitter Consumer Secret available:', !!process.env.TWITTER_CONSUMER_SECRET);
    
    const authUrl = await twitterService.generateAuthUrl(req.user._id.toString());
    console.log('Generated auth URL successfully:', authUrl);
    res.json({ authUrl });
  } catch (error) {
    console.error('Twitter auth initiation error:', error.message);
    console.error('Full error:', error);
    res.status(500).json({ 
      message: 'Failed to initiate Twitter authentication',
      error: error.message,
      details: 'Check server logs for more information'
    });
  }
});

// Twitter OAuth callback
router.get('/twitter/callback', async (req, res) => {
  try {
    console.log('Twitter callback received with query params:', req.query);
    const { state, code, error, error_description } = req.query;
    
    // Check if user denied authorization
    if (error) {
      console.log('User denied Twitter authorization:', error, error_description);
      return res.redirect(`http://localhost:3000/social-accounts?error=twitter-auth-denied&message=${encodeURIComponent(error_description || 'Authorization was denied')}`);
    }
    
    // Check for missing required parameters (OAuth 2.0)
    if (!state || !code) {
      console.log('Missing OAuth parameters - state:', !!state, 'code:', !!code);
      const missingParams = [];
      if (!state) missingParams.push('state');
      if (!code) missingParams.push('code');
      
      return res.redirect(`http://localhost:3000/social-accounts?error=twitter-auth-failed&message=${encodeURIComponent(`Missing OAuth parameters: ${missingParams.join(', ')}`)}`);
    }

    const authResult = await twitterService.handleCallback(state, code);
    
    console.log('Twitter callback - auth result:', authResult);
    
    // Save Twitter account to database
    const existingAccount = await SocialAccount.findOne({
      userId: authResult.userId,
      platform: 'twitter',
      platformUserId: authResult.userInfo.id
    });

    let socialAccount;
    if (existingAccount) {
      // Update existing account
      existingAccount.accessToken = authResult.accessToken;
      existingAccount.refreshToken = authResult.refreshToken; // OAuth 2.0 refresh token
      existingAccount.username = authResult.userInfo.username;
      existingAccount.displayName = authResult.userInfo.name;
      existingAccount.expiresAt = null; // OAuth 1.0a tokens don't expire
      existingAccount.accountData = {
        followers: authResult.userInfo.public_metrics?.followers_count || 0,
        following: authResult.userInfo.public_metrics?.following_count || 0,
        posts: authResult.userInfo.public_metrics?.tweet_count || 0,
        profileImage: authResult.userInfo.profile_image_url || '',
        bio: authResult.userInfo.description || '',
        verified: authResult.userInfo.verified || false
      };
      existingAccount.connectionStatus = 'connected';
      existingAccount.isActive = true;
      socialAccount = await existingAccount.save();
    } else {
      // Create new account
      socialAccount = new SocialAccount({
        userId: authResult.userId,
        platform: 'twitter',
        username: authResult.userInfo.username,
        displayName: authResult.userInfo.name,
        platformUserId: authResult.userInfo.id,
        isActive: true,
        accessToken: authResult.accessToken,
        refreshToken: authResult.refreshToken, // OAuth 2.0 refresh token
        expiresAt: null, // OAuth 1.0a tokens don't expire
        accountData: {
          followers: authResult.userInfo.public_metrics?.followers_count || 0,
          following: authResult.userInfo.public_metrics?.following_count || 0,
          posts: authResult.userInfo.public_metrics?.tweet_count || 0,
          profileImage: authResult.userInfo.profile_image_url || '',
          bio: authResult.userInfo.description || '',
          verified: authResult.userInfo.verified || false
        },
        connectionStatus: 'connected',
        permissions: ['read', 'write', 'publish']
      });
      await socialAccount.save();
    }

    // Redirect to frontend with success
    res.redirect(`http://localhost:3000/social-accounts?success=twitter-connected&account=${socialAccount._id}`);
  } catch (error) {
    console.error('Twitter callback error:', error);
    console.error('Error stack:', error.stack);
    
    // More detailed error message
    let errorMessage = error.message;
    if (error.message.includes('OAuth session')) {
      errorMessage = 'OAuth session expired or invalid. Please try connecting again.';
    } else if (error.message.includes('authenticate')) {
      errorMessage = 'Twitter authentication failed. Please check your app settings and try again.';
    }
    
    res.redirect(`http://localhost:3000/social-accounts?error=twitter-auth-failed&message=${encodeURIComponent(errorMessage)}`);
  }
});

// Post tweet to real Twitter account
router.post('/twitter/post', auth, async (req, res) => {
  try {
    const { accountId, content, mediaUrls } = req.body;
    
    if (!accountId || !content) {
      return res.status(400).json({ message: 'Account ID and content are required' });
    }

    // Get Twitter account
    const account = await SocialAccount.findOne({
      _id: accountId,
      userId: req.user._id,
      platform: 'twitter',
      isActive: true
    });

    if (!account) {
      return res.status(404).json({ message: 'Twitter account not found or inactive' });
    }

    // Check if token is still valid
    const isValid = await twitterService.validateTokens(account.accessToken);
    if (!isValid) {
      // Try to refresh token if we have refresh token
      if (account.refreshToken) {
        try {
          const refreshResult = await twitterService.refreshAccessToken(account.refreshToken);
          account.accessToken = refreshResult.accessToken;
          account.refreshToken = refreshResult.refreshToken;
          account.expiresAt = new Date(Date.now() + refreshResult.expiresIn * 1000);
          await account.save();
        } catch (refreshError) {
          account.connectionStatus = 'expired';
          await account.save();
          return res.status(401).json({ message: 'Twitter authentication expired. Please reconnect your account.' });
        }
      } else {
        account.connectionStatus = 'expired';
        await account.save();
        return res.status(401).json({ message: 'Twitter authentication expired. Please reconnect your account.' });
      }
    }

    let mediaIds = [];
    
    // Upload media if provided
    if (mediaUrls && mediaUrls.length > 0) {
      for (const mediaUrl of mediaUrls) {
        try {
          // In a real implementation, you'd fetch the media from the URL
          // For now, we'll skip media upload
          console.log('Media upload not implemented for URL:', mediaUrl);
        } catch (mediaError) {
          console.error('Media upload error:', mediaError);
          // Continue without media
        }
      }
    }

    // Post the tweet
    const tweetResult = await twitterService.postTweet(account.accessToken, account.refreshToken, content, mediaIds);
    
    // Update account last sync
    account.lastSync = new Date();
    await account.save();

    res.json({
      message: 'Tweet posted successfully!',
      tweet: tweetResult,
      account: {
        id: account._id,
        username: account.username,
        displayName: account.displayName
      }
    });

  } catch (error) {
    console.error('Tweet posting error:', error);
    res.status(500).json({ 
      message: 'Failed to post tweet',
      error: error.message 
    });
  }
});

// Get real Twitter analytics
router.get('/twitter/:accountId/tweets', auth, async (req, res) => {
  try {
    const account = await SocialAccount.findOne({
      _id: req.params.accountId,
      userId: req.user._id,
      platform: 'twitter',
      isActive: true
    });

    if (!account) {
      return res.status(404).json({ message: 'Twitter account not found' });
    }

    // Check token validity
    const isValid = await twitterService.validateTokens(account.accessToken);
    if (!isValid) {
      return res.status(401).json({ message: 'Twitter authentication expired' });
    }

    const tweets = await twitterService.getUserTweets(account.accessToken, 10);
    
    res.json({ tweets });
  } catch (error) {
    console.error('Get tweets error:', error);
    res.status(500).json({ message: 'Failed to get tweets', error: error.message });
  }
});

// Refresh Twitter account data
router.post('/twitter/:accountId/refresh', auth, async (req, res) => {
  try {
    const account = await SocialAccount.findOne({
      _id: req.params.accountId,
      userId: req.user._id,
      platform: 'twitter'
    });

    if (!account) {
      return res.status(404).json({ message: 'Twitter account not found' });
    }

    // Get fresh profile data
    const profile = await twitterService.getUserProfile(account.accessToken);
    
    // Update account data
    account.accountData = {
      followers: profile.public_metrics?.followers_count || 0,
      following: profile.public_metrics?.following_count || 0,
      posts: profile.public_metrics?.tweet_count || 0,
      profileImage: profile.profile_image_url || '',
      bio: profile.description || '',
      verified: profile.verified || false
    };
    account.lastSync = new Date();
    await account.save();

    res.json({
      message: 'Account data refreshed successfully',
      account: account.toObject()
    });
  } catch (error) {
    console.error('Account refresh error:', error);
    res.status(500).json({ message: 'Failed to refresh account data', error: error.message });
  }
});

// Real Instagram OAuth Integration
// Initiate Instagram OAuth
router.get('/instagram/auth', auth, async (req, res) => {
  try {
    const authUrl = instagramService.generateAuthUrl(req.user._id);
    res.json({ authUrl });
  } catch (error) {
    console.error('Instagram auth initiation error:', error);
    res.status(500).json({ 
      message: 'Failed to initiate Instagram authentication',
      error: error.message 
    });
  }
});

// Instagram OAuth callback
router.get('/instagram/callback', async (req, res) => {
  try {
    const { code, state } = req.query;
    
    if (!code || !state) {
      return res.status(400).json({ message: 'Missing OAuth parameters' });
    }

    const authResult = await instagramService.handleCallback(code, state);
    
    // Save Instagram account to database
    const existingAccount = await SocialAccount.findOne({
      userId: authResult.userId,
      platform: 'instagram',
      platformUserId: authResult.platformUserId
    });

    let socialAccount;
    if (existingAccount) {
      // Update existing account
      existingAccount.accessToken = authResult.accessToken;
      existingAccount.username = authResult.userInfo.username;
      existingAccount.displayName = authResult.userInfo.username;
      existingAccount.expiresAt = new Date(Date.now() + 3600000 * 24 * 60); // 60 days
      existingAccount.accountData = {
        followers: 0, // Instagram Basic Display API doesn't provide follower count
        following: 0,
        posts: authResult.userInfo.media_count || 0,
        profileImage: '',
        bio: '',
        verified: false
      };
      existingAccount.connectionStatus = 'connected';
      existingAccount.isActive = true;
      socialAccount = await existingAccount.save();
    } else {
      // Create new account
      socialAccount = new SocialAccount({
        userId: authResult.userId,
        platform: 'instagram',
        username: authResult.userInfo.username,
        displayName: authResult.userInfo.username,
        platformUserId: authResult.platformUserId,
        isActive: true,
        accessToken: authResult.accessToken,
        refreshToken: '', // Instagram Basic Display doesn't provide refresh tokens
        expiresAt: new Date(Date.now() + 3600000 * 24 * 60), // 60 days
        accountData: {
          followers: 0, // Instagram Basic Display API doesn't provide follower count
          following: 0,
          posts: authResult.userInfo.media_count || 0,
          profileImage: '',
          bio: '',
          verified: false
        },
        connectionStatus: 'connected',
        permissions: ['read', 'write', 'publish']
      });
      await socialAccount.save();
    }

    // Redirect to frontend with success
    res.redirect(`http://localhost:3000/social-accounts?success=instagram-connected&account=${socialAccount._id}`);
  } catch (error) {
    console.error('Instagram callback error:', error);
    res.redirect(`http://localhost:3000/social-accounts?error=instagram-auth-failed&message=${encodeURIComponent(error.message)}`);
  }
});

// Post media to real Instagram account
router.post('/instagram/post', auth, async (req, res) => {
  try {
    const { accountId, caption, mediaUrl } = req.body;
    
    if (!accountId || !mediaUrl) {
      return res.status(400).json({ message: 'Account ID and media URL are required for Instagram posts' });
    }

    // Get Instagram account
    const account = await SocialAccount.findOne({
      _id: accountId,
      userId: req.user._id,
      platform: 'instagram',
      isActive: true
    });

    if (!account) {
      return res.status(404).json({ message: 'Instagram account not found or inactive' });
    }

    // Check if token is still valid
    const isValid = await instagramService.validateToken(account.accessToken);
    if (!isValid) {
      account.connectionStatus = 'expired';
      await account.save();
      return res.status(401).json({ message: 'Instagram authentication expired. Please reconnect your account.' });
    }

    // Post the media
    const postResult = await instagramService.createMedia(account.accessToken, mediaUrl, caption);
    
    // Update account last sync
    account.lastSync = new Date();
    await account.save();

    res.json({
      message: 'Instagram post created successfully!',
      post: postResult,
      account: {
        id: account._id,
        username: account.username,
        displayName: account.displayName
      }
    });

  } catch (error) {
    console.error('Instagram posting error:', error);
    res.status(500).json({ 
      message: 'Failed to post to Instagram',
      error: error.message 
    });
  }
});

// Get real Instagram media
router.get('/instagram/:accountId/media', auth, async (req, res) => {
  try {
    const account = await SocialAccount.findOne({
      _id: req.params.accountId,
      userId: req.user._id,
      platform: 'instagram',
      isActive: true
    });

    if (!account) {
      return res.status(404).json({ message: 'Instagram account not found' });
    }

    // Check token validity
    const isValid = await instagramService.validateToken(account.accessToken);
    if (!isValid) {
      return res.status(401).json({ message: 'Instagram authentication expired' });
    }

    const media = await instagramService.getUserMedia(account.accessToken, 10);
    
    res.json({ media });
  } catch (error) {
    console.error('Get Instagram media error:', error);
    res.status(500).json({ message: 'Failed to get Instagram media', error: error.message });
  }
});

// Refresh Instagram account data
router.post('/instagram/:accountId/refresh', auth, async (req, res) => {
  try {
    const account = await SocialAccount.findOne({
      _id: req.params.accountId,
      userId: req.user._id,
      platform: 'instagram'
    });

    if (!account) {
      return res.status(404).json({ message: 'Instagram account not found' });
    }

    // Get fresh profile data
    const profile = await instagramService.getUserProfile(account.accessToken);
    
    // Update account data
    account.accountData = {
      followers: 0, // Instagram Basic Display API doesn't provide follower count
      following: 0,
      posts: profile.media_count || 0,
      profileImage: '',
      bio: '',
      verified: false
    };
    account.lastSync = new Date();
    await account.save();

    res.json({
      message: 'Instagram account data refreshed successfully',
      account: account.toObject()
    });
  } catch (error) {
    console.error('Instagram account refresh error:', error);
    res.status(500).json({ message: 'Failed to refresh Instagram account data', error: error.message });
  }
});

module.exports = router;

const express = require('express');
const axios = require('axios');
const User = require('../models/User');
const SocialAccount = require('../models/SocialAccount');
const auth = require('../middleware/auth');

const router = express.Router();

// Twitter OAuth - Step 1: Get authorization URL
router.get('/twitter/auth', auth, (req, res) => {
  try {
    // In a real implementation, you would use Twitter OAuth 2.0 PKCE flow
    const authUrl = `https://twitter.com/i/oauth2/authorize?response_type=code&client_id=${process.env.TWITTER_CLIENT_ID}&redirect_uri=${encodeURIComponent(process.env.TWITTER_REDIRECT_URI)}&scope=tweet.read%20tweet.write%20users.read&state=${req.user._id}&code_challenge=challenge&code_challenge_method=plain`;
    
    res.json({ authUrl });
  } catch (error) {
    console.error('Twitter auth error:', error);
    res.status(500).json({ message: 'Error generating Twitter auth URL' });
  }
});

// Twitter OAuth - Step 2: Handle callback
router.post('/twitter/callback', auth, async (req, res) => {
  try {
    const { code } = req.body;

    // Exchange code for access token
    const tokenResponse = await axios.post('https://api.twitter.com/2/oauth2/token', {
      code,
      grant_type: 'authorization_code',
      client_id: process.env.TWITTER_CLIENT_ID,
      redirect_uri: process.env.TWITTER_REDIRECT_URI,
      code_verifier: 'challenge'
    }, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${process.env.TWITTER_CLIENT_ID}:${process.env.TWITTER_CLIENT_SECRET}`).toString('base64')}`
      }
    });

    const { access_token } = tokenResponse.data;

    // Get user info
    const userResponse = await axios.get('https://api.twitter.com/2/users/me', {
      headers: {
        'Authorization': `Bearer ${access_token}`
      }
    });

    const twitterUser = userResponse.data.data;

    // Update user's Twitter connection
    await User.findByIdAndUpdate(req.user._id, {
      'socialAccounts.twitter': {
        connected: true,
        accessToken: access_token,
        userId: twitterUser.id,
        username: twitterUser.username
      }
    });

    res.json({
      message: 'Twitter account connected successfully',
      account: {
        platform: 'twitter',
        username: twitterUser.username,
        userId: twitterUser.id
      }
    });
  } catch (error) {
    console.error('Twitter callback error:', error);
    res.status(500).json({ message: 'Error connecting Twitter account' });
  }
});

// LinkedIn OAuth - Step 1: Get authorization URL
router.get('/linkedin/auth', auth, (req, res) => {
  try {
    const authUrl = `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${process.env.LINKEDIN_CLIENT_ID}&redirect_uri=${encodeURIComponent(process.env.LINKEDIN_REDIRECT_URI)}&state=${req.user._id}&scope=r_liteprofile%20r_emailaddress%20w_member_social`;
    
    res.json({ authUrl });
  } catch (error) {
    console.error('LinkedIn auth error:', error);
    res.status(500).json({ message: 'Error generating LinkedIn auth URL' });
  }
});

// LinkedIn OAuth - Step 2: Handle callback
router.post('/linkedin/callback', auth, async (req, res) => {
  try {
    const { code } = req.body;

    // Exchange code for access token
    const tokenResponse = await axios.post('https://www.linkedin.com/oauth/v2/accessToken', {
      grant_type: 'authorization_code',
      code,
      redirect_uri: process.env.LINKEDIN_REDIRECT_URI,
      client_id: process.env.LINKEDIN_CLIENT_ID,
      client_secret: process.env.LINKEDIN_CLIENT_SECRET
    }, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });

    const { access_token } = tokenResponse.data;

    // Get user profile
    const profileResponse = await axios.get('https://api.linkedin.com/v2/people/~', {
      headers: {
        'Authorization': `Bearer ${access_token}`
      }
    });

    const linkedinUser = profileResponse.data;

    // Update user's LinkedIn connection
    await User.findByIdAndUpdate(req.user._id, {
      'socialAccounts.linkedin': {
        connected: true,
        accessToken: access_token,
        userId: linkedinUser.id,
        username: `${linkedinUser.firstName?.localized?.en_US || ''} ${linkedinUser.lastName?.localized?.en_US || ''}`
      }
    });

    res.json({
      message: 'LinkedIn account connected successfully',
      account: {
        platform: 'linkedin',
        username: `${linkedinUser.firstName?.localized?.en_US || ''} ${linkedinUser.lastName?.localized?.en_US || ''}`,
        userId: linkedinUser.id
      }
    });
  } catch (error) {
    console.error('LinkedIn callback error:', error);
    res.status(500).json({ message: 'Error connecting LinkedIn account' });
  }
});

// Instagram OAuth - Step 1: Get authorization URL
router.get('/instagram/auth', auth, (req, res) => {
  try {
    const authUrl = `https://api.instagram.com/oauth/authorize?client_id=${process.env.INSTAGRAM_CLIENT_ID}&redirect_uri=${encodeURIComponent(process.env.INSTAGRAM_REDIRECT_URI)}&scope=user_profile,user_media&response_type=code&state=${req.user._id}`;
    
    res.json({ authUrl });
  } catch (error) {
    console.error('Instagram auth error:', error);
    res.status(500).json({ message: 'Error generating Instagram auth URL' });
  }
});

// Instagram OAuth - Step 2: Handle callback
router.post('/instagram/callback', auth, async (req, res) => {
  try {
    const { code } = req.body;

    // Exchange code for access token
    const tokenResponse = await axios.post('https://api.instagram.com/oauth/access_token', {
      client_id: process.env.INSTAGRAM_CLIENT_ID,
      client_secret: process.env.INSTAGRAM_CLIENT_SECRET,
      grant_type: 'authorization_code',
      redirect_uri: process.env.INSTAGRAM_REDIRECT_URI,
      code
    }, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });

    const { access_token, user_id } = tokenResponse.data;

    // Get user profile
    const profileResponse = await axios.get(`https://graph.instagram.com/me?fields=id,username&access_token=${access_token}`);
    const instagramUser = profileResponse.data;

    // Update user's Instagram connection
    await User.findByIdAndUpdate(req.user._id, {
      'socialAccounts.instagram': {
        connected: true,
        accessToken: access_token,
        userId: instagramUser.id,
        username: instagramUser.username
      }
    });

    res.json({
      message: 'Instagram account connected successfully',
      account: {
        platform: 'instagram',
        username: instagramUser.username,
        userId: instagramUser.id
      }
    });
  } catch (error) {
    console.error('Instagram callback error:', error);
    res.status(500).json({ message: 'Error connecting Instagram account' });
  }
});

// Disconnect social account
router.delete('/:platform/disconnect', auth, async (req, res) => {
  try {
    const { platform } = req.params;
    
    if (!['twitter', 'linkedin', 'instagram'].includes(platform)) {
      return res.status(400).json({ message: 'Invalid platform' });
    }

    // Delete from SocialAccount collection (new system)
    const deletedAccount = await SocialAccount.findOneAndDelete({
      userId: req.user._id,
      platform: platform
    });

    // Also update User model for backward compatibility (old system)
    const updateObj = {};
    updateObj[`socialAccounts.${platform}`] = {
      connected: false,
      accessToken: '',
      userId: '',
      username: ''
    };
    await User.findByIdAndUpdate(req.user._id, updateObj);

    if (deletedAccount) {
      console.log(`Successfully disconnected ${platform} account for user ${req.user._id}`);
    }

    res.json({ message: `${platform} account disconnected successfully` });
  } catch (error) {
    console.error('Disconnect error:', error);
    res.status(500).json({ message: 'Error disconnecting account' });
  }
});

// Get connected accounts
router.get('/accounts', auth, async (req, res) => {
  try {
    console.log('GET /accounts - Current user ID:', req.user._id);
    console.log('User ID type:', typeof req.user._id);
    console.log('User ID string:', req.user._id.toString());
    
    // First, let's check what accounts exist in the database
    const allAccounts = await SocialAccount.find({}).select('userId platform username displayName');
    console.log('All social accounts in database:', allAccounts.length);
    allAccounts.forEach(account => {
      console.log(`- ${account.platform}: ${account.username} (User: ${account.userId}, Type: ${typeof account.userId})`);
      console.log(`  User ID Match: ${account.userId.toString() === req.user._id.toString()}`);
    });
    
    // Get accounts from SocialAccount collection
    const socialAccounts = await SocialAccount.find({ 
      userId: req.user._id,
      $or: [
        { isActive: true },
        { connectionStatus: 'connected' }
      ]
    }).select('userId platform username displayName platformUserId accountData connectionStatus permissions createdAt');
    
    console.log('Found social accounts for user:', socialAccounts.length);
    socialAccounts.forEach(account => {
      console.log(`- ${account.platform}: ${account.username} (User: ${account.userId})`);
      console.log(`  Connection Status: ${account.connectionStatus}, Active: ${account.isActive}`);
      console.log(`  Account Data:`, account.accountData);
    });
    
    // Also get from User model for backward compatibility
    const user = await User.findById(req.user._id).select('socialAccounts');
    
    // Convert to array format expected by frontend
    const accountsArray = [];

    // Process SocialAccount collection (new data)
    socialAccounts.forEach(account => {
      accountsArray.push({
        id: account._id,
        platform: account.platform,
        username: account.username,
        displayName: account.displayName,
        platformUserId: account.platformUserId,
        isActive: account.connectionStatus === 'connected',
        verified: account.accountData?.verified || false,
        followers: account.accountData?.followers || 0,
        following: account.accountData?.following || 0,
        posts: account.accountData?.posts || 0,
        profileImage: account.accountData?.profileImage || '',
        permissions: account.permissions || [],
        connectedAt: account.createdAt,
        source: 'new' // Mark as new OAuth system
      });
    });

    // Add User model accounts if not already in SocialAccount collection
    const platforms = ['twitter', 'linkedin', 'instagram'];
    platforms.forEach(platform => {
      const existingAccount = accountsArray.find(acc => acc.platform === platform);
      if (!existingAccount && user.socialAccounts?.[platform]?.connected) {
        accountsArray.push({
          id: `${platform}-${user._id}`,
          platform: platform,
          username: user.socialAccounts[platform].username,
          displayName: user.socialAccounts[platform].username,
          platformUserId: user.socialAccounts[platform].userId,
          isActive: user.socialAccounts[platform].connected,
          verified: false,
          followers: 0,
          following: 0,
          posts: 0,
          profileImage: '',
          permissions: [],
          connectedAt: null,
          source: 'legacy' // Mark as legacy system
        });
      }
    });

    console.log('Final accounts array being sent to frontend:', JSON.stringify(accountsArray, null, 2));
    res.json({ accounts: accountsArray });
  } catch (error) {
    console.error('Get accounts error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Post tweet to Twitter
router.post('/twitter/post', auth, async (req, res) => {
  try {
    const { accountId, content, mediaUrls } = req.body;
    
    if (!accountId || !content) {
      return res.status(400).json({ message: 'Account ID and content are required' });
    }

    // Get Twitter account from new system
    const account = await SocialAccount.findOne({
      _id: accountId,
      userId: req.user._id,
      platform: 'twitter',
      connectionStatus: 'connected'
    });

    if (!account) {
      return res.status(404).json({ message: 'Twitter account not found or not connected' });
    }

    // Here you would integrate with actual Twitter API
    // For now, we'll simulate a successful post
    console.log(`Posting to Twitter account ${account.username}: "${content}"`);
    
    // TODO: Replace with actual Twitter API call
    // const tweet = await twitterService.postTweet(account.accessToken, content, mediaUrls);
    
    res.json({ 
      message: 'Tweet posted successfully',
      tweet: {
        id: `fake_${Date.now()}`,
        text: content,
        user: account.username,
        created_at: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error posting tweet:', error);
    res.status(500).json({ message: 'Error posting tweet' });
  }
});

module.exports = router;

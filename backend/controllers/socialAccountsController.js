const SocialAccount = require('../models/SocialAccount');
const twitterService = require('../services/twitterService');
const instagramService = require('../services/instagramService');

// Get all social accounts for the user
const getSocialAccounts = async (req, res) => {
  try {
    console.log('🔍 getSocialAccounts called');
    console.log('   User ID from _id:', req.user._id.toString());
    console.log('   User email:', req.user.email);
    
    const accounts = await SocialAccount.find({ userId: req.user._id });
    console.log('   Found accounts:', accounts.length);
    
    accounts.forEach((account, index) => {
      console.log(`   Account ${index + 1}:`, {
        platform: account.platform,
        username: account.username,
        isActive: account.isActive,
        connectionStatus: account.connectionStatus,
        userId: account.userId.toString()
      });
    });
    
    res.json({ accounts });
  } catch (error) {
    console.error('Error fetching social accounts:', error);
    res.status(500).json({ message: 'Failed to fetch social accounts' });
  }
};

// Connect a social media account (demo for LinkedIn)
const connectAccount = async (req, res) => {
  try {
    const { platform } = req.params;
    const { username, displayName } = req.body;

    // Create or update the account
    const account = await SocialAccount.findOneAndUpdate(
      { 
        userId: req.user.userId, 
        platform: platform.toLowerCase() 
      },
      { 
        username,
        displayName: displayName || username,
        isConnected: true,
        connectedAt: new Date()
      },
      { 
        upsert: true, 
        new: true 
      }
    );

    res.json({ 
      message: `${platform} account connected successfully`,
      account 
    });
  } catch (error) {
    console.error('Error connecting account:', error);
    res.status(500).json({ message: 'Failed to connect account' });
  }
};

// Disconnect a social media account
const disconnectAccount = async (req, res) => {
  try {
    const { id } = req.params;
    
    await SocialAccount.findByIdAndDelete(id);
    
    res.json({ message: 'Account disconnected successfully' });
  } catch (error) {
    console.error('Error disconnecting account:', error);
    res.status(500).json({ message: 'Failed to disconnect account' });
  }
};

// Post to a specific platform
const postToPlatform = async (req, res) => {
  try {
    const { platform, accountId } = req.params;
    const { content, mediaUrl } = req.body;

    const account = await SocialAccount.findById(accountId);
    if (!account || account.userId.toString() !== req.user.userId) {
      return res.status(404).json({ message: 'Account not found' });
    }

    let result;
    
    switch (platform.toLowerCase()) {
      case 'twitter':
        if (!account.accessToken) {
          return res.status(400).json({ message: 'Twitter account not properly connected' });
        }
        result = await twitterService.postTweet(account.accessToken, account.accessTokenSecret, content, mediaUrl);
        break;
        
      case 'instagram':
        if (!account.accessToken) {
          return res.status(400).json({ message: 'Instagram account not properly connected' });
        }
        result = await instagramService.createMedia(account.accessToken, content, mediaUrl);
        break;
        
      case 'linkedin':
        // Demo implementation for LinkedIn
        result = { success: true, id: 'demo_' + Date.now(), message: 'Demo post created' };
        break;
        
      default:
        return res.status(400).json({ message: 'Unsupported platform' });
    }

    res.json({ 
      message: `Post published to ${platform} successfully`,
      result 
    });
  } catch (error) {
    console.error(`Error posting to ${platform}:`, error);
    res.status(500).json({ message: `Failed to post to ${platform}` });
  }
};

module.exports = {
  getSocialAccounts,
  connectAccount,
  disconnectAccount,
  postToPlatform
};

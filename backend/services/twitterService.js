const { TwitterApi } = require('twitter-api-v2');
const crypto = require('crypto');

class TwitterService {
  constructor() {
    this.redirectUri = 'http://localhost:5000/api/social-accounts/twitter/callback';
  }

  // Generate Twitter OAuth 2.0 authorization URL
  async generateAuthUrl(userId) {
    const clientId = process.env.TWITTER_CLIENT_ID;
    const clientSecret = process.env.TWITTER_CLIENT_SECRET;
    
    if (!clientId || !clientSecret) {
      const missing = [];
      if (!clientId) missing.push('TWITTER_CLIENT_ID');
      if (!clientSecret) missing.push('TWITTER_CLIENT_SECRET');
      throw new Error(`Twitter OAuth credentials not configured: Missing ${missing.join(', ')}`);
    }

    console.log('Generating OAuth 2.0 auth URL for user:', userId);
    console.log('Using client ID:', clientId.substring(0, 10) + '...');
    console.log('Redirect URI:', this.redirectUri);
    
    try {
      // Create Twitter client for OAuth 2.0
      const client = new TwitterApi({
        clientId: clientId,
        clientSecret: clientSecret,
      });

      // Generate OAuth 2.0 authorization URL
      console.log('Requesting OAuth 2.0 authorization link...');
      const authLink = await client.generateOAuth2AuthLink(this.redirectUri, { 
        scope: ['tweet.read', 'tweet.write', 'users.read', 'offline.access']
      });
      
      if (!authLink || !authLink.state || !authLink.codeVerifier) {
        throw new Error('Invalid response from Twitter OAuth API - missing state or codeVerifier');
      }
      
      // Store OAuth data temporarily
      global.twitterOAuthSessions = global.twitterOAuthSessions || {};
      global.twitterOAuthSessions[authLink.state] = {
        userId: userId.toString(),
        state: authLink.state,
        codeVerifier: authLink.codeVerifier,
        createdAt: new Date()
      };

      console.log('Successfully generated OAuth 2.0 URL with state:', authLink.state);
      console.log('Stored session for state:', authLink.state);
      return authLink.url;
      
    } catch (error) {
      console.error('Error generating OAuth 2.0 URL:', error);
      console.error('Error details:', {
        message: error.message,
        code: error.code,
        data: error.data
      });
      throw new Error(`Failed to generate Twitter authorization URL: ${error.message}`);
    }
  }

  // Handle OAuth 2.0 callback
  async handleCallback(state, code) {
    console.log('Handling OAuth 2.0 callback with state:', state, 'and code:', code);
    
    const sessions = global.twitterOAuthSessions || {};
    const session = sessions[state];
    
    if (!session) {
      console.error('No session found for state:', state);
      console.log('Available sessions:', Object.keys(sessions));
      throw new Error('Invalid OAuth state or expired session');
    }

    const clientId = process.env.TWITTER_CLIENT_ID;
    const clientSecret = process.env.TWITTER_CLIENT_SECRET;

    try {
      console.log('Found session for user:', session.userId);
      
      // Create Twitter client with OAuth 2.0 credentials
      const client = new TwitterApi({
        clientId: clientId,
        clientSecret: clientSecret,
      });

      // Exchange authorization code for access token using OAuth 2.0
      const { client: loggedClient, accessToken, refreshToken } = await client.loginWithOAuth2({ 
        code, 
        codeVerifier: session.codeVerifier, 
        redirectUri: this.redirectUri 
      });
      
      console.log('Successfully obtained OAuth 2.0 access tokens');
      
      // Get user info to verify connection
      const userInfo = await loggedClient.v2.me({
        'user.fields': ['id', 'name', 'username', 'profile_image_url', 'public_metrics', 'description', 'verified']
      });
      console.log('Connected Twitter user:', userInfo.data);
      
      // Clean up session
      delete sessions[state];
      
      return {
        userId: session.userId,
        accessToken: accessToken,
        refreshToken: refreshToken,
        userInfo: userInfo.data,
        client: loggedClient
      };
      
    } catch (error) {
      // Clean up session on error
      delete sessions[state];
      console.error('Error in OAuth 1.0a callback:', error);
      throw error;
    }
  }

  // Create Twitter client from OAuth 2.0 access token
  createClient(accessToken, refreshToken = null) {
    if (!accessToken) {
      throw new Error('OAuth 2.0 access token required');
    }

    // For OAuth 2.0, we only need the access token
    return new TwitterApi(accessToken);
  }

  // Post a tweet
  async postTweet(accessToken, refreshToken, content, mediaIds = []) {
    try {
      const client = this.createClient(accessToken, refreshToken);
      
      const tweetData = {
        text: content
      };

      // Add media if provided
      if (mediaIds.length > 0) {
        tweetData.media = {
          media_ids: mediaIds
        };
      }

      const tweet = await client.v2.tweet(tweetData);
      
      return {
        success: true,
        tweetId: tweet.data.id,
        text: tweet.data.text,
        url: `https://twitter.com/user/status/${tweet.data.id}`
      };
    } catch (error) {
      console.error('Tweet posting error:', error);
      throw new Error(`Failed to post tweet: ${error.message}`);
    }
  }

  // Upload media to Twitter
  async uploadMedia(accessToken, refreshToken, mediaBuffer, mediaType) {
    try {
      const client = this.createClient(accessToken, refreshToken);
      
      const mediaId = await client.v1.uploadMedia(mediaBuffer, {
        mimeType: mediaType,
      });

      return mediaId;
    } catch (error) {
      console.error('Media upload error:', error);
      throw new Error(`Failed to upload media: ${error.message}`);
    }
  }

  // Get user's recent tweets
  async getUserTweets(accessToken, refreshToken, maxResults = 10) {
    try {
      const client = this.createClient(accessToken, refreshToken);
      
      const me = await client.v2.me();
      const tweets = await client.v2.userTimeline(me.data.id, {
        max_results: maxResults,
        'tweet.fields': ['created_at', 'public_metrics', 'author_id'],
      });

      return tweets.data || [];
    } catch (error) {
      console.error('Get user tweets error:', error);
      throw new Error(`Failed to get user tweets: ${error.message}`);
    }
  }

  // Get user profile information
  async getUserProfile(accessToken, refreshToken) {
    try {
      const client = this.createClient(accessToken, refreshToken);
      
      const userInfo = await client.v2.me({
        'user.fields': ['id', 'name', 'username', 'profile_image_url', 'public_metrics', 'description', 'verified']
      });

      return userInfo.data;
    } catch (error) {
      console.error('Get user profile error:', error);
      throw new Error(`Failed to get user profile: ${error.message}`);
    }
  }

  // OAuth 1.0a doesn't need token refresh
  async refreshAccessToken() {
    throw new Error('OAuth 1.0a tokens do not expire and do not need refreshing');
  }

  // Validate OAuth 2.0 access token
  async validateTokens(accessToken, refreshToken = null) {
    try {
      const client = this.createClient(accessToken, refreshToken);
      const userInfo = await client.v2.me();
      
      return {
        valid: true,
        user: userInfo.data
      };
    } catch (error) {
      console.error('Token validation error:', error);
      return {
        valid: false,
        error: error.message
      };
    }
  }
}

module.exports = new TwitterService();

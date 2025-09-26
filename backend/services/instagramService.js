const axios = require('axios');
const crypto = require('crypto');

class InstagramService {
  constructor() {
    this.clientId = process.env.INSTAGRAM_CLIENT_ID;
    this.clientSecret = process.env.INSTAGRAM_CLIENT_SECRET;
    this.redirectUri = process.env.INSTAGRAM_REDIRECT_URI || 'http://localhost:5000/api/social-accounts/instagram/callback';
    this.baseUrl = 'https://api.instagram.com';
    this.graphUrl = 'https://graph.instagram.com';
    
    if (!this.clientId || !this.clientSecret) {
      console.warn('Instagram credentials not found. Please set INSTAGRAM_CLIENT_ID and INSTAGRAM_CLIENT_SECRET in environment variables.');
    }
  }

  // Generate Instagram OAuth authorization URL
  generateAuthUrl(userId) {
    if (!this.clientId) {
      throw new Error('Instagram Client ID not configured');
    }

    const state = crypto.randomBytes(32).toString('hex');
    
    // Store state temporarily (in production, use Redis or database)
    global.instagramOAuthSessions = global.instagramOAuthSessions || {};
    global.instagramOAuthSessions[state] = {
      userId,
      createdAt: new Date()
    };

    const params = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      scope: 'user_profile,user_media',
      response_type: 'code',
      state: state
    });

    return `${this.baseUrl}/oauth/authorize?${params.toString()}`;
  }

  // Handle OAuth callback and get access token
  async handleCallback(code, state) {
    if (!this.clientId || !this.clientSecret) {
      throw new Error('Instagram credentials not configured');
    }

    // Verify state
    const session = global.instagramOAuthSessions?.[state];
    if (!session) {
      throw new Error('Invalid or expired OAuth session');
    }

    try {
      // Exchange code for access token
      const tokenResponse = await axios.post(`${this.baseUrl}/oauth/access_token`, {
        client_id: this.clientId,
        client_secret: this.clientSecret,
        grant_type: 'authorization_code',
        redirect_uri: this.redirectUri,
        code: code
      }, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      });

      const { access_token, user_id } = tokenResponse.data;

      // Get user information
      const userInfoResponse = await axios.get(`${this.graphUrl}/me`, {
        params: {
          fields: 'id,username,account_type,media_count',
          access_token: access_token
        }
      });

      // Clean up session
      delete global.instagramOAuthSessions[state];

      return {
        userId: session.userId,
        accessToken: access_token,
        userInfo: userInfoResponse.data,
        platformUserId: user_id
      };
    } catch (error) {
      console.error('Instagram OAuth error:', error.response?.data || error.message);
      throw new Error('Failed to authenticate with Instagram');
    }
  }

  // Get user profile information
  async getUserProfile(accessToken) {
    try {
      const response = await axios.get(`${this.graphUrl}/me`, {
        params: {
          fields: 'id,username,account_type,media_count',
          access_token: accessToken
        }
      });

      return response.data;
    } catch (error) {
      console.error('Get Instagram profile error:', error.response?.data || error.message);
      throw new Error(`Failed to get Instagram profile: ${error.message}`);
    }
  }

  // Get user's recent media
  async getUserMedia(accessToken, limit = 10) {
    try {
      const response = await axios.get(`${this.graphUrl}/me/media`, {
        params: {
          fields: 'id,caption,media_type,media_url,permalink,thumbnail_url,timestamp',
          limit: limit,
          access_token: accessToken
        }
      });

      return response.data.data || [];
    } catch (error) {
      console.error('Get Instagram media error:', error.response?.data || error.message);
      throw new Error(`Failed to get Instagram media: ${error.message}`);
    }
  }

  // Create Instagram media (photos/videos)
  async createMedia(accessToken, mediaUrl, caption) {
    try {
      // Step 1: Create media object
      const createResponse = await axios.post(`${this.graphUrl}/me/media`, {
        image_url: mediaUrl,
        caption: caption,
        access_token: accessToken
      });

      const creationId = createResponse.data.id;

      // Step 2: Publish media
      const publishResponse = await axios.post(`${this.graphUrl}/me/media_publish`, {
        creation_id: creationId,
        access_token: accessToken
      });

      return {
        success: true,
        mediaId: publishResponse.data.id,
        message: 'Media posted successfully to Instagram'
      };
    } catch (error) {
      console.error('Instagram media creation error:', error.response?.data || error.message);
      throw new Error(`Failed to post to Instagram: ${error.message}`);
    }
  }

  // Validate if access token is still valid
  async validateToken(accessToken) {
    try {
      await this.getUserProfile(accessToken);
      return true;
    } catch (error) {
      return false;
    }
  }

  // Get media insights (for business accounts)
  async getMediaInsights(accessToken, mediaId) {
    try {
      const response = await axios.get(`${this.graphUrl}/${mediaId}/insights`, {
        params: {
          metric: 'impressions,reach,likes,comments,shares,saves',
          access_token: accessToken
        }
      });

      return response.data.data || [];
    } catch (error) {
      console.error('Get Instagram insights error:', error.response?.data || error.message);
      // Return empty array if insights not available (personal accounts)
      return [];
    }
  }

  // Get account insights (for business accounts)
  async getAccountInsights(accessToken, period = 'day') {
    try {
      const response = await axios.get(`${this.graphUrl}/me/insights`, {
        params: {
          metric: 'impressions,reach,profile_views,website_clicks',
          period: period,
          access_token: accessToken
        }
      });

      return response.data.data || [];
    } catch (error) {
      console.error('Get Instagram account insights error:', error.response?.data || error.message);
      // Return empty array if insights not available (personal accounts)
      return [];
    }
  }
}

module.exports = new InstagramService();

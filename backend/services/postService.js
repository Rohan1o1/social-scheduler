const axios = require('axios');
const cloudinary = require('cloudinary').v2;
const User = require('../models/User');
const Post = require('../models/Post');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

class PostService {
  // Upload media files to Cloudinary
  async uploadMedia(files) {
    const uploadedFiles = [];
    
    for (const file of files) {
      try {
        const result = await new Promise((resolve, reject) => {
          const uploadStream = cloudinary.uploader.upload_stream(
            {
              resource_type: 'auto',
              folder: 'social-media-content',
              quality: 'auto:good',
              fetch_format: 'auto'
            },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          );
          uploadStream.end(file.buffer);
        });

        uploadedFiles.push({
          type: file.mimetype.startsWith('video/') ? 'video' : 'image',
          url: result.secure_url,
          altText: `Media file ${uploadedFiles.length + 1}`,
          thumbnail: result.eager && result.eager[0] ? result.eager[0].secure_url : null
        });
      } catch (error) {
        console.error('Media upload error:', error);
        throw new Error('Failed to upload media file');
      }
    }

    return uploadedFiles;
  }

  // Publish scheduled posts
  async publishScheduledPosts() {
    try {
      const now = new Date();
      const postsToPublish = await Post.find({
        status: 'scheduled',
        scheduledFor: { $lte: now }
      }).populate('userId');

      console.log(`Found ${postsToPublish.length} posts to publish`);

      for (const post of postsToPublish) {
        try {
          await this.publishPost(post, post.userId);
        } catch (error) {
          console.error(`Error publishing post ${post._id}:`, error);
        }
      }
    } catch (error) {
      console.error('Error in publishScheduledPosts:', error);
    }
  }

  // Publish a single post to all selected platforms
  async publishPost(post, user) {
    const results = {};

    for (const platformInfo of post.platforms) {
      try {
        let publishResult;
        
        switch (platformInfo.name) {
          case 'twitter':
            publishResult = await this.publishToTwitter(post, user);
            break;
          case 'linkedin':
            publishResult = await this.publishToLinkedIn(post, user);
            break;
          case 'instagram':
            publishResult = await this.publishToInstagram(post, user);
            break;
          default:
            throw new Error(`Unsupported platform: ${platformInfo.name}`);
        }

        // Update platform status in post
        const platformIndex = post.platforms.findIndex(p => p.name === platformInfo.name);
        if (platformIndex !== -1) {
          post.platforms[platformIndex].status = 'published';
          post.platforms[platformIndex].publishedAt = new Date();
          post.platforms[platformIndex].postId = publishResult.id;
        }

        results[platformInfo.name] = {
          success: true,
          postId: publishResult.id,
          url: publishResult.url
        };
      } catch (error) {
        console.error(`Error publishing to ${platformInfo.name}:`, error);
        
        // Update platform status with error
        const platformIndex = post.platforms.findIndex(p => p.name === platformInfo.name);
        if (platformIndex !== -1) {
          post.platforms[platformIndex].status = 'failed';
          post.platforms[platformIndex].error = error.message;
        }

        results[platformInfo.name] = {
          success: false,
          error: error.message
        };
      }
    }

    // Update post status
    const allPublished = post.platforms.every(p => p.status === 'published');
    const allFailed = post.platforms.every(p => p.status === 'failed');
    
    if (allPublished) {
      post.status = 'published';
    } else if (allFailed) {
      post.status = 'failed';
    } else {
      post.status = 'published'; // Partial success
    }

    await post.save();

    return results;
  }

  // Publish to Twitter
  async publishToTwitter(post, user) {
    try {
      if (!user.socialAccounts.twitter.connected) {
        throw new Error('Twitter account not connected');
      }

      const { accessToken } = user.socialAccounts.twitter;
      
      // Prepare tweet data
      const tweetData = {
        text: this.formatContentForPlatform(post.content, 'twitter')
      };

      // Add media if present
      if (post.media && post.media.length > 0) {
        // For now, we'll include media URLs in the text
        // In a real implementation, you'd upload media to Twitter first
        const mediaUrls = post.media.map(m => m.url).join(' ');
        tweetData.text += `\n\n${mediaUrls}`;
      }

      // Create tweet
      const response = await axios.post('https://api.twitter.com/2/tweets', tweetData, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      return {
        id: response.data.data.id,
        url: `https://twitter.com/${user.socialAccounts.twitter.username}/status/${response.data.data.id}`
      };
    } catch (error) {
      console.error('Twitter publishing error:', error);
      throw new Error(`Failed to publish to Twitter: ${error.response?.data?.detail || error.message}`);
    }
  }

  // Publish to LinkedIn
  async publishToLinkedIn(post, user) {
    try {
      if (!user.socialAccounts.linkedin.connected) {
        throw new Error('LinkedIn account not connected');
      }

      const { accessToken, userId } = user.socialAccounts.linkedin;
      
      const postData = {
        author: `urn:li:person:${userId}`,
        lifecycleState: 'PUBLISHED',
        specificContent: {
          'com.linkedin.ugc.ShareContent': {
            shareCommentary: {
              text: this.formatContentForPlatform(post.content, 'linkedin')
            },
            shareMediaCategory: 'NONE'
          }
        },
        visibility: {
          'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC'
        }
      };

      const response = await axios.post('https://api.linkedin.com/v2/ugcPosts', postData, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      return {
        id: response.data.id,
        url: `https://www.linkedin.com/feed/update/${response.data.id}/`
      };
    } catch (error) {
      console.error('LinkedIn publishing error:', error);
      throw new Error(`Failed to publish to LinkedIn: ${error.response?.data?.message || error.message}`);
    }
  }

  // Publish to Instagram
  async publishToInstagram(post, user) {
    try {
      if (!user.socialAccounts.instagram.connected) {
        throw new Error('Instagram account not connected');
      }

      // Note: Instagram Basic Display API doesn't support posting
      // You would need Instagram Graph API and a Business account
      // For now, we'll simulate the response
      
      throw new Error('Instagram posting requires Instagram Graph API and Business account setup');
      
      // Simulated response for development
      return {
        id: `instagram_${Date.now()}`,
        url: `https://instagram.com/p/simulated_post_id/`
      };
    } catch (error) {
      console.error('Instagram publishing error:', error);
      throw new Error(`Failed to publish to Instagram: ${error.message}`);
    }
  }

  // Format content for specific platform
  formatContentForPlatform(content, platform) {
    let text = content.text;
    
    // Add hashtags
    if (content.hashtags && content.hashtags.length > 0) {
      const hashtags = content.hashtags.map(tag => `#${tag}`);
      
      switch (platform) {
        case 'twitter':
          // Twitter: Add 1-2 hashtags at the end
          text += '\n\n' + hashtags.slice(0, 2).join(' ');
          break;
        case 'linkedin':
          // LinkedIn: Add hashtags at the end
          text += '\n\n' + hashtags.join(' ');
          break;
        case 'instagram':
          // Instagram: Add all hashtags
          text += '\n\n' + hashtags.join(' ');
          break;
      }
    }

    // Handle mentions
    if (content.mentions && content.mentions.length > 0) {
      content.mentions.forEach(mention => {
        const mentionFormat = platform === 'linkedin' ? `@${mention}` : `@${mention}`;
        text = text.replace(new RegExp(`@${mention}`, 'gi'), mentionFormat);
      });
    }

    // Trim to platform limits
    switch (platform) {
      case 'twitter':
        return text.length > 280 ? text.substring(0, 277) + '...' : text;
      case 'linkedin':
        return text.length > 3000 ? text.substring(0, 2997) + '...' : text;
      case 'instagram':
        return text.length > 2200 ? text.substring(0, 2197) + '...' : text;
      default:
        return text;
    }
  }

  // Get post engagement (would be called periodically to update stats)
  async updatePostEngagement(post) {
    // This would fetch engagement metrics from each platform
    // Implementation depends on platform APIs
    try {
      for (const platformInfo of post.platforms) {
        if (platformInfo.status === 'published' && platformInfo.postId) {
          // Fetch engagement data from platform APIs
          // Update platformInfo.engagement
        }
      }
      
      await post.save();
    } catch (error) {
      console.error('Error updating engagement:', error);
    }
  }
}

module.exports = new PostService();

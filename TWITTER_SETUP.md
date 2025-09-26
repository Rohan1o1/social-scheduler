# Twitter API Integration Setup Guide

## 🐦 How to Set Up Real Twitter Integration

### Step 1: Create a Twitter Developer Account

1. Go to [Twitter Developer Portal](https://developer.twitter.com/en/portal/dashboard)
2. Sign in with your Twitter account
3. Apply for a developer account (if you don't have one)
4. Create a new App/Project

### Step 2: Configure Your Twitter App

1. **App Details:**
   - App name: `Social Media Manager` (or your preferred name)
   - App description: `MERN Stack Social Media Management Platform`
   - Website URL: `http://localhost:3000`

2. **Authentication Settings:**
   - Enable OAuth 2.0
   - Callback URL: `http://localhost:5000/api/social-accounts/twitter/callback`
   - Website URL: `http://localhost:3000`

3. **Permissions:**
   - Select "Read and Write" permissions
   - This allows posting tweets and reading user data

### Step 3: Get Your API Credentials

1. Navigate to your app's "Keys and tokens" tab
2. Copy the following credentials:
   - **Client ID** (OAuth 2.0)
   - **Client Secret** (OAuth 2.0)

### Step 4: Update Environment Variables

1. Open `backend/.env` file
2. Replace the placeholder values with your actual credentials:

```env
# Twitter API v2 Configuration
TWITTER_CLIENT_ID=your_actual_client_id_here
TWITTER_CLIENT_SECRET=your_actual_client_secret_here
TWITTER_REDIRECT_URI=http://localhost:5000/api/social-accounts/twitter/callback
```

### Step 5: Restart the Application

1. Stop the backend server (Ctrl+C)
2. Restart it: `node server.js`
3. The Twitter integration will now work with real API calls

## 🔧 Features Available After Setup

### ✅ Real Twitter Integration
- **OAuth Authentication:** Connect your actual Twitter account
- **Real Tweet Posting:** Post tweets directly to your Twitter account
- **Profile Data:** Fetch real follower counts, profile info
- **Tweet History:** View your recent tweets
- **Token Management:** Automatic token refresh

### 🚀 How to Use

1. **Connect Twitter Account:**
   - Go to "Social Accounts" page
   - Click "Connect Account" → Select Twitter
   - Authorize the app on Twitter
   - You'll be redirected back with success message

2. **Create and Post Content:**
   - Go to "Content Management"
   - Create a new post
   - Select "Twitter" as platform
   - Click "Publish Now"
   - Your tweet will be posted to your real Twitter account!

3. **View Analytics:**
   - Check real follower counts
   - View engagement metrics
   - Monitor account status

## 🔒 Security Notes

- **Environment Variables:** Never commit your API credentials to version control
- **Token Storage:** Access tokens are encrypted in the database
- **Permissions:** The app only requests necessary permissions (read/write)
- **Token Refresh:** Automatic token refresh prevents authentication expiry

## 📝 API Endpoints

### New Twitter Routes:
- `GET /api/social-accounts/twitter/auth` - Start OAuth flow
- `GET /api/social-accounts/twitter/callback` - Handle OAuth callback
- `POST /api/social-accounts/twitter/post` - Post real tweet
- `GET /api/social-accounts/twitter/:id/tweets` - Get user's tweets
- `POST /api/social-accounts/twitter/:id/refresh` - Refresh account data

## 🐛 Troubleshooting

### Common Issues:

1. **"Twitter credentials not configured"**
   - Make sure you've added the correct CLIENT_ID and CLIENT_SECRET to .env
   - Restart the backend server after adding credentials

2. **"Callback URL mismatch"**
   - Verify the callback URL in Twitter Developer Portal matches exactly:
     `http://localhost:5000/api/social-accounts/twitter/callback`

3. **"Permission denied"**
   - Check that your Twitter app has "Read and Write" permissions
   - Make sure you've approved the necessary scopes

4. **"Token expired"**
   - The app automatically refreshes tokens
   - If it fails, reconnect your Twitter account

## 🎯 Next Steps

After setting up Twitter integration, you can:

1. **Add More Platforms:** Extend the same pattern for LinkedIn, Instagram
2. **Scheduled Posting:** Implement cron jobs for scheduled tweets
3. **Advanced Analytics:** Integrate Twitter Analytics API
4. **Media Support:** Add image/video uploading to tweets
5. **Thread Support:** Enable Twitter thread posting

## 📚 Documentation References

- [Twitter API v2 Documentation](https://developer.twitter.com/en/docs/twitter-api)
- [OAuth 2.0 Flow](https://developer.twitter.com/en/docs/authentication/oauth-2-0)
- [twitter-api-v2 NPM Package](https://www.npmjs.com/package/twitter-api-v2)

---

**Ready to tweet with your MERN app! 🚀**

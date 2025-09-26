require('dotenv').config();

console.log('=== Twitter App Configuration Check ===');
console.log('CLIENT_ID:', process.env.TWITTER_CLIENT_ID);
console.log('CLIENT_SECRET:', process.env.TWITTER_CLIENT_SECRET ? 'SET' : 'NOT SET');
console.log('REDIRECT_URI:', process.env.TWITTER_REDIRECT_URI);

// Check if we can create a basic Twitter client
try {
  const { TwitterApi } = require('twitter-api-v2');
  
  const client = new TwitterApi({
    clientId: process.env.TWITTER_CLIENT_ID,
    clientSecret: process.env.TWITTER_CLIENT_SECRET,
  });
  
  console.log('✅ Twitter client created successfully');
  
  // Test basic app-only authentication
  const appOnlyClient = new TwitterApi(process.env.TWITTER_CONSUMER_KEY, {
    appKey: process.env.TWITTER_CONSUMER_KEY,
    appSecret: process.env.TWITTER_CONSUMER_SECRET,
  });
  
  console.log('✅ App-only client created successfully');
  
} catch (error) {
  console.error('❌ Twitter client creation failed:', error.message);
}

console.log('\n=== OAuth URL Test ===');
const crypto = require('crypto');
const state = crypto.randomBytes(32).toString('hex');
const codeChallenge = crypto.randomBytes(32).toString('base64url');

const params = new URLSearchParams({
  response_type: 'code',
  client_id: process.env.TWITTER_CLIENT_ID,
  redirect_uri: 'http://localhost:5000/api/social-accounts/twitter/callback',
  scope: 'tweet.read tweet.write users.read offline.access',
  state: state,
  code_challenge: codeChallenge,
  code_challenge_method: 'S256'
});

const authUrl = `https://twitter.com/i/oauth2/authorize?${params.toString()}`;
console.log('OAuth URL:', authUrl);
console.log('State:', state);
console.log('Code Challenge:', codeChallenge);

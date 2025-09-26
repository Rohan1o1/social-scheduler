require('dotenv').config();
const twitterService = require('./services/twitterService');

console.log('=== Testing Twitter API Credentials ===');
console.log('TWITTER_CONSUMER_KEY:', process.env.TWITTER_CONSUMER_KEY ? 'SET' : 'NOT SET');
console.log('TWITTER_CONSUMER_SECRET:', process.env.TWITTER_CONSUMER_SECRET ? 'SET' : 'NOT SET');
console.log('TWITTER_ACCESS_TOKEN:', process.env.TWITTER_ACCESS_TOKEN ? 'SET' : 'NOT SET');
console.log('TWITTER_ACCESS_TOKEN_SECRET:', process.env.TWITTER_ACCESS_TOKEN_SECRET ? 'SET' : 'NOT SET');

// Test Twitter OAuth URL generation
async function testTwitterOAuth() {
  try {
    console.log('\n=== Testing Twitter OAuth URL Generation ===');
    const authUrl = await twitterService.generateAuthUrl();
    console.log('✅ Twitter OAuth URL generated successfully');
    console.log('Auth URL:', authUrl);
  } catch (error) {
    console.error('❌ Twitter OAuth URL generation failed:', error.message);
  }
}

// Test direct tweet posting (using your credentials)
async function testDirectTweet() {
  try {
    console.log('\n=== Testing Direct Tweet Posting ===');
    const result = await twitterService.postTweet(
      process.env.TWITTER_ACCESS_TOKEN,
      process.env.TWITTER_ACCESS_TOKEN_SECRET,
      'Test tweet from Humanity Social Media Platform! 🚀 #testing #socialmedia'
    );
    console.log('✅ Tweet posted successfully:', result);
  } catch (error) {
    console.error('❌ Tweet posting failed:', error.message);
    console.error('Error details:', error);
  }
}

// Run tests
testTwitterOAuth();
setTimeout(() => {
  console.log('\n--- Waiting 2 seconds before testing direct tweet ---');
  testDirectTweet();
}, 2000);

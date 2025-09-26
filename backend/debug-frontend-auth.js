const axios = require('axios');
const jwt = require('jsonwebtoken');
require('dotenv').config();

async function debugFrontendAuth() {
  console.log('🔍 Debugging Frontend Authentication Issue');
  console.log('===============================================');
  
  try {
    // Test with the correct user ID that has the Twitter connection
    const correctUserId = '68d3320f88e856947973724d';
    const token = jwt.sign({ userId: correctUserId }, process.env.JWT_SECRET);
    
    console.log('✅ Testing with correct user ID:', correctUserId);
    console.log('🔑 JWT Token (first 50 chars):', token.substring(0, 50) + '...');
    
    // Test API call
    const response = await axios.get('http://localhost:5000/api/social/accounts', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ API Response Status:', response.status);
    console.log('📱 Accounts Found:', response.data.accounts.length);
    
    if (response.data.accounts.length > 0) {
      const account = response.data.accounts[0];
      console.log('🐦 Twitter Account Details:');
      console.log('   Username:', account.username);
      console.log('   Display Name:', account.displayName);
      console.log('   Followers:', account.followers);
      console.log('   Following:', account.following);
      console.log('   Posts:', account.posts);
      console.log('   Connected At:', account.connectedAt);
      
      console.log('\n📋 FRONTEND SETUP INSTRUCTIONS:');
      console.log('1. Open http://localhost:3000 in your browser');
      console.log('2. Press F12 to open DevTools');
      console.log('3. Go to Application > Local Storage > http://localhost:3000');
      console.log('4. Set these values:');
      console.log(`   token = ${token}`);
      console.log(`   user = {"id":"${correctUserId}","username":"demo","email":"demo@example.com","firstName":"Demo","lastName":"User"}`);
      console.log('5. Refresh the page (F5)');
      console.log('6. Navigate to Social Accounts page');
      console.log('7. You should see your Twitter connection!');
      
    } else {
      console.log('❌ No accounts found - this shouldn\'t happen!');
    }
    
  } catch (error) {
    console.error('❌ Error testing API:', error.message);
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Response:', error.response.data);
    }
  }
}

debugFrontendAuth();

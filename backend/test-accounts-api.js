const axios = require('axios');
const jwt = require('jsonwebtoken');
require('dotenv').config();

async function testAccountsAPI() {
  try {
    console.log('🔍 Testing Accounts API...');
    
    // Create a JWT token for the demo user (note: middleware expects 'userId', not '_id')
    const token = jwt.sign({ userId: '68d3320f88e856947973724d' }, process.env.JWT_SECRET);
    console.log('✅ JWT Token created');
    
    // Make API call
    const response = await axios.get('http://localhost:5000/api/social/accounts', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ API Response Status:', response.status);
    console.log('📱 Accounts Found:', response.data.length);
    console.log('📄 Response Data:');
    console.log(JSON.stringify(response.data, null, 2));
    
  } catch (error) {
    console.error('❌ API Test Failed:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Error:', error.message);
    }
  }
}

testAccountsAPI();

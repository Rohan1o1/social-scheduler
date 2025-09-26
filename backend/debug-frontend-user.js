const jwt = require('jsonwebtoken');
require('dotenv').config();

// This script helps debug the frontend authentication by decoding various tokens
console.log('🔍 Frontend User Authentication Debugger');
console.log('==========================================');

// Simulate different user tokens to test
const testUsers = [
  { id: '68d3320f88e856947973724d', email: 'demo@example.com' },
  { id: '68d1f87b4eccb6b20e8299e5', email: 'rohan108@gmail.com' },
  { id: '68d2cf670ceea6c7df50f99a', email: 'rohan109@gmail.com' }
];

console.log('\n📱 Available Test Users:');
testUsers.forEach(user => {
  console.log(`  - ${user.email} (ID: ${user.id})`);
});

console.log('\n🔑 Testing JWT Tokens:');
testUsers.forEach(user => {
  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET);
  console.log(`\n${user.email}:`);
  console.log(`  Token: ${token.substring(0, 50)}...`);
  console.log(`  Use this to login as ${user.email} in frontend`);
});

console.log('\n💡 How to test:');
console.log('1. Copy a token from above');
console.log('2. Open browser DevTools (F12)'); 
console.log('3. Go to Application > Local Storage > http://localhost:3000');
console.log('4. Set token = "Bearer <copied_token>"');
console.log('5. Refresh the page');

const demoToken = jwt.sign({ userId: '68d3320f88e856947973724d' }, process.env.JWT_SECRET);
console.log('\n🎯 Quick Demo User Token (copy this):');
console.log(demoToken);

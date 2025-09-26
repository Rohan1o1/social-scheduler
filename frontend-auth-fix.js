// Quick Frontend Authentication Fix
// Copy and paste this in your browser console (F12)

console.log('🔧 TWITTER CONNECTION FIX');
console.log('========================');

// Clear any existing authentication
localStorage.removeItem('token');
localStorage.removeItem('user');

// Set the correct authentication for the user with Twitter connection
const correctToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2OGQzMzIwZjg4ZTg1Njk0Nzk3MzcyNGQiLCJpYXQiOjE3NTg3NzcyNTV9.5BZbDxf5ysLQBcTfpYWQ4xkJGVMIEm4xOiCjY8T7Bnk';
const correctUser = '{"id":"68d3320f88e856947973724d","username":"demo","email":"demo@example.com","firstName":"Demo","lastName":"User"}';

localStorage.setItem('token', correctToken);
localStorage.setItem('user', correctUser);

console.log('✅ Authentication set for user: demo@example.com');
console.log('✅ User ID: 68d3320f88e856947973724d');
console.log('🔄 Now refresh the page (F5) and go to Social Accounts');
console.log('🐦 You should see: KIDS UNIVERSE (@KIDSUNIVER65720)');

// Auto-refresh the page
setTimeout(() => {
    console.log('🔄 Refreshing page...');
    window.location.reload();
}, 2000);

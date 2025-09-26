const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const User = require('./models/User');
const SocialAccount = require('./models/SocialAccount');

async function checkUsersAndAccounts() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find all users
    const users = await User.find({});
    console.log('📊 Total users found:', users.length);

    users.forEach((user, index) => {
      console.log(`\n--- User ${index + 1} ---`);
      console.log('ID:', user._id.toString());
      console.log('Email:', user.email);
      console.log('Username:', user.username);
      console.log('Name:', `${user.firstName} ${user.lastName}`);
    });

    // Find all social accounts
    const accounts = await SocialAccount.find({});
    console.log('\n📱 Total social accounts found:', accounts.length);

    accounts.forEach((account, index) => {
      console.log(`\n--- Account ${index + 1} ---`);
      console.log('ID:', account._id.toString());
      console.log('User ID:', account.userId.toString());
      console.log('Platform:', account.platform);
      console.log('Username:', account.username);
      console.log('Display Name:', account.displayName);
      console.log('Is Active:', account.isActive);
      console.log('Is Connected:', account.isConnected);
      console.log('Connected At:', account.connectedAt);
    });

    // Check for user/account ID matches
    console.log('\n🔍 Checking for user/account matches...');
    for (const user of users) {
      const userAccounts = accounts.filter(acc => acc.userId.toString() === user._id.toString());
      console.log(`User ${user.email} (${user._id.toString()}) has ${userAccounts.length} accounts`);
    }

    // Close connection
    await mongoose.connection.close();
    console.log('\n✅ Database connection closed');

  } catch (error) {
    console.error('❌ Error checking database:', error);
    process.exit(1);
  }
}

checkUsersAndAccounts();

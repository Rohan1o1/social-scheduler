const mongoose = require('mongoose');
require('dotenv').config();

// Import the SocialAccount model
const SocialAccount = require('./models/SocialAccount');

async function checkDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    // Find all social accounts
    const accounts = await SocialAccount.find({});
    console.log('Total accounts found:', accounts.length);

    accounts.forEach((account, index) => {
      console.log(`\n--- Account ${index + 1} ---`);
      console.log('ID:', account._id);
      console.log('User ID:', account.userId);
      console.log('Platform:', account.platform);
      console.log('Username:', account.username);
      console.log('Display Name:', account.displayName);
      console.log('Is Connected:', account.isConnected);
      console.log('Is Active:', account.isActive);
      console.log('Connected At:', account.connectedAt);
      console.log('Platform User ID:', account.platformUserId);
    });

    // Close the connection
    await mongoose.connection.close();
    console.log('\nDatabase connection closed');

  } catch (error) {
    console.error('Error checking database:', error);
    process.exit(1);
  }
}

checkDatabase();

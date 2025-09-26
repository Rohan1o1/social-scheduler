const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const User = require('./models/User');
const SocialAccount = require('./models/SocialAccount');

async function fixTwitterAccount() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find the demo user
    const demoUser = await User.findOne({ email: 'demo@example.com' });
    if (!demoUser) {
      console.log('❌ Demo user not found');
      return;
    }

    console.log('📋 Demo user found with ID:', demoUser._id.toString());

    // Find the Twitter account with the wrong user ID
    const twitterAccount = await SocialAccount.findOne({ 
      platform: 'twitter', 
      username: 'KIDSUNIVER65720' 
    });

    if (!twitterAccount) {
      console.log('❌ Twitter account not found');
      return;
    }

    console.log('📱 Twitter account found:');
    console.log('  Current User ID:', twitterAccount.userId.toString());
    console.log('  Username:', twitterAccount.username);
    console.log('  Display Name:', twitterAccount.displayName);
    console.log('  Is Active:', twitterAccount.isActive);

    // Update the Twitter account to use the demo user's ID
    twitterAccount.userId = demoUser._id;
    await twitterAccount.save();

    console.log('✅ Successfully updated Twitter account user ID to:', demoUser._id.toString());

    // Verify the update
    const updatedAccount = await SocialAccount.findById(twitterAccount._id);
    console.log('✅ Verification - Updated account user ID:', updatedAccount.userId.toString());

    // Close connection
    await mongoose.connection.close();
    console.log('✅ Database connection closed');

  } catch (error) {
    console.error('❌ Error fixing Twitter account:', error);
    process.exit(1);
  }
}

fixTwitterAccount();

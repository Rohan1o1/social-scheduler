const mongoose = require('mongoose');
require('dotenv').config();

const SocialAccount = require('./models/SocialAccount');

async function fixTwitterAccount() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find the Twitter account
    const twitterAccount = await SocialAccount.findOne({
      platform: 'twitter',
      username: 'KIDSUNIVER65720',
      userId: '68d5bc5209122536cbf75116'
    });

    if (!twitterAccount) {
      console.log('❌ Twitter account not found');
      return;
    }

    console.log('📱 Found Twitter account:', {
      id: twitterAccount._id.toString(),
      platform: twitterAccount.platform,
      username: twitterAccount.username,
      isActive: twitterAccount.isActive,
      isConnected: twitterAccount.isConnected,
      connectionStatus: twitterAccount.connectionStatus
    });

    // Update the required fields
    twitterAccount.isConnected = true;
    twitterAccount.connectionStatus = 'connected';
    
    await twitterAccount.save();

    console.log('✅ Updated Twitter account successfully');

    // Verify the update
    const updatedAccount = await SocialAccount.findById(twitterAccount._id);
    console.log('✅ Verification:', {
      isActive: updatedAccount.isActive,
      isConnected: updatedAccount.isConnected,
      connectionStatus: updatedAccount.connectionStatus
    });

    await mongoose.connection.close();
    console.log('✅ Database connection closed');

  } catch (error) {
    console.error('❌ Error fixing Twitter account:', error);
    process.exit(1);
  }
}

fixTwitterAccount();

const mongoose = require('mongoose');
const SocialAccount = require('./models/SocialAccount');
require('dotenv').config();

async function cleanupAccounts() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');
        
        // Find the real Twitter account (the one with actual data)
        const realAccount = await SocialAccount.findOne({ 
            platform: 'twitter',
            username: 'KIDSUNIVER65720',
            displayName: 'KIDS UNIVERSE'
        });
        
        if (realAccount) {
            console.log('Found real Twitter account:', realAccount.username);
            console.log('Real account ID:', realAccount._id);
        } else {
            console.log('Real Twitter account not found!');
            return;
        }
        
        // Delete all other social accounts except the real one
        const deleteResult = await SocialAccount.deleteMany({
            _id: { $ne: realAccount._id }
        });
        
        console.log(`Deleted ${deleteResult.deletedCount} dummy accounts`);
        
        // Verify only the real account remains
        const remainingAccounts = await SocialAccount.find({});
        console.log(`\nRemaining accounts: ${remainingAccounts.length}`);
        remainingAccounts.forEach(account => {
            console.log(`- ${account.platform}: ${account.username || 'No username'} (${account.displayName || 'No display name'})`);
        });
        
        await mongoose.disconnect();
        console.log('\nDisconnected from MongoDB');
        console.log('Cleanup complete!');
    } catch (error) {
        console.error('Error:', error);
    }
}

cleanupAccounts();

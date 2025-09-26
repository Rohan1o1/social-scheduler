const mongoose = require('mongoose');
const SocialAccount = require('./models/SocialAccount');
require('dotenv').config();

async function checkDB() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');
        
        const accounts = await SocialAccount.find({});
        console.log(`Found ${accounts.length} social accounts:`);
        
        accounts.forEach((account, index) => {
            console.log(`\nAccount ${index + 1} RAW:`, JSON.stringify(account, null, 2));
        });
        
        await mongoose.disconnect();
        console.log('\nDisconnected from MongoDB');
    } catch (error) {
        console.error('Error:', error);
    }
}

checkDB();

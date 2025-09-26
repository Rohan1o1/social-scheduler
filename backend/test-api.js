const express = require('express');
const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const User = require('./models/User');
const SocialAccount = require('./models/SocialAccount');

async function testAPI() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');
        
        // Get all users 
        const users = await User.find({}).select('_id name email');
        console.log('All users in database:');
        users.forEach(user => {
            console.log(`- ${user._id}: ${user.name} (${user.email})`);
        });
        
        // Get all social accounts
        const allSocialAccounts = await SocialAccount.find({}).select('userId platform username displayName');
        console.log('\nAll social accounts:');
        allSocialAccounts.forEach(account => {
            console.log(`- Platform: ${account.platform}, User: ${account.userId}, Username: ${account.username}`);
        });
        
        // Check the specific Twitter account
        const twitterAccount = await SocialAccount.findOne({ 
            platform: 'twitter',
            username: 'KIDSUNIVER65720' 
        });
        
        if (twitterAccount) {
            console.log('\nTwitter account details:');
            console.log('User ID:', twitterAccount.userId);
            console.log('Username:', twitterAccount.username);
            console.log('Display Name:', twitterAccount.displayName);
            
            // Try to find the API response for this specific user
            const socialAccounts = await SocialAccount.find({ 
                userId: twitterAccount.userId,
                isActive: true 
            }).select('platform username displayName platformUserId accountData connectionStatus permissions createdAt');
            
            console.log('\nAccounts for this user:', socialAccounts.length);
            socialAccounts.forEach(account => {
                console.log(`- ${account.platform}: ${account.username} (${account.displayName})`);
            });
        }
        
        await mongoose.disconnect();
        console.log('\nDisconnected from MongoDB');
    } catch (error) {
        console.error('Error:', error);
    }
}

testAPI();

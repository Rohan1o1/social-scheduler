const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
require('dotenv').config();

async function createOrUpdateDemoUser() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Check if demo user exists
    let demoUser = await User.findOne({ email: 'demo@example.com' });
    
    if (demoUser) {
      console.log('✅ Demo user already exists with ID:', demoUser._id.toString());
    } else {
      // Create demo user
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('demo123', salt);

      demoUser = new User({
        _id: new mongoose.Types.ObjectId('68d3320f88e856947973724d'),
        username: 'demo',
        email: 'demo@example.com',
        password: hashedPassword,
        firstName: 'Demo',
        lastName: 'User'
      });

      await demoUser.save();
      console.log('✅ Demo user created with ID:', demoUser._id.toString());
    }

    console.log('\n🔑 Login Credentials:');
    console.log('Email: demo@example.com');
    console.log('Password: demo123');
    console.log('User ID:', demoUser._id.toString());

    mongoose.disconnect();
  } catch (error) {
    console.error('❌ Error:', error.message);
    mongoose.disconnect();
  }
}

createOrUpdateDemoUser();

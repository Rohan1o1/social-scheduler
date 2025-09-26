const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// Register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, firstName, lastName } = req.body;

    // Validation
    if (!username || !email || !password || !firstName || !lastName) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { username }]
    });

    if (existingUser) {
      return res.status(400).json({ 
        message: existingUser.email === email ? 'Email already registered' : 'Username already taken'
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = new User({
      username,
      email,
      password: hashedPassword,
      firstName,
      lastName
    });

    await user.save();

    // Generate JWT token
    console.log('JWT_SECRET in register:', process.env.JWT_SECRET);
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET || 'fallback-secret-key',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        avatar: user.avatar
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Generate JWT token
    console.log('JWT_SECRET in login:', process.env.JWT_SECRET);
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET || 'fallback-secret-key',
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        avatar: user.avatar,
        businessInfo: user.businessInfo,
        socialAccounts: {
          twitter: { connected: user.socialAccounts.twitter.connected },
          linkedin: { connected: user.socialAccounts.linkedin.connected },
          instagram: { connected: user.socialAccounts.instagram.connected }
        }
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
});

// Get current user
// Debug endpoint to test database connection
router.get('/debug-accounts', auth, async (req, res) => {
  try {
    const SocialAccount = require('../models/SocialAccount');
    
    console.log('🔍 DEBUG: User ID from auth:', req.user._id.toString());
    console.log('🔍 DEBUG: User email:', req.user.email);
    
    // Get all accounts for this user
    const allAccounts = await SocialAccount.find({ userId: req.user._id });
    console.log('🔍 DEBUG: All accounts found:', allAccounts.length);
    
    allAccounts.forEach(account => {
      console.log(`   - ${account.platform}: ${account.username}, active: ${account.isActive}, status: ${account.connectionStatus}`);
    });
    
    // Get active connected accounts
    const activeAccounts = await SocialAccount.find({ 
      userId: req.user._id,
      isActive: true,
      connectionStatus: 'connected'
    });
    console.log('🔍 DEBUG: Active connected accounts:', activeAccounts.length);
    
    res.json({
      userId: req.user._id.toString(),
      userEmail: req.user.email,
      allAccountsCount: allAccounts.length,
      activeAccountsCount: activeAccounts.length,
      allAccounts: allAccounts.map(acc => ({
        platform: acc.platform,
        username: acc.username,
        isActive: acc.isActive,
        connectionStatus: acc.connectionStatus
      })),
      activeAccounts: activeAccounts.map(acc => ({
        platform: acc.platform,
        username: acc.username,
        isActive: acc.isActive,
        connectionStatus: acc.connectionStatus
      }))
    });
  } catch (error) {
    console.error('❌ Debug endpoint error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/me', auth, async (req, res) => {
  try {
    // Import SocialAccount model at the top if not already imported
    const SocialAccount = require('../models/SocialAccount');
    
    // Get actual social account connections from database
    const socialAccounts = await SocialAccount.find({ 
      userId: req.user._id,
      isActive: true,
      connectionStatus: 'connected'
    });
    
    // Build dynamic social accounts status
    const socialAccountsStatus = {
      twitter: { connected: false },
      linkedin: { connected: false },
      instagram: { connected: false }
    };
    
    // Update status based on actual database records
    socialAccounts.forEach(account => {
      if (account.platform && socialAccountsStatus[account.platform]) {
        socialAccountsStatus[account.platform].connected = true;
      }
    });
    
    console.log('🔍 Auth/me - Found social accounts:', socialAccounts.length);
    socialAccounts.forEach(account => {
      console.log(`   ${account.platform}: ${account.username} (status: ${account.connectionStatus}, active: ${account.isActive})`);
    });
    
    res.json({
      user: {
        id: req.user._id,
        username: req.user.username,
        email: req.user.email,
        firstName: req.user.firstName,
        lastName: req.user.lastName,
        avatar: req.user.avatar,
        businessInfo: req.user.businessInfo,
        socialAccounts: socialAccountsStatus,
        subscription: req.user.subscription,
        preferences: req.user.preferences
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update password
router.put('/change-password', auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, req.user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password
    await User.findByIdAndUpdate(req.user._id, { password: hashedPassword });

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

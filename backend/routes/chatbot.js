const express = require('express');
const { v4: uuidv4 } = require('uuid');
const ChatSession = require('../models/ChatSession');
const User = require('../models/User');
const auth = require('../middleware/auth');
const ChatbotService = require('../services/chatbotService');

const router = express.Router();

// Start new chat session
router.post('/start-session', auth, async (req, res) => {
  try {
    const sessionId = uuidv4();
    
    const chatSession = new ChatSession({
      userId: req.user._id,
      sessionId,
      messages: [{
        role: 'system',
        content: 'Chat session started. Ready to help with content creation.',
        timestamp: new Date()
      }],
      context: {
        businessInfo: {
          extracted: false,
          data: {}
        },
        contentPreferences: {},
        recentTopics: [],
        generatedContent: []
      }
    });

    await chatSession.save();

    // Send welcome message
    const welcomeMessage = await ChatbotService.generateWelcomeMessage(req.user);
    
    chatSession.messages.push({
      role: 'assistant',
      content: welcomeMessage,
      timestamp: new Date()
    });

    await chatSession.save();

    res.json({
      sessionId,
      message: welcomeMessage,
      context: chatSession.context
    });
  } catch (error) {
    console.error('Start session error:', error);
    res.status(500).json({ message: 'Error starting chat session' });
  }
});

// Send message to chatbot
router.post('/message', auth, async (req, res) => {
  try {
    const { sessionId, message } = req.body;

    if (!sessionId || !message) {
      return res.status(400).json({ message: 'Session ID and message are required' });
    }

    // Find chat session
    const chatSession = await ChatSession.findOne({
      sessionId,
      userId: req.user._id,
      status: 'active'
    });

    if (!chatSession) {
      return res.status(404).json({ message: 'Chat session not found' });
    }

    // Add user message
    chatSession.messages.push({
      role: 'user',
      content: message,
      timestamp: new Date()
    });

    // Generate AI response
    const response = await ChatbotService.generateResponse(message, chatSession, req.user);

    // Add assistant message
    chatSession.messages.push({
      role: 'assistant',
      content: response.content,
      timestamp: new Date(),
      metadata: response.metadata
    });

    // Update context if needed
    if (response.contextUpdate) {
      chatSession.context = { ...chatSession.context, ...response.contextUpdate };
    }

    await chatSession.save();

    res.json({
      message: response.content,
      metadata: response.metadata,
      context: chatSession.context,
      suggestions: response.suggestions || []
    });
  } catch (error) {
    console.error('Message error:', error);
    res.status(500).json({ message: 'Error processing message' });
  }
});

// Generate content based on prompt
router.post('/generate-content', auth, async (req, res) => {
  try {
    const { sessionId, prompt, contentType, platforms } = req.body;

    if (!sessionId || !prompt) {
      return res.status(400).json({ message: 'Session ID and prompt are required' });
    }

    // Find chat session
    const chatSession = await ChatSession.findOne({
      sessionId,
      userId: req.user._id
    });

    if (!chatSession) {
      return res.status(404).json({ message: 'Chat session not found' });
    }

    // Generate content
    const generatedContent = await ChatbotService.generateContent({
      prompt,
      contentType: contentType || 'text',
      platforms: platforms || ['twitter', 'linkedin'],
      businessInfo: chatSession.context.businessInfo.data,
      contentPreferences: chatSession.context.contentPreferences,
      user: req.user
    });

    // Store generated content in session
    chatSession.context.generatedContent.push({
      content: generatedContent.content,
      contentType: generatedContent.type,
      timestamp: new Date(),
      used: false
    });

    // Add to recent topics
    if (chatSession.context.recentTopics.length >= 10) {
      chatSession.context.recentTopics.shift();
    }
    chatSession.context.recentTopics.push(prompt);

    await chatSession.save();

    res.json({
      content: generatedContent,
      sessionContext: chatSession.context
    });
  } catch (error) {
    console.error('Generate content error:', error);
    res.status(500).json({ message: 'Error generating content' });
  }
});

// Get chat history
router.get('/history/:sessionId', auth, async (req, res) => {
  try {
    const { sessionId } = req.params;
    
    const chatSession = await ChatSession.findOne({
      sessionId,
      userId: req.user._id
    }).select('messages context status lastActivity');

    if (!chatSession) {
      return res.status(404).json({ message: 'Chat session not found' });
    }

    res.json({
      messages: chatSession.messages,
      context: chatSession.context,
      status: chatSession.status,
      lastActivity: chatSession.lastActivity
    });
  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({ message: 'Error retrieving chat history' });
  }
});

// Get all chat sessions for user
router.get('/sessions', auth, async (req, res) => {
  try {
    const sessions = await ChatSession.find({ userId: req.user._id })
      .select('sessionId status lastActivity createdAt')
      .sort({ lastActivity: -1 })
      .limit(20);

    res.json({ sessions });
  } catch (error) {
    console.error('Get sessions error:', error);
    res.status(500).json({ message: 'Error retrieving sessions' });
  }
});

// Update business info from chat
router.post('/update-business-info', auth, async (req, res) => {
  try {
    const { sessionId, businessInfo } = req.body;

    if (!sessionId || !businessInfo) {
      return res.status(400).json({ message: 'Session ID and business info are required' });
    }

    // Update user's business info
    await User.findByIdAndUpdate(req.user._id, { businessInfo });

    // Update chat session context
    await ChatSession.findOneAndUpdate(
      { sessionId, userId: req.user._id },
      {
        'context.businessInfo': {
          extracted: true,
          data: businessInfo
        }
      }
    );

    res.json({ message: 'Business information updated successfully' });
  } catch (error) {
    console.error('Update business info error:', error);
    res.status(500).json({ message: 'Error updating business information' });
  }
});

module.exports = router;

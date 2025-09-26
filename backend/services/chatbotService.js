const { GoogleGenerativeAI } = require('@google/generative-ai');

class ChatbotService {
  constructor() {
    this.gemini = null;
    this.model = null;
    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your-gemini-api-key') {
      this.gemini = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      this.model = this.gemini.getGenerativeModel({ model: "gemini-1.5-flash" });
    }
  }

  async generateWelcomeMessage(user) {
    try {
      const hasBusinessInfo = user.businessInfo && user.businessInfo.businessName;
      
      if (hasBusinessInfo) {
        return `Hello ${user.firstName}! 👋 I see you're working with ${user.businessInfo.businessName}. I'm here to help you create engaging content for your social media platforms. 

What would you like to work on today?
• Generate new content ideas
• Create posts for specific platforms
• Develop a content strategy
• Get help with scheduling

Just let me know what's on your mind!`;
      } else {
        return `Hello ${user.firstName}! 👋 Welcome to your AI content assistant! 

I'm here to help you create amazing social media content. To get started, I'd love to learn more about your business:

• What's your business name and what do you do?
• Who is your target audience?
• What's your brand voice like? (professional, casual, fun, etc.)
• What are your main goals for social media?

The more I know about your business, the better I can help you create content that resonates with your audience!`;
      }
    } catch (error) {
      console.error('Error generating welcome message:', error);
      return `Hello ${user.firstName}! 👋 I'm your AI content assistant. How can I help you create amazing social media content today?`;
    }
  }

  async generateResponse(message, chatSession, user) {
    try {
      if (!this.model) {
        return {
          content: "I'm sorry, but AI features are not available right now. Please configure your Gemini API key to enable AI-powered content generation.",
          metadata: {}
        };
      }

      const context = this.buildContextPrompt(chatSession, user);
      const conversationHistory = this.buildConversationHistory(chatSession.messages);

      const prompt = `${context}

Previous conversation:
${conversationHistory}

User message: ${message}

Please respond as a helpful AI assistant specializing in social media content creation. Be conversational, helpful, and ask follow-up questions when needed. If the user provides business information, extract and organize it. If they want to create content, guide them through the process.

Response format should be friendly and actionable.`;

      const systemContext = "You are a helpful AI assistant specializing in social media content creation and marketing strategy. You help users create engaging, platform-appropriate content while maintaining their brand voice.";
      
      const fullPrompt = `${systemContext}\n\n${prompt}`;
      
      const result = await this.model.generateContent(fullPrompt);
      const response = result.response.text();

      // Analyze message for business info extraction
      const businessInfoUpdate = await this.extractBusinessInfo(message, chatSession.context);
      
      return {
        content: response,
        metadata: {
          businessInfoUpdated: !!businessInfoUpdate,
          contentGenerated: message.toLowerCase().includes('create') || message.toLowerCase().includes('generate')
        },
        contextUpdate: businessInfoUpdate ? { businessInfo: businessInfoUpdate } : null,
        suggestions: this.generateSuggestions(message, chatSession.context)
      };
    } catch (error) {
      console.error('Error generating response:', error);
      return {
        content: "I'm sorry, I'm having trouble processing your request right now. Please try again in a moment.",
        metadata: {}
      };
    }
  }

  async generateContent({ prompt, contentType, platforms, businessInfo, contentPreferences, user }) {
    try {
      if (!this.model) {
        return {
          content: `Sample ${contentType} content about "${prompt}". This is placeholder content - configure Gemini API key to generate real AI-powered content.`,
          type: contentType,
          platforms: platforms,
          hashtags: ["#sample", "#placeholder"],
          wordCount: 20,
          generatedAt: new Date(),
          isPlaceholder: true
        };
      }

      const businessContext = businessInfo ? 
        `Business: ${businessInfo.businessName || 'Unknown'}
Industry: ${businessInfo.industry || 'N/A'}
Target Audience: ${businessInfo.targetAudience || 'General'}
Brand Voice: ${businessInfo.brandVoice || 'Professional'}
Goals: ${businessInfo.goals?.join(', ') || 'N/A'}` : 'No business information available';

      const platformSpecs = this.getPlatformSpecifications(platforms);

      const systemPrompt = `You are an expert social media content creator. Create engaging, authentic content that doesn't sound overly AI-generated.

${businessContext}

Platform specifications:
${platformSpecs}

Content preferences: ${JSON.stringify(contentPreferences)}

Guidelines:
- Make content feel human and authentic
- Use appropriate hashtags for each platform
- Include engaging hooks and calls-to-action
- Match the specified brand voice
- Keep within platform character limits
- Add emojis where appropriate but don't overuse them`;

      const fullPrompt = `${systemPrompt}\n\nCreate ${contentType} content about: ${prompt}`;
      
      const result = await this.model.generateContent(fullPrompt);
      const content = result.response.text();

      return {
        content: content,
        type: contentType,
        platforms: platforms,
        hashtags: this.extractHashtags(content),
        wordCount: content.split(' ').length,
        generatedAt: new Date()
      };
    } catch (error) {
      console.error('Error generating content:', error);
      return {
        content: "I'm having trouble generating content right now. Please try again.",
        type: contentType,
        platforms: platforms,
        hashtags: [],
        wordCount: 0,
        generatedAt: new Date()
      };
    }
  }

  buildContextPrompt(chatSession, user) {
    const businessInfo = chatSession.context.businessInfo.data;
    const recentTopics = chatSession.context.recentTopics.slice(-5);
    
    return `User Profile:
- Name: ${user.firstName} ${user.lastName}
- Business: ${businessInfo.businessName || 'Not specified'}
- Industry: ${businessInfo.industry || 'Not specified'}
- Target Audience: ${businessInfo.targetAudience || 'Not specified'}
- Brand Voice: ${businessInfo.brandVoice || 'Not specified'}

Recent conversation topics: ${recentTopics.join(', ') || 'None'}

Connected platforms: ${this.getConnectedPlatforms(user.socialAccounts)}`;
  }

  buildConversationHistory(messages) {
    return messages
      .filter(msg => msg.role !== 'system')
      .slice(-6) // Last 6 messages for context
      .map(msg => `${msg.role}: ${msg.content}`)
      .join('\n');
  }

  async extractBusinessInfo(message, currentContext) {
    try {
      const extractionPrompt = `Extract business information from this message: "${message}"

Current business info: ${JSON.stringify(currentContext.businessInfo.data)}

Extract and return JSON with any new business details found:
- businessName
- industry  
- targetAudience
- brandVoice
- goals (array)
- products (array)
- competitors (array)

Only return fields that are mentioned or can be inferred. Return empty object if no business info found.`;

      const completion = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          { role: "system", content: "You are a business information extractor. Return only valid JSON." },
          { role: "user", content: extractionPrompt }
        ],
        max_tokens: 300,
        temperature: 0.3
      });

      try {
        const extracted = JSON.parse(completion.choices[0].message.content);
        if (Object.keys(extracted).length > 0) {
          return {
            extracted: true,
            data: { ...currentContext.businessInfo.data, ...extracted }
          };
        }
      } catch (parseError) {
        console.error('Failed to parse extracted business info:', parseError);
      }
    } catch (error) {
      console.error('Error extracting business info:', error);
    }
    
    return null;
  }

  getPlatformSpecifications(platforms) {
    const specs = {
      twitter: 'Twitter: 280 character limit, use 1-2 hashtags, encourage engagement',
      linkedin: 'LinkedIn: Professional tone, 1300 character limit, focus on business value',
      instagram: 'Instagram: Visual-first, use 5-10 hashtags, include call-to-action'
    };

    return platforms.map(platform => specs[platform] || '').join('\n');
  }

  extractHashtags(content) {
    const hashtags = content.match(/#[\w]+/g) || [];
    return hashtags.map(tag => tag.substring(1)); // Remove # symbol
  }

  getConnectedPlatforms(socialAccounts) {
    const connected = [];
    if (socialAccounts.twitter?.connected) connected.push('Twitter');
    if (socialAccounts.linkedin?.connected) connected.push('LinkedIn');
    if (socialAccounts.instagram?.connected) connected.push('Instagram');
    return connected.join(', ') || 'None';
  }

  generateSuggestions(message, context) {
    const suggestions = [];
    
    if (message.toLowerCase().includes('content') || message.toLowerCase().includes('post')) {
      suggestions.push('Generate a week of content ideas');
      suggestions.push('Create platform-specific posts');
      suggestions.push('Develop a content calendar');
    }

    if (!context.businessInfo.extracted) {
      suggestions.push('Tell me about your business');
      suggestions.push('Set up your brand voice');
    }

    if (message.toLowerCase().includes('schedule') || message.toLowerCase().includes('calendar')) {
      suggestions.push('Schedule posts for next week');
      suggestions.push('Create a posting schedule');
    }

    return suggestions.slice(0, 3); // Return max 3 suggestions
  }
}

module.exports = new ChatbotService();

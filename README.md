# Social Media Management Platform

A full-stack social media management platform built with the MERN stack that connects to multiple social platforms (Twitter, LinkedIn, Instagram) and helps users generate content with AI, schedule posts, and automatically publish content.

![Platform Preview](https://img.shields.io/badge/Status-Active-green)
![Tech Stack](https://img.shields.io/badge/Stack-MERN-blue)

## 🚀 Features

### Core Features
- **AI-Powered Content Generation**: Interactive chatbot for creating engaging social media content
- **Multi-Platform Support**: Connect and manage Twitter, LinkedIn, and Instagram accounts
- **Content Calendar**: Visual calendar interface for scheduling and managing posts
- **Automated Publishing**: Schedule posts to be automatically published at specified times
- **Analytics Dashboard**: Track engagement and performance metrics
- **User Management**: Secure authentication and profile management

### AI Chatbot Features
- Context-aware conversations about your business
- Personalized content suggestions
- Business information extraction and storage
- Platform-specific content optimization
- Content type recommendations (text, image, video posts)

### Social Media Integration
- Secure OAuth authentication for social platforms
- Automatic posting through official APIs
- Platform-specific content formatting
- Engagement tracking and analytics

## 🛠️ Tech Stack

### Backend
- **Node.js** with Express.js framework
- **MongoDB** with Mongoose ODM
- **JWT** for authentication
- **OpenAI API** for AI content generation
- **Socket.io** for real-time features
- **Cloudinary** for media storage
- **Node-cron** for scheduled tasks

### Frontend
- **React.js** with hooks and context
- **Material-UI (MUI)** for component library
- **React Router** for navigation
- **React Query** for data fetching
- **React Hook Form** with Yup validation
- **Socket.io-client** for real-time updates

### APIs & Services
- **Twitter API v2** for Twitter integration
- **LinkedIn API** for LinkedIn posting
- **Instagram Basic Display API** for Instagram
- **OpenAI GPT-3.5** for content generation
- **Cloudinary** for image/video handling

## 📦 Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or cloud instance)
- Git

### 1. Clone the Repository
```bash
git clone <repository-url>
cd social-media-manager
```

### 2. Backend Setup
```bash
# Install backend dependencies
npm run install-server

# Copy environment configuration
cd backend
cp .env.example .env

# Edit .env file with your configuration
# Add your API keys and database URL
```

### 3. Frontend Setup
```bash
# Install frontend dependencies
npm run install-client

# Frontend environment (optional)
cd frontend
# Create .env file if needed for custom API URL
echo "REACT_APP_API_URL=http://localhost:5000/api" > .env
```

### 4. Environment Variables

Create a `.env` file in the backend directory with the following variables:

```env
# Server Configuration
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000

# Database
MONGODB_URI=mongodb://localhost:27017/social-media-manager

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key-change-in-production

# OpenAI API
OPENAI_API_KEY=your-openai-api-key

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret

# Social Media API Keys
TWITTER_CLIENT_ID=your-twitter-client-id
TWITTER_CLIENT_SECRET=your-twitter-client-secret
TWITTER_REDIRECT_URI=http://localhost:3000/auth/twitter/callback

LINKEDIN_CLIENT_ID=your-linkedin-client-id
LINKEDIN_CLIENT_SECRET=your-linkedin-client-secret
LINKEDIN_REDIRECT_URI=http://localhost:3000/auth/linkedin/callback

INSTAGRAM_CLIENT_ID=your-instagram-client-id
INSTAGRAM_CLIENT_SECRET=your-instagram-client-secret
INSTAGRAM_REDIRECT_URI=http://localhost:3000/auth/instagram/callback
```

### 5. Start the Application

```bash
# Start both frontend and backend concurrently
npm run dev

# Or start them separately:
# Backend only
npm run server

# Frontend only
npm run client
```

## 🔑 API Keys Setup

### OpenAI API
1. Visit [OpenAI Platform](https://platform.openai.com/)
2. Create an account and get your API key
3. Add to `.env` as `OPENAI_API_KEY`

### Twitter API
1. Apply for Twitter Developer access
2. Create a new app in Twitter Developer Portal
3. Get Client ID and Client Secret
4. Set up OAuth 2.0 with PKCE

### LinkedIn API
1. Create a LinkedIn Developer account
2. Create a new app
3. Request access to required scopes
4. Get Client ID and Client Secret

### Instagram API
1. Create a Facebook Developer account
2. Set up Instagram Basic Display
3. Get App ID and App Secret

### Cloudinary
1. Sign up at [Cloudinary](https://cloudinary.com/)
2. Get your cloud name, API key, and secret
3. Add to environment variables

## 🚀 Deployment

### Backend Deployment (Heroku/Railway/DigitalOcean)
1. Set up environment variables on your hosting platform
2. Configure MongoDB connection (use MongoDB Atlas for cloud)
3. Deploy the backend code
4. Update CORS settings for production

### Frontend Deployment (Vercel/Netlify)
1. Build the frontend: `npm run build`
2. Deploy the build folder
3. Configure environment variables
4. Update API URLs for production

## 📖 Usage

### Getting Started
1. **Register/Login**: Create an account or use demo credentials
2. **Connect Social Accounts**: Link your Twitter, LinkedIn, and Instagram accounts
3. **Chat with AI**: Use the chatbot to tell about your business and get content ideas
4. **Create Content**: Generate and customize posts using AI assistance
5. **Schedule Posts**: Use the calendar to schedule posts for optimal timing
6. **Monitor Performance**: Track engagement and analytics

### AI Chatbot Usage
- Start by telling the AI about your business
- Ask for content ideas: "Generate a post about our new product launch"
- Get platform-specific suggestions: "Create a LinkedIn post about industry trends"
- Request different content types: "Help me create an Instagram story idea"

### Content Scheduling
- Use the calendar view to see all scheduled posts
- Drag and drop to reschedule posts
- Edit content before it goes live
- Set up recurring post templates

## 🔧 Development

### Project Structure
```
social-media-manager/
├── backend/
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   ├── middleware/      # Custom middleware
│   └── utils/           # Utility functions
├── frontend/
│   ├── src/
│   │   ├── components/  # Reusable components
│   │   ├── pages/       # Page components
│   │   ├── contexts/    # React contexts
│   │   └── hooks/       # Custom hooks
└── README.md
```

### Available Scripts

**Root Level:**
- `npm run dev` - Start both frontend and backend
- `npm run server` - Start backend only
- `npm run client` - Start frontend only
- `npm run build` - Build frontend for production

**Backend:**
- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon

**Frontend:**
- `npm start` - Start development server
- `npm run build` - Create production build
- `npm test` - Run tests

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -m 'Add feature'`
4. Push to branch: `git push origin feature-name`
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

If you encounter any issues or have questions:

1. Check the [Issues](https://github.com/your-repo/issues) section
2. Create a new issue with detailed description
3. Include error logs and steps to reproduce

## 🎯 Roadmap

- [ ] Advanced analytics and reporting
- [ ] Content templates and themes
- [ ] Team collaboration features
- [ ] Mobile app development
- [ ] Additional social platforms (TikTok, YouTube, etc.)
- [ ] Advanced AI features (image generation, video editing)
- [ ] White-label solutions

## 📊 Demo

### Demo Credentials
- **Email**: demo@example.com
- **Password**: demo123

### Live Demo
[Link to live demo will be added here]

---

**Note**: This platform is designed for educational and hackathon purposes. For production use, ensure proper security measures, rate limiting, and compliance with each social media platform's terms of service.

## 🏆 Hackathon Information

This project was created for the **Humanity Founders Hackathon**. The goal is to create a comprehensive social media management platform that helps businesses and individuals:

- Streamline their content creation process
- Maintain consistent social media presence
- Leverage AI for better engagement
- Save time with automation

**Prize**: Internship opportunity with Humanity Founders with potential for full-time employment based on performance.

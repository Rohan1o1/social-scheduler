import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Avatar,
  Paper,
  IconButton,
  Chip,
  CircularProgress,
  Divider
} from '@mui/material';
import {
  Send,
  SmartToy,
  Person,
  ContentCopy,
  ThumbUp,
  Refresh
} from '@mui/icons-material';
import { useMutation } from 'react-query';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

function Chatbot() {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [sessionId, setSessionId] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const { api } = useAuth();

  // Start chat session
  const startSessionMutation = useMutation(
    () => api.post('/chatbot/start-session'),
    {
      onSuccess: (response) => {
        const { sessionId: newSessionId, message } = response.data;
        setSessionId(newSessionId);
        setMessages([{
          id: Date.now(),
          role: 'assistant',
          content: message,
          timestamp: new Date()
        }]);
      },
      onError: (error) => {
        toast.error('Failed to start chat session');
        console.error('Start session error:', error);
      }
    }
  );

  // Send message
  const sendMessageMutation = useMutation(
    ({ sessionId, message }) => api.post('/chatbot/message', { sessionId, message }),
    {
      onSuccess: (response) => {
        const { message: aiResponse, suggestions } = response.data;
        setMessages(prev => [
          ...prev,
          {
            id: Date.now(),
            role: 'assistant',
            content: aiResponse,
            timestamp: new Date(),
            suggestions
          }
        ]);
        setIsTyping(false);
      },
      onError: (error) => {
        toast.error('Failed to send message');
        setIsTyping(false);
        console.error('Send message error:', error);
      }
    }
  );

  // Initialize chat session on mount
  useEffect(() => {
    startSessionMutation.mutate();
  }, []);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSendMessage = (message = inputMessage) => {
    if (!message.trim() || !sessionId) return;

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: message.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsTyping(true);

    sendMessageMutation.mutate({
      sessionId,
      message: message.trim()
    });
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleCopyMessage = (content) => {
    navigator.clipboard.writeText(content);
    toast.success('Message copied to clipboard!');
  };

  const handleSuggestionClick = (suggestion) => {
    handleSendMessage(suggestion);
  };

  const handleNewChat = () => {
    setMessages([]);
    setSessionId(null);
    startSessionMutation.mutate();
  };

  return (
    <Box sx={{ height: 'calc(100vh - 200px)', display: 'flex', flexDirection: 'column', minHeight: '600px' }}>
      {/* Header */}
      <Paper sx={{ p: 2, mb: 2, flexShrink: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar sx={{ bgcolor: 'primary.main' }}>
              <SmartToy />
            </Avatar>
            <Box>
              <Typography variant="h6">AI Content Assistant</Typography>
              <Typography variant="body2" color="text.secondary">
                Get help creating engaging social media content
              </Typography>
            </Box>
          </Box>
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={handleNewChat}
            disabled={startSessionMutation.isLoading}
          >
            New Chat
          </Button>
        </Box>
      </Paper>

      {/* Chat Messages */}
      <Card sx={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column', p: 0, minHeight: 0 }}>
          {/* Messages Container */}
          <Box
            sx={{
              flex: 1,
              overflow: 'auto',
              overflowY: 'scroll',
              p: 2,
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              minHeight: 0,
              maxHeight: '100%',
              '&::-webkit-scrollbar': {
                width: '8px',
              },
              '&::-webkit-scrollbar-track': {
                background: '#f1f1f1',
                borderRadius: '4px',
              },
              '&::-webkit-scrollbar-thumb': {
                background: '#888',
                borderRadius: '4px',
              },
              '&::-webkit-scrollbar-thumb:hover': {
                background: '#555',
              },
            }}
          >
            {messages.map((message) => (
              <Box
                key={message.id}
                sx={{
                  display: 'flex',
                  gap: 2,
                  alignItems: 'flex-start',
                  ...(message.role === 'user' && {
                    flexDirection: 'row-reverse'
                  })
                }}
              >
                <Avatar
                  sx={{
                    bgcolor: message.role === 'user' ? 'primary.main' : 'grey.400',
                    width: 32,
                    height: 32
                  }}
                >
                  {message.role === 'user' ? <Person /> : <SmartToy />}
                </Avatar>
                
                <Box sx={{ 
                  maxWidth: '75%',
                  ...(message.role === 'user' && { alignItems: 'flex-end' })
                }}>
                  <Paper
                    sx={{
                      p: 2,
                      bgcolor: message.role === 'user' ? 'primary.main' : 'grey.100',
                      color: message.role === 'user' ? 'white' : 'text.primary',
                      borderRadius: 3,
                      ...(message.role === 'user' && {
                        borderBottomRightRadius: 8
                      }),
                      ...(message.role === 'assistant' && {
                        borderBottomLeftRadius: 8
                      })
                    }}
                  >
                    <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                      {message.content}
                    </Typography>
                    
                    {message.role === 'assistant' && (
                      <Box sx={{ display: 'flex', gap: 1, mt: 1, alignItems: 'center' }}>
                        <IconButton
                          size="small"
                          onClick={() => handleCopyMessage(message.content)}
                          sx={{ color: 'text.secondary' }}
                        >
                          <ContentCopy fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          sx={{ color: 'text.secondary' }}
                        >
                          <ThumbUp fontSize="small" />
                        </IconButton>
                      </Box>
                    )}
                  </Paper>

                  {/* Suggestions */}
                  {message.suggestions && message.suggestions.length > 0 && (
                    <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                      {message.suggestions.map((suggestion, index) => (
                        <Chip
                          key={index}
                          label={suggestion}
                          variant="outlined"
                          size="small"
                          clickable
                          onClick={() => handleSuggestionClick(suggestion)}
                        />
                      ))}
                    </Box>
                  )}

                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: 'block', mt: 0.5 }}
                  >
                    {message.timestamp.toLocaleTimeString()}
                  </Typography>
                </Box>
              </Box>
            ))}

            {/* Typing Indicator */}
            {isTyping && (
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <Avatar sx={{ bgcolor: 'grey.400', width: 32, height: 32 }}>
                  <SmartToy />
                </Avatar>
                <Paper
                  sx={{
                    p: 2,
                    bgcolor: 'grey.100',
                    borderRadius: 3,
                    borderBottomLeftRadius: 8
                  }}
                >
                  <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
                    <CircularProgress size={16} />
                    <Typography variant="body2" sx={{ ml: 1 }}>
                      AI is typing...
                    </Typography>
                  </Box>
                </Paper>
              </Box>
            )}

            <div ref={messagesEndRef} />
          </Box>

          <Divider sx={{ flexShrink: 0 }} />

          {/* Input Area */}
          <Box sx={{ p: 2, flexShrink: 0, backgroundColor: 'background.paper' }}>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end' }}>
              <TextField
                fullWidth
                multiline
                maxRows={4}
                placeholder="Ask me anything about content creation..."
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={!sessionId || sendMessageMutation.isLoading}
                variant="outlined"
                size="small"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    backgroundColor: 'background.default',
                  }
                }}
              />
              <Button
                variant="contained"
                onClick={() => handleSendMessage()}
                disabled={!inputMessage.trim() || !sessionId || sendMessageMutation.isLoading}
                sx={{ minWidth: 48, height: 40 }}
              >
                <Send />
              </Button>
            </Box>

            {/* Quick Actions */}
            <Box sx={{ mt: 2, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {[
                'Help me create a post about...',
                'Generate content ideas',
                'What\'s a good posting schedule?',
                'Help with hashtags'
              ].map((quickAction, index) => (
                <Chip
                  key={index}
                  label={quickAction}
                  variant="outlined"
                  size="small"
                  clickable
                  onClick={() => setInputMessage(quickAction)}
                />
              ))}
            </Box>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}

export default Chatbot;

import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Container,
  Paper,
  Button,
  Grid,
  Card,
  CardContent,
  CardActions,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  IconButton,
  CircularProgress
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Schedule as ScheduleIcon,
  Publish as PublishIcon,
  Twitter,
  Instagram,
  LinkedIn,
  AutoAwesome as AIIcon,
  Save as SaveIcon,
  Cancel as CancelIcon
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

const Content = () => {
  const { api } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [formData, setFormData] = useState({
    content: '',
    platforms: [],
    scheduledDate: '',
    hashtags: '',
    imageUrl: '',
    status: 'draft'
  });

  const platforms = [
    { id: 'twitter', name: 'Twitter/X', icon: Twitter, color: '#1DA1F2' },
    { id: 'instagram', name: 'Instagram', icon: Instagram, color: '#E4405F' },
    { id: 'linkedin', name: 'LinkedIn', icon: LinkedIn, color: '#0077B5' }
  ];

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const response = await api.get('/content/posts');
      setPosts(response.data.posts || []);
    } catch (error) {
      console.error('Error fetching posts:', error);
      toast.error('Failed to load posts');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePost = () => {
    setSelectedPost(null);
    setFormData({
      content: '',
      platforms: [],
      scheduledDate: '',
      hashtags: '',
      imageUrl: '',
      status: 'draft'
    });
    setOpenDialog(true);
  };

  const handleEditPost = (post) => {
    setSelectedPost(post);
    setFormData({
      content: post.content?.text || post.content || '',
      platforms: post.platforms ? post.platforms.map(p => p.name || p) : [],
      scheduledDate: post.scheduledFor ? new Date(post.scheduledFor).toISOString().slice(0, 16) : '',
      hashtags: post.content?.hashtags ? post.content.hashtags.join(' ') : '',
      imageUrl: post.media && post.media[0] ? post.media[0].url : '',
      status: post.status || 'draft'
    });
    setOpenDialog(true);
  };

  const handleSavePost = async () => {
    try {
      const postData = {
        ...formData,
        hashtags: formData.hashtags.split(' ').filter(tag => tag.trim()),
        scheduledDate: formData.scheduledDate ? new Date(formData.scheduledDate) : null
      };

      if (selectedPost) {
        await api.put(`/content/posts/${selectedPost._id}`, postData);
        toast.success('Post updated successfully!');
      } else {
        await api.post('/content/posts', postData);
        toast.success('Post created successfully!');
      }

      setOpenDialog(false);
      fetchPosts();
    } catch (error) {
      console.error('Error saving post:', error);
      toast.error('Failed to save post');
    }
  };

  const handleDeletePost = async (postId) => {
    if (window.confirm('Are you sure you want to delete this post?')) {
      try {
        await api.delete(`/content/posts/${postId}`);
        toast.success('Post deleted successfully!');
        fetchPosts();
      } catch (error) {
        console.error('Error deleting post:', error);
        toast.error('Failed to delete post');
      }
    }
  };

  const generateAIContent = async () => {
    try {
      setGenerating(true);
      
      // Simulate AI content generation
      const sampleContents = [
        "🚀 Excited to share our latest innovation! Building the future of social media management with AI-powered content creation. #Innovation #AI #SocialMedia",
        "✨ Transform your social media strategy with our new platform! Schedule posts across multiple platforms and let AI create engaging content for you. #ContentCreation #Automation",
        "💡 Did you know? Consistent posting increases engagement by 70%! Our platform helps you maintain regular content flow across all your social channels. #SocialMediaTips #Marketing",
        "🎯 Ready to take your social media to the next level? Our AI-powered platform creates personalized content that resonates with your audience. #DigitalMarketing #AI"
      ];
      
      const randomContent = sampleContents[Math.floor(Math.random() * sampleContents.length)];
      
      setTimeout(() => {
        setFormData(prev => ({
          ...prev,
          content: randomContent
        }));
        toast.success('AI content generated!');
        setGenerating(false);
      }, 2000);
      
    } catch (error) {
      console.error('Error generating content:', error);
      toast.error('Failed to generate content');
      setGenerating(false);
    }
  };

  const handlePublishNow = async (postId) => {
    try {
      const post = posts.find(p => p._id === postId);
      if (!post) {
        toast.error('Post not found');
        return;
      }

      // Check if Twitter is in the platforms
      const hasTwitter = post.platforms && post.platforms.some(p => (p.name || p) === 'twitter');
      
      if (hasTwitter) {
        // Post to real Twitter
        await handlePostToTwitter(post);
      } else {
        // Regular publish
        await api.post(`/content/posts/${postId}/publish`);
        toast.success('Post published successfully!');
      }
      
      fetchPosts();
    } catch (error) {
      console.error('Error publishing post:', error);
      toast.error('Failed to publish post');
    }
  };

  const handlePostToTwitter = async (post) => {
    try {
      // Get connected Twitter accounts
      const accountsResponse = await api.get('/social-accounts/accounts');
      const twitterAccounts = accountsResponse.data.accounts.filter(
        acc => acc.platform === 'twitter' && acc.isActive
      );

      if (twitterAccounts.length === 0) {
        toast.error('No active Twitter accounts found. Please connect a Twitter account first.');
        return;
      }

      // Use the first active Twitter account
      const twitterAccount = twitterAccounts[0];
      
      const content = post.content?.text || post.content;
      const mediaUrls = post.media ? post.media.map(m => m.url) : [];

      const response = await api.post('/social-accounts/twitter/post', {
        accountId: twitterAccount._id,
        content,
        mediaUrls
      });

      toast.success(`Tweet posted successfully to @${twitterAccount.username}!`);
      
      // Show tweet URL if available
      if (response.data.tweet?.url) {
        setTimeout(() => {
          if (window.confirm('Tweet posted! Would you like to view it on Twitter?')) {
            window.open(response.data.tweet.url, '_blank');
          }
        }, 1000);
      }
    } catch (error) {
      console.error('Error posting to Twitter:', error);
      toast.error(error.response?.data?.message || 'Failed to post to Twitter');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'published': return 'success';
      case 'scheduled': return 'info';
      case 'failed': return 'error';
      default: return 'default';
    }
  };

  const getPlatformIcon = (platform) => {
    const platformConfig = platforms.find(p => p.id === platform);
    if (!platformConfig) return null;
    const IconComponent = platformConfig.icon;
    return <IconComponent sx={{ color: platformConfig.color, fontSize: 20 }} />;
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" component="h1">
          Content Management
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleCreatePost}
          size="large"
        >
          Create Post
        </Button>
      </Box>

      {loading ? (
        <Box display="flex" justifyContent="center" py={4}>
          <CircularProgress />
        </Box>
      ) : (
        <Grid container spacing={3}>
          {posts.length === 0 ? (
            <Grid item xs={12}>
              <Paper sx={{ p: 4, textAlign: 'center' }}>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  No posts yet
                </Typography>
                <Typography variant="body1" color="text.secondary" mb={2}>
                  Create your first social media post to get started!
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={handleCreatePost}
                >
                  Create First Post
                </Button>
              </Paper>
            </Grid>
          ) : (
            posts.map((post) => (
              <Grid item xs={12} md={6} lg={4} key={post._id}>
                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                      <Chip 
                        label={post.status} 
                        color={getStatusColor(post.status)} 
                        size="small" 
                      />
                      <Typography variant="caption" color="text.secondary">
                        {new Date(post.createdAt).toLocaleDateString()}
                      </Typography>
                    </Box>
                    
                    <Typography variant="body1" paragraph sx={{ 
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical'
                    }}>
                      {post.content?.text || post.content}
                    </Typography>
                    
                    {post.platforms && post.platforms.length > 0 && (
                      <Box display="flex" gap={1} mb={2}>
                        {post.platforms.map((platform, index) => (
                          <Box key={index} display="flex" alignItems="center">
                            {getPlatformIcon(platform.name || platform)}
                          </Box>
                        ))}
                      </Box>
                    )}
                    
                    {(post.scheduledFor || post.scheduledDate) && (
                      <Typography variant="caption" color="text.secondary" display="flex" alignItems="center" gap={1}>
                        <ScheduleIcon fontSize="small" />
                        Scheduled: {new Date(post.scheduledFor || post.scheduledDate).toLocaleString()}
                      </Typography>
                    )}
                  </CardContent>
                  
                  <CardActions>
                    <IconButton onClick={() => handleEditPost(post)} size="small">
                      <EditIcon />
                    </IconButton>
                    <IconButton onClick={() => handleDeletePost(post._id)} size="small" color="error">
                      <DeleteIcon />
                    </IconButton>
                    {post.status === 'draft' && (
                      <IconButton onClick={() => handlePublishNow(post._id)} size="small" color="primary">
                        <PublishIcon />
                      </IconButton>
                    )}
                  </CardActions>
                </Card>
              </Grid>
            ))
          )}
        </Grid>
      )}

      {/* Create/Edit Post Dialog */}
      <Dialog 
        open={openDialog} 
        onClose={() => setOpenDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          {selectedPost ? 'Edit Post' : 'Create New Post'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  multiline
                  rows={4}
                  label="Post Content"
                  value={formData.content}
                  onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                  placeholder="What's on your mind?"
                />
                <Box mt={1}>
                  <Button
                    startIcon={generating ? <CircularProgress size={16} /> : <AIIcon />}
                    onClick={generateAIContent}
                    disabled={generating}
                    size="small"
                  >
                    {generating ? 'Generating...' : 'Generate with AI'}
                  </Button>
                </Box>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <FormControl fullWidth>
                  <InputLabel>Platforms</InputLabel>
                  <Select
                    multiple
                    value={formData.platforms}
                    onChange={(e) => setFormData(prev => ({ ...prev, platforms: e.target.value }))}
                    renderValue={(selected) => (
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {selected.map((value) => (
                          <Chip key={value} label={platforms.find(p => p.id === value)?.name} size="small" />
                        ))}
                      </Box>
                    )}
                  >
                    {platforms.map((platform) => (
                      <MenuItem key={platform.id} value={platform.id}>
                        <Box display="flex" alignItems="center" gap={1}>
                          <platform.icon sx={{ color: platform.color, fontSize: 20 }} />
                          {platform.name}
                        </Box>
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={formData.status}
                    onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}
                  >
                    <MenuItem value="draft">Draft</MenuItem>
                    <MenuItem value="scheduled">Scheduled</MenuItem>
                    <MenuItem value="published">Published</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  type="datetime-local"
                  label="Schedule Date"
                  value={formData.scheduledDate}
                  onChange={(e) => setFormData(prev => ({ ...prev, scheduledDate: e.target.value }))}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Hashtags"
                  value={formData.hashtags}
                  onChange={(e) => setFormData(prev => ({ ...prev, hashtags: e.target.value }))}
                  placeholder="#hashtag1 #hashtag2"
                />
              </Grid>
              
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Image URL"
                  value={formData.imageUrl}
                  onChange={(e) => setFormData(prev => ({ ...prev, imageUrl: e.target.value }))}
                  placeholder="https://example.com/image.jpg"
                />
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)} startIcon={<CancelIcon />}>
            Cancel
          </Button>
          <Button onClick={handleSavePost} variant="contained" startIcon={<SaveIcon />}>
            {selectedPost ? 'Update' : 'Create'} Post
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Content;

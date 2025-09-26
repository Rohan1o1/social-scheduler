import React from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Avatar,
  Chip,
  IconButton,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Paper,
  Alert
} from '@mui/material';
import {
  TrendingUp,
  Schedule,
  Create,
  Analytics,
  Twitter,
  LinkedIn,
  Instagram,
  Add,
  SmartToy,
  CalendarToday,
  Share,
  CheckCircle,
  Error,
  Warning
} from '@mui/icons-material';
import { useQuery } from 'react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import LoadingScreen from '../../components/UI/LoadingScreen';

function Dashboard() {
  const { user, api } = useAuth();
  const navigate = useNavigate();

  // Fetch dashboard data
  const { data: stats, isLoading: statsLoading } = useQuery(
    'userStats',
    () => api.get('/user/stats').then(res => res.data.stats),
    { refetchInterval: 30000 } // Refetch every 30 seconds
  );

  const { data: recentPosts, isLoading: postsLoading } = useQuery(
    'recentPosts',
    () => api.get('/content/posts?limit=5').then(res => res.data.posts)
  );

  const { data: socialAccounts } = useQuery(
    'socialAccounts',
    () => api.get('/social-accounts/accounts').then(res => res.data.accounts)
  );

  if (statsLoading || postsLoading) {
    return <LoadingScreen />;
  }

  const getPlatformIcon = (platform) => {
    switch (platform) {
      case 'twitter':
        return <Twitter sx={{ color: '#1DA1F2' }} />;
      case 'linkedin':
        return <LinkedIn sx={{ color: '#0077B5' }} />;
      case 'instagram':
        return <Instagram sx={{ color: '#E4405F' }} />;
      default:
        return <Share />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'published':
        return 'success';
      case 'scheduled':
        return 'info';
      case 'failed':
        return 'error';
      default:
        return 'default';
    }
  };

  const connectedAccountsCount = socialAccounts && Array.isArray(socialAccounts) ? 
    socialAccounts.filter(account => account.isActive).length : 0;

  const quickActions = [
    {
      title: 'Create Content',
      icon: <Create />,
      description: 'Generate AI-powered content',
      action: () => navigate('/content'),
      color: 'primary'
    },
    {
      title: 'AI Assistant',
      icon: <SmartToy />,
      description: 'Chat with AI for content ideas',
      action: () => navigate('/chatbot'),
      color: 'secondary'
    },
    {
      title: 'Schedule Posts',
      icon: <CalendarToday />,
      description: 'View and manage calendar',
      action: () => navigate('/calendar'),
      color: 'info'
    },
    {
      title: 'Connect Accounts',
      icon: <Share />,
      description: 'Link social media accounts',
      action: () => navigate('/social-accounts'),
      color: 'success'
    }
  ];

  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* Welcome Section */}
      <Paper sx={{ p: 3, mb: 3, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
        <Grid container alignItems="center" spacing={2}>
          <Grid item>
            <Avatar
              src={user?.avatar}
              sx={{ width: 60, height: 60, bgcolor: 'rgba(255,255,255,0.2)' }}
            >
              {user?.firstName?.charAt(0)}
            </Avatar>
          </Grid>
          <Grid item xs>
            <Typography variant="h4" gutterBottom>
              Welcome back, {user?.firstName}! 👋
            </Typography>
            <Typography variant="h6" sx={{ opacity: 0.9 }}>
              Ready to create amazing content today?
            </Typography>
          </Grid>
        </Grid>
      </Paper>

      {/* Quick Stats */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <TrendingUp color="primary" sx={{ mr: 1 }} />
                <Typography color="textSecondary" gutterBottom>
                  Total Posts
                </Typography>
              </Box>
              <Typography variant="h4" component="div">
                {stats?.totalPosts || 0}
              </Typography>
              <Typography variant="body2" color="success.main">
                {stats?.publishedPosts || 0} published
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Schedule color="info" sx={{ mr: 1 }} />
                <Typography color="textSecondary" gutterBottom>
                  Scheduled
                </Typography>
              </Box>
              <Typography variant="h4" component="div">
                {stats?.scheduledPosts || 0}
              </Typography>
              <Typography variant="body2" color="info.main">
                Ready to publish
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Analytics color="success" sx={{ mr: 1 }} />
                <Typography color="textSecondary" gutterBottom>
                  Engagement
                </Typography>
              </Box>
              <Typography variant="h4" component="div">
                {stats?.totalEngagement || 0}
              </Typography>
              <Typography variant="body2" color="success.main">
                Total interactions
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Share color="secondary" sx={{ mr: 1 }} />
                <Typography color="textSecondary" gutterBottom>
                  Accounts
                </Typography>
              </Box>
              <Typography variant="h4" component="div">
                {connectedAccountsCount}
              </Typography>
              <Typography variant="body2" color="secondary.main">
                Connected platforms
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Quick Actions */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Quick Actions
              </Typography>
              <Grid container spacing={2}>
                {quickActions.map((action, index) => (
                  <Grid item xs={12} sm={6} key={index}>
                    <Button
                      fullWidth
                      variant="outlined"
                      onClick={action.action}
                      sx={{
                        p: 2,
                        height: '100px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 1,
                        borderColor: `${action.color}.main`,
                        color: `${action.color}.main`,
                        '&:hover': {
                          bgcolor: `${action.color}.light`,
                          opacity: 0.8,
                        }
                      }}
                    >
                      {action.icon}
                      <Typography variant="subtitle2" textAlign="center">
                        {action.title}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" textAlign="center">
                        {action.description}
                      </Typography>
                    </Button>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Posts */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="h6">
                  Recent Posts
                </Typography>
                <Button
                  size="small"
                  onClick={() => navigate('/content')}
                  endIcon={<Add />}
                >
                  Create New
                </Button>
              </Box>

              {recentPosts && recentPosts.length > 0 ? (
                <List>
                  {recentPosts.map((post, index) => (
                    <React.Fragment key={`post-${index}`}>
                      <ListItem alignItems="flex-start" sx={{ px: 0 }}>
                        <ListItemIcon>
                          {post.status === 'published' && <CheckCircle color="success" />}
                          {post.status === 'scheduled' && <Schedule color="info" />}
                          {post.status === 'failed' && <Error color="error" />}
                          {post.status === 'draft' && <Warning color="warning" />}
                        </ListItemIcon>
                        <ListItemText
                          primary={
                            <Typography variant="body2" noWrap component="div">
                              {post.content.text.substring(0, 50)}...
                            </Typography>
                          }
                          secondary={
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                              <Chip
                                label={post.status}
                                size="small"
                                color={getStatusColor(post.status)}
                              />
                              <Box sx={{ display: 'flex', gap: 0.5 }}>
                                {post.platforms.map((platform, platformIndex) => (
                                  <IconButton key={`${platform.name}-${platformIndex}`} size="small">
                                    {getPlatformIcon(platform.name)}
                                  </IconButton>
                                ))}
                              </Box>
                            </Box>
                          }
                          secondaryTypographyProps={{ component: 'div' }}
                        />
                      </ListItem>
                      {index < recentPosts.length - 1 && <Divider />}
                    </React.Fragment>
                  ))}
                </List>
              ) : (
                <Alert severity="info">
                  No posts yet. Create your first post to get started!
                </Alert>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Social Accounts Status */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Connected Accounts
              </Typography>
              
              {socialAccounts && Array.isArray(socialAccounts) && socialAccounts.length > 0 ? (
                <Grid container spacing={2}>
                  {socialAccounts.map((account) => (
                    <Grid item xs={12} sm={4} key={account.platform}>
                      <Box
                        sx={{
                          p: 2,
                          border: 1,
                          borderColor: account.isActive ? 'success.main' : 'grey.300',
                          borderRadius: 2,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 2,
                          bgcolor: account.isActive ? 'success.light' : 'grey.50',
                        }}
                      >
                        {getPlatformIcon(account.platform)}
                        <Box sx={{ flexGrow: 1 }}>
                          <Typography variant="subtitle2" sx={{ textTransform: 'capitalize' }}>
                            {account.platform}
                          </Typography>
                          {account.isActive ? (
                            <Typography variant="body2" color="success.main">
                              @{account.username}
                            </Typography>
                          ) : (
                            <Typography variant="body2" color="text.secondary">
                              Not connected
                            </Typography>
                          )}
                        </Box>
                        {!account.isActive && (
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => navigate('/social-accounts')}
                          >
                            Connect
                          </Button>
                        )}
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              ) : (
                <Alert 
                  severity="info"
                  action={
                    <Button 
                      color="inherit" 
                      size="small" 
                      onClick={() => navigate('/social-accounts')}
                    >
                      Connect Now
                    </Button>
                  }
                  sx={{ mt: 2 }}
                >
                  No social media accounts connected. Connect your accounts to start posting content!
                </Alert>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

export default Dashboard;

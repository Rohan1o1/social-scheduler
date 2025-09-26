import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Card,
  CardContent,
  Button,
  Grid,
  Avatar,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Switch,
  FormControlLabel,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction,
  Alert,
  CircularProgress,
  Tab,
  Tabs,
  Badge
} from '@mui/material';
import {
  Add as AddIcon,
  Twitter as TwitterIcon,
  LinkedIn as LinkedInIcon,
  Instagram as InstagramIcon,
  Delete as DeleteIcon,
  Analytics as AnalyticsIcon,
  Sync as SyncIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Warning as WarningIcon,
  People as PeopleIcon,
  TrendingUp as TrendingUpIcon,
  Schedule as ScheduleIcon,
  Tag as TagIcon
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'react-hot-toast';

function SocialAccounts() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState('');
  const [connectForm, setConnectForm] = useState({
    username: '',
    displayName: ''
  });
  const [tabValue, setTabValue] = useState(0);
  const [analytics, setAnalytics] = useState({});
  const [loadingAnalytics, setLoadingAnalytics] = useState({});
  const { api } = useAuth();

  const platforms = [
    {
      id: 'twitter',
      name: 'Twitter',
      icon: TwitterIcon,
      color: '#1DA1F2',
      description: 'Connect your Twitter account to post real tweets',
      realIntegration: true,
      badge: 'Real API'
    },
    {
      id: 'instagram',
      name: 'Instagram',
      icon: InstagramIcon,
      color: '#E4405F',
      description: 'Connect your Instagram account to post real photos',
      realIntegration: true,
      badge: 'Real API'
    },
    {
      id: 'linkedin',
      name: 'LinkedIn',
      icon: LinkedInIcon,
      color: '#0077B5',
      description: 'Share professional content on LinkedIn (Demo)',
      realIntegration: false,
      badge: 'Demo'
    }
  ];

  useEffect(() => {
    fetchAccounts();
    
    // Handle OAuth callback parameters
    const urlParams = new URLSearchParams(window.location.search);
    const success = urlParams.get('success');
    const error = urlParams.get('error');
    const message = urlParams.get('message');
    
    if (success === 'twitter-connected') {
      toast.success('Twitter account connected successfully!');
      // Clean URL
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (error === 'twitter-auth-failed') {
      toast.error(message ? decodeURIComponent(message) : 'Failed to connect Twitter account');
      // Clean URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const fetchAccounts = async () => {
    try {
      setLoading(true);
      const response = await api.get('/social-accounts/accounts');
      setAccounts(response.data.accounts || []);
    } catch (error) {
      console.error('Error fetching accounts:', error);
      setAccounts([]); // Set empty array as fallback
      toast.error('Failed to load social accounts');
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async (accountId) => {
    try {
      setLoadingAnalytics(prev => ({ ...prev, [accountId]: true }));
      // Analytics endpoint not yet implemented
      // const response = await api.get(`/social/accounts/${accountId}/analytics`);
      // setAnalytics(prev => ({ ...prev, [accountId]: response.data.analytics }));
      
      // For now, just set some dummy data to prevent errors
      setAnalytics(prev => ({ 
        ...prev, 
        [accountId]: {
          impressions: 0,
          engagements: 0,
          clicks: 0,
          shares: 0
        }
      }));
    } catch (error) {
      console.error('Error fetching analytics:', error);
      toast.error('Failed to load analytics');
    } finally {
      setLoadingAnalytics(prev => ({ ...prev, [accountId]: false }));
    }
  };

  const handleConnectAccount = async () => {
    try {
      if (selectedPlatform === 'twitter') {
        // Real Twitter OAuth - use the correct endpoint
        const response = await api.get('/social-accounts/twitter/auth');
        window.location.href = response.data.authUrl;
        return;
      }

      if (selectedPlatform === 'instagram') {
        // Real Instagram OAuth - use the correct endpoint
        const response = await api.get('/social-accounts/instagram/auth');
        window.location.href = response.data.authUrl;
        return;
      }

      // Simulated connection for other platforms
      if (!selectedPlatform || !connectForm.username.trim()) {
        toast.error('Please fill in all required fields');
        return;
      }

      // This is demo connection - the real connect endpoint doesn't exist yet
      // const response = await api.post(`/social/connect/${selectedPlatform}`, connectForm);
      toast.success('Demo connection successful! (This is a simulation)');
      setOpenDialog(false);
      setConnectForm({ username: '', displayName: '' });
      setSelectedPlatform('');
      fetchAccounts();
    } catch (error) {
      console.error('Error connecting account:', error);
      toast.error(error.response?.data?.message || 'Failed to connect account');
    }
  };

  const handleDisconnectAccount = async (account, platformName) => {
    if (window.confirm(`Are you sure you want to disconnect your ${platformName} account?`)) {
      try {
        await api.delete(`/social/${account.platform}/disconnect`);
        toast.success('Account disconnected successfully');
        fetchAccounts();
      } catch (error) {
        console.error('Error disconnecting account:', error);
        toast.error('Failed to disconnect account');
      }
    }
  };

  const handleToggleAccount = async (accountId, isActive) => {
    try {
      // Status toggle endpoint not yet implemented
      // const response = await api.patch(`/social/accounts/${accountId}/status`, {
      //   isActive: !isActive
      // });
      // toast.success(response.data.message);
      
      // For now, just show a message
      toast.info('Account status toggle feature coming soon!');
      // fetchAccounts();
    } catch (error) {
      console.error('Error updating account status:', error);
      toast.error('Failed to update account status');
    }
  };

  const getPlatformConfig = (platformId) => {
    return platforms.find(p => p.id === platformId) || {};
  };

  const getStatusIcon = (account) => {
    if (!account.isActive) return <WarningIcon color="warning" />;
    if (account.connectionStatus === 'connected') return <CheckCircleIcon color="success" />;
    return <ErrorIcon color="error" />;
  };

  const getConnectedAccounts = () => accounts.filter(acc => acc.isActive);
  const getDisconnectedAccounts = () => accounts.filter(acc => !acc.isActive);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" gutterBottom>
          Social Media Accounts
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setOpenDialog(true)}
          sx={{ mb: 2 }}
        >
          Connect Account
        </Button>
      </Box>

      {/* Overview Stats */}
      {accounts && accounts.length > 0 && (
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={4} key="connected-accounts">
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" color="primary">
                  {getConnectedAccounts().length}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Connected Accounts
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={4} key="total-followers">
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" color="success.main">
                  {accounts.reduce((sum, acc) => sum + (acc.accountData?.followers || 0), 0).toLocaleString()}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Total Followers
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={4} key="available-platforms">
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" color="info.main">
                  {platforms.length - (accounts?.length || 0)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Available Platforms
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Tabs for different views */}
      <Paper sx={{ mb: 3 }}>
        <Tabs
          value={tabValue}
          onChange={(e, newValue) => setTabValue(newValue)}
          indicatorColor="primary"
          textColor="primary"
        >
          <Tab label={`Connected (${getConnectedAccounts().length})`} />
          <Tab label={`Available Platforms`} />
          <Tab label="Analytics" />
        </Tabs>
      </Paper>

      {/* Connected Accounts Tab */}
      {tabValue === 0 && (
        <Grid container spacing={3}>
          {getConnectedAccounts().length === 0 ? (
            <Grid item xs={12} key="no-accounts">
              <Paper sx={{ p: 4, textAlign: 'center' }}>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  No Connected Accounts
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Connect your social media accounts to start managing your content
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={() => setOpenDialog(true)}
                >
                  Connect Your First Account
                </Button>
              </Paper>
            </Grid>
          ) : (
            getConnectedAccounts().map((account) => {
              const platformConfig = getPlatformConfig(account.platform);
              const IconComponent = platformConfig.icon || TwitterIcon;
              
              return (
                <Grid item xs={12} md={6} key={account._id}>
                  <Card>
                    <CardContent>
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                        <Avatar
                          sx={{
                            bgcolor: platformConfig.color,
                            mr: 2,
                            width: 56,
                            height: 56
                          }}
                        >
                          <IconComponent />
                        </Avatar>
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="h6">
                            {account.displayName}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            @{account.username} • {platformConfig.name}
                          </Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                            {getStatusIcon(account)}
                            <Typography variant="caption" sx={{ ml: 1 }}>
                              {account.connectionStatus}
                            </Typography>
                          </Box>
                        </Box>
                        <Box sx={{ textAlign: 'right' }}>
                          <FormControlLabel
                            control={
                              <Switch
                                checked={account.isActive}
                                onChange={() => handleToggleAccount(account._id, account.isActive)}
                                color="primary"
                              />
                            }
                            label="Active"
                            labelPlacement="top"
                          />
                        </Box>
                      </Box>

                      <Divider sx={{ my: 2 }} />

                      <Grid container spacing={2}>
                        <Grid item xs={4} key={`${account._id}-followers`}>
                          <Box sx={{ textAlign: 'center' }}>
                            <Typography variant="h6">
                              {(account.accountData?.followers || 0).toLocaleString()}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Followers
                            </Typography>
                          </Box>
                        </Grid>
                        <Grid item xs={4} key={`${account._id}-following`}>
                          <Box sx={{ textAlign: 'center' }}>
                            <Typography variant="h6">
                              {(account.accountData?.following || 0).toLocaleString()}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Following
                            </Typography>
                          </Box>
                        </Grid>
                        <Grid item xs={4} key={`${account._id}-posts`}>
                          <Box sx={{ textAlign: 'center' }}>
                            <Typography variant="h6">
                              {(account.accountData?.posts || 0).toLocaleString()}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Posts
                            </Typography>
                          </Box>
                        </Grid>
                      </Grid>

                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 2 }}>
                        <Button
                          size="small"
                          startIcon={<AnalyticsIcon />}
                          onClick={() => {
                            setTabValue(2);
                            fetchAnalytics(account._id);
                          }}
                        >
                          View Analytics
                        </Button>
                        <IconButton
                          color="error"
                          onClick={() => handleDisconnectAccount(account, platformConfig.name)}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })
          )}
        </Grid>
      )}

      {/* Available Platforms Tab */}
      {tabValue === 1 && (
        <Grid container spacing={3}>
          {platforms.map((platform) => {
            const isConnected = accounts.some(acc => acc.platform === platform.id);
            const IconComponent = platform.icon;
            
            return (
              <Grid item xs={12} md={4} key={platform.id}>
                <Card>
                  <CardContent sx={{ textAlign: 'center' }}>
                    <Avatar
                      sx={{
                        bgcolor: platform.color,
                        width: 64,
                        height: 64,
                        mx: 'auto',
                        mb: 2
                      }}
                    >
                      <IconComponent sx={{ fontSize: 32 }} />
                    </Avatar>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 1 }}>
                      <Typography variant="h6">
                        {platform.name}
                      </Typography>
                      <Chip 
                        label={platform.badge}
                        size="small"
                        color={platform.realIntegration ? "success" : "default"}
                        sx={{ ml: 1 }}
                      />
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {platform.description}
                    </Typography>
                    {isConnected ? (
                      <Chip
                        label="Connected"
                        color="success"
                        icon={<CheckCircleIcon />}
                      />
                    ) : (
                      <Button
                        variant="contained"
                        onClick={() => {
                          setSelectedPlatform(platform.id);
                          setOpenDialog(true);
                        }}
                        sx={{ bgcolor: platform.color, '&:hover': { bgcolor: platform.color } }}
                      >
                        Connect {platform.name}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Analytics Tab */}
      {tabValue === 2 && (
        <Grid container spacing={3}>
          {getConnectedAccounts().length === 0 ? (
            <Grid item xs={12} key="no-analytics">
              <Alert severity="info">
                Connect social media accounts to view analytics
              </Alert>
            </Grid>
          ) : (
            getConnectedAccounts().map((account) => {
              const platformConfig = getPlatformConfig(account.platform);
              const accountAnalytics = analytics[account._id];
              const isLoading = loadingAnalytics[account._id];
              
              return (
                <Grid item xs={12} key={account._id}>
                  <Card>
                    <CardContent>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                        <Typography variant="h6">
                          Analytics - {account.displayName}
                        </Typography>
                        <Button
                          startIcon={<SyncIcon />}
                          onClick={() => fetchAnalytics(account._id)}
                          disabled={isLoading}
                        >
                          {isLoading ? 'Loading...' : 'Refresh'}
                        </Button>
                      </Box>
                      
                      {isLoading ? (
                        <Box display="flex" justifyContent="center" py={4}>
                          <CircularProgress />
                        </Box>
                      ) : accountAnalytics ? (
                        <Grid container spacing={3}>
                          <Grid item xs={12} md={6} key={`${account._id}-engagement`}>
                            <Paper sx={{ p: 2 }}>
                              <Typography variant="subtitle1" gutterBottom>
                                <TrendingUpIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                                Engagement
                              </Typography>
                              <List dense>
                                <ListItem>
                                  <ListItemText primary="Likes" secondary={(accountAnalytics?.engagement?.likes || 0).toLocaleString()} />
                                </ListItem>
                                <ListItem>
                                  <ListItemText primary="Shares" secondary={(accountAnalytics?.engagement?.shares || 0).toLocaleString()} />
                                </ListItem>
                                <ListItem>
                                  <ListItemText primary="Comments" secondary={(accountAnalytics?.engagement?.comments || 0).toLocaleString()} />
                                </ListItem>
                                <ListItem>
                                  <ListItemText primary="Impressions" secondary={(accountAnalytics?.engagement?.impressions || 0).toLocaleString()} />
                                </ListItem>
                              </List>
                            </Paper>
                          </Grid>
                          <Grid item xs={12} md={6} key={`${account._id}-growth`}>
                            <Paper sx={{ p: 2 }}>
                              <Typography variant="subtitle1" gutterBottom>
                                <PeopleIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                                Follower Growth
                              </Typography>
                              <List dense>
                                <ListItem>
                                  <ListItemText primary="New Followers" secondary={`+${accountAnalytics?.growth?.newFollowers || 0}`} />
                                </ListItem>
                                <ListItem>
                                  <ListItemText primary="Unfollowers" secondary={`-${accountAnalytics?.growth?.unfollowers || 0}`} />
                                </ListItem>
                                <ListItem>
                                  <ListItemText primary="Net Growth" secondary={`+${accountAnalytics?.growth?.netGrowth || 0}`} />
                                </ListItem>
                              </List>
                            </Paper>
                          </Grid>
                          <Grid item xs={12} md={6} key={`${account._id}-posting-times`}>
                            <Paper sx={{ p: 2 }}>
                              <Typography variant="subtitle1" gutterBottom>
                                <ScheduleIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                                Best Posting Times
                              </Typography>
                              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                {(accountAnalytics?.bestPostingTimes || []).map((time, index) => (
                                  <Chip key={index} label={time} variant="outlined" />
                                ))}
                              </Box>
                            </Paper>
                          </Grid>
                          <Grid item xs={12} md={6} key={`${account._id}-hashtags`}>
                            <Paper sx={{ p: 2 }}>
                              <Typography variant="subtitle1" gutterBottom>
                                <TagIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                                Top Hashtags
                              </Typography>
                              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                {(accountAnalytics?.topHashtags || []).map((tag, index) => (
                                  <Chip key={index} label={tag} color="primary" variant="outlined" />
                                ))}
                              </Box>
                            </Paper>
                          </Grid>
                        </Grid>
                      ) : (
                        <Alert severity="info">
                          Click "Refresh" to load analytics data
                        </Alert>
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              );
            })
          )}
        </Grid>
      )}

      {/* Connect Account Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Connect Social Media Account</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            {!selectedPlatform ? (
              <>
                <Typography variant="subtitle1" gutterBottom>
                  Choose a platform to connect:
                </Typography>
                <Grid container spacing={2}>
                  {platforms.map((platform) => {
                    const isConnected = accounts.some(acc => acc.platform === platform.id);
                    const IconComponent = platform.icon;
                    
                    return (
                      <Grid item xs={4} key={platform.id}>
                        <Button
                          fullWidth
                          variant={isConnected ? "outlined" : "contained"}
                          onClick={() => !isConnected && setSelectedPlatform(platform.id)}
                          disabled={isConnected}
                          sx={{
                            p: 2,
                            flexDirection: 'column',
                            bgcolor: !isConnected ? platform.color : undefined,
                            '&:hover': {
                              bgcolor: !isConnected ? platform.color : undefined
                            }
                          }}
                        >
                          <IconComponent sx={{ fontSize: 32, mb: 1 }} />
                          <Typography variant="caption">
                            {platform.name}
                            {isConnected && ' (Connected)'}
                          </Typography>
                        </Button>
                      </Grid>
                    );
                  })}
                </Grid>
              </>
            ) : (
              <>
                {selectedPlatform === 'twitter' ? (
                  <Alert severity="success" sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" gutterBottom>
                      🐦 Real Twitter Integration Available!
                    </Typography>
                    <Typography variant="body2">
                      Click "Connect Account" to authenticate with your real Twitter account. 
                      You'll be redirected to Twitter for OAuth authentication.
                    </Typography>
                    <Typography variant="caption" sx={{ mt: 1, display: 'block' }}>
                      Make sure you've configured your Twitter API credentials in the backend .env file.
                    </Typography>
                  </Alert>
                ) : (
                  <>
                    <Alert severity="info" sx={{ mb: 2 }}>
                      This is a demo implementation. In a real app, you would be redirected to {getPlatformConfig(selectedPlatform).name} for OAuth authentication.
                    </Alert>
                    <TextField
                      fullWidth
                      label="Username"
                      value={connectForm.username}
                      onChange={(e) => setConnectForm(prev => ({ ...prev, username: e.target.value }))}
                      placeholder="Enter your username"
                      required
                      sx={{ mb: 2 }}
                    />
                    <TextField
                      fullWidth
                      label="Display Name"
                      value={connectForm.displayName}
                      onChange={(e) => setConnectForm(prev => ({ ...prev, displayName: e.target.value }))}
                      placeholder="Enter display name (optional)"
                    />
                  </>
                )}
              </>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => {
            setOpenDialog(false);
            setSelectedPlatform('');
            setConnectForm({ username: '', displayName: '' });
          }}>
            Cancel
          </Button>
          {selectedPlatform && (
            <Button 
              onClick={handleConnectAccount} 
              variant="contained"
              disabled={selectedPlatform !== 'twitter' && !connectForm.username.trim()}
            >
              {selectedPlatform === 'twitter' ? 'Connect with Twitter OAuth' : 'Connect Account'}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default SocialAccounts;

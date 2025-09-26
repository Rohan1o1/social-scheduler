import React from 'react';
import { Box, Typography, Paper } from '@mui/material';

function Profile() {
  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Profile Settings
      </Typography>
      <Paper sx={{ p: 3, textAlign: 'center' }}>
        <Typography variant="h6" color="text.secondary">
          Profile management will be implemented here
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          Update your profile information and preferences
        </Typography>
      </Paper>
    </Box>
  );
}

export default Profile;

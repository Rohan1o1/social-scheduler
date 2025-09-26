import React from 'react';
import { Box, Typography, Paper } from '@mui/material';

function Analytics() {
  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Analytics & Insights
      </Typography>
      <Paper sx={{ p: 3, textAlign: 'center' }}>
        <Typography variant="h6" color="text.secondary">
          Analytics dashboard will be implemented here
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          View performance metrics and engagement analytics
        </Typography>
      </Paper>
    </Box>
  );
}

export default Analytics;

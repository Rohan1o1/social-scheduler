import React from 'react';
import { Box, Typography, Paper } from '@mui/material';

function Calendar() {
  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Content Calendar
      </Typography>
      <Paper sx={{ p: 3, textAlign: 'center' }}>
        <Typography variant="h6" color="text.secondary">
          Calendar component will be implemented here
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          This will show scheduled posts in a calendar interface
        </Typography>
      </Paper>
    </Box>
  );
}

export default Calendar;

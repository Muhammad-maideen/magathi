// Simple test to verify health insurance routes
const express = require('express');
const app = express();

// Test basic route
app.get('/api/health-insurance/test', (req, res) => {
  res.json({ success: true, message: 'Health Insurance API is working!' });
});

// Test POST route
app.post('/api/health-insurance', (req, res) => {
  console.log('POST request received:', req.body);
  res.json({ success: true, message: 'POST request received', data: req.body });
});

const PORT = 5002;
app.listen(PORT, () => {
  console.log(`Test server running on port ${PORT}`);
  console.log('Test GET: http://localhost:5002/api/health-insurance/test');
  console.log('Test POST: http://localhost:5002/api/health-insurance');
});

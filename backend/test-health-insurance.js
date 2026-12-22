const express = require('express');
const healthInsuranceRoutes = require('./src/routes/healthInsuranceRoutes');

const app = express();
app.use(express.json());
app.use('/api/health-insurance', healthInsuranceRoutes);

app.listen(3001, () => {
  console.log('Test server running on port 3001');
  
  // Test the route
  const http = require('http');
  const options = {
    hostname: 'localhost',
    port: 3001,
    path: '/api/health-insurance/test',
    method: 'GET'
  };
  
  const req = http.request(options, (res) => {
    console.log(`Status: ${res.statusCode}`);
    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });
    res.on('end', () => {
      console.log('Response:', data);
      process.exit(0);
    });
  });
  
  req.on('error', (error) => {
    console.error('Error:', error);
    process.exit(1);
  });
  
  req.end();
});
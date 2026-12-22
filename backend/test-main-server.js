const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config();

const app = express();

// Enhanced CORS configuration
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-requested-with'],
  credentials: true
}));

app.use(express.json());

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || "mongodb+srv://aikannanr_db_user:pCPPsNLJ78l2BHW9@magathi.ee0ktva.mongodb.net/?retryWrites=true&w=majority&appName=Magathi";

const mongooseOptions = {
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 30000,
  socketTimeoutMS: 45000,
  retryWrites: true,
  retryReads: true,
  connectTimeoutMS: 30000,
  bufferCommands: false
};

// Import routes
const healthInsuranceRoutes = require('./src/routes/healthInsuranceRoutes');

// API routes
app.use("/api/health-insurance", healthInsuranceRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "Test server is running"
  });
});

// Connect to MongoDB and start server
async function startServer() {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI, mongooseOptions);
    console.log('✅ Connected to MongoDB');
    
    const PORT = 5001;
    
    app.listen(PORT, () => {
      console.log(`🚀 Test server running on port ${PORT}`);
      
      // Test the health insurance route
      const http = require('http');
      const options = {
        hostname: 'localhost',
        port: PORT,
        path: '/api/health-insurance/test',
        method: 'GET'
      };
      
      const req = http.request(options, (res) => {
        console.log(`Health Insurance Test Status: ${res.statusCode}`);
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          console.log('Health Insurance Test Response:', data);
          
          // Test creating a policy
          const postOptions = {
            hostname: 'localhost',
            port: PORT,
            path: '/api/health-insurance',
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer mock-admin-token'
            }
          };
          
          const postData = JSON.stringify({
            policyName: 'Test Policy',
            policyType: 'Individual',
            coverageAmount: 500000,
            premium: 12000,
            duration: 1,
            description: 'Test policy description',
            provider: {
              name: 'Test Provider'
            }
          });
          
          const postReq = http.request(postOptions, (postRes) => {
            console.log(`Create Policy Test Status: ${postRes.statusCode}`);
            let postData = '';
            postRes.on('data', (chunk) => {
              postData += chunk;
            });
            postRes.on('end', () => {
              console.log('Create Policy Test Response:', postData);
              process.exit(0);
            });
          });
          
          postReq.on('error', (error) => {
            console.error('Create Policy Test Error:', error);
            process.exit(1);
          });
          
          postReq.write(postData);
          postReq.end();
        });
      });
      
      req.on('error', (error) => {
        console.error('Health Insurance Test Error:', error);
        process.exit(1);
      });
      
      req.end();
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

const mongoose = require('mongoose');
const Client = require('../models/Client');
const Payment = require('../models/Payment');
const Invoice = require('../models/Invoice');
const Query = require('../models/Query');
const User = require('../models/User');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/magathi', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const seedDashboardData = async () => {
  try {
    console.log('Starting to seed dashboard data...');

    // Clear existing data
    await Client.deleteMany({});
    await Payment.deleteMany({});
    await Invoice.deleteMany({});
    await Query.deleteMany({});

    // Create sample clients
    const clients = await Client.insertMany([
      {
        name: 'Sam Andrews',
        school: 'The Schools Platform',
        email: 'sam123@example.com',
        students: 3654,
        phone: '+1-555-0123',
        address: '123 Education St, Learning City',
        status: 'active',
        subscriptionPlan: 'premium'
      },
      {
        name: 'Chris Brown',
        school: 'Govt. High School',
        email: 'chris@example.com',
        students: 2156,
        phone: '+1-555-0124',
        address: '456 Government Ave, Capital City',
        status: 'active',
        subscriptionPlan: 'basic'
      },
      {
        name: 'Sarah Wilson',
        school: 'Private Academy',
        email: 'sarah@example.com',
        students: 1890,
        phone: '+1-555-0125',
        address: '789 Private Blvd, Elite Town',
        status: 'active',
        subscriptionPlan: 'standard'
      },
      {
        name: 'Mike Johnson',
        school: 'City College',
        email: 'mike@example.com',
        students: 4321,
        phone: '+1-555-0126',
        address: '321 College Rd, University City',
        status: 'active',
        subscriptionPlan: 'premium'
      },
      {
        name: 'Lisa Davis',
        school: 'Tech Institute',
        email: 'lisa@example.com',
        students: 2987,
        phone: '+1-555-0127',
        address: '654 Tech Park, Innovation Valley',
        status: 'active',
        subscriptionPlan: 'standard'
      }
    ]);

    console.log(`Created ${clients.length} clients`);

    // Create sample payments
    const payments = await Payment.insertMany([
      {
        clientId: clients[0]._id,
        description: 'AWS',
        amount: 150.00,
        paymentMethod: 'Credit Card',
        status: 'Pending',
        category: 'Service',
        paymentDate: new Date('2024-11-04T12:23:00Z')
      },
      {
        clientId: clients[1]._id,
        description: 'Figma',
        amount: 75.00,
        paymentMethod: 'Visa Card',
        status: 'Pending',
        category: 'Service',
        paymentDate: new Date('2024-11-03T10:15:00Z')
      },
      {
        clientId: clients[2]._id,
        description: 'GitHub',
        amount: 25.00,
        paymentMethod: 'Debit Card',
        status: 'Pending',
        category: 'Service',
        paymentDate: new Date('2024-11-02T14:45:00Z')
      },
      {
        clientId: clients[3]._id,
        description: 'Slack',
        amount: 100.00,
        paymentMethod: 'Credit Card',
        status: 'Pending',
        category: 'Service',
        paymentDate: new Date('2024-11-01T09:30:00Z')
      },
      {
        clientId: clients[4]._id,
        description: 'Zoom',
        amount: 200.00,
        paymentMethod: 'Visa Card',
        status: 'Pending',
        category: 'Service',
        paymentDate: new Date('2024-10-31T16:20:00Z')
      }
    ]);

    console.log(`Created ${payments.length} payments`);

    // Create sample invoices
    const invoices = await Invoice.insertMany([
      {
        clientId: clients[0]._id,
        clientName: 'The Schools Platform',
        amount: 1534.65,
        status: 'Sent',
        issueDate: new Date('2024-11-01'),
        dueDate: new Date('2024-12-01'),
        description: 'Monthly subscription fee',
        items: [{
          description: 'Premium Plan Subscription',
          quantity: 1,
          unitPrice: 1534.65,
          total: 1534.65
        }],
        subtotal: 1534.65,
        taxRate: 0,
        taxAmount: 0,
        total: 1534.65,
        createdBy: new mongoose.Types.ObjectId()
      },
      {
        clientId: clients[1]._id,
        clientName: 'Govt. High School',
        amount: 1534.65,
        status: 'Sent',
        issueDate: new Date('2024-11-01'),
        dueDate: new Date('2024-12-01'),
        description: 'Monthly subscription fee',
        items: [{
          description: 'Basic Plan Subscription',
          quantity: 1,
          unitPrice: 1534.65,
          total: 1534.65
        }],
        subtotal: 1534.65,
        taxRate: 0,
        taxAmount: 0,
        total: 1534.65,
        createdBy: new mongoose.Types.ObjectId()
      },
      {
        clientId: clients[2]._id,
        clientName: 'Private Academy',
        amount: 1534.65,
        status: 'Sent',
        issueDate: new Date('2024-11-01'),
        dueDate: new Date('2024-12-01'),
        description: 'Monthly subscription fee',
        items: [{
          description: 'Standard Plan Subscription',
          quantity: 1,
          unitPrice: 1534.65,
          total: 1534.65
        }],
        subtotal: 1534.65,
        taxRate: 0,
        taxAmount: 0,
        total: 1534.65,
        createdBy: new mongoose.Types.ObjectId()
      },
      {
        clientId: clients[3]._id,
        clientName: 'City College',
        amount: 1534.65,
        status: 'Sent',
        issueDate: new Date('2024-11-01'),
        dueDate: new Date('2024-12-01'),
        description: 'Monthly subscription fee',
        items: [{
          description: 'Premium Plan Subscription',
          quantity: 1,
          unitPrice: 1534.65,
          total: 1534.65
        }],
        subtotal: 1534.65,
        taxRate: 0,
        taxAmount: 0,
        total: 1534.65,
        createdBy: new mongoose.Types.ObjectId()
      },
      {
        clientId: clients[4]._id,
        clientName: 'Tech Institute',
        amount: 1534.65,
        status: 'Sent',
        issueDate: new Date('2024-11-01'),
        dueDate: new Date('2024-12-01'),
        description: 'Monthly subscription fee',
        items: [{
          description: 'Standard Plan Subscription',
          quantity: 1,
          unitPrice: 1534.65,
          total: 1534.65
        }],
        subtotal: 1534.65,
        taxRate: 0,
        taxAmount: 0,
        total: 1534.65,
        createdBy: new mongoose.Types.ObjectId()
      }
    ]);

    console.log(`Created ${invoices.length} invoices`);

    // Create sample queries
    const queries = await Query.insertMany([
      {
        clientId: clients[0]._id,
        clientName: 'Sam Andrews',
        subject: 'Login Issue',
        description: 'Unable to login to the platform, getting authentication error',
        category: 'Technical',
        priority: 'High',
        status: 'Open',
        tags: ['login', 'authentication', 'urgent']
      },
      {
        clientId: clients[1]._id,
        clientName: 'Chris Brown',
        subject: 'Payment Processing',
        description: 'Payment is not being processed correctly for monthly subscription',
        category: 'Billing',
        priority: 'Medium',
        status: 'In Progress',
        tags: ['payment', 'billing', 'subscription']
      },
      {
        clientId: clients[2]._id,
        clientName: 'Sarah Wilson',
        subject: 'Data Export',
        description: 'Need help exporting student data in CSV format',
        category: 'Feature Request',
        priority: 'Low',
        status: 'Resolved',
        tags: ['export', 'data', 'csv']
      },
      {
        clientId: clients[3]._id,
        clientName: 'Mike Johnson',
        subject: 'Account Access',
        description: 'Need to reset password and update account information',
        category: 'Account',
        priority: 'High',
        status: 'Open',
        tags: ['password', 'account', 'access']
      }
    ]);

    console.log(`Created ${queries.length} queries`);

    console.log('Dashboard data seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding dashboard data:', error);
    process.exit(1);
  }
};

// Run the seed function
seedDashboardData();

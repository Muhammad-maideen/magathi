const mongoose = require('mongoose');
const Plan = require('../models/Plan');
const User = require('../models/User');
require('dotenv').config();

const samplePlans = [
  {
    name: "Magathi Equity Fund",
    category: "Equity",
    riskLevel: "High",
    returns: 12.5,
    minInvestment: 5000,
    nav: 45.67,
    aum: 2500000000,
    expenseRatio: 1.2,
    rating: 4.5,
    fundManager: "Rajesh Kumar",
    launchDate: new Date("2015-03-15"),
    performance: [
      { month: 'Jan', value: 100 },
      { month: 'Feb', value: 105 },
      { month: 'Mar', value: 98 },
      { month: 'Apr', value: 112 },
      { month: 'May', value: 108 },
      { month: 'Jun', value: 125 },
      { month: 'Jul', value: 118 },
      { month: 'Aug', value: 135 },
      { month: 'Sep', value: 142 },
      { month: 'Oct', value: 138 },
      { month: 'Nov', value: 155 },
      { month: 'Dec', value: 162 }
    ],
    allocation: [
      { name: 'Large Cap', value: 40, color: '#53755d' },
      { name: 'Mid Cap', value: 30, color: '#6b8a6b' },
      { name: 'Small Cap', value: 20, color: '#8aab8a' },
      { name: 'Others', value: 10, color: '#a8c8a8' }
    ],
    description: "A diversified equity fund focusing on large and mid-cap stocks with strong growth potential."
  },
  {
    name: "Magathi Debt Fund",
    category: "Debt",
    riskLevel: "Low",
    returns: 7.8,
    minInvestment: 1000,
    nav: 12.34,
    aum: 1500000000,
    expenseRatio: 0.8,
    rating: 4.2,
    fundManager: "Priya Sharma",
    launchDate: new Date("2018-07-20"),
    performance: [
      { month: 'Jan', value: 100 },
      { month: 'Feb', value: 101 },
      { month: 'Mar', value: 102 },
      { month: 'Apr', value: 103 },
      { month: 'May', value: 104 },
      { month: 'Jun', value: 105 },
      { month: 'Jul', value: 106 },
      { month: 'Aug', value: 107 },
      { month: 'Sep', value: 108 },
      { month: 'Oct', value: 109 },
      { month: 'Nov', value: 110 },
      { month: 'Dec', value: 111 }
    ],
    allocation: [
      { name: 'Government Bonds', value: 50, color: '#53755d' },
      { name: 'Corporate Bonds', value: 30, color: '#6b8a6b' },
      { name: 'Money Market', value: 20, color: '#8aab8a' }
    ],
    description: "A conservative debt fund investing in high-quality government and corporate bonds."
  },
  {
    name: "Magathi Hybrid Fund",
    category: "Hybrid",
    riskLevel: "Medium",
    returns: 9.2,
    minInvestment: 2000,
    nav: 28.45,
    aum: 800000000,
    expenseRatio: 1.0,
    rating: 4.3,
    fundManager: "Amit Patel",
    launchDate: new Date("2016-11-10"),
    performance: [
      { month: 'Jan', value: 100 },
      { month: 'Feb', value: 102 },
      { month: 'Mar', value: 99 },
      { month: 'Apr', value: 105 },
      { month: 'May', value: 103 },
      { month: 'Jun', value: 108 },
      { month: 'Jul', value: 106 },
      { month: 'Aug', value: 112 },
      { month: 'Sep', value: 115 },
      { month: 'Oct', value: 113 },
      { month: 'Nov', value: 118 },
      { month: 'Dec', value: 120 }
    ],
    allocation: [
      { name: 'Equity', value: 60, color: '#53755d' },
      { name: 'Debt', value: 40, color: '#6b8a6b' }
    ],
    description: "A balanced hybrid fund providing growth through equity exposure while maintaining stability through debt instruments."
  },
  {
    name: "Magathi Large Cap Fund",
    category: "Equity",
    riskLevel: "Medium",
    returns: 10.8,
    minInvestment: 3000,
    nav: 38.92,
    aum: 1800000000,
    expenseRatio: 1.1,
    rating: 4.4,
    fundManager: "Sneha Reddy",
    launchDate: new Date("2017-05-12"),
    performance: [
      { month: 'Jan', value: 100 },
      { month: 'Feb', value: 103 },
      { month: 'Mar', value: 101 },
      { month: 'Apr', value: 108 },
      { month: 'May', value: 106 },
      { month: 'Jun', value: 112 },
      { month: 'Jul', value: 110 },
      { month: 'Aug', value: 115 },
      { month: 'Sep', value: 118 },
      { month: 'Oct', value: 116 },
      { month: 'Nov', value: 122 },
      { month: 'Dec', value: 125 }
    ],
    allocation: [
      { name: 'Large Cap', value: 80, color: '#53755d' },
      { name: 'Mid Cap', value: 15, color: '#6b8a6b' },
      { name: 'Others', value: 5, color: '#8aab8a' }
    ],
    description: "A large-cap focused equity fund investing in established companies with strong fundamentals."
  },
  {
    name: "Magathi Small Cap Fund",
    category: "Equity",
    riskLevel: "Very High",
    returns: 15.2,
    minInvestment: 5000,
    nav: 52.18,
    aum: 1200000000,
    expenseRatio: 1.5,
    rating: 4.6,
    fundManager: "Vikram Singh",
    launchDate: new Date("2019-09-08"),
    performance: [
      { month: 'Jan', value: 100 },
      { month: 'Feb', value: 108 },
      { month: 'Mar', value: 95 },
      { month: 'Apr', value: 115 },
      { month: 'May', value: 110 },
      { month: 'Jun', value: 125 },
      { month: 'Jul', value: 120 },
      { month: 'Aug', value: 135 },
      { month: 'Sep', value: 145 },
      { month: 'Oct', value: 140 },
      { month: 'Nov', value: 155 },
      { month: 'Dec', value: 168 }
    ],
    allocation: [
      { name: 'Small Cap', value: 70, color: '#53755d' },
      { name: 'Mid Cap', value: 25, color: '#6b8a6b' },
      { name: 'Others', value: 5, color: '#8aab8a' }
    ],
    description: "A high-risk, high-return small-cap fund targeting emerging companies with growth potential."
  },
  {
    name: "Magathi Liquid Fund",
    category: "Debt",
    riskLevel: "Very Low",
    returns: 5.5,
    minInvestment: 500,
    nav: 15.67,
    aum: 3000000000,
    expenseRatio: 0.3,
    rating: 4.0,
    fundManager: "Anita Gupta",
    launchDate: new Date("2014-01-15"),
    performance: [
      { month: 'Jan', value: 100 },
      { month: 'Feb', value: 100.5 },
      { month: 'Mar', value: 101 },
      { month: 'Apr', value: 101.5 },
      { month: 'May', value: 102 },
      { month: 'Jun', value: 102.5 },
      { month: 'Jul', value: 103 },
      { month: 'Aug', value: 103.5 },
      { month: 'Sep', value: 104 },
      { month: 'Oct', value: 104.5 },
      { month: 'Nov', value: 105 },
      { month: 'Dec', value: 105.5 }
    ],
    allocation: [
      { name: 'Money Market', value: 60, color: '#53755d' },
      { name: 'Government Securities', value: 30, color: '#6b8a6b' },
      { name: 'Corporate Bonds', value: 10, color: '#8aab8a' }
    ],
    description: "An ultra-low risk liquid fund for short-term investments and emergency funds."
  }
];

const seedPlans = async () => {
  try {
    // Connect to MongoDB
    const MONGODB_URI = process.env.MONGODB_URI || "mongodb+srv://smartxoft_db_user:BOVEZPEnYq6jCN14@magathi.1se1qfv.mongodb.net/?retryWrites=true&w=majority&appName=magathi";
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("✅ Connected to MongoDB");

    // Clear existing plans
    await Plan.deleteMany({});
    console.log("🗑️ Cleared existing plans");

    // Find admin user
    const adminUser = await User.findOne({ role: 'admin' });
    if (!adminUser) {
      console.log("❌ No admin user found. Please create an admin user first.");
      process.exit(1);
    }

    // Add admin user ID to each plan
    const plansWithAdmin = samplePlans.map(plan => ({
      ...plan,
      createdBy: adminUser._id
    }));

    // Insert sample plans
    await Plan.insertMany(plansWithAdmin);
    console.log(`✅ Seeded ${samplePlans.length} plans successfully`);

    process.exit(0);
  } catch (error) {
    console.error("❌ Error seeding plans:", error);
    process.exit(1);
  }
};

seedPlans();


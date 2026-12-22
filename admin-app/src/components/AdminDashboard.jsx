import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { FaPlus, FaEdit, FaTrash, FaShieldAlt, FaNewspaper, FaChartLine, FaEnvelope, FaUsers, FaBell, FaHeartbeat, FaChartBar, FaCog } from 'react-icons/fa';
import PlanService from '../services/planService';
import BlogService from '../services/blogService';
import ContactService from '../services/contactService';
import AdminService from '../services/adminService';
import HealthInsuranceService from '../services/healthInsuranceService';
import AnalyticsService from '../services/analyticsService';
import SettingsService from '../services/settingsService';
import AdminHeader from '../components/AdminHeader';

const AdminDashboard = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('plans');
  const [plans, setPlans] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [users, setUsers] = useState([]);
  const [healthPolicies, setHealthPolicies] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [settings, setSettings] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [editingBlog, setEditingBlog] = useState(null);
  const [planFormData, setPlanFormData] = useState({
    name: '',
    category: 'Equity',
    riskLevel: 'Medium',
    returns: 0,
    minInvestment: 0,
    nav: 0,
    aum: 0,
    expenseRatio: 0,
    rating: 0,
    fundManager: '',
    launchDate: '',
    description: ''
  });
  const [blogFormData, setBlogFormData] = useState({
    title: '',
    content: '',
    excerpt: '',
    category: 'Investment',
    tags: '',
    featuredImage: '',
    status: 'draft'
  });

  useEffect(() => {
    if (activeTab === 'plans') {
      fetchPlans();
    } else if (activeTab === 'blogs') {
      fetchBlogs();
    } else if (activeTab === 'contacts') {
      fetchContacts();
    } else if (activeTab === 'users') {
      fetchUsers();
    } else if (activeTab === 'health-insurance') {
      fetchHealthPolicies();
    } else if (activeTab === 'analytics') {
      fetchAnalytics();
    } else if (activeTab === 'settings') {
      fetchSettings();
    }
    // Always fetch notifications
    fetchNotifications();
  }, [activeTab]);

  const fetchPlans = async () => {
    try {
      setLoading(true);
      const response = await PlanService.getAllPlans();
      setPlans(response.data || []);
    } catch (error) {
      console.error('Error fetching plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchBlogs = async () => {
    try {
      setLoading(true);
      const response = await BlogService.getAllBlogs();
      // Handle different response structures
      if (response && response.blogs) {
        setBlogs(Array.isArray(response.blogs) ? response.blogs : []);
      } else if (Array.isArray(response)) {
        setBlogs(response);
      } else {
        setBlogs([]);
      }
    } catch (error) {
      // Only log non-connection errors
      const isConnectionError = error.message?.includes('Failed to fetch') || 
                               error.message?.includes('ERR_CONNECTION_REFUSED') ||
                               error.message?.includes('NetworkError') ||
                               error.message?.includes('ERR_NETWORK') ||
                               error.message?.includes('timeout');
      if (!isConnectionError && process.env.NODE_ENV === 'development') {
        console.error('Error fetching blogs:', error);
      }
      // Set empty array to prevent undefined errors
      setBlogs([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchContacts = async () => {
    try {
      setLoading(true);
      const response = await ContactService.getAllContacts();
      if (response.success) {
        setContacts(response.data.contacts || []);
      }
    } catch (error) {
      console.error('Error fetching contacts:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await AdminService.getAllUsers();
      if (response.users) {
        // Filter out admin users to show only regular users
        const regularUsers = response.users.filter(user => !user.isAdmin);
        setUsers(regularUsers);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchHealthPolicies = async () => {
    try {
      setLoading(true);
      const response = await HealthInsuranceService.getAllPolicies();
      if (response.success) {
        setHealthPolicies(response.data.policies || []);
      }
    } catch (error) {
      console.error('Error fetching health insurance policies:', error);
      setHealthPolicies([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const response = await AnalyticsService.getAnalytics('30d');
      setAnalytics(response);
    } catch (error) {
      console.error('Error fetching analytics:', error);
      setAnalytics(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const response = await SettingsService.getSettings();
      setSettings(response);
    } catch (error) {
      console.error('Error fetching settings:', error);
      setSettings(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await AdminService.getNotifications();
      if (response.notifications) {
        setNotifications(response.notifications);
        setUnreadCount(response.unreadCount || 0);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  const handlePlanInputChange = (e) => {
    const { name, value } = e.target;
    setPlanFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleBlogInputChange = (e) => {
    const { name, value } = e.target;
    setBlogFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePlanSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      if (editingPlan) {
        await PlanService.updatePlan(editingPlan._id, planFormData, token);
        alert('Plan updated successfully!');
      } else {
        await PlanService.createPlan(planFormData, token);
        alert('Plan created successfully!');
      }
      
      setShowAddForm(false);
      setEditingPlan(null);
      setPlanFormData({
        name: '',
        category: 'Equity',
        riskLevel: 'Medium',
        returns: 0,
        minInvestment: 0,
        nav: 0,
        aum: 0,
        expenseRatio: 0,
        rating: 0,
        fundManager: '',
        launchDate: '',
        description: ''
      });
      fetchPlans();
    } catch (error) {
      console.error('Error saving plan:', error);
      alert('Error saving plan. Please try again.');
    }
  };

  const handleBlogSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const blogData = {
        ...blogFormData,
        tags: blogFormData.tags ? blogFormData.tags.split(',').map(tag => tag.trim()).filter(tag => tag) : []
      };
      
      if (editingBlog) {
        await BlogService.updateBlog(editingBlog._id, blogData, token);
        alert('Blog updated successfully!');
      } else {
        await BlogService.createBlog(blogData, token);
        alert('Blog created successfully!');
      }
      
      setShowAddForm(false);
      setEditingBlog(null);
      setBlogFormData({
        title: '',
        content: '',
        excerpt: '',
        category: 'Investment',
        tags: '',
        featuredImage: '',
        status: 'draft'
      });
      fetchBlogs();
    } catch (error) {
      console.error('Error saving blog:', error);
      // Extract detailed error message
      let errorMessage = 'Error saving blog. Please try again.';
      
      if (error.message) {
        errorMessage = error.message;
      }
      
      // Add validation errors if present
      if (error.errors && Array.isArray(error.errors) && error.errors.length > 0) {
        errorMessage += `\n\nValidation errors:\n${error.errors.join('\n')}`;
      }
      
      // Add missing fields if present
      if (error.missingFields) {
        const missing = Object.entries(error.missingFields)
          .filter(([_, isMissing]) => isMissing)
          .map(([field]) => field)
          .join(', ');
        if (missing) {
          errorMessage += `\n\nMissing required fields: ${missing}`;
        }
      }
      
      alert(`Error: ${errorMessage}`);
    }
  };

  const handlePlanEdit = (plan) => {
    setEditingPlan(plan);
    setPlanFormData({
      name: plan.name,
      category: plan.category,
      riskLevel: plan.riskLevel,
      returns: plan.returns,
      minInvestment: plan.minInvestment,
      nav: plan.nav,
      aum: plan.aum,
      expenseRatio: plan.expenseRatio,
      rating: plan.rating,
      fundManager: plan.fundManager,
      launchDate: plan.launchDate ? new Date(plan.launchDate).toISOString().split('T')[0] : '',
      description: plan.description || ''
    });
    setShowAddForm(true);
  };

  const handleBlogEdit = (blog) => {
    setEditingBlog(blog);
    setBlogFormData({
      title: blog.title,
      content: blog.content,
      excerpt: blog.excerpt,
      category: blog.category,
      tags: blog.tags ? blog.tags.join(', ') : '',
      featuredImage: blog.featuredImage || '',
      status: blog.status
    });
    setShowAddForm(true);
  };

  const handlePlanDelete = async (planId) => {
    if (window.confirm('Are you sure you want to delete this plan?')) {
      try {
        const token = localStorage.getItem('token');
        await PlanService.deletePlan(planId, token);
        alert('Plan deleted successfully!');
        fetchPlans();
      } catch (error) {
        console.error('Error deleting plan:', error);
        alert('Error deleting plan. Please try again.');
      }
    }
  };

  const handleBlogDelete = async (blogId) => {
    if (window.confirm('Are you sure you want to delete this blog?')) {
      try {
        const token = localStorage.getItem('token');
        await BlogService.deleteBlog(blogId, token);
        alert('Blog deleted successfully!');
        fetchBlogs();
      } catch (error) {
        console.error('Error deleting blog:', error);
        const errorMessage = error.message || 'Error deleting blog. Please try again.';
        alert(errorMessage);
      }
    }
  };

  const handleUserStatusToggle = async (user) => {
    if (window.confirm(`Are you sure you want to ${user.isActive ? 'deactivate' : 'activate'} this user?`)) {
      try {
        await AdminService.updateUserStatus(user._id, !user.isActive);
        alert(`User ${!user.isActive ? 'activated' : 'deactivated'} successfully!`);
        fetchUsers(); // Refresh the list
      } catch (error) {
        console.error('Error updating user status:', error);
        alert('Error updating user status. Please try again.');
      }
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Show access denied if not admin
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full mx-4">
          <div className="bg-white rounded-xl shadow-lg p-8 text-center">
            <div className="flex justify-center mb-6">
              <FaShieldAlt className="h-16 w-16 text-red-500" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
            <p className="text-gray-600 mb-6">
              You don't have permission to access the admin dashboard. This area is restricted to administrators only.
            </p>
            <div className="space-y-3">
              <button
                onClick={() => navigate('/')}
                className="w-full bg-[#53755d] text-white py-3 px-4 rounded-lg hover:bg-[#3e5d49] transition-colors font-semibold"
              >
                Go to Home
              </button>
              <button
                onClick={() => navigate('/mutual-funds-plan')}
                className="w-full border border-[#53755d] text-[#53755d] py-3 px-4 rounded-lg hover:bg-[#53755d] hover:text-white transition-colors font-semibold"
              >
                View Plans
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Admin Header */}
      <AdminHeader 
        notifications={notifications}
        unreadCount={unreadCount}
        onNotificationClick={fetchNotifications}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tab Navigation */}
        <div className="mb-6">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('plans')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'plans'
                    ? 'border-[#53755d] text-[#53755d]'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <FaChartLine className="inline h-4 w-4 mr-2" />
                Mutual Fund Plans
              </button>
              <button
                onClick={() => setActiveTab('blogs')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'blogs'
                    ? 'border-[#53755d] text-[#53755d]'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <FaNewspaper className="inline h-4 w-4 mr-2" />
                Blog Posts
              </button>
              <button
                onClick={() => setActiveTab('contacts')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'contacts'
                    ? 'border-[#53755d] text-[#53755d]'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <FaEnvelope className="inline h-4 w-4 mr-2" />
                Contact Messages
              </button>
              <button
                onClick={() => setActiveTab('users')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'users'
                    ? 'border-[#53755d] text-[#53755d]'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <FaUsers className="inline h-4 w-4 mr-2" />
                User Management
              </button>
              <button
                onClick={() => setActiveTab('health-insurance')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'health-insurance'
                    ? 'border-[#53755d] text-[#53755d]'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <FaHeartbeat className="inline h-4 w-4 mr-2" />
                Health Insurance
              </button>
              <button
                onClick={() => setActiveTab('analytics')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'analytics'
                    ? 'border-[#53755d] text-[#53755d]'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <FaChartBar className="inline h-4 w-4 mr-2" />
                Analytics
              </button>
              <button
                onClick={() => setActiveTab('settings')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'settings'
                    ? 'border-[#53755d] text-[#53755d]'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <FaCog className="inline h-4 w-4 mr-2" />
                Settings
              </button>
            </nav>
          </div>
        </div>

        {/* Add Button - Only show for plans and blogs */}
        {activeTab !== 'contacts' && (
          <div className="mb-6">
            <button
              onClick={() => {
                setShowAddForm(true);
                if (activeTab === 'plans') {
                  setEditingPlan(null);
                  setPlanFormData({
                    name: '',
                    category: 'Equity',
                    riskLevel: 'Medium',
                    returns: 0,
                    minInvestment: 0,
                    nav: 0,
                    aum: 0,
                    expenseRatio: 0,
                    rating: 0,
                    fundManager: '',
                    launchDate: '',
                    description: ''
                  });
                } else {
                  setEditingBlog(null);
                  setBlogFormData({
                    title: '',
                    content: '',
                    excerpt: '',
                    category: 'Investment',
                    tags: '',
                    featuredImage: '',
                    status: 'draft'
                  });
                }
              }}
              className="flex items-center px-4 py-2 bg-[#53755d] text-white rounded-lg hover:bg-[#3e5d49] transition-colors"
            >
              <FaPlus className="h-4 w-4 mr-2" />
              Add New {activeTab === 'plans' ? 'Plan' : 'Blog Post'}
            </button>
          </div>
        )}

        {/* Add/Edit Form */}
        {showAddForm && (
          <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">
              {activeTab === 'plans' 
                ? (editingPlan ? 'Edit Plan' : 'Add New Plan')
                : (editingBlog ? 'Edit Blog Post' : 'Add New Blog Post')
              }
            </h2>
            
            {activeTab === 'plans' ? (
              <form onSubmit={handlePlanSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Plan Name</label>
                <input
                  type="text"
                  name="name"
                  value={planFormData.name}
                  onChange={handlePlanInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                <select
                  name="category"
                  value={planFormData.category}
                  onChange={handlePlanInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                >
                  <option value="Equity">Equity</option>
                  <option value="Debt">Debt</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Large Cap">Large Cap</option>
                  <option value="Small Cap">Small Cap</option>
                  <option value="Liquid">Liquid</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Risk Level</label>
                <select
                  name="riskLevel"
                  value={planFormData.riskLevel}
                  onChange={handlePlanInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                >
                  <option value="Very Low">Very Low</option>
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Very High">Very High</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Expected Returns (%)</label>
                <input
                  type="number"
                  name="returns"
                  value={planFormData.returns}
                  onChange={handlePlanInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                  step="0.1"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Minimum Investment (₹)</label>
                <input
                  type="number"
                  name="minInvestment"
                  value={planFormData.minInvestment}
                  onChange={handlePlanInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Current NAV (₹)</label>
                <input
                  type="number"
                  name="nav"
                  value={planFormData.nav}
                  onChange={handlePlanInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                  step="0.01"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">AUM (₹)</label>
                <input
                  type="number"
                  name="aum"
                  value={planFormData.aum}
                  onChange={handlePlanInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Expense Ratio (%)</label>
                <input
                  type="number"
                  name="expenseRatio"
                  value={planFormData.expenseRatio}
                  onChange={handlePlanInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                  step="0.1"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Rating (1-5)</label>
                <input
                  type="number"
                  name="rating"
                  value={planFormData.rating}
                  onChange={handlePlanInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                  min="1"
                  max="5"
                  step="0.1"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Fund Manager</label>
                <input
                  type="text"
                  name="fundManager"
                  value={planFormData.fundManager}
                  onChange={handlePlanInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Launch Date</label>
                <input
                  type="date"
                  name="launchDate"
                  value={planFormData.launchDate}
                  onChange={handlePlanInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  name="description"
                  value={planFormData.description}
                  onChange={handlePlanInputChange}
                  rows="3"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                />
              </div>

              <div className="md:col-span-2 flex space-x-4">
                <button
                  type="submit"
                  className="px-6 py-2 bg-[#53755d] text-white rounded-lg hover:bg-[#3e5d49] transition-colors"
                >
                  {editingPlan ? 'Update Plan' : 'Create Plan'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setEditingPlan(null);
                  }}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
            ) : (
              <form onSubmit={handleBlogSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Title</label>
                  <input
                    type="text"
                    name="title"
                    value={blogFormData.title}
                    onChange={handleBlogInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                  <select
                    name="category"
                    value={blogFormData.category}
                    onChange={handleBlogInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                  >
                    <option value="Investment">Investment</option>
                    <option value="Mutual Funds">Mutual Funds</option>
                    <option value="Financial Planning">Financial Planning</option>
                    <option value="Market Analysis">Market Analysis</option>
                    <option value="Tax Planning">Tax Planning</option>
                    <option value="Retirement">Retirement</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                  <select
                    name="status"
                    value={blogFormData.status}
                    onChange={handleBlogInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Excerpt</label>
                  <textarea
                    name="excerpt"
                    value={blogFormData.excerpt}
                    onChange={handleBlogInputChange}
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                    placeholder="Brief description of the blog post..."
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Content</label>
                  <textarea
                    name="content"
                    value={blogFormData.content}
                    onChange={handleBlogInputChange}
                    rows="8"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                    placeholder="Write your blog post content here..."
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tags (comma separated)</label>
                  <input
                    type="text"
                    name="tags"
                    value={blogFormData.tags}
                    onChange={handleBlogInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                    placeholder="investment, mutual funds, finance"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Featured Image URL</label>
                  <input
                    type="url"
                    name="featuredImage"
                    value={blogFormData.featuredImage}
                    onChange={handleBlogInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                    placeholder="https://example.com/image.jpg"
                  />
                </div>

                <div className="md:col-span-2 flex space-x-4">
                  <button
                    type="submit"
                    className="px-6 py-2 bg-[#53755d] text-white rounded-lg hover:bg-[#3e5d49] transition-colors"
                  >
                    {editingBlog ? 'Update Blog Post' : 'Create Blog Post'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddForm(false);
                      setEditingBlog(null);
                    }}
                    className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Content List */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">
              {activeTab === 'plans' ? `All Plans (${plans.length})` : 
               activeTab === 'blogs' ? `All Blog Posts (${blogs.length})` : 
               activeTab === 'contacts' ? `Contact Messages (${contacts.length})` :
               activeTab === 'users' ? `User Management (${users.length})` :
               activeTab === 'health-insurance' ? `Health Insurance Policies (${healthPolicies.length})` :
               activeTab === 'analytics' ? `Analytics Dashboard` :
               `Settings`}
            </h2>
          </div>
          
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#53755d]"></div>
              <span className="ml-3 text-gray-600">Loading {activeTab}...</span>
            </div>
          ) : activeTab === 'plans' ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Risk</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Returns</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Min Investment</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rating</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {plans.map((plan) => (
                    <tr key={plan._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{plan.name}</div>
                        <div className="text-sm text-gray-500">{plan.fundManager}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{plan.category}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          plan.riskLevel === 'Very High' ? 'bg-red-100 text-red-800' :
                          plan.riskLevel === 'High' ? 'bg-red-100 text-red-800' :
                          plan.riskLevel === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                          plan.riskLevel === 'Low' ? 'bg-green-100 text-green-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {plan.riskLevel}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 font-semibold">{plan.returns}%</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{plan.minInvestment.toLocaleString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{plan.rating}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handlePlanEdit(plan)}
                            className="text-[#53755d] hover:text-[#3e5d49]"
                            title="Edit"
                          >
                            <FaEdit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handlePlanDelete(plan._id)}
                            className="text-red-600 hover:text-red-800"
                            title="Delete"
                          >
                            <FaTrash className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : activeTab === 'blogs' ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Views</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Likes</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {blogs && blogs.length > 0 ? blogs.map((blog) => (
                    <tr key={blog._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{blog.title}</div>
                        <div className="text-sm text-gray-500 truncate max-w-xs">{blog.excerpt}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{blog.category}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          blog.status === 'published' ? 'bg-green-100 text-green-800' :
                          blog.status === 'draft' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {blog.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{blog.views || 0}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{blog.likes || 0}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(blog.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleBlogEdit(blog)}
                            className="text-[#53755d] hover:text-[#3e5d49]"
                            title="Edit"
                          >
                            <FaEdit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleBlogDelete(blog._id)}
                            className="text-red-600 hover:text-red-800"
                            title="Delete"
                          >
                            <FaTrash className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan="7" className="px-6 py-8 text-center text-gray-500">
                        {loading ? 'Loading blogs...' : 'No blogs found. Click "Add New Blog Post" to create one.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : activeTab === 'contacts' ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Subject</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {contacts.map((contact) => (
                    <tr key={contact._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{contact.firstName} {contact.lastName}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{contact.email}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{contact.phone}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 max-w-xs truncate">{contact.subject}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          contact.status === 'new' ? 'bg-blue-100 text-blue-800' :
                          contact.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800' :
                          contact.status === 'resolved' ? 'bg-green-100 text-green-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {contact.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(contact.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => {
                              // View contact details
                              alert(`Name: ${contact.firstName} ${contact.lastName}\nEmail: ${contact.email}\nPhone: ${contact.phone}\nSubject: ${contact.subject}\nMessage: ${contact.message || 'No message'}\nStatus: ${contact.status}`);
                            }}
                            className="text-[#53755d] hover:text-[#3e5d49]"
                            title="View Details"
                          >
                            <FaEdit className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : activeTab === 'users' ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Login</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Login Count</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {users.map((user) => (
                    <tr key={user._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{user.firstName} {user.lastName}</div>
                        <div className="text-sm text-gray-500">ID: {user._id.slice(-8)}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{user.email}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{user.phone || 'N/A'}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          user.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {user.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'Never'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{user.loginCount || 0}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleUserStatusToggle(user)}
                            className={`px-3 py-1 text-xs rounded-full ${
                              user.isActive 
                                ? 'bg-red-100 text-red-800 hover:bg-red-200' 
                                : 'bg-green-100 text-green-800 hover:bg-green-200'
                            }`}
                            title={user.isActive ? 'Deactivate User' : 'Activate User'}
                          >
                            {user.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : activeTab === 'health-insurance' ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Policy Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Provider</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Coverage</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Premium</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {healthPolicies.map((policy) => (
                    <tr key={policy._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{policy.policyName}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{policy.provider?.name || 'N/A'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{policy.policyType}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{policy.coverageAmount?.toLocaleString() || '0'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{policy.premium?.toLocaleString() || '0'}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          policy.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}>
                          {policy.status || 'inactive'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : activeTab === 'analytics' ? (
            <div className="p-6">
              {analytics ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h3 className="text-sm font-medium text-gray-600">Total Analytics</h3>
                      <p className="text-2xl font-bold text-blue-600">{analytics.total || 0}</p>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg">
                      <h3 className="text-sm font-medium text-gray-600">Period</h3>
                      <p className="text-2xl font-bold text-green-600">{analytics.period || '30d'}</p>
                    </div>
                    <div className="bg-purple-50 p-4 rounded-lg">
                      <h3 className="text-sm font-medium text-gray-600">Chart Data Points</h3>
                      <p className="text-2xl font-bold text-purple-600">{analytics.chartData?.length || 0}</p>
                    </div>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h3 className="text-sm font-medium text-gray-700 mb-2">Analytics Data</h3>
                    <div className="text-sm text-gray-600">
                      {analytics.analytics && analytics.analytics.length > 0 ? (
                        <p>Found {analytics.analytics.length} analytics records</p>
                      ) : (
                        <p>No analytics data available</p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-500">No analytics data available</p>
                </div>
              )}
            </div>
          ) : activeTab === 'settings' ? (
            <div className="p-6">
              {settings ? (
                <div className="space-y-4">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h3 className="text-sm font-medium text-gray-700 mb-2">Settings</h3>
                    <pre className="text-xs text-gray-600 overflow-x-auto">
                      {JSON.stringify(settings, null, 2)}
                    </pre>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-500">No settings data available</p>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;

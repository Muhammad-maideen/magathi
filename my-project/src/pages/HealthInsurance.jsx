import React, { useState, useEffect } from 'react';
import { FaHeart, FaShieldAlt, FaHospital, FaUserMd, FaPhone, FaCheckCircle, FaStar, FaSearch, FaFilter, FaUser, FaUsers, FaPlus, FaMinus } from 'react-icons/fa';
import HealthInsuranceService from '../services/healthInsuranceService';
import HeaderNav from '../components/HeaderNav';
import Footer from '../components/Footer';
import PlanDetailsModal from '../components/PlanDetailsModal';

const HealthInsurance = () => {
  const [policies, setPolicies] = useState([]);
  const [filteredPolicies, setFilteredPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedCoverage, setSelectedCoverage] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  
  // Self/Family selection state
  const [policyType, setPolicyType] = useState('self');
  const [selfDetails, setSelfDetails] = useState({
    name: '',
    age: '',
    mobile: '',
    email: '',
    coverageAmount: '',
    medicalHistory: ''
  });
  const [familyMembers, setFamilyMembers] = useState([
    { name: '', age: '', relationship: '', mobile: '' }
  ]);
  const [showPlanDetails, setShowPlanDetails] = useState(false);
  const [selectedPolicy, setSelectedPolicy] = useState(null);

  const policyTypes = ['All', 'Individual', 'Family', 'Group', 'Senior Citizen', 'Maternity', 'Critical Illness'];
  const coverageRanges = ['All', '0-5L', '5L-10L', '10L-25L', '25L-50L', '50L+'];

  useEffect(() => {
    fetchPolicies();
  }, []);

  useEffect(() => {
    filterPolicies();
  }, [policies, searchTerm, selectedType, selectedCoverage]);

  const fetchPolicies = async () => {
    try {
      setLoading(true);
      const response = await HealthInsuranceService.getAllPolicies();
      setPolicies(response.data.policies || []);
    } catch (error) {
      console.error('Error fetching health insurance policies:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterPolicies = () => {
    let filtered = policies;

    if (searchTerm) {
      filtered = filtered.filter(policy =>
        policy.policyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        policy.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        policy.provider.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (selectedType && selectedType !== 'All') {
      filtered = filtered.filter(policy => policy.policyType === selectedType);
    }

    if (selectedCoverage && selectedCoverage !== 'All') {
      filtered = filtered.filter(policy => {
        const coverage = policy.coverageAmount;
        switch (selectedCoverage) {
          case '0-5L':
            return coverage >= 0 && coverage <= 500000;
          case '5L-10L':
            return coverage > 500000 && coverage <= 1000000;
          case '10L-25L':
            return coverage > 1000000 && coverage <= 2500000;
          case '25L-50L':
            return coverage > 2500000 && coverage <= 5000000;
          case '50L+':
            return coverage > 5000000;
          default:
            return true;
        }
      });
    }

    setFilteredPolicies(filtered);
  };

  const handleInquiry = async (policyId) => {
    try {
      await HealthInsuranceService.incrementInquiry(policyId);
      alert('Thank you for your interest! We will contact you soon.');
    } catch (error) {
      console.error('Error submitting inquiry:', error);
      alert('Error submitting inquiry. Please try again.');
    }
  };

  const handleViewDetails = (policy) => {
    setSelectedPolicy(policy);
    setShowPlanDetails(true);
  };

  const getCoverageRange = (amount) => {
    if (amount >= 0 && amount <= 500000) return '0-5L';
    if (amount > 500000 && amount <= 1000000) return '5L-10L';
    if (amount > 1000000 && amount <= 2500000) return '10L-25L';
    if (amount > 2500000 && amount <= 5000000) return '25L-50L';
    return '50L+';
  };

  // Handle self details form
  const handleSelfDetailsChange = (field, value) => {
    setSelfDetails(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Handle family member changes
  const handleFamilyMemberChange = (index, field, value) => {
    setFamilyMembers(prev => prev.map((member, i) => 
      i === index ? { ...member, [field]: value } : member
    ));
  };

  // Add new family member
  const addFamilyMember = () => {
    setFamilyMembers(prev => [...prev, { name: '', age: '', relationship: '', mobile: '' }]);
  };

  // Remove family member
  const removeFamilyMember = (index) => {
    if (familyMembers.length > 1) {
      setFamilyMembers(prev => prev.filter((_, i) => i !== index));
    }
  };

  const renderStars = (rating) => {
    return Array.from({ length: 5 }, (_, index) => (
      <FaStar
        key={index}
        className={`h-4 w-4 ${index < rating ? 'text-yellow-400' : 'text-gray-300'}`}
      />
    ));
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Navigation */}
      <HeaderNav />
      {/* Hero Section */}
      <section className="relative py-24 bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 to-black/40"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/30"></div>
        <div className="relative z-10 container mx-auto px-4">
          <div className="text-center text-white max-w-4xl mx-auto">
            <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-r from-white to-green-200 bg-clip-text text-transparent">
              Health Insurance
            </h1>
            <p className="text-lg md:text-xl text-gray-200 mb-8 leading-relaxed">
              Comprehensive health coverage for you and your family
            </p>
            <nav className="flex flex-wrap justify-center items-center space-x-2 md:space-x-3 text-sm md:text-base bg-white/10 backdrop-blur-sm rounded-full px-4 md:px-6 py-2 md:py-3 inline-flex">
              <a href="/" className="hover:text-green-300 transition-colors">Home</a>
              <span className="text-gray-400">/</span>
              <a href="/services" className="hover:text-green-300 transition-colors">Services</a>
              <span className="text-gray-400">/</span>
              <span className="text-green-300 font-medium">Health Insurance</span>
            </nav>
          </div>
        </div>
      </section>
      {/* Policy Type Selection & Form Section */}
      <div className="bg-white py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            {/* Policy Type Selection */}
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-gray-900 mb-4">Choose Your Coverage</h2>
              <p className="text-lg text-gray-600 mb-8">Select whether you need coverage for yourself or your family</p>
              
              <div className="flex justify-center">
                <div className="bg-gray-100 rounded-2xl p-2 inline-flex">
                  <button
                    onClick={() => setPolicyType('self')}
                    className={`flex items-center gap-3 px-8 py-4 rounded-xl font-semibold transition-all duration-300 ${
                      policyType === 'self'
                        ? 'bg-[#53755d] text-white shadow-lg'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <FaUser className="h-5 w-5" />
                    Self Coverage
                  </button>
                  <button
                    onClick={() => setPolicyType('family')}
                    className={`flex items-center gap-3 px-8 py-4 rounded-xl font-semibold transition-all duration-300 ${
                      policyType === 'family'
                        ? 'bg-[#53755d] text-white shadow-lg'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <FaUsers className="h-5 w-5" />
                    Family Coverage
                  </button>
                </div>
              </div>
            </div>

            {/* Dynamic Form Section */}
            <div className="bg-gray-50 rounded-2xl p-8 shadow-sm">
              {policyType === 'self' ? (
                <div className="space-y-6">
                  <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-3">
                    <FaUser className="h-6 w-6 text-[#53755d]" />
                    Personal Details
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Full Name</label>
                      <input
                        type="text"
                        value={selfDetails.name}
                        onChange={(e) => handleSelfDetailsChange('name', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                        placeholder="Enter your full name"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Age</label>
                      <input
                        type="number"
                        value={selfDetails.age}
                        onChange={(e) => handleSelfDetailsChange('age', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                        placeholder="Enter your age"
                        min="18"
                        max="80"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Mobile Number</label>
                      <input
                        type="tel"
                        value={selfDetails.mobile}
                        onChange={(e) => handleSelfDetailsChange('mobile', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                        placeholder="Enter mobile number"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Email Address</label>
                      <input
                        type="email"
                        value={selfDetails.email}
                        onChange={(e) => handleSelfDetailsChange('email', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                        placeholder="Enter email address"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Coverage Amount (₹)</label>
                      <select
                        value={selfDetails.coverageAmount}
                        onChange={(e) => handleSelfDetailsChange('coverageAmount', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                      >
                        <option value="">Select coverage amount</option>
                        <option value="500000">₹5 Lakhs</option>
                        <option value="1000000">₹10 Lakhs</option>
                        <option value="2500000">₹25 Lakhs</option>
                        <option value="5000000">₹50 Lakhs</option>
                        <option value="10000000">₹1 Crore</option>
                      </select>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Medical History</label>
                      <select
                        value={selfDetails.medicalHistory}
                        onChange={(e) => handleSelfDetailsChange('medicalHistory', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                      >
                        <option value="">Select medical history</option>
                        <option value="none">No medical history</option>
                        <option value="minor">Minor conditions</option>
                        <option value="major">Major conditions</option>
                        <option value="pre-existing">Pre-existing conditions</option>
                      </select>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                      <FaUsers className="h-6 w-6 text-[#53755d]" />
                      Family Member Details
                    </h3>
                    <button
                      onClick={addFamilyMember}
                      className="bg-[#53755d] text-white px-4 py-2 rounded-lg hover:bg-[#4a6b52] transition-colors flex items-center gap-2"
                    >
                      <FaPlus className="h-4 w-4" />
                      Add Member
                    </button>
                  </div>
                  
                  <div className="space-y-6">
                    {familyMembers.map((member, index) => (
                      <div key={index} className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                        <div className="flex justify-between items-center mb-4">
                          <h4 className="text-lg font-semibold text-gray-900">Family Member {index + 1}</h4>
                          {familyMembers.length > 1 && (
                            <button
                              onClick={() => removeFamilyMember(index)}
                              className="text-red-500 hover:text-red-700 p-2"
                            >
                              <FaMinus className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Name</label>
                            <input
                              type="text"
                              value={member.name}
                              onChange={(e) => handleFamilyMemberChange(index, 'name', e.target.value)}
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                              placeholder="Enter member name"
                            />
                          </div>
                          
                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Age</label>
                            <input
                              type="number"
                              value={member.age}
                              onChange={(e) => handleFamilyMemberChange(index, 'age', e.target.value)}
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                              placeholder="Enter age"
                              min="0"
                              max="80"
                            />
                          </div>
                          
                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Relationship</label>
                            <select
                              value={member.relationship}
                              onChange={(e) => handleFamilyMemberChange(index, 'relationship', e.target.value)}
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                            >
                              <option value="">Select relationship</option>
                              <option value="spouse">Spouse</option>
                              <option value="child">Child</option>
                              <option value="parent">Parent</option>
                              <option value="sibling">Sibling</option>
                              <option value="other">Other</option>
                            </select>
                          </div>
                          
                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Mobile Number</label>
                            <input
                              type="tel"
                              value={member.mobile}
                              onChange={(e) => handleFamilyMemberChange(index, 'mobile', e.target.value)}
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#53755d] focus:border-transparent"
                              placeholder="Enter mobile number"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="mt-8 flex justify-center">
                <button className="bg-[#53755d] text-white px-8 py-4 rounded-xl font-semibold text-lg hover:bg-[#4a6b52] transition-colors shadow-lg">
                  Get Personalized Quote
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="container mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8 border border-gray-100">
          <div className="flex flex-col lg:flex-row gap-6">
            <div className="flex-1 relative">
              <FaSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search health insurance policies..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-4 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#53755d] focus:border-transparent text-lg"
              />
            </div>
            
            <div className="flex gap-4">
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="px-6 py-4 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#53755d] focus:border-transparent text-lg min-w-[150px]"
              >
                {policyTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
              
              <select
                value={selectedCoverage}
                onChange={(e) => setSelectedCoverage(e.target.value)}
                className="px-6 py-4 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#53755d] focus:border-transparent text-lg min-w-[150px]"
              >
                {coverageRanges.map(range => (
                  <option key={range} value={range}>{range}</option>
                ))}
              </select>
              
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="px-6 py-4 bg-[#53755d] text-white rounded-xl hover:bg-[#4a6b52] transition-colors flex items-center gap-2 font-semibold"
              >
                <FaFilter className="h-4 w-4" />
                Filters
              </button>
            </div>
          </div>
          
          {(searchTerm || selectedType !== '' || selectedCoverage !== '') && (
            <div className="mt-6 flex justify-between items-center bg-gray-50 rounded-xl p-4">
              <p className="text-sm text-gray-600 font-medium">
                Showing {filteredPolicies.length} of {policies.length} policies
              </p>
              <button
                onClick={() => {
                  setSearchTerm('');
                  setSelectedType('');
                  setSelectedCoverage('');
                }}
                className="text-[#53755d] hover:text-[#4a6b52] font-semibold px-4 py-2 rounded-lg hover:bg-[#f0f4f0] transition-colors"
              >
                Clear Filters
              </button>
            </div>
          )}
        </div>

        {/* Policies Grid */}
        {loading ? (
          <div className="flex justify-center items-center py-16">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-[#53755d]"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredPolicies.map((policy) => (
              <div key={policy._id} className="bg-white rounded-2xl shadow-xl overflow-hidden hover:shadow-2xl transition-all duration-300 border border-gray-100 group">
                {/* Policy Header */}
                <div className="bg-gradient-to-br from-[#53755d] via-[#4a6b52] to-[#3d5a45] p-8 text-white relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
                  <div className="relative z-10">
                    <div className="flex justify-between items-start mb-6">
                      <div className="flex-1">
                        <h3 className="text-2xl font-bold mb-2">{policy.policyName}</h3>
                        <p className="text-[#a8c4a8] text-sm font-medium">{policy.provider.name}</p>
                    </div>
                    <div className="text-right">
                        <div className="text-3xl font-bold">₹{policy.coverageAmount?.toLocaleString()}</div>
                        <div className="text-[#a8c4a8] text-sm">Coverage</div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                      <span className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-semibold">
                      {policy.policyType}
                    </span>
                    <div className="flex items-center gap-1">
                      {renderStars(policy.rating || 3)}
                        <span className="text-sm ml-2 font-medium">({policy.reviews?.length || 0})</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Policy Details */}
                <div className="p-8">
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-gray-50 rounded-xl p-4">
                        <div className="text-sm text-gray-600 mb-1">Premium</div>
                        <div className="font-bold text-xl text-gray-900">₹{policy.premium?.toLocaleString()}</div>
                    </div>
                    
                      <div className="bg-gray-50 rounded-xl p-4">
                        <div className="text-sm text-gray-600 mb-1">Duration</div>
                        <div className="font-bold text-xl text-gray-900">{policy.duration} years</div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-gray-50 rounded-xl p-4">
                        <div className="text-sm text-gray-600 mb-1">Age Limit</div>
                        <div className="font-bold text-lg text-gray-900">{policy.ageLimit?.min}-{policy.ageLimit?.max} years</div>
                    </div>
                    
                      <div className="bg-gray-50 rounded-xl p-4">
                        <div className="text-sm text-gray-600 mb-1">Network Hospitals</div>
                        <div className="font-bold text-lg text-gray-900">{policy.networkHospitals?.toLocaleString() || 'N/A'}</div>
                      </div>
                    </div>
                  </div>

                  {/* Coverage Features */}
                  <div className="mt-8">
                    <h4 className="font-bold text-gray-900 mb-4 text-lg">Coverage Includes</h4>
                    <div className="grid grid-cols-2 gap-3">
                      {policy.preExistingDiseaseCoverage && (
                        <div className="flex items-center text-sm text-[#53755d] bg-[#f0f4f0] rounded-lg p-3">
                          <FaCheckCircle className="h-4 w-4 mr-3 flex-shrink-0" />
                          Pre-existing Disease
                        </div>
                      )}
                      {policy.maternityCoverage && (
                        <div className="flex items-center text-sm text-[#53755d] bg-[#f0f4f0] rounded-lg p-3">
                          <FaCheckCircle className="h-4 w-4 mr-3 flex-shrink-0" />
                          Maternity
                        </div>
                      )}
                      {policy.criticalIllnessCoverage && (
                        <div className="flex items-center text-sm text-[#53755d] bg-[#f0f4f0] rounded-lg p-3">
                          <FaCheckCircle className="h-4 w-4 mr-3 flex-shrink-0" />
                          Critical Illness
                        </div>
                      )}
                      {policy.accidentalCoverage && (
                        <div className="flex items-center text-sm text-[#53755d] bg-[#f0f4f0] rounded-lg p-3">
                          <FaCheckCircle className="h-4 w-4 mr-3 flex-shrink-0" />
                          Accidental
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Benefits */}
                  {policy.benefits && policy.benefits.length > 0 && (
                    <div className="mt-6">
                      <h4 className="font-bold text-gray-900 mb-3 text-lg">Key Benefits</h4>
                      <ul className="text-sm text-gray-600 space-y-2">
                        {policy.benefits.slice(0, 3).map((benefit, index) => (
                          <li key={index} className="flex items-start">
                            <FaHeart className="h-4 w-4 text-[#53755d] mr-3 mt-0.5 flex-shrink-0" />
                            {benefit}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Description */}
                  <div className="mt-6">
                    <p className="text-sm text-gray-600 line-clamp-3 leading-relaxed">
                      {policy.description}
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="mt-8 space-y-3">
                    <button
                      onClick={() => handleInquiry(policy._id)}
                      className="w-full bg-[#53755d] text-white py-4 px-6 rounded-xl hover:bg-[#4a6b52] transition-colors font-bold text-lg shadow-lg hover:shadow-xl"
                    >
                      Get Quote
                    </button>
                    <button 
                      onClick={() => handleViewDetails(policy)}
                      className="w-full border-2 border-[#53755d] text-[#53755d] py-4 px-6 rounded-xl hover:bg-[#f0f4f0] transition-colors font-bold text-lg"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* No Results */}
        {!loading && filteredPolicies.length === 0 && (
          <div className="text-center py-16">
            <div className="bg-white rounded-2xl shadow-xl p-12 max-w-md mx-auto">
              <FaSearch className="h-20 w-20 text-gray-300 mx-auto mb-6" />
              <h3 className="text-2xl font-bold text-gray-900 mb-3">No policies found</h3>
              <p className="text-gray-600 mb-8 text-lg">Try adjusting your search criteria or filters</p>
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedType('');
                setSelectedCoverage('');
              }}
                className="bg-[#53755d] text-white px-8 py-4 rounded-xl hover:bg-[#4a6b52] transition-colors font-bold text-lg shadow-lg"
            >
              Clear Filters
            </button>
            </div>
          </div>
        )}
      </div>

      {/* Contact Section */}
      <div className="bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-4xl font-bold mb-6">Need Help Choosing?</h2>
            <p className="text-xl mb-12 opacity-90 leading-relaxed">
              Our health insurance experts are here to help you find the perfect policy for your needs
            </p>
            <div className="flex flex-col sm:flex-row gap-6 justify-center">
              <button className="bg-[#53755d] text-white px-10 py-4 rounded-xl hover:bg-[#4a6b52] transition-colors font-bold text-lg flex items-center justify-center gap-3 shadow-xl hover:shadow-2xl">
                <FaPhone className="h-5 w-5" />
              Call Now
            </button>
              <button className="border-2 border-white text-white px-10 py-4 rounded-xl hover:bg-white hover:text-gray-900 transition-colors font-bold text-lg shadow-xl hover:shadow-2xl">
              Get Free Consultation
            </button>
            </div>
          </div>
        </div>
      </div>

      {/* Plan Details Modal */}
      <PlanDetailsModal
        isOpen={showPlanDetails}
        onClose={() => setShowPlanDetails(false)}
        plan={selectedPolicy}
        planType="health-insurance"
      />

      <Footer />
    </div>
  );
};

export default HealthInsurance;
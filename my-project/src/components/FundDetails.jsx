import React from 'react';
import { FaChartLine, FaTimes } from 'react-icons/fa';

const FundDetails = React.memo(({ 
  selectedFund, 
  showFundModal, 
  onClose, 
  onInvestNow 
}) => {
  if (!showFundModal || !selectedFund) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gradient-to-r from-[#53755d] to-[#6b8a6f] text-white p-6 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-white/20 rounded-xl flex items-center justify-center text-3xl">
                <FaChartLine />
              </div>
              <div>
                <h2 className="text-2xl font-bold">{selectedFund.name}</h2>
                <p className="text-white/80">{selectedFund.category} Fund</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center hover:bg-white/30 transition-colors"
            >
              <FaTimes />
            </button>
          </div>
        </div>
        
        <div className="p-6 space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-gray-50 rounded-xl">
              <div className="text-2xl font-bold text-[#53755d]">₹{selectedFund.minInvestment.toLocaleString()}</div>
              <div className="text-sm text-gray-600">Min Investment</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-xl">
              <div className="text-2xl font-bold text-[#53755d]">{selectedFund.expenseRatio}%</div>
              <div className="text-sm text-gray-600">Expense Ratio</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-xl">
              <div className="text-2xl font-bold text-[#53755d]">{selectedFund.returns}%</div>
              <div className="text-sm text-gray-600">Expected Returns</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-xl">
              <div className="text-2xl font-bold text-[#53755d]">{selectedFund.rating}</div>
              <div className="text-sm text-gray-600">Rating</div>
            </div>
          </div>

          {/* Fund Details */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-gray-50 rounded-xl p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-4">Fund Information</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Category:</span>
                  <span className="font-medium">{selectedFund.category}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Risk Level:</span>
                  <span className="font-medium">{selectedFund.riskLevel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Fund Manager:</span>
                  <span className="font-medium">{selectedFund.fundManager}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Launch Date:</span>
                  <span className="font-medium">{new Date(selectedFund.launchDate).toLocaleDateString()}</span>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-4">Investment Details</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Current NAV:</span>
                  <span className="font-medium">₹{selectedFund.nav}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">AUM:</span>
                  <span className="font-medium">₹{(selectedFund.aum / 10000000).toFixed(1)} Cr</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Expense Ratio:</span>
                  <span className="font-medium">{selectedFund.expenseRatio}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Expected Returns:</span>
                  <span className="font-medium text-green-600">{selectedFund.returns}% p.a.</span>
                </div>
              </div>
            </div>
          </div>

          {/* Description */}
          {selectedFund.description && (
            <div className="bg-gray-50 rounded-xl p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-4">Description</h3>
              <p className="text-gray-600">{selectedFund.description}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex space-x-4">
            <button 
              onClick={() => onInvestNow(selectedFund)}
              className="flex-1 bg-[#53755d] text-white py-3 px-6 rounded-xl font-semibold hover:bg-green-700 transition-colors duration-300"
            >
              Invest Now
            </button>
            <button 
              onClick={onClose}
              className="flex-1 bg-gray-200 text-gray-700 py-3 px-6 rounded-xl font-semibold hover:bg-gray-300 transition-colors duration-300"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

FundDetails.displayName = 'FundDetails';

export default FundDetails;





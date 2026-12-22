import React from 'react';

const Deposite = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Main Content Area */}
          <div className="lg:col-span-3 space-y-8">
            {/* Hero Image Section */}
            <div className="relative">
              <img 
                src="https://images.unsplash.com/photo-1554224155-6726b3ff858f?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80" 
                alt="Money tree concept" 
                className="w-full h-96 object-cover rounded-lg"
              />
            </div>

            {/* Deposit Section */}
            <div className="bg-white rounded-lg p-8 shadow-sm">
              <h1 className="text-4xl font-bold text-[#53755d] mb-4">Deposit</h1>
              <blockquote className="text-lg text-gray-700 mb-6 italic">
                "If only God would give me some clear sign! Like making a large deposit in my name at a Swiss bank"
              </blockquote>
              <p className="text-gray-700 leading-relaxed">
                A deposit is a financial term that means money held at a bank. A deposit is a transaction involving a transfer of money to another party for safekeeping. However, a deposit can refer to a portion of money used as security or collateral for the delivery of a good. A deposit is essentially your money that you transfer to another party, such as when you move funds into a bank account. Depending on the account type, you can earn interest on money in a deposit account, which can compound over time.
              </p>
            </div>

            {/* Deposit Types Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              {/* Savings Account & Fixed Deposits */}
              <div className="bg-white rounded-lg p-6 shadow-sm relative">
                <div className="absolute top-4 left-4">
                  <svg className="w-6 h-6 text-[#53755d]" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
                  </svg>
                </div>
                <div className="absolute top-4 right-4">
                  <span className="text-4xl font-bold text-gray-300">01</span>
                </div>
                <h3 className="text-xl font-bold text-[#53755d] mb-3 mt-8">Savings Account & Fixed Deposits</h3>
                <p className="text-gray-600">
                  Money placed in a savings account, where it earns interest over time. A fixed deposit is a financial instrument provided by banks which provides investors a higher rate of interest than a regular savings account.
                </p>
              </div>

              {/* Rental Deposits Utility Deposits */}
              <div className="bg-white rounded-lg p-6 shadow-sm relative">
                <div className="absolute top-4 left-4">
                  <svg className="w-6 h-6 text-[#53755d]" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
                  </svg>
                </div>
                <div className="absolute top-4 right-4">
                  <span className="text-4xl font-bold text-gray-300">02</span>
                </div>
                <h3 className="text-xl font-bold text-[#53755d] mb-3 mt-8">Rental Deposits Utility Deposits</h3>
                <p className="text-gray-600">
                  Money paid by a tenant to a landlord as security for the lease of a property. Utility deposits are required by utility companies to establish service and ensure payment.
                </p>
              </div>
            </div>

            {/* Additional Deposit Types */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              {/* Down Payment & Earnest Money Deposit */}
              <div className="bg-purple-50 rounded-lg p-6 shadow-sm relative">
                <div className="absolute top-4 left-4">
                  <svg className="w-6 h-6 text-[#53755d]" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
                  </svg>
                </div>
                <div className="absolute top-4 right-4">
                  <span className="bg-gray-200 text-gray-600 px-3 py-1 rounded-full text-sm font-semibold border border-gray-300">03</span>
                </div>
                <h3 className="text-xl font-bold text-[#53755d] mb-3 mt-8">Down Payment & Earnest Money Deposit</h3>
                <p className="text-gray-600">
                  A partial payment made upfront during the purchase of goods or services, with the remaining balance to be paid later. A deposit made to demonstrate a buyer's serious intent to purchase a property, often seen in real estate transactions.
                </p>
              </div>

              {/* Margin Deposit & Collateral Deposit */}
              <div className="bg-purple-50 rounded-lg p-6 shadow-sm relative">
                <div className="absolute top-4 left-4">
                  <svg className="w-6 h-6 text-[#53755d]" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
                  </svg>
                </div>
                <div className="absolute top-4 right-4">
                  <span className="bg-[#53755d] text-white px-3 py-1 rounded-full text-sm font-semibold border border-[#53755d]">04</span>
                </div>
                <h3 className="text-xl font-bold text-[#53755d] mb-3 mt-8">Margin Deposit & Collateral Deposit</h3>
                <p className="text-gray-600">
                  A partial payment made upfront during the purchase of goods or services, with the remaining balance to be paid later. A deposit made to demonstrate a buyer's serious intent to purchase a property, often seen in real estate transactions.
                </p>
              </div>
            </div>

            {/* Performance Reporting Section */}
            <div className="bg-white rounded-lg p-8 shadow-sm mb-8">
              <h2 className="text-3xl font-bold text-[#53755d] mb-4">Performance Reporting</h2>
              <p className="text-gray-600 mb-6">
                Crucial aspect of fund management that provides investors with information about how their investments are performing
              </p>
              <div className="space-y-4">
                <div className="flex items-start">
                  <span className="text-gray-600 mr-3 mt-1">›</span>
                  <div>
                    <span className="font-bold text-[#53755d]">Benchmark Comparison:</span>
                    <span className="text-gray-600 ml-2">
                      Reference rates or just benchmark rates – are regularly updated interest rates that are publicly accessible. They are a useful basis for all kinds of financial contracts such as mortgages, bank overdrafts, and other more complex financial transactions
                    </span>
                  </div>
                </div>
                <div className="flex items-start">
                  <span className="text-gray-600 mr-3 mt-1">›</span>
                  <div>
                    <span className="font-bold text-[#53755d]">Standardized Performance:</span>
                    <span className="text-gray-600 ml-2">
                      A security deposit is money held by the landlord — actual cash in-hand which the landlord can keep if the tenant fails to fulfill their obligations guarantee is only a written promise to fulfill the obligations of another party.
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Aggregate Deposit Section */}
            <div className="bg-white rounded-lg p-8 shadow-sm">
              <h2 className="text-3xl font-bold text-[#53755d] mb-4">Aggregate Deposit</h2>
              <p className="text-gray-600 mb-6">
                Aggregate deposit potential that are delineated on granular aggregate maps. These maps are created by analyzing the results of airphoto interpretation, field investigation, and sieve analyses. The areas are then subdivided into high, moderate, or low potential for aggregate production.
              </p>
              <div className="flex flex-wrap gap-2">
                <button className="bg-purple-50 text-gray-600 px-6 py-3 rounded-lg font-medium border border-purple-200 hover:bg-purple-100 transition-colors">
                  Value Maximization
                </button>
                <button className="bg-white text-gray-600 px-6 py-3 rounded-lg font-medium border border-gray-200 hover:bg-gray-50 transition-colors">
                  Greater Success Rate
                </button>
                <button className="bg-white text-gray-600 px-6 py-3 rounded-lg font-medium border border-gray-200 hover:bg-gray-50 transition-colors">
                  Exit Planning
                </button>
              </div>
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            {/* Navigation Card */}
            <div className="bg-white rounded-lg p-6 shadow-sm">
              <div className="space-y-4">
                <div className="flex items-center justify-between text-gray-600 hover:text-[#53755d] cursor-pointer">
                  <span>Mutual Fund</span>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
                <div className="flex items-center justify-between text-gray-600 hover:text-[#53755d] cursor-pointer">
                  <span>Health Insurance Policy</span>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
                <div className="flex items-center justify-between text-gray-600 hover:text-[#53755d] cursor-pointer">
                  <span>General Insurance</span>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
                <div className="flex items-center justify-between bg-[#53755d] text-white px-4 py-2 rounded-lg -mx-2">
                  <span>Deposit</span>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Download Documents Card */}
            <div className="bg-white rounded-lg p-6 shadow-sm">
              <div className="space-y-4">
                <div className="flex items-center justify-between text-gray-600 hover:bg-gray-50 p-2 rounded cursor-pointer">
                  <div className="flex items-center">
                    <svg className="w-5 h-5 mr-3 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                    </svg>
                    <span>Service Brochure</span>
                  </div>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div className="flex items-center justify-between text-gray-600 hover:bg-gray-50 p-2 rounded cursor-pointer">
                  <div className="flex items-center">
                    <svg className="w-5 h-5 mr-3 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                    </svg>
                    <span>Terms & Conditions</span>
                  </div>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Promotional Card */}
            <div className="bg-[#53755d] rounded-lg p-6 shadow-sm relative overflow-hidden">
              <div className="relative z-10">
                <h3 className="text-2xl font-bold text-white mb-2">Giving Wings to your Investment.</h3>
                <p className="text-white text-sm mb-4">Actual teachings of the great</p>
                <button className="bg-white text-[#53755d] px-6 py-2 rounded-lg font-medium hover:bg-gray-100 transition-colors">
                  Get Support
                </button>
              </div>
              <div className="absolute bottom-0 right-0 opacity-20">
                <img 
                  src="https://images.unsplash.com/photo-1551434678-e076c223a692?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=200&q=80" 
                  alt="Business professionals" 
                  className="w-32 h-24 object-cover rounded"
                />
              </div>
              <div className="absolute left-2 top-1/2 transform -translate-y-1/2 -rotate-90 text-white font-bold text-sm tracking-wider">
                Magathi
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Deposite;

import React, { useState, useEffect } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { 
  FaCalculator, 
  FaMoneyBillWave, 
  FaChartLine, 
  FaClock, 
  FaGem, 
  FaSyncAlt, 
  FaStopwatch, 
  FaChartBar, 
  FaEye, 
  FaEyeSlash,
  FaRupeeSign,
  FaPercentage,
  FaCalendarAlt,
  FaArrowDown,
  FaChartPie,
  FaPiggyBank,
  FaBullseye,
  FaRocket,
  FaShieldAlt,
  FaCog
} from "react-icons/fa";

function calculateSIP({
  amount,
  frequency,
  years,
  rate,
  inflation,
  withdrawals,
  limitedPeriod,
  lumpsum,
  topup,
}) {
  let invested = lumpsum || 0;
  let value = lumpsum || 0;
  let details = [];
  let annualRate = rate / 100;
  let periods = years * (frequency === "Monthly" ? 12 : 1);
  let periodRate = frequency === "Monthly" ? annualRate / 12 : annualRate;
  let periodAmount = amount;
  let totalWithdrawn = 0;

  for (let y = 1; y <= years; y++) {
    for (let p = 0; p < (frequency === "Monthly" ? 12 : 1); p++) {
      if (!limitedPeriod || y <= limitedPeriod) {
        value += periodAmount;
        invested += periodAmount;
      }
      value *= (1 + periodRate);
    }
    
    if (topup && y > 1) {
      value += topup;
      invested += topup;
    }
    
    let withdrawal = withdrawals[y - 1] || 0;
    value = Math.max(0, value - withdrawal);
    totalWithdrawn += withdrawal;

    details.push({
      year: y,
      invested: invested,
      withdrawals: withdrawal,
      value: Math.round(value),
      profit: Math.round(value - invested),
    });
  }

  return {
    invested,
    futureValue: Math.round(value),
    totalWithdrawn,
    returns: Math.round(value - invested),
    details,
  };
}

export default function Calculator() {
  const [amount, setAmount] = useState(10000);
  const [frequency, setFrequency] = useState("Monthly");
  const [years, setYears] = useState(20);
  const [rate, setRate] = useState(12);
  const [inflation, setInflation] = useState(0);
  const [limitedPeriod, setLimitedPeriod] = useState("");
  const [lumpsum, setLumpsum] = useState(0);
  const [topup, setTopup] = useState(0);
  const [withdrawals, setWithdrawals] = useState([]);
  const [showDetails, setShowDetails] = useState(false);
  const [animate, setAnimate] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');
  const [result, setResult] = useState(null);

  useEffect(() => {
    setIsCalculating(true);
    const timer = setTimeout(() => {
      const calculatedResult = calculateSIP({
        amount,
        frequency,
        years,
        rate,
        inflation,
        withdrawals,
        limitedPeriod: limitedPeriod ? Number(limitedPeriod) : null,
        lumpsum: lumpsum ? Number(lumpsum) : 0,
        topup: topup ? Number(topup) : 0,
      });
      setResult(calculatedResult);
      setIsCalculating(false);
      setAnimate(true);
      setTimeout(() => setAnimate(false), 500);
    }, 300);

    return () => clearTimeout(timer);
  }, [amount, frequency, years, rate, inflation, lumpsum, topup, limitedPeriod]);

  const pieData = {
    labels: ["Invested Amount", "Est. Returns"],
    datasets: [{
      data: result ? [result.invested, result.returns] : [0, 0],
      backgroundColor: ["#53755d", "#8bc34a"],
      hoverOffset: 4,
      borderWidth: 3,
      borderColor: "#ffffff",
    }],
  };

  const pieOptions = {
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          padding: 20,
          font: { size: 14, weight: 'bold' },
          color: '#53755d'
        }
      },
      tooltip: {
        backgroundColor: '#53755d',
        titleColor: '#ffffff',
        bodyColor: '#ffffff',
        borderColor: '#8bc34a',
        borderWidth: 2
      }
    },
    animation: {
      animateRotate: true,
      animateScale: true
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#53755d] via-[#4a6b4f] to-[#3d5a3d] py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12 animate-fade-in">
          <div className="flex justify-center items-center mb-6">
            <div className="bg-white/20 backdrop-blur-sm rounded-full p-4 mr-6">
              <FaCalculator className="text-5xl text-white" />
            </div>
            <div>
              <h1 className="text-5xl md:text-6xl font-bold text-white mb-2">
                SIP Calculator
              </h1>
              <p className="text-xl text-green-100">
                Professional Investment Planning Tool
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Input Section */}
          <div className="xl:col-span-2">
            <div className="bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl p-8 animate-slide-in-left">
              {/* Tab Navigation */}
              <div className="flex space-x-1 mb-8 bg-gray-100 rounded-xl p-1">
                <button
                  onClick={() => setActiveTab('basic')}
                  className={`flex-1 py-3 px-4 rounded-lg font-semibold transition-all duration-300 ${
                    activeTab === 'basic' 
                      ? 'bg-[#53755d] text-white shadow-lg' 
                      : 'text-gray-600 hover:text-[#53755d]'
                  }`}
                >
                  <FaCalculator className="inline mr-2" />
                  Basic
                </button>
                <button
                  onClick={() => setActiveTab('advanced')}
                  className={`flex-1 py-3 px-4 rounded-lg font-semibold transition-all duration-300 ${
                    activeTab === 'advanced' 
                      ? 'bg-[#53755d] text-white shadow-lg' 
                      : 'text-gray-600 hover:text-[#53755d]'
                  }`}
                >
                  <FaCog className="inline mr-2" />
                  Advanced
                </button>
              </div>

              {/* Basic Parameters */}
              {activeTab === 'basic' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="group">
                    <label className="flex items-center font-semibold mb-3 text-gray-700 group-hover:text-[#53755d] transition-colors">
                      <FaMoneyBillWave className="mr-2 text-[#53755d]" />
                      Investment Amount
                    </label>
                    <div className="relative">
                      <FaRupeeSign className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-lg" />
                      <input 
                        type="number" 
                        value={amount} 
                        onChange={e => setAmount(Number(e.target.value))} 
                        className="w-full border-2 border-gray-200 rounded-xl pl-12 pr-4 py-4 focus:border-[#53755d] focus:ring-2 focus:ring-green-200 transition-all duration-300 text-lg bg-white"
                        placeholder="Enter amount"
                      />
                    </div>
                  </div>

                  <div className="group">
                    <label className="flex items-center font-semibold mb-3 text-gray-700 group-hover:text-[#53755d] transition-colors">
                      <FaCalendarAlt className="mr-2 text-[#53755d]" />
                      Payment Frequency
                    </label>
                    <div className="relative">
                      <select 
                        value={frequency} 
                        onChange={e => setFrequency(e.target.value)} 
                        className="w-full border-2 border-gray-200 rounded-xl px-4 py-4 focus:border-[#53755d] focus:ring-2 focus:ring-green-200 transition-all duration-300 text-lg appearance-none bg-white"
                      >
                        <option>Monthly</option>
                        <option>Annually</option>
                      </select>
                      <FaArrowDown className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    </div>
                  </div>

                  <div className="group">
                    <label className="flex items-center font-semibold mb-3 text-gray-700 group-hover:text-[#53755d] transition-colors">
                      <FaChartLine className="mr-2 text-[#53755d]" />
                      Expected Return (%)
                    </label>
                    <div className="relative">
                      <input 
                        type="number" 
                        value={rate} 
                        onChange={e => setRate(Number(e.target.value))} 
                        className="w-full border-2 border-gray-200 rounded-xl px-4 py-4 focus:border-[#53755d] focus:ring-2 focus:ring-green-200 transition-all duration-300 text-lg bg-white"
                        placeholder="Enter rate"
                      />
                      <FaPercentage className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    </div>
                  </div>

                  <div className="group">
                    <label className="flex items-center font-semibold mb-3 text-gray-700 group-hover:text-[#53755d] transition-colors">
                      <FaClock className="mr-2 text-[#53755d]" />
                      Investment Period (Years)
                    </label>
                    <input 
                      type="number" 
                      value={years} 
                      onChange={e => setYears(Number(e.target.value))} 
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-4 focus:border-[#53755d] focus:ring-2 focus:ring-green-200 transition-all duration-300 text-lg bg-white"
                      placeholder="Enter years"
                    />
                  </div>
                </div>
              )}

              {/* Advanced Parameters */}
              {activeTab === 'advanced' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="group">
                    <label className="flex items-center font-semibold mb-3 text-gray-700 group-hover:text-[#53755d] transition-colors">
                      <FaGem className="mr-2 text-[#53755d]" />
                      Initial Lumpsum
                    </label>
                    <div className="relative">
                      <FaRupeeSign className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-lg" />
                      <input 
                        type="number" 
                        value={lumpsum} 
                        onChange={e => setLumpsum(e.target.value)} 
                        className="w-full border-2 border-gray-200 rounded-xl pl-12 pr-4 py-4 focus:border-[#53755d] focus:ring-2 focus:ring-green-200 transition-all duration-300 text-lg bg-white"
                        placeholder="Enter lumpsum"
                      />
                    </div>
                  </div>

                  <div className="group">
                    <label className="flex items-center font-semibold mb-3 text-gray-700 group-hover:text-[#53755d] transition-colors">
                      <FaSyncAlt className="mr-2 text-[#53755d]" />
                      Annual Top-up
                    </label>
                    <div className="relative">
                      <FaRupeeSign className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-lg" />
                      <input 
                        type="number" 
                        value={topup} 
                        onChange={e => setTopup(e.target.value)} 
                        className="w-full border-2 border-gray-200 rounded-xl pl-12 pr-4 py-4 focus:border-[#53755d] focus:ring-2 focus:ring-green-200 transition-all duration-300 text-lg bg-white"
                        placeholder="Enter top-up amount"
                      />
                    </div>
                  </div>

                  <div className="group">
                    <label className="flex items-center font-semibold mb-3 text-gray-700 group-hover:text-[#53755d] transition-colors">
                      <FaStopwatch className="mr-2 text-[#53755d]" />
                      Limited SIP Period
                    </label>
                    <input 
                      type="number" 
                      value={limitedPeriod} 
                      onChange={e => setLimitedPeriod(e.target.value)} 
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-4 focus:border-[#53755d] focus:ring-2 focus:ring-green-200 transition-all duration-300 text-lg bg-white"
                      placeholder="Leave empty for full period"
                    />
                  </div>

                  <div className="group">
                    <label className="flex items-center font-semibold mb-3 text-gray-700 group-hover:text-[#53755d] transition-colors">
                      <FaChartBar className="mr-2 text-[#53755d]" />
                      Inflation Rate (%)
                    </label>
                    <div className="relative">
                      <input 
                        type="number" 
                        value={inflation} 
                        onChange={e => setInflation(Number(e.target.value))} 
                        className="w-full border-2 border-gray-200 rounded-xl px-4 py-4 focus:border-[#53755d] focus:ring-2 focus:ring-green-200 transition-all duration-300 text-lg bg-white"
                        placeholder="Enter inflation rate"
                      />
                      <FaPercentage className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Results Section */}
          <div className="space-y-6">
            {isCalculating && (
              <div className="bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl p-8 text-center">
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-[#53755d] border-t-transparent mx-auto mb-4"></div>
                <p className="text-gray-600 font-semibold">Calculating...</p>
              </div>
            )}

            {!isCalculating && result && (
              <>
                <div className="bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl p-8 animate-slide-in-right">
                  <div className="flex items-center mb-6">
                    <FaRocket className="text-3xl text-[#53755d] mr-3" />
                    <h3 className="text-2xl font-bold text-gray-800">Investment Summary</h3>
                  </div>
                  
                  <div className="bg-gradient-to-r from-[#53755d] to-green-600 rounded-2xl p-6 mb-6 text-white">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-lg font-semibold">Future Value</span>
                      <FaChartLine className="text-2xl" />
                    </div>
                    <div className="text-3xl font-bold flex items-center">
                      <FaRupeeSign className="mr-2" />
                      {result.futureValue.toLocaleString()}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-4 bg-gray-50 rounded-xl">
                      <div className="flex items-center">
                        <FaPiggyBank className="text-[#53755d] mr-3" />
                        <span className="font-semibold text-gray-700">Invested</span>
                      </div>
                      <div className="text-xl font-bold text-[#53755d] flex items-center">
                        <FaRupeeSign className="mr-1" />
                        {result.invested.toLocaleString()}
                      </div>
                    </div>

                    <div className="flex justify-between items-center p-4 bg-gray-50 rounded-xl">
                      <div className="flex items-center">
                        <FaBullseye className="text-green-600 mr-3" />
                        <span className="font-semibold text-gray-700">Returns</span>
                      </div>
                      <div className="text-xl font-bold text-green-600 flex items-center">
                        <FaRupeeSign className="mr-1" />
                        {result.returns.toLocaleString()}
                      </div>
                    </div>

                    <div className="flex justify-between items-center p-4 bg-gray-50 rounded-xl">
                      <div className="flex items-center">
                        <FaShieldAlt className="text-red-500 mr-3" />
                        <span className="font-semibold text-gray-700">Withdrawn</span>
                      </div>
                      <div className="text-xl font-bold text-red-500 flex items-center">
                        <FaRupeeSign className="mr-1" />
                        {result.totalWithdrawn.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl p-8">
                  <div className="flex items-center mb-6">
                    <FaChartPie className="text-2xl text-[#53755d] mr-3" />
                    <h3 className="text-xl font-bold text-gray-800">Portfolio Breakdown</h3>
                  </div>
                  <div className="flex justify-center">
                    <div className="w-48 h-48">
                      <Pie data={pieData} options={pieOptions} />
                    </div>
                  </div>
                </div>

                <div className="text-center">
                  <button
                    className="bg-gradient-to-r from-[#53755d] to-green-600 text-white px-8 py-4 rounded-full font-bold hover:from-green-600 hover:to-[#53755d] transition-all duration-300 transform hover:scale-105 shadow-lg flex items-center justify-center mx-auto"
                    onClick={() => setShowDetails(!showDetails)}
                  >
                    {showDetails ? (
                      <>
                        <FaEyeSlash className="mr-2" />
                        Hide Details
                      </>
                    ) : (
                      <>
                        <FaEye className="mr-2" />
                        Show Yearly Details
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {showDetails && result && (
          <div className="mt-8 bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl p-8 animate-fade-in">
            <div className="flex items-center mb-6">
              <FaChartBar className="text-2xl text-[#53755d] mr-3" />
              <h3 className="text-xl font-bold text-gray-800">Yearly Breakdown</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse">
                <thead>
                  <tr className="bg-gradient-to-r from-[#53755d] to-green-600 text-white">
                    <th className="px-6 py-4 border border-gray-300 text-left font-bold">Year</th>
                    <th className="px-6 py-4 border border-gray-300 text-left font-bold">Invested</th>
                    <th className="px-6 py-4 border border-gray-300 text-left font-bold">Withdrawals</th>
                    <th className="px-6 py-4 border border-gray-300 text-left font-bold">Value</th>
                    <th className="px-6 py-4 border border-gray-300 text-left font-bold">Profit/(Loss)</th>
                  </tr>
                </thead>
                <tbody>
                  {result.details.map((row, index) => (
                    <tr key={row.year} className={`text-center hover:bg-gray-50 transition-colors ${index % 2 === 0 ? 'bg-gray-50' : 'bg-white'}`}>
                      <td className="border border-gray-300 px-6 py-4 font-semibold">{row.year}</td>
                      <td className="border border-gray-300 px-6 py-4 text-[#53755d] font-semibold flex items-center justify-center">
                        <FaRupeeSign className="mr-1" />
                        {row.invested.toLocaleString()}
                      </td>
                      <td className="border border-gray-300 px-6 py-4 text-red-600 font-semibold flex items-center justify-center">
                        <FaRupeeSign className="mr-1" />
                        {row.withdrawals.toLocaleString()}
                      </td>
                      <td className="border border-gray-300 px-6 py-4 text-blue-600 font-semibold flex items-center justify-center">
                        <FaRupeeSign className="mr-1" />
                        {row.value.toLocaleString()}
                      </td>
                      <td className={`border border-gray-300 px-6 py-4 font-semibold flex items-center justify-center ${row.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        <FaRupeeSign className="mr-1" />
                        {row.profit.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <style jsx="true">{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes slide-in-left {
          from { opacity: 0; transform: translateX(-50px); }
          to { opacity: 1; transform: translateX(0); }
        }
        
        @keyframes slide-in-right {
          from { opacity: 0; transform: translateX(50px); }
          to { opacity: 1; transform: translateX(0); }
        }
        
        .animate-fade-in {
          animation: fade-in 0.6s ease-out;
        }
        
        .animate-slide-in-left {
          animation: slide-in-left 0.6s ease-out;
        }
        
        .animate-slide-in-right {
          animation: slide-in-right 0.6s ease-out;
        }
      `}</style>
    </div>
  );
}

export { calculateSIP };
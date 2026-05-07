import React, { useState } from 'react';

const PricingSection = () => {
  const [emailCount, setEmailCount] = useState(1000);
  const INR_RATE = 0.10;
  const USD_EXCHANGE_RATE = 84;

  const credits = emailCount;
  const totalCostINR = credits * INR_RATE;
  const totalCostUSD = totalCostINR / USD_EXCHANGE_RATE;

  return (
    <div className="bg-[#F5F3FF] rounded-3xl p-10 mt-16 max-w-4xl mx-auto border border-purple-100">
      <div className="text-center max-w-xl mx-auto">
        <h2 className="text-3xl font-bold text-gray-900 mb-3">
          Simple, transparent pricing
        </h2>
        <p className="text-purple-600 font-medium text-lg mb-10">
          1 credit = 1 email validation = ₹0.10 per email
        </p>

        {/* Credit Calculator */}
        <div className="bg-white rounded-2xl p-8 shadow-sm border border-purple-50">
          <label className="block text-gray-700 font-semibold mb-6 text-lg">
            How many emails?
          </label>

          {/* Slider */}
          <div className="px-2 mb-8">
            <input
              type="range"
              min="100"
              max="100000"
              step="100"
              value={emailCount}
              onChange={(e) => setEmailCount(Number(e.target.value))}
              className="w-full h-3 bg-purple-100 rounded-lg appearance-none cursor-pointer accent-purple-600"
            />
            <div className="flex justify-between mt-3 text-xs text-gray-400 font-medium">
              <span>100</span>
              <span>50,000</span>
              <span>100,000</span>
            </div>
          </div>

          {/* Number input */}
          <div className="relative max-w-[240px] mx-auto mb-8">
            <input
              type="number"
              value={emailCount}
              onChange={(e) => setEmailCount(Math.max(1, Number(e.target.value)))}
              className="w-full text-center text-2xl font-bold border-2 border-purple-100 rounded-xl py-3 px-4 focus:ring-4 focus:ring-purple-500/10 focus:border-purple-600 outline-none transition-all"
            />
          </div>

          {/* Cost display */}
          <div className="space-y-4 pt-6 border-t border-gray-50">
            <div className="flex justify-between items-center px-2">
              <span className="text-gray-500 font-medium">Credits needed:</span>
              <span className="text-xl font-bold text-gray-900">{credits.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center px-2">
              <span className="text-gray-500 font-medium">Total cost:</span>
              <div className="text-right">
                <p className="text-2xl font-black text-purple-700">
                  ₹{totalCostINR.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <p className="text-sm text-gray-400 font-semibold">
                  (~${totalCostUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PricingSection;

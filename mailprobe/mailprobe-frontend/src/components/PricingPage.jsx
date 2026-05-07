import React, { useState } from 'react';

const TIERS = [
  { credits: 1000, price_inr: 100 },
  { credits: 10000, price_inr: 1000 },
  { credits: 50000, price_inr: 5000 },
  { credits: 100000, price_inr: 10000 },
];

const INR_TO_USD = 84;
const RATE_PER_EMAIL = 0.10; // INR

const formatINR = (n) => '₹' + n.toLocaleString('en-IN');
const formatUSD = (n) => '~$' + n.toFixed(2);
const formatIndian = (n) => n.toLocaleString('en-IN');

const PricingPage = () => {
  const [emailCount, setEmailCount] = useState(5000);

  const totalINR = emailCount * RATE_PER_EMAIL;
  const totalUSD = totalINR / INR_TO_USD;

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Simple, Transparent Pricing</h1>
        <p className="text-gray-500 text-lg">1 credit = 1 email validation = ₹0.10 per email</p>
      </div>

      {/* Credit Calculator */}
      <div className="card mb-10">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Credit Calculator</h2>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            How many emails do you want to validate?
          </label>
          <input
            type="range"
            min="100"
            max="100000"
            step="100"
            value={emailCount}
            onChange={(e) => setEmailCount(Number(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-600"
          />
          <div className="flex items-center gap-3 mt-3">
            <input
              type="number"
              min="1"
              max="1000000"
              value={emailCount}
              onChange={(e) => setEmailCount(Math.max(1, Number(e.target.value) || 1))}
              className="input-field w-40 text-center font-semibold"
            />
            <span className="text-sm text-gray-500">emails</span>
          </div>
        </div>

        {/* Results */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-blue-50 rounded-xl p-5 text-center">
            <p className="text-xs text-blue-600 uppercase tracking-wide font-medium mb-1">Total Credits</p>
            <p className="text-2xl font-bold text-blue-900">{formatIndian(emailCount)}</p>
          </div>
          <div className="bg-green-50 rounded-xl p-5 text-center">
            <p className="text-xs text-green-600 uppercase tracking-wide font-medium mb-1">Cost (INR)</p>
            <p className="text-2xl font-bold text-green-900">{formatINR(totalINR)}</p>
          </div>
          <div className="bg-purple-50 rounded-xl p-5 text-center">
            <p className="text-xs text-purple-600 uppercase tracking-wide font-medium mb-1">Cost (USD)</p>
            <p className="text-2xl font-bold text-purple-900">{formatUSD(totalUSD)}</p>
          </div>
        </div>
      </div>

      {/* Pricing Table */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Pricing Tiers</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Credits</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Emails</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price (INR)</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price (USD)</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {TIERS.map((tier, i) => (
                <tr key={i} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                    {formatIndian(tier.credits)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {formatIndian(tier.credits)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {formatINR(tier.price_inr)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {formatUSD(tier.price_inr / INR_TO_USD)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default PricingPage;

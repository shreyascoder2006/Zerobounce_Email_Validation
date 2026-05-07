import React from 'react';

const ConfirmationScreen = ({ filename, emailCount, onValidate, onBack }) => {
  const credits = emailCount;
  const costInINR = (credits * 0.10).toFixed(2);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-12">
      {/* Filename as title (bold, centered) */}
      <h1 className="text-2xl font-bold text-gray-900 mb-8 text-center">
        [{filename}]
      </h1>

      {/* Large purple card */}
      <div className="bg-[#F5F3FF] border border-purple-100 rounded-3xl p-12 mb-8 text-center w-full max-w-sm shadow-sm">
        <div className="text-7xl font-bold text-gray-900 mb-2">
          {emailCount.toLocaleString()}
        </div>
        <div className="text-purple-600 font-semibold text-lg mb-8">
          Emails to validate
        </div>

        <div className="space-y-1 text-gray-700 text-lg">
          <div className="flex justify-center gap-2">
            <span className="text-gray-500">Credits:</span>
            <span className="font-bold">{credits.toLocaleString()}</span>
          </div>
          <div className="flex justify-center gap-2">
            <span className="text-gray-500">Cost:</span>
            <span className="font-bold">₹{costInINR}</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="w-full max-w-sm flex flex-col items-center">
        <button
          onClick={onValidate}
          className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-4 px-6 rounded-xl transition-all shadow-lg active:transform active:scale-[0.98] mb-6"
        >
          Validate Emails
        </button>

        <button
          onClick={onBack}
          className="text-purple-600 hover:text-purple-800 font-bold text-base transition-colors"
        >
          Back to Configuration
        </button>
      </div>
    </div>
  );
};

export default ConfirmationScreen;

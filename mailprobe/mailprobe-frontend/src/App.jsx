import React, { useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import SingleValidator from './components/SingleValidator';
import BulkValidator from './components/BulkValidator';
import StatsBar from './components/StatsBar';

function EmailValidation() {
  const [activeTab, setActiveTab] = useState('single');

  return (
    <>
      {/* Stats Bar */}
      <StatsBar />

      {/* Tab Navigation */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-8">
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab('single')}
            className={`flex-1 py-4 px-6 text-center font-medium text-sm transition-colors ${
              activeTab === 'single'
                ? 'border-b-2 border-primary-600 text-primary-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <span className="flex items-center justify-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Single Check
            </span>
          </button>
          <button
            onClick={() => setActiveTab('bulk')}
            className={`flex-1 py-4 px-6 text-center font-medium text-sm transition-colors ${
              activeTab === 'bulk'
                ? 'border-b-2 border-primary-600 text-primary-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <span className="flex items-center justify-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              Bulk Check
            </span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === 'single' ? <SingleValidator onSwitchToBulk={() => setActiveTab('bulk')} /> : <BulkValidator />}
        </div>
      </div>
    </>
  );
}

function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Main Content Area — no sidebar, no top navbar */}
      <main className="overflow-auto p-8">
        <div className="max-w-5xl mx-auto">
          <Routes>
            <Route path="/" element={<EmailValidation />} />
          </Routes>
          
          {/* Footer */}
          <footer className="mt-12 text-center text-sm text-gray-500 pb-8">
            <p>MailProbe - Professional Email Validation Service</p>
            <p className="mt-1">Syntax • MX • SMTP Verification</p>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;

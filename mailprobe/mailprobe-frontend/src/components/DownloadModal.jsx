import React, { useState } from 'react';

const DownloadModal = ({ isOpen, onClose, filename, onDownload }) => {
  const [columns, setColumns] = useState({
    account: true,
    domain: true,
    firstName: true,
    lastName: true,
    gender: true,
    freeEmail: true,
    mxFound: true,
    mxRecord: true,
    smtpProvider: true,
    didYouMean: true,
  });

  if (!isOpen) return null;

  const toggleColumn = (key) => {
    setColumns(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleDownload = () => {
    onDownload(columns);
  };

  const columnLabels = {
    account: 'Account',
    domain: 'Domain',
    firstName: 'First Name',
    lastName: 'Last Name',
    gender: 'Gender',
    freeEmail: 'Free Email',
    mxFound: 'MX Found',
    mxRecord: 'MX Record',
    smtpProvider: 'SMTP Provider',
    didYouMean: 'Did You Mean',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl m-4 overflow-hidden">
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">Download your validated list</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        
        <div className="p-6">
          <div className="mb-6">
            <span className="inline-block bg-primary-50 text-primary-700 px-4 py-1.5 rounded-full text-sm font-medium">
              {filename}
            </span>
          </div>
          
          <p className="text-gray-600 font-medium mb-4">Choose the columns to add to your results</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            {Object.keys(columns).map(key => (
              <div key={key} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg border border-gray-100">
                <span className="text-sm font-medium text-gray-700">{columnLabels[key]}</span>
                <button 
                  onClick={() => toggleColumn(key)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${columns[key] ? 'bg-primary-600' : 'bg-gray-300'}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${columns[key] ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-center">
            <button onClick={handleDownload} className="bg-primary-600 text-white px-10 py-3 rounded-full font-medium hover:bg-primary-700 transition-colors shadow-md">
              Download
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DownloadModal;

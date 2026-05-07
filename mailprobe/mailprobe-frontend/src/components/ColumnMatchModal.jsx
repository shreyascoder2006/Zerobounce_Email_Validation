import React, { useState, useEffect } from 'react';

const ColumnMatchModal = ({ isOpen, onClose, onNext, headers, rows, filename, initialEmailColIdx }) => {
  const [columnMappings, setColumnMappings] = useState({});

  useEffect(() => {
    if (isOpen) {
      const initialMap = {};
      headers.forEach((h, i) => {
        initialMap[i] = i === initialEmailColIdx ? 'email' : 'custom';
      });
      setColumnMappings(initialMap);
    }
  }, [isOpen, headers, initialEmailColIdx]);

  if (!isOpen) return null;

  const handleMappingChange = (colIdx, value) => {
    setColumnMappings(prev => ({ ...prev, [colIdx]: value }));
  };

  const handleNext = () => {
    const mappingKeys = Object.keys(columnMappings);
    const emailColIdx = mappingKeys.find(k => columnMappings[k] === 'email');
    const firstNameColIdx = mappingKeys.find(k => columnMappings[k] === 'first_name');
    const lastNameColIdx = mappingKeys.find(k => columnMappings[k] === 'last_name');

    if (emailColIdx === undefined) {
      alert("Please map exactly one column to 'Email Address'");
      return;
    }

    onNext({
      emailColIdx: Number(emailColIdx),
      firstNameColIdx: firstNameColIdx !== undefined ? Number(firstNameColIdx) : -1,
      lastNameColIdx: lastNameColIdx !== undefined ? Number(lastNameColIdx) : -1,
      hasLabels: true,
      removeDuplicates: true
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto m-4">
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">Match the columns in your file(s)</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        
        <div className="p-6">
          <p className="text-gray-600 mb-4">Displaying the first few rows of your file: <span className="font-semibold">{filename}</span></p>
          
          <div className="overflow-x-auto border border-gray-200 rounded-lg mb-6">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {headers.map((h, i) => (
                    <th key={i} className="px-4 py-3 text-left">
                      <select
                        value={columnMappings[i] || 'custom'}
                        onChange={(e) => handleMappingChange(i, e.target.value)}
                        className="w-full text-sm border border-gray-300 rounded-md py-1.5 px-2 focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value="custom">Custom</option>
                        <option value="email">Email Address</option>
                        <option value="first_name">First Name</option>
                        <option value="last_name">Last Name</option>
                      </select>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 text-sm">
                {rows.slice(0, 5).map((row, rowIdx) => (
                  <tr key={rowIdx}>
                    {headers.map((_, colIdx) => (
                      <td key={colIdx} className="px-4 py-2 whitespace-nowrap text-gray-700">
                        {row[colIdx] || ''}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end mt-6">
            <button onClick={handleNext} className="bg-primary-600 text-white px-6 py-2 rounded-full font-medium hover:bg-primary-700 transition-colors">
              Next Step
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ColumnMatchModal;

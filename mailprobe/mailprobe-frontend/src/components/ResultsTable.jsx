import React, { useState } from 'react';
import StatusBadge from './StatusBadge';

const ResultsTable = ({ results, sortable = true }) => {
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  const handleSort = (key) => {
    if (!sortable) return;
    
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedResults = React.useMemo(() => {
    if (!sortConfig.key) return results;

    return [...results].sort((a, b) => {
      let aVal = a[sortConfig.key];
      let bVal = b[sortConfig.key];

      if (aVal === null || aVal === undefined) aVal = '';
      if (bVal === null || bVal === undefined) bVal = '';

      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }

      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [results, sortConfig]);

  const getSortIcon = (key) => {
    if (sortConfig.key !== key) return '↕️';
    return sortConfig.direction === 'asc' ? '↑' : '↓';
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString();
  };

  const getRowColor = (status) => {
    switch (status) {
      case 'valid':
        return 'bg-green-50 hover:bg-green-100';
      case 'invalid':
        return 'bg-red-50 hover:bg-red-100';
      case 'catch-all':
        return 'bg-orange-50 hover:bg-orange-100';
      case 'disposable':
        return 'bg-purple-50 hover:bg-purple-100';
      case 'spamhaus_block':
      case 'outlook_block':
      case 'ip_blacklist':
        return 'bg-red-900 bg-opacity-10 hover:bg-opacity-20';
      default:
        return 'bg-yellow-50 hover:bg-yellow-100';
    }
  };

  if (!results || results.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No results to display
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th 
              onClick={() => handleSort('email')}
              className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${sortable ? 'cursor-pointer hover:text-gray-700' : ''}`}
            >
              Email {sortable && <span className="ml-1">{getSortIcon('email')}</span>}
            </th>
            <th 
              onClick={() => handleSort('status')}
              className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${sortable ? 'cursor-pointer hover:text-gray-700' : ''}`}
            >
              Status {sortable && <span className="ml-1">{getSortIcon('status')}</span>}
            </th>
            <th 
              onClick={() => handleSort('mx')}
              className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${sortable ? 'cursor-pointer hover:text-gray-700' : ''}`}
            >
              MX Server {sortable && <span className="ml-1">{getSortIcon('mx')}</span>}
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              SMTP Response
            </th>
            <th 
              onClick={() => handleSort('checked_at')}
              className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${sortable ? 'cursor-pointer hover:text-gray-700' : ''}`}
            >
              Checked At {sortable && <span className="ml-1">{getSortIcon('checked_at')}</span>}
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {sortedResults.map((result, index) => (
            <tr key={index} className={`${getRowColor(result.status)} transition-colors`}>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                {result.email}
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <StatusBadge status={result.status} />
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {result.mx || '-'}
              </td>
              <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate" title={result.smtp_response}>
                {result.smtp_response || '-'}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {formatDate(result.checked_at)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ResultsTable;

import React, { useState, useMemo } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import StatusBadge from './StatusBadge';

const ExpandedJobView = ({ jobSummary, fullData, isLoading, onDownloadValid, onDownloadAll }) => {
  const [showAllRows, setShowAllRows] = useState(false);

  // Compute detailed stats from fullData if available, otherwise fallback to basic summary
  const stats = useMemo(() => {
    if (!fullData || !fullData.results) {
      return {
        total: jobSummary.total,
        valid: jobSummary.validCount || 0,
        invalid: jobSummary.invalidCount || 0,
        unknown: jobSummary.unknownCount || 0,
        catchAll: 0,
        connectionError: 0
      };
    }

    let valid = 0, invalid = 0, catchAll = 0, unknown = 0, connectionError = 0;
    fullData.results.forEach(r => {
      if (r.status === 'valid') valid++;
      else if (r.status === 'invalid' || r.status === 'disposable' || r.status === 'spamhaus_block' || r.status === 'outlook_block' || r.status === 'ip_blacklist') invalid++;
      else if (r.status === 'catch-all') catchAll++;
      else if (r.status === 'connection_error') connectionError++;
      else unknown++;
    });

    return {
      total: fullData.results.length,
      valid,
      invalid,
      catchAll,
      unknown,
      connectionError
    };
  }, [fullData, jobSummary]);

  const chartData = useMemo(() => {
    return [
      { name: 'Valid', value: stats.valid, color: '#22c55e' },
      { name: 'Invalid', value: stats.invalid, color: '#ef4444' },
      { name: 'Catch-all', value: stats.catchAll, color: '#f97316' },
      { name: 'Unknown', value: stats.unknown, color: '#eab308' },
      { name: 'Connection Error', value: stats.connectionError, color: '#6b7280' }
    ].filter(d => d.value > 0);
  }, [stats]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <svg className="animate-spin h-8 w-8 text-primary-600" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
        <span className="ml-3 text-gray-600 font-medium">Loading detailed results...</span>
      </div>
    );
  }

  if (!fullData || !fullData.results) {
    return <div className="text-red-500 py-4 text-center">Failed to load detailed results.</div>;
  }

  const rowsToDisplay = showAllRows ? fullData.results : fullData.results.slice(0, 20);

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-gray-200 shadow-md rounded-lg">
          <p className="font-semibold text-gray-800">{payload[0].name}</p>
          <p className="text-gray-600">{payload[0].value.toLocaleString()} emails</p>
        </div>
      );
    }
    return null;
  };

  const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, index }) => {
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
  
    if (percent < 0.05) return null; // Don't show label for very small slices
  
    return (
      <text x={x} y={y} fill="white" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" fontSize="12" fontWeight="bold">
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Top Section: Stats Summary & Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-lg border border-gray-200">
        <div className="flex flex-wrap gap-4 text-sm font-medium">
          <div className="text-gray-700 font-bold border-r pr-4 border-gray-300">Total: {stats.total.toLocaleString()}</div>
          <div className="text-green-600">Valid: {stats.valid.toLocaleString()}</div>
          <div className="text-red-500">Invalid: {stats.invalid.toLocaleString()}</div>
          <div className="text-orange-500">Catch-all: {stats.catchAll.toLocaleString()}</div>
          <div className="text-yellow-500">Unknown: {stats.unknown.toLocaleString()}</div>
          <div className="text-gray-500">Connection Error: {stats.connectionError.toLocaleString()}</div>
        </div>
        
        <div className="flex items-center gap-3">
          <button onClick={onDownloadValid} className="bg-white border border-primary-600 text-primary-600 hover:bg-primary-50 px-4 py-2 rounded-lg transition-colors font-medium text-sm">
            Download Valid
          </button>
          <button onClick={onDownloadAll} className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors font-medium text-sm">
            Download All
          </button>
        </div>
      </div>

      {/* Chart Section */}
      <div className="bg-white p-6 rounded-lg border border-gray-200">
        <h4 className="text-lg font-semibold text-gray-800 mb-4">Results Breakdown</h4>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={renderCustomizedLabel}
                outerRadius={100}
                innerRadius={50}
                fill="#8884d8"
                dataKey="value"
                animationDuration={800}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend verticalAlign="middle" align="right" layout="vertical" wrapperStyle={{ paddingLeft: '20px' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Results Table Section */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">MX Server</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">SMTP Response</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Checked At</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {rowsToDisplay.map((r, idx) => (
                <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="px-6 py-3 whitespace-nowrap text-sm font-medium text-gray-900">{r.email}</td>
                  <td className="px-6 py-3 whitespace-nowrap"><StatusBadge status={r.status} /></td>
                  <td className="px-6 py-3 whitespace-nowrap text-sm text-gray-500">{r.mx || '-'}</td>
                  <td className="px-6 py-3 text-sm text-gray-500 max-w-xs truncate" title={r.smtp_response}>{r.smtp_response || '-'}</td>
                  <td className="px-6 py-3 whitespace-nowrap text-sm text-gray-500">{new Date(r.checked_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {fullData.results.length > 20 && !showAllRows && (
          <div className="bg-gray-50 p-3 flex justify-center border-t border-gray-200">
            <button 
              onClick={() => setShowAllRows(true)}
              className="text-primary-600 font-medium text-sm hover:text-primary-800 transition-colors"
            >
              Show all {fullData.results.length} rows
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExpandedJobView;

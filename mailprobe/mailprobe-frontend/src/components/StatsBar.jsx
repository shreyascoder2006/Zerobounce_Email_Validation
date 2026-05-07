import React, { useState, useEffect } from 'react';
import useValidation from '../hooks/useValidation';

const StatsBar = () => {
  const [stats, setStats] = useState({
    total_checked: 0,
    valid: 0,
    invalid: 0,
    catch_all: 0,
    unknown: 0
  });
  const [loading, setLoading] = useState(true);
  const { getStats } = useValidation();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await getStats();
        setStats(data);
      } catch (err) {
        console.error('Failed to fetch stats:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
    // Refresh stats every 30 seconds
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, [getStats]);

  const statItems = [
    { label: 'Total Checked', value: stats.total_checked, color: 'bg-blue-500' },
    { label: 'Valid', value: stats.valid, color: 'bg-green-500' },
    { label: 'Invalid', value: stats.invalid, color: 'bg-red-500' },
    { label: 'Catch-all', value: stats.catch_all, color: 'bg-orange-500' },
    { label: 'Unknown', value: stats.unknown, color: 'bg-yellow-500' }
  ];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
      <div className="flex flex-wrap gap-4 justify-between">
        {statItems.map((item) => (
          <div key={item.label} className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${item.color}`}></div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide">{item.label}</p>
              <p className="text-lg font-semibold text-gray-900">
                {loading ? '-' : item.value.toLocaleString()}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StatsBar;

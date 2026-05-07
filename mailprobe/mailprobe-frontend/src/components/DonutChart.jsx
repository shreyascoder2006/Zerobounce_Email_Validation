import React from 'react';

const DonutChart = ({ data, size = 220, strokeWidth = 40 }) => {
  const center = size / 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = data.reduce((sum, d) => sum + d.value, 0);

  if (total === 0) {
    return (
      <div className="flex items-center justify-center" style={{ width: size, height: size }}>
        <p className="text-gray-400 text-sm">No data</p>
      </div>
    );
  }

  let accumulated = 0;
  const segments = data
    .filter(d => d.value > 0)
    .map((d) => {
      const pct = d.value / total;
      const dashArray = `${pct * circumference} ${circumference}`;
      const rotation = (accumulated / total) * 360 - 90;
      accumulated += d.value;
      return { ...d, pct, dashArray, rotation };
    });

  return (
    <div className="flex flex-col lg:flex-row items-center gap-6">
      {/* Chart */}
      <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Background ring */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#f3f4f6"
            strokeWidth={strokeWidth}
          />
          {/* Data segments */}
          {segments.map((seg, i) => (
            <circle
              key={i}
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={strokeWidth}
              strokeDasharray={seg.dashArray}
              strokeDashoffset="0"
              strokeLinecap="butt"
              transform={`rotate(${seg.rotation} ${center} ${center})`}
              style={{
                transition: 'stroke-dasharray 0.6s ease',
              }}
            />
          ))}
        </svg>
        {/* Center label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-gray-900">{total.toLocaleString()}</span>
          <span className="text-xs text-gray-500">Total</span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-col gap-2 min-w-0">
        {segments.map((seg, i) => (
          <div key={i} className="flex items-center gap-2.5">
            <span
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{ backgroundColor: seg.color }}
            />
            <span className="text-sm text-gray-700 truncate">{seg.label}</span>
            <span className="text-sm font-semibold text-gray-900 ml-auto pl-2">
              {seg.value.toLocaleString()}
            </span>
            <span className="text-xs text-gray-400 w-10 text-right">
              {(seg.pct * 100).toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DonutChart;

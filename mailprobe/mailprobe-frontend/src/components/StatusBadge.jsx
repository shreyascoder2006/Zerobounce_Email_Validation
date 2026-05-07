import React from 'react';

const statusColors = {
  valid: 'bg-green-100 text-green-800 border-green-200',
  invalid: 'bg-red-100 text-red-800 border-red-200',
  'catch-all': 'bg-orange-100 text-orange-800 border-orange-200',
  disposable: 'bg-purple-100 text-purple-800 border-purple-200',
  unknown: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  connection_error: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  syntax_error: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  spamhaus_block: 'bg-red-900 text-red-100 border-red-800',
  outlook_block: 'bg-red-900 text-red-100 border-red-800',
  ip_blacklist: 'bg-red-900 text-red-100 border-red-800'
};

const statusLabels = {
  valid: 'Valid',
  invalid: 'Invalid',
  'catch-all': 'Catch-all',
  disposable: 'Disposable',
  unknown: 'Unknown',
  connection_error: 'Connection Error',
  syntax_error: 'Syntax Error',
  spamhaus_block: 'Spamhaus Block',
  outlook_block: 'Outlook Block',
  ip_blacklist: 'IP Blacklist'
};

const StatusBadge = ({ status }) => {
  const colorClass = statusColors[status] || statusColors.unknown;
  const label = statusLabels[status] || status;

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${colorClass}`}>
      {label}
    </span>
  );
};

export default StatusBadge;

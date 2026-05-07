import React, { useState } from 'react';
import useValidation from '../hooks/useValidation';
import StatusBadge from './StatusBadge';
import PricingSection from './PricingSection';

const SingleValidator = ({ onSwitchToBulk }) => {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState(null);
  const { validateSingle, loading, error, setError } = useValidation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;

    setResult(null);
    setError(null);

    try {
      const data = await validateSingle(email.trim());
      setResult(data);
    } catch (err) {
      // Error handled by hook
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className="max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="mb-6">
        <div className="flex gap-3">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter email address..."
            className="input-field flex-1"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !email.trim()}
            className="btn-primary whitespace-nowrap"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Validating...
              </span>
            ) : (
              'Validate'
            )}
          </button>
        </div>
      </form>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {result && (
        <div className="card mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Validation Result</h3>
          
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500 mb-1">Email</p>
                <p className="font-medium text-gray-900">{result.email}</p>
              </div>
              
              <div>
                <p className="text-sm text-gray-500 mb-1">Status</p>
                <StatusBadge status={result.status} />
              </div>
              
              <div>
                <p className="text-sm text-gray-500 mb-1">MX Server</p>
                <p className="font-medium text-gray-900">{result.mx || '-'}</p>
              </div>
              
              <div>
                <p className="text-sm text-gray-500 mb-1">Checked At</p>
                <p className="font-medium text-gray-900">{formatDate(result.checked_at)}</p>
              </div>
            </div>
            
            <div>
              <p className="text-sm text-gray-500 mb-1">SMTP Response</p>
              <p className="font-mono text-sm bg-gray-50 p-3 rounded-lg text-gray-700 break-all">
                {result.smtp_response || '-'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Check CTA Section */}
      <div className="mt-12 text-center">
        <div className="flex items-center gap-4 mb-8">
          <div className="flex-1 h-px bg-gray-200"></div>
          <span className="text-gray-400 font-medium">or</span>
          <div className="flex-1 h-px bg-gray-200"></div>
        </div>

        <p className="text-gray-500 mb-4">Want to validate multiple emails at once?</p>

        <button
          onClick={onSwitchToBulk}
          className="flex items-center justify-center gap-2 w-full md:w-auto min-w-[240px] px-8 py-3 border-2 border-primary-600 text-primary-600 bg-white rounded-full font-bold hover:bg-primary-50 transition-all mx-auto group shadow-sm"
        >
          <svg className="w-5 h-5 transition-transform group-hover:-translate-y-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
          Validate a List
        </button>
      </div>

      {/* Pricing Section */}
      <PricingSection />
    </div>
  );
};

export default SingleValidator;

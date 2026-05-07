import React, { useState, useRef, useEffect, useCallback } from 'react';
import * as XLSX from 'xlsx';
import useValidation from '../hooks/useValidation';
import ColumnMatchModal from './ColumnMatchModal';
import DownloadModal from './DownloadModal';
import SuccessModal from './SuccessModal';
import ExpandedJobView from './ExpandedJobView';
import ConfirmationScreen from './ConfirmationScreen';
import PricingSection from './PricingSection';

const MAX_ROWS = 10000;

function formatBytes(bytes, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

const JobRow = ({ 
  job, 
  isExpanded, 
  onExpand, 
  onDownload, 
  onSelect, 
  isSelected, 
  isDownloading, 
  fullData, 
  isFetchingFull 
}) => {
  const validPct = job.total > 0 ? Math.round((job.validCount / job.total) * 100) : 0;
  const isDone = job.status === 'done';

  return (
    <div className="flex flex-col">
      <div className={`flex items-center p-5 transition-colors ${isExpanded ? 'bg-primary-50' : 'hover:bg-gray-50'}`}>
        <input 
          type="checkbox" 
          checked={isSelected}
          onChange={() => onSelect(job.jobId)}
          className="w-4 h-4 text-primary-600 border-gray-300 rounded mr-6 focus:ring-primary-500 cursor-pointer"
        />
        
        <div className="flex-1 min-w-0 pr-4">
          <h4 className="text-base font-semibold text-gray-900 truncate">{job.filename || 'List'}</h4>
          <p className="text-sm text-gray-500 mt-0.5">
            {new Date(job.created_at).toLocaleString('en-US', { 
              month: 'short', 
              day: 'numeric', 
              year: 'numeric', 
              hour: 'numeric', 
              minute: 'numeric', 
              hour12: true 
            })}
          </p>
        </div>

        <div className="w-32">
          <p className="text-sm font-medium text-gray-900">{job.total.toLocaleString()} emails</p>
          <p className="text-xs text-gray-500 mt-1">Credits: {job.total}</p>
        </div>

        <div className="w-32">
          {isDone ? (
            <p className="text-sm font-bold text-green-600">{validPct}% Valid</p>
          ) : (
            <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2">
              <div className="bg-primary-600 h-1.5 rounded-full" style={{ width: `${Math.round((job.completed/job.total)*100)}%` }}></div>
            </div>
          )}
          <p className="text-xs text-gray-500 mt-1">Cost: ₹{(job.total * 0.10).toFixed(2)}</p>
        </div>

        <div className="flex items-center gap-4 ml-6 pl-6 border-l border-gray-200">
          <button 
            onClick={() => onExpand(job.jobId)}
            disabled={!isDone}
            className={`text-primary-600 hover:text-primary-800 text-sm font-semibold flex items-center gap-1.5 transition-colors ${!isDone ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isExpanded ? 'COLLAPSE RESULTS' : 'EXPAND RESULTS'}
            <svg className={`w-4 h-4 transform transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
          </button>
          {isDone ? (
            <button 
              onClick={() => onDownload(job.jobId, 'all')}
              className="bg-primary-600 text-white p-2 rounded-full hover:bg-primary-700 transition-colors shadow-sm disabled:opacity-50"
              title="Download Results"
              disabled={isDownloading}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            </button>
          ) : (
            <span className="text-sm font-medium text-gray-500 italic px-2">Validating...</span>
          )}
        </div>
      </div>

      {/* Expanded Panel */}
      {isExpanded && (
        <div className="bg-[#fbfbfe] border-t border-gray-100 p-6 overflow-hidden transition-all duration-300 ease-in-out origin-top">
          <ExpandedJobView 
            jobSummary={job} 
            fullData={fullData} 
            isLoading={isFetchingFull && !fullData} 
            onDownloadValid={() => onDownload(job.jobId, 'valid')}
            onDownloadAll={() => onDownload(job.jobId, 'all')}
          />
        </div>
      )}
    </div>
  );
};

const BulkValidator = () => {
  const [jobs, setJobs] = useState([]);
  const [selectedJobIds, setSelectedJobIds] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Upload State
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStats, setUploadStats] = useState({ progress: 0, speed: 0, filename: '', size: 0 });
  const [parsedData, setParsedData] = useState(null); // { headers, rows, filename }
  
  // Modals
  const [showMatchModal, setShowMatchModal] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(null); // jobId
  const [downloadMode, setDownloadMode] = useState('all'); // 'all' | 'valid'
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isDownloadingFull, setIsDownloadingFull] = useState(false);

  // Confirmation Screen
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [confirmationData, setConfirmationData] = useState(null); // { filename, emailCount, contacts }

  // Expand State
  const [expandedJobId, setExpandedJobId] = useState(null);
  const [fullJobData, setFullJobData] = useState({});
  const [isFetchingFullJob, setIsFetchingFullJob] = useState(false);

  const fileInputRef = useRef(null);
  const resultsRef = useRef(null);
  const pollIntervalRef = useRef(null);

  const { validateBulk, getJobs, deleteJobs, getJobResults, getJobStatus, loading, setError: setHookError } = useValidation();

  const fetchJobs = useCallback(async () => {
    try {
      const data = await getJobs();
      setJobs(data);
    } catch (err) {
      console.error(err);
    }
  }, [getJobs]);

  useEffect(() => {
    fetchJobs();
    const interval = setInterval(() => {
      // Poll jobs to update running status
      fetchJobs();
    }, 5000);
    return () => clearInterval(interval);
  }, [fetchJobs]);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const ext = file.name.split('.').pop().toLowerCase();
    if (!['csv', 'xlsx', 'xls'].includes(ext)) {
      alert('Only .csv and .xlsx files are supported.');
      return;
    }

    setIsUploading(true);
    setUploadStats({ progress: 0, speed: 0, filename: file.name, size: file.size });

    const reader = new FileReader();
    const startTime = Date.now();

    reader.onprogress = (evt) => {
      if (evt.lengthComputable) {
        const percentLoaded = Math.round((evt.loaded / evt.total) * 100);
        const timeElapsed = (Date.now() - startTime) / 1000;
        const speed = timeElapsed > 0 ? evt.loaded / timeElapsed : 0;
        setUploadStats(prev => ({ ...prev, progress: percentLoaded, speed }));
      }
    };

    reader.onload = (evt) => {
      setTimeout(() => { // slight delay to show 100%
        try {
          const workbook = XLSX.read(evt.target.result, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[sheetName];
          const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });
          
          if (!data || data.length === 0) throw new Error('File is empty');
          
          const headers = (data[0] || []).map(h => String(h || '').trim());
          const rows = data.slice(1).filter(r => r && r.length > 0);

          let bestCol = -1;
          let bestScore = 0;
          const colCount = headers.length || (rows[0] ? rows[0].length : 0);
          for (let c = 0; c < colCount; c++) {
            let score = 0;
            for (const row of rows) {
              if (row[c] && String(row[c]).includes('@')) score++;
            }
            if (score > bestScore) {
              bestScore = score;
              bestCol = c;
            }
          }

          setParsedData({ headers, rows, filename: file.name, initialEmailColIdx: Math.max(0, bestCol) });
          setIsUploading(false);
          setShowMatchModal(true);
        } catch (err) {
          alert('Failed to parse file: ' + err.message);
          setIsUploading(false);
        }
      }, 500);
    };

    reader.readAsArrayBuffer(file);
    e.target.value = ''; // reset
  };

  const handleMatchNext = async (mappingData) => {
    const { emailColIdx, firstNameColIdx, lastNameColIdx, hasLabels, removeDuplicates } = mappingData;
    let dataRows = parsedData.rows;
    if (!hasLabels) {
      // if no labels, the headers row is actually data
      dataRows = [parsedData.headers, ...dataRows];
    }

    let contacts = [];
    let seenEmails = new Set();

    for (const row of dataRows) {
      const emailVal = row[emailColIdx];
      if (emailVal && String(emailVal).includes('@')) {
        const emailStr = String(emailVal).trim().toLowerCase();
        if (removeDuplicates && seenEmails.has(emailStr)) continue;

        seenEmails.add(emailStr);
        contacts.push({
          email: emailStr,
          firstName: firstNameColIdx >= 0 ? String(row[firstNameColIdx] || '') : '',
          lastName: lastNameColIdx >= 0 ? String(row[lastNameColIdx] || '') : ''
        });
      }
    }

    if (contacts.length === 0) {
      alert('No valid email addresses found based on mapping.');
      return;
    }

    if (contacts.length > MAX_ROWS) {
      alert(`Maximum upload limit is ${MAX_ROWS.toLocaleString()} contacts. Your file has ${contacts.length.toLocaleString()} rows. Please split and re-upload.`);
      return;
    }

    // Show confirmation screen instead of immediately validating
    setShowMatchModal(false);
    setConfirmationData({
      filename: parsedData.filename,
      emailCount: contacts.length,
      contacts: contacts
    });
    setShowConfirmation(true);
  };

  const handleValidateFromConfirmation = async () => {
    if (!confirmationData) return;

    try {
      await validateBulk(confirmationData.contacts, confirmationData.filename);
      setShowConfirmation(false);
      setConfirmationData(null);
      setParsedData(null);
      fetchJobs();
    } catch (err) {
      console.error(err);
    }
  };

  const handleBackFromConfirmation = () => {
    setShowConfirmation(false);
    setShowMatchModal(true);
  };

  const handleSelectJob = (id) => {
    setSelectedJobIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedJobIds(filteredJobs.map(j => j.jobId));
    } else {
      setSelectedJobIds([]);
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedJobIds.length === 0) return;
    if (!confirm('Are you sure you want to delete the selected lists?')) return;
    try {
      await deleteJobs(selectedJobIds);
      setSelectedJobIds([]);
      fetchJobs();
    } catch (err) {
      console.error(err);
    }
  };

  const handleExpandResults = async (jobId) => {
    if (expandedJobId === jobId) {
      setExpandedJobId(null);
      return;
    }
    
    setExpandedJobId(jobId);
    
    if (!fullJobData[jobId]) {
      setIsFetchingFullJob(true);
      try {
        const data = await getJobResults(jobId);
        setFullJobData(prev => ({ ...prev, [jobId]: data }));
      } catch (err) {
        console.error("Failed to fetch full job results", err);
      } finally {
        setIsFetchingFullJob(false);
      }
    }
  };

  const openDownloadModal = (jobId, mode = 'all') => {
    setDownloadMode(mode);
    setShowDownloadModal(jobId);
  };

  const handleDownloadSubmit = async (selectedColumns) => {
    setShowDownloadModal(null);
    setIsDownloadingFull(true);
    const jobId = showDownloadModal;

    try {
      const jobData = await getJobResults(jobId);
      if (!jobData || !jobData.results) throw new Error("Could not fetch results");

      const filteredResults = downloadMode === 'valid' 
        ? jobData.results.filter(r => r.status === 'valid') 
        : jobData.results;

      const rowsToExport = filteredResults.map(r => {
        const row = {};
        const emailParts = r.email ? r.email.split('@') : ['', ''];
        
        // Always include Email and Status
        row['Email'] = r.email;
        row['Status'] = r.status || 'unknown';

        if (selectedColumns.account) row['Account'] = emailParts[0];
        if (selectedColumns.domain) row['Domain'] = emailParts[1];
        if (selectedColumns.firstName) row['First Name'] = r.firstName || '';
        if (selectedColumns.lastName) row['Last Name'] = r.lastName || '';
        if (selectedColumns.gender) row['Gender'] = '';
        if (selectedColumns.freeEmail) row['Free Email'] = ''; // Deriving this requires a big list, leave blank for now
        if (selectedColumns.mxFound) row['MX Found'] = r.mx ? 'true' : 'false';
        if (selectedColumns.mxRecord) row['MX Record'] = r.mx || '';
        if (selectedColumns.smtpProvider) row['SMTP Provider'] = '';
        if (selectedColumns.didYouMean) row['Did You Mean'] = '';

        return row;
      });

      const ws = XLSX.utils.json_to_sheet(rowsToExport);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Results');
      XLSX.writeFile(wb, `${jobData.filename || 'results'}_validated.xlsx`);
      
      setShowSuccessModal(true);
    } catch (err) {
      alert("Failed to download file: " + err.message);
    } finally {
      setIsDownloadingFull(false);
    }
  };

  const filteredJobs = jobs.filter(j => 
    (j.filename || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Summary Calc
  const totalEmails = jobs.reduce((acc, j) => acc + (j.total || 0), 0);
  const totalValid = jobs.reduce((acc, j) => acc + (j.validCount || 0), 0);
  const totalInvalid = jobs.reduce((acc, j) => acc + (j.invalidCount || 0), 0);
  const totalCatchAll = jobs.reduce((acc, j) => acc + (j.catchAllCount || 0), 0);
  const totalUnknown = jobs.reduce((acc, j) => acc + (j.unknownCount || 0), 0);
  const totalCost = totalEmails * 0.10;

  if (isUploading) {
    return (
      <div className="max-w-4xl mx-auto py-12 flex flex-col items-center justify-center">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Uploading your File</h2>
        <p className="text-gray-500 mb-12">Hang on while we load your list</p>
        
        <div className="relative w-48 h-48 mb-8">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="45" fill="none" stroke="#f3f4f6" strokeWidth="10" />
            <circle cx="50" cy="50" r="45" fill="none" stroke="#7C3AED" strokeWidth="10" strokeDasharray={`${uploadStats.progress * 2.827} 282.7`} className="transition-all duration-300" strokeLinecap="round" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-4xl font-bold text-primary-600">{uploadStats.progress}%</span>
          </div>
        </div>
        
        <div className="text-center text-gray-600">
          <p className="font-semibold text-gray-800">{uploadStats.filename}</p>
          <p className="text-sm mt-1">{formatBytes(uploadStats.size)} • {formatBytes(uploadStats.speed)}/s</p>
        </div>
      </div>
    );
  }

  if (showConfirmation && confirmationData) {
    return (
      <ConfirmationScreen
        filename={confirmationData.filename}
        emailCount={confirmationData.emailCount}
        onValidate={handleValidateFromConfirmation}
        onBack={handleBackFromConfirmation}
      />
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Upload Button */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Email Validation</h2>
          <p className="text-gray-500">Upload your list to start validating emails</p>
        </div>
        <div>
          <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".csv,.xlsx,.xls" className="hidden" />
          <button onClick={() => fileInputRef.current?.click()} className="bg-primary-600 text-white px-6 py-2.5 rounded-full font-medium hover:bg-primary-700 transition-colors shadow-sm flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
            Upload your file
          </button>
        </div>
      </div>

      {/* Summary Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8 flex flex-wrap gap-8 justify-between">
        <div>
          <p className="text-sm text-gray-500 uppercase font-semibold">Total Emails Validated</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{totalEmails.toLocaleString()}</p>
        </div>
        <div className="flex gap-6">
          <div>
            <p className="text-sm text-green-600 uppercase font-semibold">Valid</p>
            <p className="text-xl font-bold text-gray-900">{totalValid.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-sm text-red-500 uppercase font-semibold">Invalid</p>
            <p className="text-xl font-bold text-gray-900">{totalInvalid.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-sm text-orange-500 uppercase font-semibold">Catch-all</p>
            <p className="text-xl font-bold text-gray-900">{totalCatchAll.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-sm text-yellow-500 uppercase font-semibold">Unknown</p>
            <p className="text-xl font-bold text-gray-900">{totalUnknown.toLocaleString()}</p>
          </div>
        </div>
        <div className="border-l border-gray-200 pl-8">
          <p className="text-sm text-primary-600 uppercase font-semibold">Credits Used</p>
          <p className="text-2xl font-bold text-primary-700 mt-1">{totalEmails.toLocaleString()}</p>
          <p className="text-sm text-gray-500 mt-1">Total Cost: ₹{totalCost.toFixed(2)}</p>
        </div>
      </div>

      {/* Recent Activity Section */}
      <div className="mb-12">
        <div className="flex items-center gap-4 mb-4">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Recent Activity</h3>
          <div className="flex-1 h-px bg-gray-200"></div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          {jobs.length > 0 ? (
            <>
              <JobRow 
                job={jobs[0]}
                isExpanded={expandedJobId === jobs[0].jobId}
                onExpand={handleExpandResults}
                onDownload={openDownloadModal}
                onSelect={handleSelectJob}
                isSelected={selectedJobIds.includes(jobs[0].jobId)}
                isDownloading={isDownloadingFull}
                fullData={fullJobData[jobs[0].jobId]}
                isFetchingFull={isFetchingFullJob}
              />
              <div className="p-4 bg-gray-50 border-t border-gray-100 text-center">
                <button 
                  onClick={() => resultsRef.current?.scrollIntoView({ behavior: 'smooth' })}
                  className="text-primary-600 hover:text-primary-700 font-semibold text-sm flex items-center justify-center gap-1 mx-auto transition-colors"
                >
                  View all results
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                </button>
              </div>
            </>
          ) : (
            <div className="p-8 text-center text-gray-500">
              <p>No validations yet. Upload your first list to get started.</p>
            </div>
          )}
        </div>
      </div>

      {/* Results List */}
      <div ref={resultsRef} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex flex-wrap justify-between items-center bg-gray-50 gap-4">
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600 font-medium">{selectedJobIds.length} files selected</span>
            <button className="text-sm font-medium text-gray-500 bg-white border border-gray-300 px-4 py-1.5 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50">
              Export Summary
            </button>
            <button 
              onClick={handleDeleteSelected}
              disabled={selectedJobIds.length === 0}
              className="text-sm font-medium text-red-600 bg-white border border-red-200 px-4 py-1.5 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
            >
              Delete Selected
            </button>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <svg className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              <input 
                type="text" 
                placeholder="Search lists..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-primary-500 focus:border-primary-500 w-64"
              />
            </div>
          </div>
        </div>

        {filteredJobs.length === 0 ? (
          <div className="p-12 text-center text-gray-500">No results found.</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filteredJobs.map(job => (
              <JobRow 
                key={job.jobId}
                job={job}
                isExpanded={expandedJobId === job.jobId}
                onExpand={handleExpandResults}
                onDownload={openDownloadModal}
                onSelect={handleSelectJob}
                isSelected={selectedJobIds.includes(job.jobId)}
                isDownloading={isDownloadingFull}
                fullData={fullJobData[job.jobId]}
                isFetchingFull={isFetchingFullJob}
              />
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      {parsedData && (
        <ColumnMatchModal 
          isOpen={showMatchModal}
          onClose={() => { setShowMatchModal(false); setParsedData(null); }}
          onNext={handleMatchNext}
          headers={parsedData.headers}
          rows={parsedData.rows}
          filename={parsedData.filename}
          initialEmailColIdx={parsedData.initialEmailColIdx}
        />
      )}

      {showDownloadModal && (
        <DownloadModal 
          isOpen={true}
          onClose={() => setShowDownloadModal(null)}
          filename={jobs.find(j => j.jobId === showDownloadModal)?.filename || 'List'}
          onDownload={handleDownloadSubmit}
        />
      )}

      <SuccessModal 
        isOpen={showSuccessModal} 
        onClose={() => setShowSuccessModal(false)} 
      />
      
      {/* Full screen loader when generating client-side XLSX from API results */}
      {isDownloadingFull && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white p-6 rounded-xl flex items-center gap-4 shadow-xl">
            <svg className="animate-spin h-6 w-6 text-primary-600" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <span className="text-gray-800 font-medium">Generating file...</span>
          </div>
        </div>
      )}

      {/* Pricing Section */}
      <PricingSection />
    </div>
  );
};

export default BulkValidator;

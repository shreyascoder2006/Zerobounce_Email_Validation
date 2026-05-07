import { useState, useCallback } from 'react';
import axios from 'axios';

const API_BASE_URL = '';

export const useValidation = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const validateSingle = useCallback(async (email, tag = null) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await axios.post(`${API_BASE_URL}/api/validate/single`, {
        email,
        tag
      });
      setLoading(false);
      return response.data;
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.error || err.message || 'Validation failed');
      throw err;
    }
  }, []);

  const validateBulk = useCallback(async (contacts, filename, tag = null) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await axios.post(`${API_BASE_URL}/api/validate/bulk`, {
        contacts,
        filename,
        tag
      });
      setLoading(false);
      return response.data;
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.error || err.message || 'Bulk validation failed');
      throw err;
    }
  }, []);

  const getJobStatus = useCallback(async (jobId) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/jobs/${jobId}`);
      return response.data;
    } catch (err) {
      setError(err.response?.data?.error || err.message);
      throw err;
    }
  }, []);

  const getJobResults = useCallback(async (jobId) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/jobs/${jobId}/results`);
      return response.data;
    } catch (err) {
      setError(err.response?.data?.error || err.message);
      throw err;
    }
  }, []);

  const getJobs = useCallback(async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/jobs`);
      return response.data;
    } catch (err) {
      setError(err.response?.data?.error || err.message);
      throw err;
    }
  }, []);

  const deleteJobs = useCallback(async (jobIds) => {
    try {
      const response = await axios.delete(`${API_BASE_URL}/api/jobs`, {
        data: { jobIds }
      });
      return response.data;
    } catch (err) {
      setError(err.response?.data?.error || err.message);
      throw err;
    }
  }, []);

  const downloadResults = useCallback((jobId) => {
    window.open(`${API_BASE_URL}/api/jobs/${jobId}/download`, '_blank');
  }, []);

  const getStats = useCallback(async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/stats`);
      return response.data;
    } catch (err) {
      setError(err.response?.data?.error || err.message);
      throw err;
    }
  }, []);

  return {
    loading,
    error,
    validateSingle,
    validateBulk,
    getJobStatus,
    getJobResults,
    getJobs,
    deleteJobs,
    downloadResults,
    getStats,
    setError
  };
};

export default useValidation;

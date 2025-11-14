import api from './api';

// Get admin dashboard statistics
export const getDashboardStats = async (electionId) => { // <-- 1. ACCEPT electionId
  try {
    // --- 2. SEND electionId AS A QUERY PARAM ---
    // If no ID is sent, it will fetch the default (empty) stats
    const url = electionId 
      ? `/admin/dashboard/stats?electionId=${electionId}`
      : '/admin/dashboard/stats';
      
    const response = await api.get(url);
    // --- END OF FIX ---
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch dashboard stats');
  }
};

// Get all candidates for admin management
export const getCandidatesAdmin = async () => {
  try {
    const response = await api.get('/admin/candidates');
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch candidates');
  }
};

// Toggle candidate active status
export const toggleCandidateStatus = async (candidateId) => {
  try {
    const response = await api.put(`/admin/candidates/${candidateId}/toggle`);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to toggle candidate status');
  }
};

// Get recent voting activity
export const getRecentActivity = async (limit = 50) => {
  try {
    const response = await api.get(`/admin/activity/recent?limit=${limit}`);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch recent activity');
  }
};

// Get voting analytics
export const getVotingAnalytics = async () => {
  try {
    const response = await api.get('/admin/analytics');
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch analytics');
  }
};

// Admin API service object
const adminApi = {
  getDashboardStats,
  getCandidatesAdmin,
  toggleCandidateStatus,
  getRecentActivity,
  getVotingAnalytics
};

export default adminApi;
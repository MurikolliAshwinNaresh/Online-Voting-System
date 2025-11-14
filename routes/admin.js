// W:\Capstone\project\routes\admin.js
const express = require('express');
const {
  getDashboardStats,
  getRecentActivity,
  getVotingAnalytics,
  getAllUsers,
  deleteUser,
  createElection,
  getElections,
  deleteElection,
  addCandidate,
  deleteCandidate,
  getCandidatesAdmin
} = require('../controllers/adminController');

const { auth, authorize } = require('../middleware/auth');
// You should add validation for these new routes in middleware/validation.js

const router = express.Router();

// Apply auth to all admin routes
router.use(auth);
router.use(authorize('admin'));

// --- Dashboard & User Routes ---
router.get('/dashboard/stats', getDashboardStats);
router.get('/activity/recent', getRecentActivity);
router.get('/analytics', getVotingAnalytics);
router.get('/users', getAllUsers);
router.delete('/users/:id', deleteUser);

// --- NEW ELECTION ROUTES ---
router.post('/elections', createElection);   // Create a new election
router.get('/elections', getElections);     // Get all elections
router.delete('/elections/:id', deleteElection); // Delete an election

// --- NEW CANDIDATE ROUTES ---
router.post('/candidates', addCandidate);     // Add a new candidate
router.get('/candidates', getCandidatesAdmin);   // Get candidates (now filterable)
router.delete('/candidates/:id', deleteCandidate); // Delete a candidate

module.exports = router;
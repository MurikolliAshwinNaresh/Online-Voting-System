const express = require('express');
const {
  getDashboardStats,
  getCandidatesAdmin,
  toggleCandidateStatus,
  getRecentActivity,
  getVotingAnalytics
} = require('../controllers/adminController');

const { auth, authorize } = require('../middleware/auth');
const rateLimit = require('express-rate-limit');

const router = express.Router();

// Rate limiting for admin endpoints
const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 admin requests per windowMs
  message: {
    status: 'error',
    message: 'Too many admin requests. Please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply authentication and admin authorization to all routes
router.use(auth);
router.use(authorize('admin'));
router.use(adminLimiter);

// Admin dashboard routes
router.get('/dashboard/stats', getDashboardStats);
router.get('/candidates', getCandidatesAdmin);
router.put('/candidates/:candidateId/toggle', toggleCandidateStatus);
router.get('/activity/recent', getRecentActivity);
router.get('/analytics', getVotingAnalytics);

// Health check for admin service
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    service: 'Admin Service',
    timestamp: new Date().toISOString(),
    user: {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role
    },
    endpoints: [
      'GET /api/admin/dashboard/stats',
      'GET /api/admin/candidates',
      'PUT /api/admin/candidates/:id/toggle',
      'GET /api/admin/activity/recent',
      'GET /api/admin/analytics'
    ]
  });
});

module.exports = router;
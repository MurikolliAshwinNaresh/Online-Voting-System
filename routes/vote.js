const express = require('express');
const {
  getCandidates,
  castVote,
  getResults,
  getVotingStatus
} = require('../controllers/voteController');

const { auth } = require('../middleware/auth');
const rateLimit = require('express-rate-limit');
const { body, param, validationResult } = require('express-validator');

const router = express.Router();

// Rate limiting for voting endpoints
const votingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 100, // limit each IP to 10 voting-related requests per hour
  message: {
    status: 'error',
    message: 'Too many voting requests. Please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Strict rate limiting for casting votes
const castVoteLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 300, // limit each IP to 3 vote attempts per hour
  message: {
    status: 'error',
    message: 'Too many vote attempts. Please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Validation middleware
const castVoteValidation = [
  body('electionId')
    .isMongoId()
    .withMessage('Invalid election ID format'),
  body('candidateId')
    .isMongoId()
    .withMessage('Invalid candidate ID format')
];

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      status: 'error',
      message: 'Validation failed',
      errors: errors.array().map(error => ({
        field: error.path,
        message: error.msg,
        value: error.value
      }))
    });
  }
  next();
};

// Public routes (for viewing results)
router.get('/:electionId/results', votingLimiter, getResults);

// Protected routes (require authentication)
router.get('/:electionId/candidates', auth, votingLimiter, getCandidates);
router.get('/:electionId/status', auth, votingLimiter, getVotingStatus);
router.post('/cast', 
  auth, 
  castVoteLimiter,
  castVoteValidation,
  handleValidationErrors,
  castVote
);

// Health check for voting service
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    service: 'Voting Service',
    timestamp: new Date().toISOString(),
    endpoints: {
      public: [
        // No public endpoints - all require authentication
      ],
      protected: [
        'GET /api/vote/:electionId/candidates',
        'GET /api/vote/:electionId/status',
        'POST /api/vote/cast',
        'GET /api/vote/:electionId/results (admin only)'
      ]
    }
  });
});

module.exports = router;
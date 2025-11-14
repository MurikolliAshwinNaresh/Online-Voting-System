const express = require('express');
const {
  getElections,
  getActiveElections,
  getElection,
  createElection,
  updateElection,
  deleteElection,
  getElectionCandidates,
  addCandidateToElection,
  deleteCandidateFromElection
} = require('../controllers/electionController');

const { auth, authorize } = require('../middleware/auth');
const rateLimit = require('express-rate-limit');
const { body, param, validationResult } = require('express-validator');

const router = express.Router();

// Rate limiting for election endpoints
const electionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 election requests per windowMs
  message: {
    status: 'error',
    message: 'Too many election requests. Please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Validation middleware
const createElectionValidation = [
  body('title')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Title is required and must be less than 200 characters'),
  body('description')
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Description is required and must be less than 1000 characters'),
  body('startDate')
    .isISO8601()
    .withMessage('Valid start date is required'),
  body('endDate')
    .isISO8601()
    .withMessage('Valid end date is required')
];

const updateElectionValidation = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must be less than 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Description must be less than 1000 characters'),
  body('startDate')
    .optional()
    .isISO8601()
    .withMessage('Valid start date is required'),
  body('endDate')
    .optional()
    .isISO8601()
    .withMessage('Valid end date is required'),
  body('status')
    .optional()
    .isIn(['draft', 'active', 'completed', 'cancelled'])
    .withMessage('Invalid status')
];

const addCandidateValidation = [
  body('name')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Name is required and must be less than 100 characters'),
  body('party')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Party is required and must be less than 50 characters'),
  body('description')
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Description is required and must be less than 500 characters'),
  body('imageUrl')
    .optional({ checkFalsy: true }) // <-- THIS IS THE FIX
    .isURL()
    .withMessage('Image URL must be a valid, complete URL (e.g., https://...)')
];

const paramValidation = [
  param('electionId')
    .isMongoId()
    .withMessage('Invalid election ID'),
  param('candidateId')
    .optional()
    .isMongoId()
    .withMessage('Invalid candidate ID')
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

// Public routes (for voters)
router.get('/active', electionLimiter, getActiveElections);

// Protected routes (require authentication)
router.use(auth);
router.use(electionLimiter);

// Admin routes (require admin authorization)
router.get('/', authorize('admin'), getElections);
router.get('/:electionId', paramValidation, handleValidationErrors, getElection);
router.post('/', 
  authorize('admin'),
  createElectionValidation,
  handleValidationErrors,
  createElection
);
router.put('/:electionId',
  authorize('admin'),
  paramValidation,
  updateElectionValidation,
  handleValidationErrors,
  updateElection
);
router.delete('/:electionId',
  authorize('admin'),
  paramValidation,
  handleValidationErrors,
  deleteElection
);

// Candidate management routes
router.get('/:electionId/candidates',
  paramValidation,
  handleValidationErrors,
  getElectionCandidates
);
router.post('/:electionId/candidates',
  authorize('admin'),
  paramValidation,
  addCandidateValidation,
  handleValidationErrors,
  addCandidateToElection
);
router.delete('/:electionId/candidates/:candidateId',
  authorize('admin'),
  paramValidation,
  handleValidationErrors,
  deleteCandidateFromElection
);

// Health check for election service
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    service: 'Election Service',
    timestamp: new Date().toISOString(),
    endpoints: {
      public: [
        'GET /api/election/active'
      ],
      protected: [
        'GET /api/election/:id/candidates'
      ],
      admin: [
        'GET /api/election',
        'POST /api/election',
        'PUT /api/election/:id',
        'DELETE /api/election/:id',
        'POST /api/election/:id/candidates',
        'DELETE /api/election/:id/candidates/:candidateId'
      ]
    }
  });
});

module.exports = router;
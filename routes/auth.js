const express = require('express');
const {
  register,
  login,
  requestOTP,
  verifyOTP,
  getProfile,
  logout,
  verifyDigilocker,
  verifyFace // <-- New function imported
} = require('../controllers/authController');

const {
  registerValidation,
  loginValidation,
  otpValidation,
  requestOTPValidation,
  digilockerValidation, // <-- New validation imported
  faceVerificationValidation, // <-- New validation imported
  handleValidationErrors
} = require('../middleware/validation');

const {
  registerLimiter,
  loginLimiter,
  otpLimiter
} = require('../middleware/rateLimiter');

const { auth } = require('../middleware/auth');

const router = express.Router();

// Public routes
router.post('/register', 
  registerLimiter,
  registerValidation,
  handleValidationErrors,
  register
);

router.post('/login',
  loginLimiter,
  loginValidation,
  handleValidationErrors,
  login
);

router.post('/request-otp',
  otpLimiter,
  requestOTPValidation,
  handleValidationErrors,
  requestOTP
);

router.post('/verify-otp',
  otpLimiter,
  otpValidation,
  handleValidationErrors,
  verifyOTP
);

// Protected routes
router.get('/profile', auth, getProfile);
router.post('/logout', auth, logout);

// Advanced verification routes
router.post('/digilocker/verify',
  auth,
  digilockerValidation,
  handleValidationErrors,
  verifyDigilocker // <-- New route
);

router.post('/face/verify',
  auth,
  faceVerificationValidation,
  handleValidationErrors,
  verifyFace // <-- New route
);

// Health check for auth service
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    service: 'Authentication Service',
    timestamp: new Date().toISOString(),
    endpoints: {
      public: [
        'POST /api/auth/register',
        'POST /api/auth/login', 
        'POST /api/auth/request-otp',
        'POST /api/auth/verify-otp'
      ],
      protected: [
        'GET /api/auth/profile',
        'POST /api/auth/logout',
        'POST /api/auth/digilocker/verify',
        'POST /api/auth/face/verify'
      ]
    }
  });
});

module.exports = router;
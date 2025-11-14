// W:\Capstone\project\routes\auth.js
const express = require('express');
const {
  register,
  login,
  requestOTP,
  verifyOTP,
  getProfile,
  logout,
  verifyDigilocker,
  registerFace, // <-- RENAMED
  loginWithFace,   // <-- NEW
  resetPassword
} = require('../controllers/authController');

const {
  registerValidation,
  loginValidation,
  otpValidation,
  requestOTPValidation,
  digilockerValidation,
  faceRegisterValidation, // <-- RENAMED
  faceLoginValidation, 
  resetPasswordValidation,     // <-- NEW
  handleValidationErrors  // <-- Make sure this is imported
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
  handleValidationErrors, // <-- ADDED BACK
  register
);

router.post('/login',
  loginLimiter,
  loginValidation,
  handleValidationErrors, // <-- ADDED BACK
  login
);

router.post('/request-otp',
  otpLimiter,
  requestOTPValidation,
  handleValidationErrors, // <-- ADDED BACK
  requestOTP
);

router.post('/reset-password',
  otpLimiter, // Re-use otpLimiter
  resetPasswordValidation,
  handleValidationErrors,
  resetPassword
);

router.post('/verify-otp',
  otpLimiter,
  otpValidation,
  handleValidationErrors, // <-- ADDED BACK
  verifyOTP
);

// --- NEW PUBLIC FACE LOGIN ROUTE ---
router.post('/face/login',
  otpLimiter, // Re-use otpLimiter for strictness
  faceLoginValidation,
  handleValidationErrors, // <-- ADDED BACK
  loginWithFace 
);

// Protected routes
router.get('/profile', auth, getProfile);
router.post('/logout', auth, logout);

// Advanced verification routes (all require auth)
router.post('/digilocker/verify',
  auth,
  digilockerValidation,
  handleValidationErrors, // <-- ADDED BACK
  verifyDigilocker
);

// --- NEW PROTECTED FACE REGISTER ROUTE ---
router.post('/face/register',
  auth,
  faceRegisterValidation,
  handleValidationErrors, // <-- ADDED BACK
  registerFace
);

// Health check (no changes)
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    service: 'Authentication Service',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
// W:\Capstone\project\middleware\validation.js
// --- FINAL, CORRECTED VERSION ---

const { body, validationResult } = require('express-validator');

// Validation rules
const registerValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
  body('firstName')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('First name is required and must be less than 50 characters'),
  body('lastName')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Last name is required and must be less than 50 characters')
];

const loginValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

const otpValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('otp')
    .isLength({ min: 6, max: 6 })
    .isNumeric()
    .withMessage('OTP must be a 6-digit number')
];

const requestOTPValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('type')
    .isIn(['login', 'registration', 'password_reset'])
    .withMessage('Invalid OTP type')
];

const digilockerValidation = [
  body('digilockerToken')
    .notEmpty()
    .withMessage('Digilocker token is required')
    .isLength({ min: 10 })
    .withMessage('Digilocker token must be at least 10 characters'),
  body('aadhaarNumber')
    .isLength({ min: 12, max: 12 })
    .isNumeric()
    .withMessage('Aadhaar number must be exactly 12 digits')
    .custom((value) => {
      // Basic Aadhaar validation algorithm
      const digits = value.split('').map(Number);
      const checksum = digits.pop();
      let sum = 0;
      const multipliers = [2, 3, 4, 5, 6, 7, 8, 9, 2, 3, 4];
      
      for (let i = 0; i < 11; i++) {
        sum += digits[i] * multipliers[i];
      }
      
      const remainder = sum % 11;
      const calculatedChecksum = remainder < 2 ? remainder : 11 - remainder;
      
      if (calculatedChecksum !== checksum) {
        throw new Error('Invalid Aadhaar number format');
      }
      return true;
    }),
  body('fullName')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Full name is required and must be less than 100 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Full name can only contain letters and spaces'),
  body('dateOfBirth')
    .isISO8601()
    .withMessage('Valid date of birth is required')
    .custom((value) => {
      const dob = new Date(value);
      const today = new Date();
      const age = today.getFullYear() - dob.getFullYear();
      
      if (age < 18 || age > 120) {
        throw new Error('Age must be between 18 and 120 years');
      }
      return true;
    }),
  body('gender')
    .isIn(['Male', 'Female', 'Other'])
    .withMessage('Gender must be Male, Female, or Other'),
  body('profilePhoto')
    .notEmpty()
    .withMessage('Profile photo is required')
    .custom((value) => {
      if (!value.startsWith('data:image/')) {
        throw new Error('Profile photo must be a valid image');
      }
      return true;
    }),
  body('documentType')
    .isIn(['aadhaar', 'pan', 'driving_license', 'passport'])
    .withMessage('Invalid document type'),
  body('documentNumber')
    .notEmpty()
    .withMessage('Document number is required')
    .isLength({ min: 5, max: 20 })
    .withMessage('Document number must be between 5 and 20 characters')
];

const faceVerificationValidation = [
  // isRegistration is always required
  body('isRegistration')
    .isBoolean()
    .withMessage('isRegistration must be a boolean'),
  
  // faceImage is ONLY required if isRegistration is true
  body('faceImage')
    .if(body('isRegistration').equals('true'))
    .notEmpty()
    .withMessage('Face image is required for registration')
    .custom((value) => {
      if (!value.startsWith('data:image/')) {
        throw new Error('Face image must be a valid image');
      }
      return true;
    }),
  
  // descriptorArray is ALWAYS required
  body('descriptorArray')
    .isArray({ min: 128, max: 128 })
    .withMessage('Face descriptor must be an array of 128 numbers.')
];

// Validation result handler
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      status: 'error',
      message: 'Validation failed',
      errors: errors.array().map(error => ({
        field: error.path,
        message: error.msg,
        value: 'REDACTED' // Don't send back large image or array data
      }))
    });
  }
  next();
};

module.exports = {
  registerValidation,
  loginValidation,
  otpValidation,
  requestOTPValidation,
  digilockerValidation,
  faceVerificationValidation,
  handleValidationErrors
};
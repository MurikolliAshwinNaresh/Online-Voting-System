const User = require('../models/User');
const OTP = require('../models/OTP');
const Digilocker = require('../models/Digilocker');
const FaceVerification = require('../models/FaceVerification');
const emailService = require('../services/emailService');
const digilockerService = require('../services/digilockerService'); 
const { generateToken, generateRefreshToken } = require('../utils/jwtUtils');
const { generateSecureOTP } = require('../utils/otpUtils');
const axios = require('axios');
const jwt = require('jsonwebtoken'); // <-- THIS IS THE FIX. ADD THIS LINE.

// Register new user
const register = async (req, res) => {
  try {
    const { email, password, firstName, lastName } = req.body;
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        status: 'error',
        message: 'User already exists with this email address'
      });
    }
    // Create new user
    const user = new User({
      email,
      password,
      firstName,
      lastName,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    await user.save();
    // Generate and send OTP for email verification
    const otp = generateSecureOTP();
    const otpDoc = new OTP({
      email,
      otp,
      type: 'registration',
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    await otpDoc.save();
    await emailService.sendOTP(email, otp, 'registration', firstName);
    res.status(201).json({
      status: 'success',
      message: 'User registered successfully. Please check your email for verification code.',
      data: {
        userId: user._id,
        email: user.email,
        requiresVerification: true
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Registration failed. Please check your information and try again.'
    });
  }
};

// User login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    // Find user and include password for verification
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password'
      });
    }
    // Check if account is locked
    if (user.isLocked) {
      return res.status(423).json({
        status: 'error',
        message: 'Account temporarily locked due to too many failed login attempts. Please try again later.'
      });
    }
    // Verify password
    const isPasswordMatch = await user.comparePassword(password);
    if (!isPasswordMatch) {
      await user.incLoginAttempts();
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password'
      });
    }
    // Check if user is verified
    if (!user.isVerified) {
      // Generate and send OTP
      const otp = generateSecureOTP();
      const otpDoc = new OTP({
        email,
        otp,
        type: 'registration',
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });
      await otpDoc.save();
      await emailService.sendOTP(email, otp, 'registration', user.firstName);
      return res.status(403).json({
        status: 'error',
        message: 'Email not verified. Verification code sent to your email.',
        requiresVerification: true
      });
    }
    // Reset login attempts on successful login
    await user.resetLoginAttempts();
    // If 2FA is enabled, send OTP instead of token
    if (user.twoFactorEnabled) {
      const otp = generateSecureOTP();
      const otpDoc = new OTP({
        email,
        otp,
        type: 'login',
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });
      await otpDoc.save();
      await emailService.sendOTP(email, otp, 'login', user.firstName);
      return res.status(200).json({
        status: 'success',
        message: 'Login code sent to your email address.',
        requiresTwoFactor: true,
        email: user.email
      });
    }
    // Generate tokens
    const token = generateToken({ id: user._id, email: user.email });
    const refreshToken = generateRefreshToken({ id: user._id });
    // Update user login info
    user.lastLogin = new Date();
    user.ipAddress = req.ip;
    user.userAgent = req.get('User-Agent');
    await user.save();
    res.status(200).json({
      status: 'success',
      message: 'Login successful',
      data: {
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          isVerified: user.isVerified,
          twoFactorEnabled: user.twoFactorEnabled
        },
        token,
        refreshToken
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Login failed. Please try again.'
    });
  }
};

// Request OTP
const requestOTP = async (req, res) => {
  try {
    const { email, type } = req.body;
    // Check if user exists
    const user = await User.findOne({ email });
    if (!user && type !== 'registration') {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }
    // Delete any existing OTPs for this email and type
    await OTP.deleteMany({ email, type });
    // Generate new OTP
    const otp = generateSecureOTP();
    const otpDoc = new OTP({
      email,
      otp,
      type,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    await otpDoc.save();
    await emailService.sendOTP(email, otp, type, user?.firstName);
    res.status(200).json({
      status: 'success',
      message: `OTP sent to ${email}`,
      data: {
        email,
        type,
        expiresIn: process.env.OTP_EXPIRE_MINUTES || 10
      }
    });
  } catch (error) {
    console.error('OTP request error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to send OTP. Please try again.'
    });
  }
};

// Verify OTP
const verifyOTP = async (req, res) => {
  try {
    const { email, otp, type = 'login' } = req.body;
    // Find valid OTP
    const otpDoc = await OTP.findValidOTP(email, otp, type);
    if (!otpDoc) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid or expired OTP'
      });
    }
    // Mark OTP as verified
    await otpDoc.verify();
    // Find user
    const user = await User.findOne({ email });
    
    if (!user && type !== 'registration') {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }
    // Handle different OTP types
    switch (type) {
      case 'registration':
        if (user) {
          user.isVerified = true;
          await user.save();
        }
        
        return res.status(200).json({
          status: 'success',
          message: 'Email verified successfully. You can now log in.'
        });
      case 'login':
        // Generate tokens for successful 2FA login
        const token = generateToken({ id: user._id, email: user.email });
        const refreshToken = generateRefreshToken({ id: user._id });

        // Update user login info
        user.lastLogin = new Date();
        user.ipAddress = req.ip;
        user.userAgent = req.get('User-Agent');
        await user.save();

        // Clean up used OTP
        await OTP.deleteOne({ _id: otpDoc._id });

        return res.status(200).json({
          status: 'success',
          message: 'Login successful',
          data: {
            user: user.toJSON(), 
            token,
            refreshToken
          }
        });
        
      case 'password_reset':
        // Generate temporary token for password reset
        const resetToken = generateToken({ id: user._id, email: user.email, type: 'reset' }, '15m');
        
        return res.status(200).json({
          status: 'success',
          message: 'OTP verified. You can now reset your password.',
          data: {
            resetToken
          }
        });
      default:
        return res.status(400).json({
          status: 'error',
          message: 'Invalid OTP type'
        });
    }
  } catch (error) {
    console.error('OTP verification error:', error);
    res.status(500).json({
      status: 'error',
      message: 'OTP verification failed. Please try again.'
    });
  }
};

// Reset Password
const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;

    // 1. Verify the temporary reset token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 2. Check if it's a valid 'reset' token
    if (decoded.type !== 'reset') {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid or malformed token'
      });
    }

    // 3. Find the user
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    // 4. Set the new password
    // The pre-save hook in User.js will automatically hash it
    user.password = password;
    await user.save();

    res.status(200).json({
      status: 'success',
      message: 'Password has been reset successfully. You can now log in.'
    });

  } catch (error) {
    console.error('Password reset error:', error);
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid or expired reset token. Please try again.'
      });
    }
    res.status(500).json({
      status: 'error',
      message: 'Password reset failed. Please try again.'
    });
  }
};

// Get current user profile
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    res.status(200).json({
      status: 'success',
      data: {
        user
      }
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch profile'
    });
  }
};

// Logout user
const logout = async (req, res) => {
  try {
    res.status(200).json({
      status: 'success',
      message: 'Logged out successfully'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Logout failed'
    });
  }
};

// Digilocker verification
const verifyDigilocker = async (req, res) => {
  try {
    const {
      digilockerToken,
      aadhaarNumber,
      fullName,
      dateOfBirth,
      gender,
      address,
      profilePhoto,
      documentType,
      documentNumber
    } = req.body;
    const userId = req.user.id;

    const existingVerification = await Digilocker.findOne({ user: userId });
    if (existingVerification && existingVerification.isVerified) {
      return res.status(400).json({
        status: 'error',
        message: 'User already has verified Digilocker credentials'
      });
    }

    const existingAadhaar = await Digilocker.findOne({ 
      aadhaarNumber, 
      isVerified: true,
      user: { $ne: userId }
    });
    
    if (existingAadhaar) {
      return res.status(400).json({
        status: 'error',
        message: 'This Aadhaar number is already verified with another account'
      });
    }

    const verificationResult = await digilockerService.verifyToken(digilockerToken, aadhaarNumber);
    
    if (!verificationResult.verified) {
      return res.status(400).json({
        status: 'error',
        message: verificationResult.error || 'Digilocker verification failed. Please check your token and Aadhaar number.'
      });
    }

    let digilockerRecord;
    if (existingVerification) {
      digilockerRecord = await Digilocker.findByIdAndUpdate(
        existingVerification._id,
        {
          digilockerToken, aadhaarNumber, fullName,
          dateOfBirth: new Date(dateOfBirth),
          gender, address, profilePhoto, documentType, documentNumber,
          ipAddress: req.ip, userAgent: req.get('User-Agent')
        },
        { new: true }
      );
    } else {
      digilockerRecord = new Digilocker({
        user: userId,
        digilockerToken, aadhaarNumber, fullName,
        dateOfBirth: new Date(dateOfBirth),
        gender, address, profilePhoto, documentType, documentNumber,
        ipAddress: req.ip, userAgent: req.get('User-Agent')
      });
      await digilockerRecord.save();
    }

    await digilockerRecord.markAsVerified();
    await User.findByIdAndUpdate(userId, { digilockerVerified: true });

    res.status(200).json({
      status: 'success',
      message: 'Digilocker verification completed successfully',
      data: {
        verified: true,
        fullName: digilockerRecord.fullName,
        documentType: digilockerRecord.documentType
      }
    });
  } catch (error) {
    console.error('Digilocker verification error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || 'Digilocker verification failed. Please try again.'
    });
  }
};

// Face verification
const getFaceDistance = (desc1, desc2) => {
  let distance = 0;
  for (let i = 0; i < desc1.length; i++) {
    const diff = desc1[i] - desc2[i];
    distance += diff * diff;
  }
  return Math.sqrt(distance);
};

const registerFace = async (req, res) => {
  try {
    const { faceImage, descriptorArray } = req.body;
    const userId = req.user.id; 

    if (!descriptorArray || !Array.isArray(descriptorArray)) {
      return res.status(400).json({ status: 'error', message: 'Face descriptor array is required' });
    }

    console.log(`Face registration request for user:`, userId);
    let faceRecord = await FaceVerification.findOne({ user: userId });
    const faceTemplate = JSON.stringify(descriptorArray);
      
    if (faceRecord) {
      faceRecord.faceTemplate = faceTemplate;
      faceRecord.originalImage = faceImage;
      faceRecord.ipAddress = req.ip;
      faceRecord.userAgent = req.get('User-Agent');
      await faceRecord.markAsVerified(100);
      console.log('Updated existing face record');
    } else {
      faceRecord = new FaceVerification({
        user: userId,
        faceTemplate,
        originalImage: faceImage || '',
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });
      await faceRecord.markAsVerified(100);
      console.log('Created new face record');
    }

    await User.findByIdAndUpdate(userId, { faceVerified: true });
    console.log('Updated user faceVerified status to true');

    return res.status(200).json({
      status: 'success',
      message: 'Face template registered successfully',
      data: { registered: true, verified: true, userId: userId }
    });

  } catch (error) {
    console.error('Face registration error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || 'Face registration failed. Please try again.'
    });
  }
};

const loginWithFace = async (req, res) => {
  try {
    const { email, descriptorArray } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ status: 'error', message: 'User not found.' });
    }

    const faceRecord = await FaceVerification.findOne({ user: user._id });
    if (!faceRecord || !faceRecord.faceTemplate) {
      return res.status(400).json({ status: 'error', message: 'No face template found for this user.' });
    }

    if (faceRecord.isCurrentlyLocked) {
      return res.status(423).json({ status: 'error', message: 'Face verification is temporarily locked.' });
    }

    console.log('Comparing faces for login...');
    const storedDescriptor = JSON.parse(faceRecord.faceTemplate);
    const distance = getFaceDistance(storedDescriptor, descriptorArray);
    const confidence = (1 - distance) * 100;
    const isMatch = distance < 0.6; 

    if (isMatch) {
      await faceRecord.markAsVerified(confidence);
      
      const token = generateToken({ id: user._id, email: user.email });
      const refreshToken = generateRefreshToken({ id: user._id });

      user.lastLogin = new Date();
      user.ipAddress = req.ip;
      user.userAgent = req.get('User-Agent');
      await user.save();

      return res.status(200).json({
        status: 'success',
        message: 'Face verification successful',
        data: {
          verified: true,
          confidence: confidence,
          user: user.toJSON(),
          token,
          refreshToken
        }
      });

    } else {
      await faceRecord.incrementAttempts();
      console.log('Face verification failed');
      return res.status(400).json({
        status: 'error',
        message: 'Face verification failed. Please try again.',
        data: {
          verified: false,
          attemptsRemaining: Math.max(0, 5 - faceRecord.verificationAttempts)
        }
      });
    }
  } catch (error) {
    console.error('Face login error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || 'Face login failed. Please try again.'
    });
  }
};


module.exports = {
  register,
  login,
  requestOTP,
  verifyOTP,
  getProfile,
  logout,
  verifyDigilocker,
  registerFace,
  loginWithFace,
  resetPassword
};
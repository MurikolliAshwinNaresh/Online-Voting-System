const mongoose = require('mongoose');

const faceVerificationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User reference is required'],
    unique: true
  },
  faceTemplate: {
    type: String, // Encoded face template/features
    required: [true, 'Face template is required']
  },
  originalImage: {
    type: String, // Base64 encoded original image
    required: [true, 'Original image is required']
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationDate: {
    type: Date
  },
  confidenceScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  verificationAttempts: {
    type: Number,
    default: 0,
    max: 5 // Maximum 5 attempts
  },
  lastAttemptDate: {
    type: Date
  },
  isLocked: {
    type: Boolean,
    default: false
  },
  lockUntil: {
    type: Date
  },
  ipAddress: {
    type: String
  },
  userAgent: {
    type: String
  }
}, {
  timestamps: true
});

// Index for performance
faceVerificationSchema.index({ user: 1 });
faceVerificationSchema.index({ isVerified: 1 });
faceVerificationSchema.index({ lockUntil: 1 });

// Virtual for lock status
faceVerificationSchema.virtual('isCurrentlyLocked').get(function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

// Method to verify face
faceVerificationSchema.methods.markAsVerified = async function(confidenceScore) {
  this.isVerified = true;
  this.verificationDate = new Date();
  this.confidenceScore = confidenceScore;
  this.verificationAttempts = 0;
  this.isLocked = false;
  this.lockUntil = undefined;
  return this.save();
};

// Method to increment verification attempts
faceVerificationSchema.methods.incrementAttempts = async function() {
  this.verificationAttempts += 1;
  this.lastAttemptDate = new Date();
  
  // Lock after 5 failed attempts for 1 hour
  if (this.verificationAttempts >= 5) {
    this.isLocked = true;
    this.lockUntil = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  }
  
  return this.save();
};

// Method to reset attempts
faceVerificationSchema.methods.resetAttempts = async function() {
  this.verificationAttempts = 0;
  this.isLocked = false;
  this.lockUntil = undefined;
  return this.save();
};

// Static method to check if user has face verification
faceVerificationSchema.statics.isUserVerified = async function(userId) {
  const record = await this.findOne({ user: userId, isVerified: true });
  return !!record;
};

module.exports = mongoose.model('FaceVerification', faceVerificationSchema);
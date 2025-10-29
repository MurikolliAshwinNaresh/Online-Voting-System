const mongoose = require('mongoose');

const otpSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    lowercase: true,
    trim: true
  },
  otp: {
    type: String,
    required: [true, 'OTP is required'],
    length: 6
  },
  type: {
    type: String,
    enum: ['login', 'registration', 'password_reset'],
    required: [true, 'OTP type is required']
  },
  verified: {
    type: Boolean,
    default: false
  },
  attempts: {
    type: Number,
    default: 0,
    max: 3 // Maximum 3 verification attempts
  },
  ipAddress: {
    type: String
  },
  userAgent: {
    type: String
  },
  expiresAt: {
    type: Date,
    default: function() {
      const expireMinutes = parseInt(process.env.OTP_EXPIRE_MINUTES) || 10;
      return new Date(Date.now() + expireMinutes * 60 * 1000);
    }
  }
}, {
  timestamps: true
});

// Create TTL index for automatic deletion
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
otpSchema.index({ email: 1, type: 1 });
otpSchema.index({ createdAt: 1 });

// Method to check if OTP is expired
otpSchema.methods.isExpired = function() {
  return this.expiresAt < new Date();
};

// Method to increment attempts
otpSchema.methods.incrementAttempts = async function() {
  this.attempts += 1;
  return this.save();
};

// Method to verify OTP
otpSchema.methods.verify = async function() {
  this.verified = true;
  return this.save();
};

// Static method to cleanup expired OTPs (additional cleanup)
otpSchema.statics.cleanupExpired = async function() {
  return this.deleteMany({ expiresAt: { $lt: new Date() } });
};

// Static method to find valid OTP
otpSchema.statics.findValidOTP = async function(email, otp, type) {
  return this.findOne({
    email: email.toLowerCase().trim(),
    otp: otp,
    type: type,
    verified: false,
    expiresAt: { $gt: new Date() },
    attempts: { $lt: 3 }
  });
};

module.exports = mongoose.model('OTP', otpSchema);
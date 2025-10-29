const mongoose = require('mongoose');

const digilockerSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User reference is required'],
    unique: true
  },
  digilockerToken: {
    type: String,
    required: [true, 'Digilocker token is required']
  },
  aadhaarNumber: {
    type: String,
    required: [true, 'Aadhaar number is required'],
    unique: true,
    validate: {
      validator: function(v) {
        return /^\d{12}$/.test(v);
      },
      message: 'Aadhaar number must be 12 digits'
    }
  },
  fullName: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true
  },
  dateOfBirth: {
    type: Date,
    required: [true, 'Date of birth is required']
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other'],
    required: [true, 'Gender is required']
  },
  address: {
    street: String,
    city: String,
    state: String,
    pincode: {
      type: String,
      validate: {
        validator: function(v) {
          return /^\d{6}$/.test(v);
        },
        message: 'Pincode must be 6 digits'
      }
    }
  },
  profilePhoto: {
    type: String, // Base64 encoded image or URL
    required: [true, 'Profile photo is required']
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationDate: {
    type: Date
  },
  documentType: {
    type: String,
    enum: ['aadhaar', 'pan', 'driving_license', 'passport'],
    default: 'aadhaar'
  },
  documentNumber: {
    type: String,
    required: [true, 'Document number is required']
  },
  expiryDate: {
    type: Date
  },
  issueDate: {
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
digilockerSchema.index({ user: 1 });
digilockerSchema.index({ aadhaarNumber: 1 });
digilockerSchema.index({ documentNumber: 1 });
digilockerSchema.index({ isVerified: 1 });

// Method to verify Digilocker data
digilockerSchema.methods.markAsVerified = async function() {
  this.isVerified = true;
  this.verificationDate = new Date();
  return this.save();
};

// Static method to find by Aadhaar number
digilockerSchema.statics.findByAadhaar = function(aadhaarNumber) {
  return this.findOne({ aadhaarNumber, isVerified: true });
};

// Static method to check if user has Digilocker verification
digilockerSchema.statics.isUserVerified = async function(userId) {
  const record = await this.findOne({ user: userId, isVerified: true });
  return !!record;
};

module.exports = mongoose.model('Digilocker', digilockerSchema);
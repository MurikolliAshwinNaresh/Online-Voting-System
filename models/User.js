const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// --- FIX: Corrected the model imports ---
// We must define these *inside* the function to avoid circular dependency errors,
// since Vote and Candidate also import User (or might in the future).
// --- END OF FIX ---

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Please enter a valid email address'
    ]
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters long'],
    select: false 
  },
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
    maxlength: [50, 'First name cannot exceed 50 characters']
  },
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true,
    maxlength: [50, 'Last name cannot exceed 50 characters']
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  twoFactorEnabled: {
    type: Boolean,
    default: true
  },
  digilockerVerified: {
    type: Boolean,
    default: false
  },
  faceVerified: {
    type: Boolean,
    default: false
  },
  role: {
    type: String,
    enum: ['voter', 'admin'],
    default: 'voter'
  },
  isAdmin: {
    type: Boolean,
    default: false
  },
  votedIn: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Election'
  }],
  loginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: {
    type: Date
  },
  lastLogin: {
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
userSchema.index({ email: 1 });
userSchema.index({ createdAt: 1 });

// Virtual for account lock status
userSchema.virtual('isLocked').get(function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();

  try {
    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
    this.password = await bcrypt.hash(this.password, saltRounds);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to check password
userSchema.methods.comparePassword = async function(candidatePassword) {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw error;
  }
};

// Method to handle login attempts
userSchema.methods.incLoginAttempts = async function() {
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: { lockUntil: 1 },
      $set: { loginAttempts: 1 }
    });
  }

  const updates = { $inc: { loginAttempts: 1 } };
  
  if (this.loginAttempts + 1 >= 5 && !this.isLocked) {
    updates.$set = { lockUntil: Date.now() + 2 * 60 * 60 * 1000 }; // 2 hours
  }

  return this.updateOne(updates);
};

// Method to reset login attempts
userSchema.methods.resetLoginAttempts = async function() {
  return this.updateOne({
    $unset: { loginAttempts: 1, lockUntil: 1 }
  });
};

// Method to get user info without sensitive data
userSchema.methods.toJSON = function() {
  const userObject = this.toObject();
  delete userObject.password;
  delete userObject.loginAttempts;
  delete userObject.lockUntil;
  return userObject;
};

// --- FIX: MOVED IMPORTS INSIDE THE FUNCTION ---
userSchema.statics.deleteUserAndData = async function(userId) {
  // By requiring the models *inside* the function, we prevent circular dependencies
  const Vote = require('./Vote');
  const Candidate = require('./Candidate');
  const OTP = require('./OTP');
  const Digilocker = require('./Digilocker');
  const FaceVerification = require('./FaceVerification');
  
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const user = await this.findById(userId).session(session);
    if (!user) {
      throw new Error('User not found');
    }

    // 1. Find all user's votes
    const userVotes = await Vote.find({ user: userId }).session(session);

    // 2. For each vote, decrement the corresponding candidate's vote count
    if (userVotes.length > 0) {
      for (const vote of userVotes) {
        await Candidate.updateOne(
          { _id: vote.candidate },
          { $inc: { voteCount: -1 } },
          { session }
        );
      }
    }

    // 3. Delete all associated data from other collections
    await Vote.deleteMany({ user: userId }).session(session);
    await OTP.deleteMany({ email: user.email }).session(session);
    await Digilocker.deleteOne({ user: userId }).session(session);
    await FaceVerification.deleteOne({ user: userId }).session(session);

    // 4. Finally, delete the user
    await this.deleteOne({ _id: userId }).session(session);

    // If all steps succeed, commit the transaction
    await session.commitTransaction();
    session.endSession();
    return { success: true, message: 'User and all associated data deleted.' };
  } catch (error) {
    // If any step fails, abort the transaction
    await session.abortTransaction();
    session.endSession();
    console.error(`Error deleting user ${userId}:`, error);
    throw new Error('Failed to delete user and data.');
  }
};
// --- END OF FIX ---

module.exports = mongoose.model('User', userSchema);
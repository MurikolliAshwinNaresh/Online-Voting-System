const mongoose = require('mongoose');

const voteSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User is required'],
    unique: true // Ensures one vote per user
  },
  candidate: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Candidate',
    required: [true, 'Candidate is required']
  },
  ipAddress: {
    type: String,
    required: true
  },
  userAgent: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  isValid: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Compound indexes for performance and integrity
voteSchema.index({ user: 1 }, { unique: true });
voteSchema.index({ candidate: 1 });
voteSchema.index({ timestamp: -1 });
voteSchema.index({ isValid: 1 });

// Static method to check if user has already voted
voteSchema.statics.hasUserVoted = async function(userId) {
  const vote = await this.findOne({ user: userId, isValid: true });
  return !!vote;
};

// Static method to get user's vote
voteSchema.statics.getUserVote = async function(userId) {
  return this.findOne({ user: userId, isValid: true }).populate('candidate');
};

// Static method to get vote statistics
voteSchema.statics.getVoteStats = async function() {
  const totalVotes = await this.countDocuments({ isValid: true });
  const votesByCandidate = await this.aggregate([
    { $match: { isValid: true } },
    { $group: { _id: '$candidate', count: { $sum: 1 } } },
    { $lookup: { from: 'candidates', localField: '_id', foreignField: '_id', as: 'candidate' } },
    { $unwind: '$candidate' },
    { $sort: { count: -1 } }
  ]);
  
  return {
    totalVotes,
    votesByCandidate
  };
};

// Pre-save middleware to validate vote
voteSchema.pre('save', async function(next) {
  if (this.isNew) {
    // Check if user has already voted
    const existingVote = await this.constructor.findOne({ 
      user: this.user, 
      isValid: true 
    });
    
    if (existingVote) {
      const error = new Error('User has already voted');
      error.code = 'DUPLICATE_VOTE';
      return next(error);
    }
  }
  next();
});

module.exports = mongoose.model('Vote', voteSchema);
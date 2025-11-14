const mongoose = require('mongoose');

const voteSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User is required'],
  },
  election: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Election',
    required: [true, 'Election is required']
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
voteSchema.index({ user: 1, election: 1 }, { unique: true }); // One vote per user per election
voteSchema.index({ election: 1 });
voteSchema.index({ candidate: 1 });
voteSchema.index({ timestamp: -1 });
voteSchema.index({ isValid: 1 });

// Static method to check if user has already voted in an election
voteSchema.statics.hasUserVoted = async function(userId, electionId) {
  const vote = await this.findOne({ user: userId, election: electionId, isValid: true });
  return !!vote;
};

// Static method to get user's vote for an election
voteSchema.statics.getUserVote = async function(userId, electionId) {
  return this.findOne({ user: userId, election: electionId, isValid: true })
    .populate('candidate')
    .populate('election');
};

// Static method to get vote statistics for an election
voteSchema.statics.getVoteStats = async function(electionId) {
  const totalVotes = await this.countDocuments({ election: electionId, isValid: true });
  const votesByCandidate = await this.aggregate([
    { $match: { election: new mongoose.Types.ObjectId(electionId), isValid: true } },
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
    // --- THIS IS THE CRITICAL CHECK ---
    // Check if user has already voted *in this specific election*
    const existingVote = await this.constructor.findOne({ 
      user: this.user, 
      election: this.election, // <-- This ensures it's for this election
      isValid: true 
    });
    // --- END OF CHECK ---
    
    if (existingVote) {
      const error = new Error('User has already voted in this election');
      error.code = 'DUPLICATE_VOTE';
      return next(error);
    }
  }
  next();
});

module.exports = mongoose.model('Vote', voteSchema);
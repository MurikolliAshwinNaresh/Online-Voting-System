const mongoose = require('mongoose');

const candidateSchema = new mongoose.Schema({
  election: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Election',
    required: [true, 'Election reference is required']
  },
  name: {
    type: String,
    required: [true, 'Candidate name is required'],
    trim: true,
    maxlength: [100, 'Candidate name cannot exceed 100 characters']
  },
  party: {
    type: String,
    required: [true, 'Party name is required'],
    trim: true,
    maxlength: [50, 'Party name cannot exceed 50 characters']
  },
  description: {
    type: String,
    required: [true, 'Candidate description is required'],
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  voteCount: {
    type: Number,
    default: 0,
    min: [0, 'Vote count cannot be negative']
  },
  imageUrl: {
    type: String,
    default: null
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for performance
candidateSchema.index({ election: 1 });
candidateSchema.index({ name: 1 });
candidateSchema.index({ party: 1 });
candidateSchema.index({ voteCount: -1 });
candidateSchema.index({ isActive: 1 });
candidateSchema.index({ election: 1, isActive: 1 });

// Method to increment vote count
candidateSchema.methods.incrementVoteCount = async function() {
  this.voteCount += 1;
  return this.save();
};

// Static method to get active candidates for an election
candidateSchema.statics.getActiveCandidates = function(electionId) {
  return this.find({ election: electionId, isActive: true }).sort({ name: 1 });
};

// Static method to get results for an election sorted by vote count
candidateSchema.statics.getResults = function(electionId) {
  return this.find({ election: electionId, isActive: true }).sort({ voteCount: -1, name: 1 });
};

// Static method to get candidates for admin (including inactive)
candidateSchema.statics.getCandidatesForElection = function(electionId) {
  return this.find({ election: electionId }).sort({ name: 1 });
};

module.exports = mongoose.model('Candidate', candidateSchema);
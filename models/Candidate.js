const mongoose = require('mongoose');

const candidateSchema = new mongoose.Schema({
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
candidateSchema.index({ name: 1 });
candidateSchema.index({ party: 1 });
candidateSchema.index({ voteCount: -1 });
candidateSchema.index({ isActive: 1 });

// Method to increment vote count
candidateSchema.methods.incrementVoteCount = async function() {
  this.voteCount += 1;
  return this.save();
};

// Static method to get active candidates
candidateSchema.statics.getActiveCandidates = function() {
  return this.find({ isActive: true }).sort({ name: 1 });
};

// Static method to get results sorted by vote count
candidateSchema.statics.getResults = function() {
  return this.find({ isActive: true }).sort({ voteCount: -1, name: 1 });
};

module.exports = mongoose.model('Candidate', candidateSchema);
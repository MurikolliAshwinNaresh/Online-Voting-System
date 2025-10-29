const mongoose = require('mongoose');
const Candidate = require('../models/Candidate');
const Vote = require('../models/Vote');
const User = require('../models/User');

// Get all active candidates
const getCandidates = async (req, res) => {
  try {
    const candidates = await Candidate.getActiveCandidates();
    
    res.status(200).json({
      status: 'success',
      message: 'Candidates retrieved successfully',
      data: {
        candidates,
        count: candidates.length
      }
    });
  } catch (error) {
    console.error('Get candidates error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve candidates'
    });
  }
};

// Cast a vote
const castVote = async (req, res) => {
  try {
    const { candidateId } = req.body;
    const userId = req.user.id;

    // Validate candidate exists and is active
    const candidate = await Candidate.findOne({ _id: candidateId, isActive: true });
    if (!candidate) {
      return res.status(404).json({
        status: 'error',
        message: 'Candidate not found or inactive'
      });
    }

    // Check if user has already voted
    const hasVoted = await Vote.hasUserVoted(userId);
    if (hasVoted) {
      return res.status(400).json({
        status: 'error',
        message: 'You have already cast your vote'
      });
    }

    // Create the vote
    const vote = new Vote({
      user: userId,
      candidate: candidateId,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    await vote.save();

    // Atomically increment candidate vote count
    await Candidate.updateOne(
      { _id: candidateId },
      { $inc: { voteCount: 1 } }
    );

    // Populate the vote with candidate details for response
    const populatedVote = await Vote.findById(vote._id).populate('candidate');

    res.status(201).json({
      status: 'success',
      message: 'Vote cast successfully',
      data: {
        vote: {
          id: populatedVote._id,
          candidate: {
            id: populatedVote.candidate._id,
            name: populatedVote.candidate.name,
            party: populatedVote.candidate.party
          },
          timestamp: populatedVote.timestamp
        }
      }
    });

  } catch (error) {
    console.error('Cast vote error:', error);
    
    if (error.code === 'DUPLICATE_VOTE') {
      return res.status(400).json({
        status: 'error',
        message: 'You have already cast your vote'
      });
    }

    if (error.code === 11000) {
      return res.status(400).json({
        status: 'error',
        message: 'You have already cast your vote'
      });
    }
    res.status(500).json({
      status: 'error',
      message: 'Failed to cast vote. Please try again.'
    });
  }
};

// Get voting results
const getResults = async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied. Admin privileges required to view results.'
      });
    }

    const candidates = await Candidate.getResults();
    const voteStats = await Vote.getVoteStats();
    
    res.status(200).json({
      status: 'success',
      message: 'Results retrieved successfully',
      data: {
        candidates,
        totalVotes: voteStats.totalVotes,
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Get results error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve results'
    });
  }
};

// Get user's voting status
const getVotingStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const userVote = await Vote.getUserVote(userId);
    const hasVoted = !!userVote;
    
    res.status(200).json({
      status: 'success',
      data: {
        hasVoted,
        vote: hasVoted ? {
          id: userVote._id,
          candidate: {
            id: userVote.candidate._id,
            name: userVote.candidate.name,
            party: userVote.candidate.party
          },
          timestamp: userVote.timestamp
        } : null
      }
    });
  } catch (error) {
    console.error('Get voting status error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve voting status'
    });
  }
};

module.exports = {
  getCandidates,
  castVote,
  getResults,
  getVotingStatus
};
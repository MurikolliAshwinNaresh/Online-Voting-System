const mongoose = require('mongoose');
const Candidate = require('../models/Candidate');
const Vote = require('../models/Vote');
const User = require('../models/User');
const Election = require('../models/Election');

// Get all active candidates for an election
const getCandidates = async (req, res) => {
  try {
    const { electionId } = req.params;
    
    // Check if election exists and is active for voting
    const election = await Election.findById(electionId);
    if (!election) {
      return res.status(404).json({
        status: 'error',
        message: 'Election not found'
      });
    }
    
    if (!election.isActiveForVoting()) {
      return res.status(400).json({
        status: 'error',
        message: 'Election is not currently active for voting'
      });
    }
    
    const candidates = await Candidate.getActiveCandidates(electionId);
    
    res.status(200).json({
      status: 'success',
      message: 'Candidates retrieved successfully',
      data: {
        election,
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
    const { candidateId, electionId } = req.body;
    const userId = req.user.id;

    // Validate election exists and is active for voting
    const election = await Election.findById(electionId);
    if (!election) {
      return res.status(404).json({
        status: 'error',
        message: 'Election not found'
      });
    }
    
    if (!election.isActiveForVoting()) {
      return res.status(400).json({
        status: 'error',
        message: 'Election is not currently active for voting'
      });
    }

    // Validate candidate exists and is active
    const candidate = await Candidate.findOne({ 
      _id: candidateId, 
      election: electionId,
      isActive: true 
    });
    
    if (!candidate) {
      return res.status(404).json({
        status: 'error',
        message: 'Candidate not found in this election or inactive'
      });
    }

    // Create the vote
    const vote = new Vote({
      user: userId,
      election: electionId,
      candidate: candidateId,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    // The 'pre('save')' hook in models/Vote.js will run here
    await vote.save();

    // Atomically increment candidate vote count
    await Candidate.findByIdAndUpdate(
      candidateId,
      { $inc: { voteCount: 1 } }
    );

    // Update election vote count
    await Election.findByIdAndUpdate(
      electionId,
      { $inc: { voteCount: 1 } }
    );
    
    // Emit a message to all connected clients (like the admin dashboard)
    req.io.emit('new_vote', { electionId: electionId });

    // Populate the vote with candidate details for response
    const populatedVote = await Vote.findById(vote._id)
      .populate('candidate')
      .populate('election');

    res.status(201).json({
      status: 'success',
      message: 'Vote cast successfully',
      data: {
        vote: {
          id: populatedVote._id,
          election: {
            id: populatedVote.election._id,
            title: populatedVote.election.title
          },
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
    
    // --- THIS IS THE CRITICAL CHECK ---
    // It now correctly checks for the 'DUPLICATE_VOTE' error
    if (error.code === 'DUPLICATE_VOTE' || error.code === 11000) {
      return res.status(400).json({
        status: 'error',
        message: 'You have already cast your vote in this election'
      });
    }
    // --- END OF CHECK ---

    res.status(500).json({
      status: 'error',
      message: 'Failed to cast vote. Please try again.'
    });
  }
};

// Get voting results for an election
const getResults = async (req, res) => {
  try {
    const { electionId } = req.params;
    
    // Check if election exists
    const election = await Election.findById(electionId);
    if (!election) {
      return res.status(400).json({
        status: 'error',
        message: 'Election not found'
      });
    }
    
    const candidates = await Candidate.getResults(electionId);
    const voteStats = await Vote.getVoteStats(electionId);
    
    res.status(200).json({
      status: 'success',
      message: 'Results retrieved successfully',
      data: {
        election,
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

// Get user's voting status for an election
const getVotingStatus = async (req, res) => {
  try {
    const { electionId } = req.params;
    const userId = req.user.id;
    
    // Check if election exists
    const election = await Election.findById(electionId);
    if (!election) {
      return res.status(404).json({
        status: 'error',
        message: 'Election not found'
      });
    }
    
    const userVote = await Vote.getUserVote(userId, electionId);
    const hasVoted = !!userVote;
    
    res.status(200).json({
      status: 'success',
      data: {
        election,
        hasVoted,
        vote: hasVoted ? {
          id: userVote._id,
          election: {
            id: userVote.election._id,
            title: userVote.election.title
          },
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
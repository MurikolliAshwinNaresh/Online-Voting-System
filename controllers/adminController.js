// W:\Capstone\project\controllers\adminController.js
// --- COMPLETE, MERGED FILE ---
const mongoose = require('mongoose');
const User = require('../models/User');
const Candidate = require('../models/Candidate');
const Vote = require('../models/Vote');
const Election = require('../models/Election');

// --- YOUR ORIGINAL DASHBOARD FUNCTIONS ---
const getDashboardStats = async (req, res) => {
  try {
    // These stats are platform-wide
    const totalUsers = await User.countDocuments();
    const verifiedUsers = await User.countDocuments({ isVerified: true });
    
    // Check if an electionId was provided in the query
    const { electionId } = req.query;

    // If no election is selected, return only platform-wide stats
    if (!electionId) {
      return res.status(200).json({
        status: 'success',
        data: {
          totalUsers,
          verifiedUsers,
          totalCandidates: 0,
          totalVotes: 0,
          participationRate: 0,
          voteDistribution: [],
          currentLeader: null
        }
      });
    }

    // --- If an election IS selected, get specific stats ---
    const election = await Election.findById(electionId);
    if (!election) {
      return res.status(404).json({ status: 'error', message: 'Election not found' });
    }

    const totalCandidates = election.candidateCount;
    const totalVotes = election.voteCount;
    const participationRate = verifiedUsers > 0 ? ((totalVotes / verifiedUsers) * 100) : 0;

    // Aggregate votes for THIS election
    const votesByCandidate = await Vote.aggregate([
      { $match: { election: new mongoose.Types.ObjectId(electionId), isValid: true } },
      { $group: { _id: '$candidate', count: { $sum: 1 } } },
      { $lookup: { from: 'candidates', localField: '_id', foreignField: '_id', as: 'candidate' } },
      { $unwind: '$candidate' },
      { $project: {
          candidateName: '$candidate.name',
          party: '$candidate.party',
          voteCount: '$count'
      }},
      { $sort: { voteCount: -1 } }
    ]);

    // Calculate percentages
    const voteDistribution = votesByCandidate.map(c => ({
      ...c,
      percentage: totalVotes > 0 ? (c.voteCount / totalVotes) * 100 : 0
    }));

    const currentLeader = voteDistribution.length > 0 ? voteDistribution[0] : null;
    
    res.status(200).json({
      status: 'success',
      data: {
        totalUsers,
        verifiedUsers,
        totalCandidates,
        totalVotes,
        participationRate: parseFloat(participationRate.toFixed(1)),
        voteDistribution,
        currentLeader
      }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch dashboard statistics'
    });
  }
};

const getRecentActivity = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    
    const recentVotes = await Vote.find()
      .populate('user', 'firstName lastName email')
      .populate('candidate', 'name party')
      .populate('election', 'title') // Added election
      .sort({ timestamp: -1 })
      .limit(limit);
      
    res.status(200).json({
      status: 'success',
      data: {
        recentVotes,
        count: recentVotes.length
      }
    });
  } catch (error) {
    console.error('Recent activity error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch recent activity'
    });
  }
};

const getVotingAnalytics = async (req, res) => {
  try {
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const votesByHour = await Vote.aggregate([
      { $match: { timestamp: { $gte: last24Hours } } },
      { $group: {
        _id: { $hour: '$timestamp' },
        count: { $sum: 1 }
      }},
      { $sort: { '_id': 1 } }
    ]);
    
    const last7Days = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const votesByDay = await Vote.aggregate([
      { $match: { timestamp: { $gte: last7Days } } },
      { $group: {
        _id: { $dayOfYear: '$timestamp' },
        count: { $sum: 1 }
      }},
      { $sort: { '_id': 1 } }
    ]);
    
    res.status(200).json({
      status: 'success',
      data: {
        votesByHour,
        votesByDay
      }
    });
  } catch (error) {
    console.error('Voting analytics error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch voting analytics'
    });
  }
};

const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    
    res.status(200).json({
      status: 'success',
      data: {
        users,
        count: users.length
      }
    });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch users'
    });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (id === req.user.id) {
      return res.status(400).json({
        status: 'error',
        message: 'Admin cannot delete their own account'
      });
    }

    await User.deleteUserAndData(id);

    res.status(200).json({
      status: 'success',
      message: 'User account and all associated data have been deleted'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      status: 'error',
      message: error.message || 'Failed to delete user'
    });
  }
};

// --- END OF YOUR ORIGINAL FUNCTIONS ---


// --- NEW ELECTION FUNCTIONS ---
const createElection = async (req, res) => {
  try {
    const { title, description, startDate, endDate } = req.body;
    
    const newElection = new Election({
      title,
      description,
      startDate,
      endDate,
      status: 'pending' // Default status
    });
    
    await newElection.save();
    res.status(201).json({
      status: 'success',
      message: 'Election created successfully',
      data: newElection
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getElections = async (req, res) => {
  try {
    const elections = await Election.find().sort({ startDate: -1 });
    res.status(200).json({
      status: 'success',
      data: {
        elections,
        count: elections.length
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteElection = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Safety: Before deleting an election, delete all its candidates and votes
    await Candidate.deleteMany({ election: id });
    await Vote.deleteMany({ election: id });
    await Election.findByIdAndDelete(id);

    res.status(200).json({
      status: 'success',
      message: 'Election and all associated data deleted'
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
// --- END ELECTION FUNCTIONS ---


// --- NEW CANDIDATE FUNCTIONS ---
const addCandidate = async (req, res) => {
  try {
    const { name, party, description, imageUrl, electionId } = req.body;

    if (!electionId) {
      return res.status(400).json({ status: 'error', message: 'electionId is required' });
    }

    const newCandidate = new Candidate({
      name,
      party,
      description,
      imageUrl,
      election: electionId
    });

    await newCandidate.save();
    res.status(201).json({
      status: 'success',
      message: 'Candidate added successfully',
      data: newCandidate
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteCandidate = async (req, res) => {
  try {
    const { id } = req.params;
    
    const candidate = await Candidate.findById(id);
    if (!candidate) {
      return res.status(404).json({ status: 'error', message: 'Candidate not found' });
    }

    // Safety: Also delete any votes cast for this candidate
    await Vote.deleteMany({ candidate: id });
    
    // Now delete the candidate
    await Candidate.findByIdAndDelete(id);

    res.status(200).json({
      status: 'success',
      message: 'Candidate and their votes have been deleted'
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Get all candidates, but now filterable by election
const getCandidatesAdmin = async (req, res) => {
  try {
    const { electionId } = req.query; // e.g., /api/admin/candidates?electionId=...

    const filter = {};
    if (electionId) {
      filter.election = electionId;
    }

    const candidates = await Candidate.find(filter)
      .populate('election', 'title') // Show which election they belong to
      .sort({ voteCount: -1, name: 1 });
    
    res.status(200).json({
      status: 'success',
      data: {
        candidates,
        count: candidates.length
      }
    });
  } catch (error) {
    console.error('Get candidates admin error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch candidates'
    });
  }
};
// --- END CANDIDATE FUNCTIONS ---


module.exports = {
  getDashboardStats,
  getRecentActivity,
  getVotingAnalytics,
  getAllUsers,
  deleteUser,
  createElection,
  getElections,
  deleteElection,
  addCandidate,
  deleteCandidate,
  getCandidatesAdmin
};
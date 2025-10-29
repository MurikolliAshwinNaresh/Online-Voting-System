const User = require('../models/User');
const Candidate = require('../models/Candidate');
const Vote = require('../models/Vote');

// Get admin dashboard statistics
const getDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalCandidates = await Candidate.countDocuments({ isActive: true });
    
    // Get vote distribution and total votes in a single aggregation
    const voteDistribution = await Vote.aggregate([
      { $match: { isValid: true } },
      { $group: { _id: '$candidate', count: { $sum: 1 } } },
      { $lookup: { from: 'candidates', localField: '_id', foreignField: '_id', as: 'candidate' } },
      { $unwind: '$candidate' },
      { $sort: { count: -1 } }
    ]);
    
    // Calculate total votes from the aggregation result
    const totalVotes = voteDistribution.reduce((acc, curr) => acc + curr.count, 0);
    
    // Calculate participation rate
    const verifiedUsers = await User.countDocuments({ isVerified: true });
    const participationRate = verifiedUsers > 0 ? ((totalVotes / verifiedUsers) * 100).toFixed(1) : 0;
    
    // Get current leader and project its data for the front end
    const currentLeader = voteDistribution.length > 0 ? {
        candidateName: voteDistribution[0].candidate.name,
        party: voteDistribution[0].candidate.party,
        voteCount: voteDistribution[0].count,
        percentage: totalVotes > 0 ? ((voteDistribution[0].count / totalVotes) * 100) : 0
    } : null;

    // Project the final vote distribution
    const finalVoteDistribution = voteDistribution.map(candidate => ({
        candidateName: candidate.candidate.name,
        party: candidate.candidate.party,
        voteCount: candidate.count,
        percentage: totalVotes > 0 ? ((candidate.count / totalVotes) * 100) : 0
    }));
    
    res.status(200).json({
      status: 'success',
      data: {
        totalUsers,
        totalCandidates,
        totalVotes,
        verifiedUsers,
        participationRate: parseFloat(participationRate),
        voteDistribution: finalVoteDistribution,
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

// Get all candidates for admin management
const getCandidatesAdmin = async (req, res) => {
  try {
    const candidates = await Candidate.find().sort({ voteCount: -1, name: 1 });
    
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

// Toggle candidate active status
const toggleCandidateStatus = async (req, res) => {
  try {
    const { candidateId } = req.params;
    
    const candidate = await Candidate.findById(candidateId);
    if (!candidate) {
      return res.status(404).json({
        status: 'error',
        message: 'Candidate not found'
      });
    }
    
    candidate.isActive = !candidate.isActive;
    await candidate.save();
    
    res.status(200).json({
      status: 'success',
      message: `Candidate ${candidate.isActive ? 'activated' : 'deactivated'} successfully`,
      data: {
        candidate
      }
    });
  } catch (error) {
    console.error('Toggle candidate status error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update candidate status'
    });
  }
};

// Get recent voting activity
const getRecentActivity = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    
    const recentVotes = await Vote.find({ isValid: true })
      .populate('user', 'firstName lastName email')
      .populate('candidate', 'name party')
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

// Get detailed voting analytics
const getVotingAnalytics = async (req, res) => {
  try {
    // Votes by hour (last 24 hours)
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const votesByHour = await Vote.aggregate([
      { $match: { timestamp: { $gte: last24Hours }, isValid: true } },
      { $group: {
        _id: { $hour: '$timestamp' },
        count: { $sum: 1 }
      }},
      { $sort: { '_id': 1 } }
    ]);
    
    // Votes by day (last 7 days)
    const last7Days = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const votesByDay = await Vote.aggregate([
      { $match: { timestamp: { $gte: last7Days }, isValid: true } },
      { $group: {
        _id: { $dayOfYear: '$timestamp' },
        count: { $sum: 1 }
      }},
      { $sort: { '_id': 1 } }
    ]);
    
    // Top voting times
    const peakHours = await Vote.aggregate([
      { $match: { isValid: true } },
      { $group: {
        _id: { $hour: '$timestamp' },
        count: { $sum: 1 }
      }},
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);
    
    res.status(200).json({
      status: 'success',
      data: {
        votesByHour,
        votesByDay,
        peakHours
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

module.exports = {
  getDashboardStats,
  getCandidatesAdmin,
  toggleCandidateStatus,
  getRecentActivity,
  getVotingAnalytics
};
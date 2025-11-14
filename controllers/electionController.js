const mongoose = require('mongoose');
const Election = require('../models/Election');
const Candidate = require('../models/Candidate');
const Vote = require('../models/Vote');

// Get all elections for admin
const getElections = async (req, res) => {
  try {
    const elections = await Election.getElectionsForAdmin()
      .populate('createdBy', 'firstName lastName email');
    
    res.status(200).json({
      status: 'success',
      data: {
        elections,
        count: elections.length
      }
    });
  } catch (error) {
    console.error('Get elections error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve elections'
    });
  }
};

// Get active elections for voters
const getActiveElections = async (req, res) => {
  try {
    const elections = await Election.getActiveElections();
    
    res.status(200).json({
      status: 'success',
      data: {
        elections,
        count: elections.length
      }
    });
  } catch (error) {
    console.error('Get active elections error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve active elections'
    });
  }
};

// Get single election by ID
const getElection = async (req, res) => {
  try {
    const { electionId } = req.params;
    
    const election = await Election.findById(electionId)
      .populate('createdBy', 'firstName lastName email');
    
    if (!election) {
      return res.status(404).json({
        status: 'error',
        message: 'Election not found'
      });
    }
    
    res.status(200).json({
      status: 'success',
      data: {
        election
      }
    });
  } catch (error) {
    console.error('Get election error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve election'
    });
  }
};

// Create new election
const createElection = async (req, res) => {
  try {
    const { title, description, startDate, endDate } = req.body;
    const createdBy = req.user.id;
    
    // Validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);
    const now = new Date();
    
    if (start <= now) {
      return res.status(400).json({
        status: 'error',
        message: 'Start date must be in the future'
      });
    }
    
    if (end <= start) {
      return res.status(400).json({
        status: 'error',
        message: 'End date must be after start date'
      });
    }
    
    const election = new Election({
      title,
      description,
      startDate: start,
      endDate: end,
      createdBy,
      status: 'active' // <-- THIS IS THE FIX
    });
    
    await election.save();
    
    res.status(201).json({
      status: 'success',
      message: 'Election created successfully',
      data: {
        election
      }
    });
  } catch (error) {
    console.error('Create election error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create election'
    });
  }
};

// Update election
const updateElection = async (req, res) => {
  try {
    const { electionId } = req.params;
    const { title, description, startDate, endDate, status } = req.body;
    
    const election = await Election.findById(electionId);
    if (!election) {
      return res.status(404).json({
        status: 'error',
        message: 'Election not found'
      });
    }
    
    // Validate dates if provided
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      
      if (end <= start) {
        return res.status(400).json({
          status: 'error',
          message: 'End date must be after start date'
        });
      }
    }
    
    // Update fields
    if (title) election.title = title;
    if (description) election.description = description;
    if (startDate) election.startDate = new Date(startDate);
    if (endDate) election.endDate = new Date(endDate);
    if (status) election.status = status;
    
    await election.save();
    
    res.status(200).json({
      status: 'success',
      message: 'Election updated successfully',
      data: {
        election
      }
    });
  } catch (error) {
    console.error('Update election error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update election'
    });
  }
};

// Delete election (and all associated candidates and votes)
const deleteElection = async (req, res) => {
  // --- Removed session and transaction ---
  try {
    const { electionId } = req.params;
    
    // Check if election exists
    const election = await Election.findById(electionId);
    if (!election) {
      return res.status(404).json({
        status: 'error',
        message: 'Election not found'
      });
    }
    
    // Delete all votes for this election
    await Vote.deleteMany({ election: electionId });
    
    // Delete all candidates for this election
    await Candidate.deleteMany({ election: electionId });
    
    // Delete the election
    await Election.findByIdAndDelete(electionId);
    
    res.status(200).json({
      status: 'success',
      message: 'Election and all associated data deleted successfully'
    });
  } catch (error) {
    console.error('Delete election error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to delete election'
    });
  }
};

// Get candidates for an election
const getElectionCandidates = async (req, res) => {
  try {
    const { electionId } = req.params;
    
    // Check if election exists
    const election = await Election.findById(electionId);
    if (!election) {
      return res.status(404).json({
        status: 'error',
        message: 'Election not found'
      });
    }
    
    const candidates = await Candidate.getCandidatesForElection(electionId);
    
    res.status(200).json({
      status: 'success',
      data: {
        election,
        candidates,
        count: candidates.length
      }
    });
  } catch (error) {
    console.error('Get election candidates error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve candidates'
    });
  }
};

// Add candidate to election
const addCandidateToElection = async (req, res) => {
  // --- Removed session and transaction ---
  try {
    const { electionId } = req.params;
    const { name, party, description, imageUrl } = req.body;
    
    // Check if election exists
    const election = await Election.findById(electionId);
    if (!election) {
      return res.status(404).json({
        status: 'error',
        message: 'Election not found'
      });
    }
    
    // Create candidate
    const candidate = new Candidate({
      election: electionId,
      name,
      party,
      description,
      imageUrl: imageUrl || null // Ensure null is saved if string is empty
    });
    
    await candidate.save();
    
    // Update election candidate count
    await Election.findByIdAndUpdate(
      electionId,
      { $inc: { candidateCount: 1 } }
    );
    
    res.status(201).json({
      status: 'success',
      message: 'Candidate added successfully',
      data: {
        candidate
      }
    });
  } catch (error) {
    console.error('Add candidate error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to add candidate'
    });
  }
};

// Delete candidate from election
const deleteCandidateFromElection = async (req, res) => {
  // --- Removed session and transaction ---
  try {
    const { electionId, candidateId } = req.params;
    
    // Check if candidate exists and belongs to this election
    const candidate = await Candidate.findOne({
      _id: candidateId,
      election: electionId
    });
    
    if (!candidate) {
      return res.status(404).json({
        status: 'error',
        message: 'Candidate not found in this election'
      });
    }
    
    // Delete all votes for this candidate
    const deletedVotes = await Vote.deleteMany({ 
      candidate: candidateId,
      election: electionId 
    });
    
    // Delete the candidate
    await Candidate.findByIdAndDelete(candidateId);
    
    // Update election counts
    await Election.findByIdAndUpdate(
      electionId,
      { 
        $inc: { 
          candidateCount: -1,
          voteCount: -deletedVotes.deletedCount
        }
      }
    );
    
    res.status(200).json({
      status: 'success',
      message: 'Candidate deleted successfully',
      data: {
        deletedVotes: deletedVotes.deletedCount
      }
    });
  } catch (error) {
    console.error('Delete candidate error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to delete candidate'
    });
  }
};

module.exports = {
  getElections,
  getActiveElections,
  getElection,
  createElection,
  updateElection,
  deleteElection,
  getElectionCandidates,
  addCandidateToElection,
  deleteCandidateFromElection
};
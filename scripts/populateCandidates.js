const mongoose = require('mongoose');
require('dotenv').config();

// Import the Candidate model
const Candidate = require('../models/Candidate');

// Sample candidates data
const sampleCandidates = [
  {
    name: "Sarah Johnson",
    party: "Progressive Party",
    description: "Experienced leader focused on healthcare reform, education funding, and environmental protection. Former state senator with 12 years of public service.",
    imageUrl: "https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=400"
  },
  {
    name: "Michael Chen",
    party: "Unity Coalition",
    description: "Business leader and community advocate promoting economic growth, infrastructure development, and technological innovation for sustainable progress.",
    imageUrl: "https://images.pexels.com/photos/2182970/pexels-photo-2182970.jpeg?auto=compress&cs=tinysrgb&w=400"
  },
  {
    name: "Dr. Emily Rodriguez",
    party: "People's Alliance",
    description: "Healthcare professional and social justice advocate committed to affordable healthcare, workers' rights, and equal opportunity for all citizens.",
    imageUrl: "https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=400"
  },
  {
    name: "James Thompson",
    party: "Conservative Union",
    description: "Former military officer and small business owner advocating for fiscal responsibility, strong defense, and traditional family values.",
    imageUrl: "https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=400"
  },
  {
    name: "Maria Gonzalez",
    party: "Green Future",
    description: "Environmental scientist and climate activist focused on renewable energy, sustainable agriculture, and combating climate change.",
    imageUrl: "https://images.pexels.com/photos/1181686/pexels-photo-1181686.jpeg?auto=compress&cs=tinysrgb&w=400"
  },
  {
    name: "Robert Williams",
    party: "Independent",
    description: "Community organizer and education advocate working to improve public schools, reduce crime, and strengthen local communities.",
    imageUrl: "https://images.pexels.com/photos/2182975/pexels-photo-2182975.jpeg?auto=compress&cs=tinysrgb&w=400"
  }
];

const populateCandidates = async () => {
  try {
    console.log('🔌 Connecting to MongoDB...');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('✅ Connected to MongoDB successfully');
    
    // Clear existing candidates (optional - comment out if you want to keep existing ones)
    console.log('🗑️  Clearing existing candidates...');
    await Candidate.deleteMany({});
    console.log('✅ Existing candidates cleared');
    
    // Insert sample candidates
    console.log('📝 Inserting sample candidates...');
    const insertedCandidates = await Candidate.insertMany(sampleCandidates);
    
    console.log('✅ Sample candidates inserted successfully!');
    console.log(`📊 Total candidates added: ${insertedCandidates.length}`);
    
    // Display inserted candidates
    console.log('\n🗳️  Candidates added to the database:');
    console.log('=' .repeat(60));
    
    insertedCandidates.forEach((candidate, index) => {
      console.log(`${index + 1}. ${candidate.name} (${candidate.party})`);
      console.log(`   Description: ${candidate.description.substring(0, 80)}...`);
      console.log(`   ID: ${candidate._id}`);
      console.log(`   Vote Count: ${candidate.voteCount}`);
      console.log(`   Active: ${candidate.isActive}`);
      console.log('-'.repeat(60));
    });
    
    console.log('\n🎉 Database population completed successfully!');
    console.log('💡 You can now test the voting system with these candidates.');
    
  } catch (error) {
    console.error('❌ Error populating candidates:', error.message);
    
    if (error.code === 11000) {
      console.error('💡 Duplicate key error - some candidates may already exist');
    }
    
    process.exit(1);
  } finally {
    // Close the database connection
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
    process.exit(0);
  }
};

// Handle process termination
process.on('SIGINT', async () => {
  console.log('\n⚠️  Process interrupted. Closing database connection...');
  await mongoose.connection.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n⚠️  Process terminated. Closing database connection...');
  await mongoose.connection.close();
  process.exit(0);
});

// Run the population script
console.log('🗳️  Starting candidate population script...');
console.log('📍 Environment:', process.env.NODE_ENV || 'development');
console.log('🔗 MongoDB URI:', process.env.MONGODB_URI ? 'Connected' : 'Not configured');
console.log('');

populateCandidates();
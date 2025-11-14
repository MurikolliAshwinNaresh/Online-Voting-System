const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const http = require('http');
const { Server } = require("socket.io");

const connectDB = require('./config/database');
const authRoutes = require('./routes/auth');
const voteRoutes = require('./routes/vote');
const adminRoutes = require('./routes/admin');
const electionRoutes = require('./routes/election');
const errorHandler = require('./middleware/errorHandler');

const app = express();
app.set('trust proxy', 1); // <-- THIS IS THE FIX FOR THE WARNING

const server = http.createServer(app);

// Get your ngrok URL
const NGROK_URL = "https://protractible-kieth-psychopharmacologic.ngrok-free.dev"; // <-- PASTE YOUR URL HERE

const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173", NGROK_URL], 
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;

// Connect to MongoDB
connectDB();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://yourdomain.com'] 
    : ['http://localhost:3000', 'http://localhost:5173', NGROK_URL], 
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 1000,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Middleware to make 'io' accessible
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/vote', voteRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/election', electionRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Voting Platform Auth Service is running',
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use(errorHandler);

// Handle 404 routes
app.use('*', (req, res) => {
  res.status(404).json({
    status: 'error',
    message: `Route ${req.originalUrl} not found`
  });
});

// Socket.io connection listener
io.on('connection', (socket) => {
  console.log('🔌 A user connected to sockets');
  socket.on('disconnect', () => {
    console.log('...a user disconnected');
  });
});


// Start 'server.listen' instead of 'app.listen'
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📧 Email service configured: ${process.env.EMAIL_HOST}`);
  console.log(`🔒 Environment: ${process.env.NODE_ENV}`);
});

module.exports = app;
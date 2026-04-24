const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const dns = require('dns');
const mongoose = require('mongoose');
const connectDB = require('./config/db');

dotenv.config();

// Validate required environment variables
const requiredEnvVars = ['MONGO_URI', 'JWT_SECRET'];
const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar]);

if (missingEnvVars.length > 0) {
  console.error('🛑 CRITICAL: Missing required environment variables:');
  missingEnvVars.forEach(envVar => console.error(`   - ${envVar}`));
  console.error('Please check your .env file.');
  process.exit(1);
}

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { 
    origin: process.env.CLIENT_URL || 'http://localhost:5173', 
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
  }
});

// Middleware
app.use(cors({ 
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true 
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Make io accessible to routes
app.set('io', io);

// Socket.io setup
require('./socket')(io);

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/songs', require('./routes/songs'));
app.use('/api/tracks', require('./routes/tracks')); // Keeping tracks for backward compatibility if needed temporarily
app.use('/api/playlists', require('./routes/playlists'));
app.use('/api/communities', require('./routes/communities'));
app.use('/api/groups', require('./routes/groups'));
app.use('/api/posts', require('./routes/posts'));
app.use('/api/podcasts', require('./routes/podcasts'));
app.use('/api/collaborations', require('./routes/collaborations'));
app.use('/api/search', require('./routes/search'));
app.use('/api/recommendations', require('./routes/recommendations'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/subscription', require('./routes/subscription'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// 404 Not Found handling
app.use((req, res, next) => {
  res.status(404).json({ message: 'API Route Not Found' });
});

// Global Error handling
app.use((err, req, res, next) => {
  console.error(`❌ API Error: ${err.message}`);
  if (process.env.NODE_ENV === 'development') {
    console.error(err.stack);
  }
  res.status(err.status || 500).json({ 
    message: err.message || 'Something went wrong!',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

const PORT = process.env.PORT || 5000;

// Start server only after database is connected
const startServer = async () => {
  try {
    // Connect to MongoDB
    console.log('⏳ Connecting to MongoDB...');
    await connectDB();
    console.log('✅ MongoDB connection successful.');
    
    if (require.main === module) {
      server.listen(PORT, '0.0.0.0', () => {
        console.log(`🚀 MusicVerse server running on http://localhost:${PORT}`);
        console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
      }).on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
          console.error(`🛑 ERROR: Port ${PORT} is already in use.`);
          console.error(`💡 Try another port or kill the process using port ${PORT}`);
          process.exit(1);
        } else {
          console.error('❌ Server startup error:', err.message);
          process.exit(1);
        }
      });
    }
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();

module.exports = { app, server };

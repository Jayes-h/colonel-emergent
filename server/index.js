const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const { masterSequelize } = require('./config/database');
const { User, Brand, Agent, BrandUser, BrandAgent } = require('./config/masterModels');

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from output folder
app.use('/api/files', express.static(path.join(__dirname, 'output')));

const authRoutes = require('./routes/authRoutes');
const brandRoutes = require('./routes/brandRoutes');
const adminRoutes = require('./routes/adminRoutes');
const userRoutes = require('./routes/userRoutes');
const agentRoutes = require('./routes/agentRoutes');

app.use('/api/auth', authRoutes);
app.use('/api', brandRoutes);
app.use('/api', adminRoutes);
app.use('/api', userRoutes);
app.use('/api', agentRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Colonel API is running' });
});

const PORT = process.env.PORT || 8001;

const startServer = async () => {
  try {
    await masterSequelize.authenticate();
    console.log('Master database connection established successfully.');

    await masterSequelize.sync({ alter: false });
    console.log('Database models synchronized.');

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Colonel server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Unable to start server:', error);
    process.exit(1);
  }
};

startServer();
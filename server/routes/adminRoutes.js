const express = require('express');
const router = express.Router();
const agentController = require('../modules/agent/agentController');
const { authenticateToken, authorize } = require('../middleware/auth');

router.post('/agents', authenticateToken, authorize('admin'), agentController.createAgent);
router.get('/agents', authenticateToken, agentController.getAllAgents);
router.post('/agents/assign', authenticateToken, authorize('admin'), agentController.assignAgentToBrand);
router.get('/brands/:brandId/agents', authenticateToken, agentController.getBrandAgents);

module.exports = router;
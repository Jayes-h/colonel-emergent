const express = require('express');
const router = express.Router();
const multer = require('multer');
const { authenticateToken } = require('../middleware/auth');
const salesAmazonController = require('../modules/agent/sales-amazon/salesAmazonController');
const salesFlipkartController = require('../modules/agent/sales-flipkart/salesFlipkartController');

const upload = multer({ storage: multer.memoryStorage() });

router.post(
  '/brands/:brandId/agents/:agentId/amazon/sku-master',
  authenticateToken,
  upload.single('file'),
  salesAmazonController.uploadSkuMaster
);

router.post(
  '/brands/:brandId/agents/:agentId/amazon/ledger-master',
  authenticateToken,
  upload.single('file'),
  salesAmazonController.uploadLedgerMaster
);

router.get(
  '/brands/:brandId/agents/:agentId/amazon/master-data',
  authenticateToken,
  salesAmazonController.getMasterData
);

router.post(
  '/brands/:brandId/agents/:agentId/amazon/generate',
  authenticateToken,
  upload.single('file'),
  salesAmazonController.generateWorkingFile
);

router.get(
  '/brands/:brandId/agents/:agentId/amazon/files',
  authenticateToken,
  salesAmazonController.getWorkingFiles
);

router.get(
  '/brands/:brandId/agents/:agentId/amazon/files/:fileId/download',
  authenticateToken,
  salesAmazonController.downloadWorkingFile
);

router.delete(
  '/brands/:brandId/agents/:agentId/amazon/files/:fileId',
  authenticateToken,
  salesAmazonController.deleteWorkingFile
);

router.post(
  '/brands/:brandId/agents/:agentId/flipkart/sku-master',
  authenticateToken,
  upload.single('file'),
  salesFlipkartController.uploadSkuMaster
);

router.post(
  '/brands/:brandId/agents/:agentId/flipkart/ledger-master',
  authenticateToken,
  upload.single('file'),
  salesFlipkartController.uploadLedgerMaster
);

router.get(
  '/brands/:brandId/agents/:agentId/flipkart/master-data',
  authenticateToken,
  salesFlipkartController.getMasterData
);

router.post(
  '/brands/:brandId/agents/:agentId/flipkart/generate',
  authenticateToken,
  upload.single('file'),
  salesFlipkartController.generateWorkingFile
);

router.get(
  '/brands/:brandId/agents/:agentId/flipkart/files',
  authenticateToken,
  salesFlipkartController.getWorkingFiles
);

router.get(
  '/brands/:brandId/agents/:agentId/flipkart/files/:fileId/download',
  authenticateToken,
  salesFlipkartController.downloadWorkingFile
);

router.delete(
  '/brands/:brandId/agents/:agentId/flipkart/files/:fileId',
  authenticateToken,
  salesFlipkartController.deleteWorkingFile
);

module.exports = router;
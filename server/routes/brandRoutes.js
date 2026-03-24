const express = require('express');
const router = express.Router();
const brandController = require('../modules/brand/brandController');
const { authenticateToken, authorize } = require('../middleware/auth');

router.post('/brands', authenticateToken, authorize('admin'), brandController.createBrand);
router.get('/brands', authenticateToken, brandController.getAllBrands);
router.get('/brands/my-brands', authenticateToken, brandController.getUserBrands);
router.get('/brands/:id', authenticateToken, brandController.getBrandById);
router.post('/brands/assign-user', authenticateToken, authorize('admin'), brandController.assignUserToBrand);
router.get('/brands/:brandId/users', authenticateToken, brandController.getBrandUsers);

module.exports = router;
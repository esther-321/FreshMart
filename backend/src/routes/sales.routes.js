
const express = require('express');
const router = express.Router();

const {
    createSale,
    getSalesSummary,
    getSalesHistory,
    getBestSellingProducts,
    getDailySales
} = require('../controllers/sales.controller');

// Sales reports
router.get('/summary', getSalesSummary);
router.get('/history', getSalesHistory);
router.get('/best-selling', getBestSellingProducts);
router.get('/daily', getDailySales);

// Record a new supermarket sale (POS)
router.post('/', createSale);

module.exports = router;

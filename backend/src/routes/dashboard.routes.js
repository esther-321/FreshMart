
const express = require('express');
const router = express.Router();

const {
    getDashboardSummary,
    getLowStockProducts,
    getRecentTransactions
} = require('../controllers/dashboard.controller');

// Dashboard summary
router.get('/summary', getDashboardSummary);

// Low-stock products
router.get('/low-stock', getLowStockProducts);

// Recent transactions
router.get('/recent-transactions', getRecentTransactions);

module.exports = router;

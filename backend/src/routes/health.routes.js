
const express = require('express');
const pool = require('../config/db');

const router = express.Router();

// Check whether the API is running
router.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'FreshMart API is running.'
    });
});

// Check whether PostgreSQL is connected
router.get('/database', async (req, res) => {
    try {
        await pool.query('SELECT 1');

        res.status(200).json({
            success: true,
            message: 'FreshMart database is connected.'
        });
    } catch (error) {
        console.error('Database health check failed:', error.message);

        res.status(503).json({
            success: false,
            message: 'Database connection is unavailable.'
        });
    }
});

module.exports = router;

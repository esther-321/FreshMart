
const express = require('express');
const router = express.Router();

const {
    getOrders,
    createOrder,
    updateOrderStatus
} = require('../controllers/orders.controller');

// Get all purchase orders
router.get('/', getOrders);

// Create a purchase order
router.post('/', createOrder);

// Approve, receive, or cancel an order
router.patch('/:id/status', updateOrderStatus);

module.exports = router;

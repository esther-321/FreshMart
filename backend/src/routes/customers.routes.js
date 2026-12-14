
const express = require('express');
const router = express.Router();

const {
    getCustomers,
    createCustomer
} = require('../controllers/customers.controller');

// Search and retrieve customers
router.get('/', getCustomers);

// Register a new customer
router.post('/', createCustomer);

module.exports = router;

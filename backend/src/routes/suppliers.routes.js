
const express = require('express');
const router = express.Router();

const {
    getSuppliers,
    createSupplier
} = require('../controllers/suppliers.controller');

// Get all suppliers
router.get('/', getSuppliers);

// Register a new supplier
router.post('/', createSupplier);

module.exports = router;

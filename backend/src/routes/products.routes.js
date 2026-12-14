
const express = require('express');

const router = express.Router();

const {
    getProducts,
    createProduct,
    updateProduct,
    deleteProduct
} = require('../controllers/products.controller');

// GET: Retrieve all products
router.get('/', getProducts);

// POST: Add a new product
router.post('/', createProduct);

// PUT: Update an existing product
router.put('/:id', updateProduct);

// DELETE: Deactivate a product
router.delete('/:id', deleteProduct);

module.exports = router;

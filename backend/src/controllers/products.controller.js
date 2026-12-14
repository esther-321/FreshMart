
const pool = require('../config/db');

// GET: Retrieve all products with stock information
const getProducts = async (req, res) => {
    try {
        const { branch_id } = req.query;

        let query = `
            SELECT
                p.id,
                p.product_name,
                p.sku,
                p.category,
                p.description,
                p.selling_price,
                p.cost_price,
                p.is_active,
                COALESCE(i.quantity, 0) AS quantity,
                COALESCE(i.reorder_level, 10) AS reorder_level,
                b.id AS branch_id,
                b.branch_name
            FROM products p
            LEFT JOIN inventory i ON p.id = i.product_id
            LEFT JOIN branches b ON i.branch_id = b.id
            WHERE p.is_active = TRUE
        `;

        const values = [];

        if (branch_id) {
            values.push(branch_id);
            query += ` AND (i.branch_id = $1 OR i.branch_id IS NULL)`;
        }

        query += ` ORDER BY p.id DESC`;

        const result = await pool.query(query, values);

        res.status(200).json({
            success: true,
            count: result.rows.length,
            products: result.rows
        });

    } catch (error) {
        console.error('Error retrieving products:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to retrieve products.'
        });
    }
};

// POST: Add a new product
const createProduct = async (req, res) => {
    const {
        product_name,
        sku,
        category,
        description,
        selling_price,
        cost_price,
        branch_id,
        quantity,
        reorder_level
    } = req.body;

    if (!product_name || !sku || selling_price === undefined ||
        cost_price === undefined || !branch_id ||
        quantity === undefined) {
        return res.status(400).json({
            success: false,
            message: 'Please provide all required product information.'
        });
    }

    let client;

    try {
        client = await pool.connect();
        await client.query('BEGIN');

        const productResult = await client.query(
            `INSERT INTO products
            (product_name, sku, category, description, selling_price, cost_price)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *`,
            [
                product_name,
                sku,
                category || null,
                description || null,
                selling_price,
                cost_price
            ]
        );

        await client.query(
            `INSERT INTO inventory
            (branch_id, product_id, quantity, reorder_level)
            VALUES ($1, $2, $3, $4)`,
            [
                branch_id,
                productResult.rows[0].id,
                quantity,
                reorder_level ?? 10
            ]
        );

        await client.query('COMMIT');

        res.status(201).json({
            success: true,
            message: 'Product added successfully.',
            product: productResult.rows[0]
        });

    } catch (error) {
        if (client) await client.query('ROLLBACK');

        console.error('Error adding product:', error.message);

        res.status(error.code === '23505' ? 409 : 500).json({
            success: false,
            message: error.code === '23505'
                ? 'This product SKU already exists.'
                : 'Unable to add product.'
        });

    } finally {
        if (client) client.release();
    }
};


// PUT: Update product details and stock information
const updateProduct = async (req, res) => {
    const { id } = req.params;

    const {
        product_name,
        sku,
        category,
        description,
        selling_price,
        cost_price,
        quantity,
        reorder_level,
        branch_id
    } = req.body;

    if (
        !product_name ||
        !sku ||
        selling_price === undefined ||
        cost_price === undefined ||
        quantity === undefined ||
        !branch_id
    ) {
        return res.status(400).json({
            success: false,
            message: 'Please provide all required product and stock information.'
        });
    }

    let client;

    try {
        client = await pool.connect();
        await client.query('BEGIN');

        const productResult = await client.query(
            `UPDATE products
             SET product_name = $1,
                 sku = $2,
                 category = $3,
                 description = $4,
                 selling_price = $5,
                 cost_price = $6
             WHERE id = $7 AND is_active = TRUE
             RETURNING *`,
            [
                product_name,
                sku,
                category || null,
                description || null,
                selling_price,
                cost_price,
                id
            ]
        );

        if (productResult.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                success: false,
                message: 'Product not found.'
            });
        }

        await client.query(
            `INSERT INTO inventory
             (branch_id, product_id, quantity, reorder_level)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (branch_id, product_id)
             DO UPDATE SET
                quantity = EXCLUDED.quantity,
                reorder_level = EXCLUDED.reorder_level,
                updated_at = CURRENT_TIMESTAMP`,
            [
                branch_id,
                id,
                quantity,
                reorder_level ?? 10
            ]
        );

        await client.query('COMMIT');

        res.status(200).json({
            success: true,
            message: 'Product and stock updated successfully.',
            product: productResult.rows[0]
        });

    } catch (error) {
        if (client) {
            await client.query('ROLLBACK');
        }

        console.error('Error updating product:', error.message);

        res.status(error.code === '23505' ? 409 : 500).json({
            success: false,
            message: error.code === '23505'
                ? 'This product SKU already exists.'
                : 'Unable to update product and stock.'
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};

// DELETE: Safely deactivate a product

// DELETE: Remove a product from the selected branch only
const deleteProduct = async (req, res) => {
    const { id } = req.params;
    const { branch_id } = req.query;

    if (!branch_id) {
        return res.status(400).json({
            success: false,
            message: 'Branch ID is required.'
        });
    }

    try {
        const result = await pool.query(
            `DELETE FROM inventory
             WHERE product_id = $1
             AND branch_id = $2
             RETURNING product_id, branch_id`,
            [id, branch_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product stock not found in this branch.'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Product removed from this branch successfully.',
            product: result.rows[0]
        });

    } catch (error) {
        console.error('Error removing branch inventory:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to remove product from this branch.'
        });
    }
};


module.exports = {
    getProducts,
    createProduct,
    updateProduct,
    deleteProduct
};

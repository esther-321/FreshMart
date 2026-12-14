
const pool = require('../config/db');

// Get all suppliers
const getSuppliers = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT *
             FROM suppliers
             ORDER BY id DESC`
        );

        res.status(200).json({
            success: true,
            count: result.rows.length,
            suppliers: result.rows
        });

    } catch (error) {
        console.error('Get suppliers error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to retrieve suppliers.'
        });
    }
};

// Register a new supplier
const createSupplier = async (req, res) => {
    const {
        supplier_name,
        contact_person,
        phone,
        email,
        address
    } = req.body;

    if (!supplier_name || !supplier_name.trim()) {
        return res.status(400).json({
            success: false,
            message: 'Supplier name is required.'
        });
    }

    try {
        const result = await pool.query(
            `INSERT INTO suppliers
                (supplier_name, contact_person, phone, email, address)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [
                supplier_name.trim(),
                contact_person || null,
                phone || null,
                email || null,
                address || null
            ]
        );

        res.status(201).json({
            success: true,
            message: 'Supplier registered successfully.',
            supplier: result.rows[0]
        });

    } catch (error) {
        console.error('Create supplier error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to register supplier.'
        });
    }
};

module.exports = {
    getSuppliers,
    createSupplier
};

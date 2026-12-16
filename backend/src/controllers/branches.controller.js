
const pool = require('../config/db');

// GET: Retrieve all branches
const getBranches = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, branch_name, branch_code, address, is_active, created_at
             FROM branches
             ORDER BY id ASC`
        );

        res.status(200).json({
            success: true,
            count: result.rows.length,
            branches: result.rows
        });
    } catch (error) {
        console.error('Error retrieving branches:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to retrieve branches.'
        });
    }
};

// POST: Create a new branch
const createBranch = async (req, res) => {
    const { branch_name, branch_code, address } = req.body;

    if (
        typeof branch_name !== 'string' ||
        !branch_name.trim() ||
        typeof branch_code !== 'string' ||
        !branch_code.trim()
    ) {
        return res.status(400).json({
            success: false,
            message: 'Branch name and branch code are required.'
        });
    }

    try {
        const result = await pool.query(
            `INSERT INTO branches (branch_name, branch_code, address)
             VALUES ($1, $2, $3)
             RETURNING id, branch_name, branch_code, address, is_active, created_at`,
            [
                branch_name.trim(),
                branch_code.trim().toUpperCase(),
                typeof address === 'string' && address.trim()
                    ? address.trim()
                    : null
            ]
        );

        res.status(201).json({
            success: true,
            message: 'Branch created successfully.',
            branch: result.rows[0]
        });
    } catch (error) {
        console.error('Error creating branch:', error.message);

        res.status(error.code === '23505' ? 409 : 500).json({
            success: false,
            message: error.code === '23505'
                ? 'This branch code already exists.'
                : 'Unable to create branch.'
        });
    }
};

// PUT: Update branch details
const updateBranch = async (req, res) => {
    const { id } = req.params;
    const { branch_name, branch_code, address } = req.body;

    if (
        !Number.isInteger(Number(id)) ||
        Number(id) <= 0 ||
        typeof branch_name !== 'string' ||
        !branch_name.trim() ||
        typeof branch_code !== 'string' ||
        !branch_code.trim()
    ) {
        return res.status(400).json({
            success: false,
            message: 'Valid branch ID, name and code are required.'
        });
    }

    try {
        const result = await pool.query(
            `UPDATE branches
             SET branch_name = $1,
                 branch_code = $2,
                 address = $3
             WHERE id = $4
             RETURNING id, branch_name, branch_code, address, is_active, created_at`,
            [
                branch_name.trim(),
                branch_code.trim().toUpperCase(),
                typeof address === 'string' && address.trim()
                    ? address.trim()
                    : null,
                Number(id)
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Branch not found.'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Branch updated successfully.',
            branch: result.rows[0]
        });
    } catch (error) {
        console.error('Error updating branch:', error.message);

        res.status(error.code === '23505' ? 409 : 500).json({
            success: false,
            message: error.code === '23505'
                ? 'This branch code already exists.'
                : 'Unable to update branch.'
        });
    }
};

// PATCH: Activate or deactivate a branch
const updateBranchStatus = async (req, res) => {
    const { id } = req.params;
    const { is_active } = req.body;

    if (
        !Number.isInteger(Number(id)) ||
        Number(id) <= 0 ||
        typeof is_active !== 'boolean'
    ) {
        return res.status(400).json({
            success: false,
            message: 'A valid branch ID and active status are required.'
        });
    }

    try {
        const result = await pool.query(
            `UPDATE branches
             SET is_active = $1
             WHERE id = $2
             RETURNING id, branch_name, branch_code, address, is_active`,
            [is_active, Number(id)]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Branch not found.'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Branch status updated successfully.',
            branch: result.rows[0]
        });
    } catch (error) {
        console.error('Error updating branch status:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to update branch status.'
        });
    }
};

module.exports = {
    getBranches,
    createBranch,
    updateBranch,
    updateBranchStatus
};

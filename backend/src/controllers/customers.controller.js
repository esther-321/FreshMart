
const pool = require('../config/db');


// Search and retrieve customers
const getCustomers = async (req, res) => {
    try {
        const search = (req.query.search || '').trim();
        const conditions = [];
        const values = [];

        // Filter by registration branch when branch_id is provided
        if (req.query.branch_id !== undefined) {
            const branchId = Number(req.query.branch_id);

            if (!Number.isInteger(branchId) || branchId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'A valid branch ID is required.'
                });
            }

            values.push(branchId);
            conditions.push(
                `c.registered_branch_id = $${values.length}`
            );
        }

        // Search by customer name or phone
        values.push(`%${search}%`);
        const searchParameter = `$${values.length}`;

        conditions.push(
            `(c.full_name ILIKE ${searchParameter}
              OR c.phone ILIKE ${searchParameter})`
        );

        const result = await pool.query(
            `SELECT
                c.id,
                c.full_name,
                c.phone,
                c.email,
                c.loyalty_points,
                c.registered_branch_id,
                b.branch_name AS registered_branch_name
             FROM customers c
             LEFT JOIN branches b
                ON c.registered_branch_id = b.id
             WHERE ${conditions.join(' AND ')}
             ORDER BY c.full_name ASC
             LIMIT 50`,
            values
        );

        return res.status(200).json({
            success: true,
            customers: result.rows
        });

    } catch (error) {
        console.error('Get customers error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to retrieve customers.'
        });
    }
};


// Register a new customer
const createCustomer = async (req, res) => {
    try {
        const {
    full_name,
    phone,
    email,
    registered_branch_id
} = req.body;

        const name = typeof full_name === 'string'
            ? full_name.trim()
            : '';

        const customerPhone = typeof phone === 'string'
            ? phone.trim()
            : '';

        const customerEmail = typeof email === 'string'
            ? email.trim().toLowerCase()
            : '';

        if (!name) {
            return res.status(400).json({
                success: false,
                message: 'Customer full name is required.'
            });
        }

        if (name.length > 150) {
            return res.status(400).json({
                success: false,
                message: 'Customer name cannot exceed 150 characters.'
            });
        }

        if (customerPhone.length > 30 || customerEmail.length > 150) {
            return res.status(400).json({
                success: false,
                message: 'Phone or email is too long.'
            });
        }

        if (
            customerEmail &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid email address.'
            });
        }
        // Validate the registration branch
        const branchId = Number(registered_branch_id);

        if (!Number.isInteger(branchId) || branchId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'A valid registration branch is required.'
            });
        }

        const branchResult = await pool.query(
            'SELECT id FROM branches WHERE id = $1 AND is_active = TRUE',
            [branchId]
        );

        if (branchResult.rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Selected branch does not exist or is inactive.'
            });
        }
       const result = await pool.query(
    `INSERT INTO customers
     (full_name, phone, email, registered_branch_id)
     VALUES ($1, $2, $3, $4)
     RETURNING id, full_name, phone, email, loyalty_points, registered_branch_id`,
    [
        name,
        customerPhone || null,
        customerEmail || null,
        branchId
    ]
);

        return res.status(201).json({
            success: true,
            message: 'Customer registered successfully.',
            customer: result.rows[0]
        });

    } catch (error) {
        console.error('Create customer error:', error.message);

        if (error.code === '23505') {
            return res.status(409).json({
                success: false,
                message: 'A customer with this phone number or email already exists.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Unable to register customer.'
        });
    }
};

module.exports = {
    getCustomers,
    createCustomer
};

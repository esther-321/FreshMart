
const pool = require('../config/db');


// Get purchase orders for the selected branch
const getOrders = async (req, res) => {
    try {
        const branchId = Number(req.query.branch_id);

        // Validate branch ID
        if (!Number.isInteger(branchId) || branchId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'A valid branch ID is required.'
            });
        }

        const result = await pool.query(
            `SELECT
                so.id,
                so.branch_id,
                b.branch_name,
                so.supplier_id,
                s.supplier_name,
                so.order_date,
                so.status,
                so.total_amount,
                COALESCE(
                    json_agg(
                        json_build_object(
                            'product_id', soi.product_id,
                            'product_name', p.product_name,
                            'quantity', soi.quantity,
                            'unit_cost', soi.unit_cost,
                            'line_total', soi.line_total
                        )
                    ) FILTER (WHERE soi.id IS NOT NULL),
                    '[]'
                ) AS items
             FROM supplier_orders so
             JOIN suppliers s ON s.id = so.supplier_id
             JOIN branches b ON b.id = so.branch_id
             LEFT JOIN supplier_order_items soi
                ON soi.order_id = so.id
             LEFT JOIN products p
                ON p.id = soi.product_id
             WHERE so.branch_id = $1
             GROUP BY so.id, b.branch_name, s.supplier_name
             ORDER BY so.id DESC`,
            [branchId]
        );

        res.status(200).json({
            success: true,
            count: result.rows.length,
            orders: result.rows
        });

    } catch (error) {
        console.error('Get orders error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to retrieve purchase orders.'
        });
    }
};


// Create a purchase order
const createOrder = async (req, res) => {
    const { branch_id, supplier_id, items } = req.body;

    if (
        !Number.isInteger(Number(branch_id)) ||
        Number(branch_id) <= 0 ||
        !Number.isInteger(Number(supplier_id)) ||
        Number(supplier_id) <= 0
    ) {
        return res.status(400).json({
            success: false,
            message: 'A valid branch and supplier are required.'
        });
    }

    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
            success: false,
            message: 'At least one product is required.'
        });
    }

    const productIds = items.map(item => Number(item.product_id));

    if (
        items.some(item =>
            !Number.isInteger(Number(item.product_id)) ||
            Number(item.product_id) <= 0 ||
            !Number.isInteger(Number(item.quantity)) ||
            Number(item.quantity) <= 0 ||
            item.unit_cost === undefined ||
            item.unit_cost === null ||
            item.unit_cost === '' ||
            !Number.isFinite(Number(item.unit_cost)) ||
            Number(item.unit_cost) < 0
        ) ||
        new Set(productIds).size !== productIds.length
    ) {
        return res.status(400).json({
            success: false,
            message: 'Each product needs a valid ID, positive quantity, and non-negative unit cost. Duplicate products are not allowed.'
        });
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // Check that the branch exists and is active
        const branchResult = await client.query(
            `SELECT id FROM branches
             WHERE id = $1 AND is_active = TRUE`,
            [Number(branch_id)]
        );

        if (branchResult.rows.length === 0) {
            throw new Error('The selected branch does not exist or is inactive.');
        }

        // Check that the supplier exists
        const supplierResult = await client.query(
            `SELECT id FROM suppliers WHERE id = $1`,
            [Number(supplier_id)]
        );

        if (supplierResult.rows.length === 0) {
            throw new Error('The selected supplier does not exist.');
        }

        let totalAmount = 0;
        const orderItems = [];

        // Validate products and calculate the order total
        for (const item of items) {
            const productResult = await client.query(
                `SELECT id, product_name
                 FROM products
                 WHERE id = $1 AND is_active = TRUE`,
                [Number(item.product_id)]
            );

            if (productResult.rows.length === 0) {
                throw new Error(
                    `Product ID ${item.product_id} does not exist or is inactive.`
                );
            }

            const quantity = Number(item.quantity);
            const unitCost = Number(item.unit_cost);
            const lineTotal = quantity * unitCost;

            if (!Number.isFinite(lineTotal) ||
                !Number.isFinite(totalAmount + lineTotal)) {
                throw new Error('The order amount is too large.');
            }

            totalAmount += lineTotal;

            orderItems.push({
                product_id: Number(item.product_id),
                quantity,
                unit_cost: unitCost
            });
        }

        // Save the main purchase order
        const orderResult = await client.query(
            `INSERT INTO supplier_orders
                (branch_id, supplier_id, total_amount)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [Number(branch_id), Number(supplier_id), totalAmount]
        );

        const order = orderResult.rows[0];

        // Save each product in the purchase order
        for (const item of orderItems) {
            await client.query(
                `INSERT INTO supplier_order_items
                    (order_id, product_id, quantity, unit_cost)
                 VALUES ($1, $2, $3, $4)`,
                [
                    order.id,
                    item.product_id,
                    item.quantity,
                    item.unit_cost
                ]
            );
        }

        await client.query('COMMIT');

        res.status(201).json({
            success: true,
            message: 'Purchase order created successfully.',
            order: {
                ...order,
                total_amount: Number(order.total_amount),
                items: orderItems
            }
        });

    } catch (error) {
        await client.query('ROLLBACK');

        console.error('Create order error:', error.message);

        res.status(400).json({
            success: false,
            message: error.message || 'Unable to create purchase order.'
        });

    } finally {
        client.release();
    }
};


// Update purchase order status
const updateOrderStatus = async (req, res) => {
    const client = await pool.connect();

    try {
        const orderId = Number(req.params.id);
        const { status } = req.body;

        const allowedStatuses = ['APPROVED', 'RECEIVED', 'CANCELLED'];

        if (!Number.isInteger(orderId) || orderId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid order ID.'
            });
        }

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Status must be APPROVED, RECEIVED, or CANCELLED.'
            });
        }

        await client.query('BEGIN');

        // Find and lock the order during this transaction
        const orderResult = await client.query(
            `SELECT id, status, branch_id
             FROM supplier_orders
             WHERE id = $1
             FOR UPDATE`,
            [orderId]
        );

        if (orderResult.rows.length === 0) {
            throw new Error('Purchase order not found.');
        }

        const order = orderResult.rows[0];

        // Approve only pending orders
        if (status === 'APPROVED' && order.status !== 'PENDING') {
            throw new Error('Only pending orders can be approved.');
        }

        // Receive only approved orders
        if (status === 'RECEIVED') {
            if (order.status !== 'APPROVED') {
                throw new Error('Only approved orders can be received.');
            }

            const itemsResult = await client.query(
                `SELECT product_id, quantity
                 FROM supplier_order_items
                 WHERE order_id = $1`,
                [orderId]
            );

            // Add received quantities to branch inventory
            for (const item of itemsResult.rows) {
                await client.query(
                    `INSERT INTO inventory
                        (branch_id, product_id, quantity)
                     VALUES ($1, $2, $3)
                     ON CONFLICT (branch_id, product_id)
                     DO UPDATE SET
                        quantity = inventory.quantity + EXCLUDED.quantity,
                        updated_at = CURRENT_TIMESTAMP`,
                    [
                        order.branch_id,
                        item.product_id,
                        item.quantity
                    ]
                );
            }
        }

        // Cancel only pending or approved orders
        if (
            status === 'CANCELLED' &&
            !['PENDING', 'APPROVED'].includes(order.status)
        ) {
            throw new Error('This order cannot be cancelled.');
        }

        const updatedResult = await client.query(
            `UPDATE supplier_orders
             SET status = $1
             WHERE id = $2
             RETURNING *`,
            [status, orderId]
        );

        await client.query('COMMIT');

        res.json({
            success: true,
            message: `Purchase order ${status.toLowerCase()} successfully.`,
            order: updatedResult.rows[0]
        });

    } catch (error) {
        await client.query('ROLLBACK');

        console.error('Update order status error:', error.message);

        res.status(400).json({
            success: false,
            message: error.message
        });

    } finally {
        client.release();
    }
};

// Export controller functions
module.exports = {
    getOrders,
    createOrder,
    updateOrderStatus
};

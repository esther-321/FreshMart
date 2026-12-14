
const pool = require('../config/db');

// Record a new supermarket sale
const createSale = async (req, res) => {
    const { branch_id, customer_id, payment_method, items } = req.body;

    // 1. Validate the information sent by the cashier
    const validPayments = ['CASH', 'CARD', 'MOBILE_MONEY'];

    if (!Number.isInteger(Number(branch_id)) || Number(branch_id) <= 0) {
        return res.status(400).json({
            success: false,
            message: 'A valid branch is required.'
        });
    }

    if (!validPayments.includes(payment_method)) {
        return res.status(400).json({
            success: false,
            message: 'Payment method must be CASH, CARD, or MOBILE_MONEY.'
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
            Number(item.quantity) <= 0
        ) ||
        new Set(productIds).size !== productIds.length
    ) {
        return res.status(400).json({
            success: false,
            message: 'Each product must have a valid ID and positive quantity. Duplicate products are not allowed.'
        });
    }

    const client = await pool.connect();

    try {
        // 2. Start a database transaction
        await client.query('BEGIN');

        let totalAmount = 0;
        const saleItems = [];

        // 3. Check product prices and available stock
        for (const item of items) {
            const productResult = await client.query(
                `SELECT
                    p.id,
                    p.product_name,
                    p.selling_price,
                    i.quantity
                 FROM products p
                 JOIN inventory i ON i.product_id = p.id
                 WHERE p.id = $1
                   AND i.branch_id = $2
                   AND p.is_active = TRUE
                 FOR UPDATE OF i`,
                [Number(item.product_id), Number(branch_id)]
            );

            if (productResult.rows.length === 0) {
                throw new Error(
                    `Product ID ${item.product_id} is unavailable at this branch.`
                );
            }

            const product = productResult.rows[0];
            const quantity = Number(item.quantity);
            const availableStock = Number(product.quantity);
            const price = Number(product.selling_price);

            if (availableStock < quantity) {
                throw new Error(
                    `Insufficient stock for ${product.product_name}. Available: ${availableStock}.`
                );
            }

            const lineTotal = price * quantity;
            totalAmount += lineTotal;

            saleItems.push({
                product_id: product.id,
                quantity,
                unit_price: price
            });
        }

        // 4. Save the main sale
        const saleResult = await client.query(
            `INSERT INTO sales
                (branch_id, customer_id, payment_method, total_amount)
             VALUES ($1, $2, $3, $4)
             RETURNING id, branch_id, customer_id,
                       payment_method, total_amount, sale_date, status`,
            [
                Number(branch_id),
                customer_id || null,
                payment_method,
                totalAmount
            ]
        );

        const sale = saleResult.rows[0];

        // 5. Save sale items and reduce stock
        for (const item of saleItems) {
            await client.query(
                `INSERT INTO sale_items
                    (sale_id, product_id, quantity, unit_price)
                 VALUES ($1, $2, $3, $4)`,
                [
                    sale.id,
                    item.product_id,
                    item.quantity,
                    item.unit_price
                ]
            );

            await client.query(
                `UPDATE inventory
                 SET quantity = quantity - $1,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE branch_id = $2
                   AND product_id = $3`,
                [
                    item.quantity,
                    Number(branch_id),
                    item.product_id
                ]
            );
        }

        // 6. Award loyalty points to the customer
        let loyaltyPointsEarned = 0;
        let customerLoyaltyBalance = null;

        if (sale.customer_id && sale.status === 'COMPLETED') {
            loyaltyPointsEarned = Math.floor(
                Number(sale.total_amount) / 1000
            );

            const loyaltyResult = await client.query(
                `UPDATE customers
                 SET loyalty_points = loyalty_points + $1
                 WHERE id = $2
                 RETURNING loyalty_points`,
                [loyaltyPointsEarned, sale.customer_id]
            );

            customerLoyaltyBalance = Number(
                loyaltyResult.rows[0].loyalty_points
            );
        }

        // 7. Commit the transaction
        await client.query('COMMIT');

        // 6. Commit the transaction
                return res.status(201).json({
            success: true,
            message: 'Sale completed successfully.',
            loyalty: {
                points_earned: loyaltyPointsEarned,
                total_points: customerLoyaltyBalance
            },
            sale: {
                ...sale,
                items: saleItems,
                total_amount: Number(sale.total_amount)
            }
        });

    } catch (error) {
        // Undo all changes if anything goes wrong
        await client.query('ROLLBACK');

        console.error('Sale processing error:', error.message);

        return res.status(400).json({
            success: false,
            message: error.message || 'Unable to complete sale.'
        });

    } finally {
        // Release the database connection
        client.release();
    }
};


// Sales reports: summary statistics
const getSalesSummary = async (req, res) => {
    try {
        const branchId = req.query.branch_id
            ? Number(req.query.branch_id)
            : null;

        if (branchId !== null &&
            (!Number.isInteger(branchId) || branchId <= 0)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid branch ID.'
            });
        }

        const result = await pool.query(
            `SELECT
                COALESCE(SUM(total_amount), 0) AS total_revenue,
                COUNT(*) AS total_sales,
                COALESCE(AVG(total_amount), 0) AS average_sale
             FROM sales
             WHERE status = 'COMPLETED'
               AND ($1::integer IS NULL OR branch_id = $1)`,
            [branchId]
        );

        return res.status(200).json({
            success: true,
            summary: {
                total_revenue: Number(result.rows[0].total_revenue),
                total_sales: Number(result.rows[0].total_sales),
                average_sale: Number(result.rows[0].average_sale)
            }
        });

    } catch (error) {
        console.error('Sales summary error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to load sales summary.'
        });
    }
};


// Sales reports: transaction history
const getSalesHistory = async (req, res) => {
    try {
        const branchId = req.query.branch_id
            ? Number(req.query.branch_id)
            : null;

        if (branchId !== null &&
            (!Number.isInteger(branchId) || branchId <= 0)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid branch ID.'
            });
        }

        const result = await pool.query(
            `SELECT
                id,
                branch_id,
                customer_id,
                payment_method,
                total_amount,
                sale_date,
                status
             FROM sales
             WHERE ($1::integer IS NULL OR branch_id = $1)
             ORDER BY sale_date DESC
             LIMIT 100`,
            [branchId]
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            sales: result.rows
        });

    } catch (error) {
        console.error('Sales history error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to load sales history.'
        });
    }
};


// Sales reports: best-selling products
const getBestSellingProducts = async (req, res) => {
    try {
        const branchId = req.query.branch_id
            ? Number(req.query.branch_id)
            : null;

        if (branchId !== null &&
            (!Number.isInteger(branchId) || branchId <= 0)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid branch ID.'
            });
        }

        const result = await pool.query(
            `SELECT
                p.id AS product_id,
                p.product_name,
                SUM(si.quantity) AS units_sold,
                SUM(si.line_total) AS total_revenue
             FROM sale_items si
             JOIN sales s ON s.id = si.sale_id
             JOIN products p ON p.id = si.product_id
             WHERE s.status = 'COMPLETED'
               AND ($1::integer IS NULL OR s.branch_id = $1)
             GROUP BY p.id, p.product_name
             ORDER BY units_sold DESC
             LIMIT 10`,
            [branchId]
        );

        return res.status(200).json({
            success: true,
            products: result.rows
        });

    } catch (error) {
        console.error('Best-selling products error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to load best-selling products.'
        });
    }
};


// Sales reports: daily sales
const getDailySales = async (req, res) => {
    try {
        const branchId = req.query.branch_id
            ? Number(req.query.branch_id)
            : null;

        if (branchId !== null &&
            (!Number.isInteger(branchId) || branchId <= 0)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid branch ID.'
            });
        }

        const result = await pool.query(
            `SELECT
                DATE(sale_date) AS sale_day,
                COUNT(*) AS total_sales,
                SUM(total_amount) AS total_revenue
             FROM sales
             WHERE status = 'COMPLETED'
               AND ($1::integer IS NULL OR branch_id = $1)
             GROUP BY DATE(sale_date)
             ORDER BY sale_day DESC
             LIMIT 30`,
            [branchId]
        );

        return res.status(200).json({
            success: true,
            daily_sales: result.rows
        });

    } catch (error) {
        console.error('Daily sales error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to load daily sales.'
        });
    }
};


module.exports = {
    createSale,
    getSalesSummary,
    getSalesHistory,
    getBestSellingProducts,
    getDailySales
};

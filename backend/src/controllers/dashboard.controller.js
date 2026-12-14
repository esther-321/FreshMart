
const pool = require('../config/db');

// GET: Dashboard summary statistics
const getDashboardSummary = async (req, res) => {
    try {
        const { branch_id } = req.query;

        const values = [];
        let branchFilter = '';

        if (branch_id) {
            values.push(branch_id);
            branchFilter = ' AND branch_id = $1';
        }

        // Get revenue and completed sales
        const salesResult = await pool.query(
            `SELECT
                COALESCE(SUM(total_amount), 0) AS total_revenue,
                COUNT(*) AS total_sales
             FROM sales
             WHERE status = 'COMPLETED'${branchFilter}`,
            values
        );

        // Get active products available in the selected branch
const productsResult = await pool.query(
    `SELECT COUNT(DISTINCT p.id) AS total_products
     FROM products p
     JOIN inventory i ON i.product_id = p.id
     WHERE p.is_active = TRUE
       AND ($1::integer IS NULL OR i.branch_id = $1)`,
    [branch_id ? Number(branch_id) : null]
);

        // Get customers who have completed purchases at the selected branch
const customersResult = await pool.query(
    `SELECT COUNT(DISTINCT customer_id) AS total_customers
     FROM sales
     WHERE status = 'COMPLETED'
       AND customer_id IS NOT NULL
       AND ($1::integer IS NULL OR branch_id = $1)`,
    [branch_id ? Number(branch_id) : null]
);
        // Get low-stock products
        const stockValues = branch_id ? [branch_id] : [];

        const stockFilter = branch_id
            ? ' AND i.branch_id = $1'
            : '';

        const lowStockResult = await pool.query(
            `SELECT COUNT(*) AS low_stock_products
             FROM inventory i
             JOIN products p ON p.id = i.product_id
             WHERE p.is_active = TRUE
               AND i.quantity <= i.reorder_level
               ${stockFilter}`,
            stockValues
        );

        res.status(200).json({
            success: true,
            summary: {
                total_revenue: Number(salesResult.rows[0].total_revenue),
                total_sales: Number(salesResult.rows[0].total_sales),
                total_products: Number(productsResult.rows[0].total_products),
                low_stock_products: Number(lowStockResult.rows[0].low_stock_products),
                active_customers: Number(customersResult.rows[0].total_customers)
            }
        });

    } catch (error) {
        console.error('Dashboard summary error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to retrieve dashboard summary.'
        });
    }
};


// GET: Retrieve products that need restocking
const getLowStockProducts = async (req, res) => {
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
                p.id,
                p.product_name,
                p.category,
                i.quantity,
                i.reorder_level
             FROM inventory i
             JOIN products p ON p.id = i.product_id
             WHERE p.is_active = TRUE
               AND i.quantity <= i.reorder_level
               AND ($1::integer IS NULL OR i.branch_id = $1)
             ORDER BY i.quantity ASC`,
            [branchId]
        );

        res.status(200).json({
            success: true,
            count: result.rows.length,
            products: result.rows
        });

    } catch (error) {
        console.error('Low stock error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to retrieve low-stock products.'
        });
    }
};


// GET: Retrieve recent completed transactions
const getRecentTransactions = async (req, res) => {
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
                customer_id,
                sale_date,
                total_amount,
                status,
                payment_method
             FROM sales
             WHERE status = 'COMPLETED'
               AND ($1::integer IS NULL OR branch_id = $1)
             ORDER BY sale_date DESC
             LIMIT 5`,
            [branchId]
        );

        res.status(200).json({
            success: true,
            count: result.rows.length,
            transactions: result.rows
        });

    } catch (error) {
        console.error('Recent transactions error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to retrieve recent transactions.'
        });
    }
};


module.exports = {
    getDashboardSummary,
    getLowStockProducts,
    getRecentTransactions
};

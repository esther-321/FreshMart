require('dotenv').config();

const express = require('express');

const sessionMiddleware = require('./middleware/session');
const requireAuth = require('./middleware/requireAuth');
const { csrfSynchronisedProtection } = require('./middleware/csrf');

const healthRoutes = require('./routes/health.routes');
const authRoutes = require('./routes/auth.routes');
const productRoutes = require('./routes/products.routes');
const salesRoutes = require('./routes/sales.routes');
const supplierRoutes = require('./routes/suppliers.routes');
const orderRoutes = require('./routes/orders.routes');
const customerRoutes = require('./routes/customers.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const branchRoutes = require('./routes/branches.routes');

// nosemgrep: javascript.express.security.audit.express-check-csurf-middleware-usage.express-check-csurf-middleware-usage
const app = express();

// Parse JSON request bodies
app.use(express.json());

// Start the session before authentication and CSRF protection
app.use(sessionMiddleware);

// Protect requests that change data using CSRF tokens
app.use(csrfSynchronisedProtection); // nosemgrep: javascript.express.security.audit.express-check-csurf-middleware-usage.express-check-csurf-middleware-usage

// Public health checks for Docker and Kubernetes
app.use('/api/health', healthRoutes);

// Authentication endpoints
app.use('/api/auth', authRoutes);

// Protect all business APIs
app.use('/api/products', requireAuth, productRoutes);
app.use('/api/sales', requireAuth, salesRoutes);
app.use('/api/suppliers', requireAuth, supplierRoutes);
app.use('/api/orders', requireAuth, orderRoutes);
app.use('/api/customers', requireAuth, customerRoutes);
app.use('/api/dashboard', requireAuth, dashboardRoutes);
app.use('/api/branches', requireAuth, branchRoutes);

// Welcome endpoint
app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'Welcome to FreshMart Supermarket Management System'
    });
});

// Handle CSRF and other application errors
app.use((err, req, res, next) => {
    if (err.code === 'EBADCSRFTOKEN') {
        return res.status(403).json({
            success: false,
            message: 'Invalid or missing CSRF token.'
        });
    }

    console.error('Application error:', err.message);

    res.status(err.status || 500).json({
        success: false,
        message: 'An internal server error occurred.'
    });
});

module.exports = app;

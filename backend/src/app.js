require('dotenv').config();

const express = require('express');
const cors = require('cors');

const healthRoutes = require('./routes/health.routes');
const productRoutes = require('./routes/products.routes');
const salesRoutes = require('./routes/sales.routes');
const supplierRoutes = require('./routes/suppliers.routes');
const orderRoutes = require('./routes/orders.routes');
const customerRoutes = require('./routes/customers.routes');
const dashboardRoutes = require('./routes/dashboard.routes');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/health', healthRoutes);
app.use('/api/products', productRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'Welcome to FreshMart Supermarket Management System'
    });
});

module.exports = app;
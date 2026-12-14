
const { Pool } = require('pg');
require('dotenv').config();

// PostgreSQL connection settings
const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD
});

// Check database connection
pool.on('connect', () => {
    console.log('FreshMart database connection established.');
});

// Handle database errors
pool.on('error', (error) => {
    console.error('Unexpected database error:', error);
});

module.exports = pool;

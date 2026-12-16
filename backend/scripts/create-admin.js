require('dotenv').config();

const bcrypt = require('bcryptjs');
const pool = require('../src/config/db');

async function createAdmin() {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
        throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD before running this script.');
    }

    if (password.length < 12) {
        throw new Error('Administrator password must contain at least 12 characters.');
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.query(
        `INSERT INTO users (email, password_hash, role)
         VALUES ($1, $2, 'admin')
         ON CONFLICT (email) DO NOTHING
         RETURNING id, email, role`,
        [email, passwordHash]
    );

    if (result.rowCount === 0) {
        console.log('An account with this email already exists. No changes were made.');
    } else {
        console.log('Administrator account created successfully.');
        console.log('Account email:', result.rows[0].email);
        console.log('Role:', result.rows[0].role);
    }
}

createAdmin()
    .catch(error => {
        console.error('Administrator setup failed:', error.message);
        process.exitCode = 1;
    })
    .finally(() => pool.end());

const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const requireAuth = require('../middleware/requireAuth');
const { generateToken } = require('../middleware/csrf');

const router = express.Router();

// Generate a CSRF token for the current session
router.get('/csrf-token', (req, res) => {
    res.json({
        success: true,
        csrfToken: generateToken(req)
    });
});
// Administrator login
router.post('/login', async (req, res, next) => {
    try {
        const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const password = req.body.password;

        if (!email || typeof password !== 'string' || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required.'
            });
        }

        const result = await pool.query(
            `SELECT id, email, password_hash, role, is_active
             FROM users
             WHERE email = $1`,
            [email]
        );

        const user = result.rows[0];

        if (!user || !user.is_active) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        // Regenerate the session to prevent session fixation
        req.session.regenerate((error) => {
            if (error) return next(error);

            req.session.user = {
                id: user.id,
                email: user.email,
                role: user.role
            };

            // Issue a fresh CSRF token for the authenticated session
            const csrfToken = generateToken(req, true);

            req.session.save((saveError) => {
                if (saveError) return next(saveError);

                res.json({
                    success: true,
                    message: 'Login successful.',
                    user: req.session.user,
                    csrfToken
                });
            });
        });
    } catch (error) {
        next(error);
    }
});

// Get the currently authenticated administrator
router.get('/me', requireAuth, (req, res) => {
    res.json({
        success: true,
        user: req.session.user
    });
});

// Administrator logout
router.post('/logout', requireAuth, (req, res, next) => {
    req.session.destroy((error) => {
        if (error) return next(error);

        res.clearCookie('freshmart.sid', {
            httpOnly: true,
           secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax'
        });

        res.json({
            success: true,
            message: 'Logout successful.'
        });
    });
});

module.exports = router;

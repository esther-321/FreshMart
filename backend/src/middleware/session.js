const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const pool = require('../config/db');

const isTest = process.env.NODE_ENV === 'test';
const isProduction = process.env.NODE_ENV === 'production';

const sessionSecret = process.env.SESSION_SECRET ||
    (isTest ? 'freshmart-test-only-session-secret' : undefined);

if (!sessionSecret) {
    throw new Error('SESSION_SECRET is required to start FreshMart.');
}

// nosemgrep: javascript.express.security.audit.express-cookie-settings.express-cookie-session-no-secure
const sessionMiddleware = session({
    name: 'freshmart.sid',
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,

    ...(isTest ? {} : {
        store: new pgSession({
            pool,
            tableName: 'user_sessions',
            createTableIfMissing: true
        })
    }),

    cookie: {
        httpOnly: true,
       secure: isProduction, // nosemgrep: javascript.express.security.audit.express-cookie-settings.express-cookie-session-no-secure
        sameSite: 'lax',
        path: '/',
        domain: process.env.SESSION_COOKIE_DOMAIN || undefined,
        maxAge: 2 * 60 * 60 * 1000,
        expires: new Date(Date.now() + 2 * 60 * 60 * 1000)
    }
});

module.exports = sessionMiddleware;
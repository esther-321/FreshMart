
// Mock the database so tests never modify the real database
jest.mock('../src/config/db', () => ({
    query: jest.fn()
}));

const request = require('supertest');
const pool = require('../src/config/db');
const app = require('../src/app');

describe('FreshMart API Integration Tests', () => {

    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('GET / should return the welcome message', async () => {
        const response = await request(app).get('/');

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe(
            'Welcome to FreshMart Supermarket Management System'
        );
    });

    test('GET /api/health should confirm that the API is running', async () => {
        const response = await request(app).get('/api/health');

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe(
            'FreshMart API is running.'
        );
    });

    test('GET /api/health/database should return 200 when database is connected', async () => {
        pool.query.mockResolvedValue({
            rows: [{ '?column?': 1 }]
        });

        const response = await request(app).get('/api/health/database');

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(pool.query).toHaveBeenCalledWith('SELECT 1');
    });

    test('GET /api/health/database should return 503 when database is unavailable', async () => {
        pool.query.mockRejectedValue(new Error('Database unavailable'));

        const response = await request(app).get('/api/health/database');

        expect(response.status).toBe(503);
        expect(response.body.success).toBe(false);
    });

});

describe('FreshMart Security Tests', () => {

    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('GET /api/products should reject unauthenticated users', async () => {
        const response = await request(app).get('/api/products');

        expect(response.status).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toContain('Authentication required');
    });

    test('POST /api/auth/login should reject requests without a CSRF token', async () => {
        const response = await request(app)
            .post('/api/auth/login')
            .send({
                email: 'admin@example.com',
                password: 'ExamplePassword123!'
            });

        expect(response.status).toBe(403);
        expect(pool.query).not.toHaveBeenCalled();
    });

});


test('Administrator should log in with valid credentials and access their session', async () => {
    const bcrypt = require('bcryptjs');
    const agent = request.agent(app);
    const password = 'TestPassword123!';

    // Get a CSRF token and establish a session
    const csrfResponse = await agent.get('/api/auth/csrf-token');

    expect(csrfResponse.status).toBe(200);

    // Mock an existing administrator in the database
    pool.query.mockResolvedValueOnce({
        rows: [{
            id: 1,
            email: 'admin@example.com',
            password_hash: await bcrypt.hash(password, 10),
            role: 'admin',
            is_active: true
        }]
    });

    // Log in using the CSRF token
    const loginResponse = await agent
        .post('/api/auth/login')
        .set('x-csrf-token', csrfResponse.body.csrfToken)
        .send({
            email: 'admin@example.com',
            password
        });

    expect(loginResponse.status).toBe(200);
    expect(loginResponse.body.success).toBe(true);
    expect(loginResponse.body.user.email).toBe('admin@example.com');
    expect(loginResponse.body.csrfToken).toBeDefined();

// Verify session cookie security attributes
const sessionCookie = loginResponse.headers['set-cookie']
    .find(cookie => cookie.startsWith('freshmart.sid='));

expect(sessionCookie).toBeDefined();
expect(sessionCookie).toContain('HttpOnly');
expect(sessionCookie).toContain('SameSite=Lax');
    // Confirm that the session is authenticated
    const meResponse = await agent.get('/api/auth/me');

    expect(meResponse.status).toBe(200);
    expect(meResponse.body.user.role).toBe('admin');
});

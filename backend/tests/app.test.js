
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

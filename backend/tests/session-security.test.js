
describe('FreshMart Session Cookie Security', () => {
    let mockSessionOptions;

    afterEach(() => {
        jest.resetModules();
        jest.restoreAllMocks();
        jest.dontMock('express-session');
        jest.dontMock('connect-pg-simple');
        jest.dontMock('../src/config/db');
    });

    test('should enable secure cookies in production', () => {
        const originalNodeEnv = process.env.NODE_ENV;
        const originalSecret = process.env.SESSION_SECRET;

        try {
            process.env.NODE_ENV = 'production';
            process.env.SESSION_SECRET = 'production-test-secret';

            jest.isolateModules(() => {
                jest.doMock('express-session', () => {
                    const mockSession = jest.fn(options => {
                        mockSessionOptions = options;
                        return jest.fn();
                    });

                    return mockSession;
                });

                jest.doMock('connect-pg-simple', () => {
                    return () => class MockStore {
                        constructor() {}
                    };
                });

                jest.doMock('../src/config/db', () => ({
                    query: jest.fn()
                }));

                require('../src/middleware/session');

                expect(mockSessionOptions.cookie.secure).toBe(true);
                expect(mockSessionOptions.cookie.httpOnly).toBe(true);
                expect(mockSessionOptions.cookie.sameSite).toBe('lax');
            });
        } finally {
            if (originalNodeEnv === undefined) {
                delete process.env.NODE_ENV;
            } else {
                process.env.NODE_ENV = originalNodeEnv;
            }

            if (originalSecret === undefined) {
                delete process.env.SESSION_SECRET;
            } else {
                process.env.SESSION_SECRET = originalSecret;
            }
        }
    });

    test('should allow non-secure cookies in development', () => {
        const originalNodeEnv = process.env.NODE_ENV;
        const originalSecret = process.env.SESSION_SECRET;

        try {
            process.env.NODE_ENV = 'development';
            process.env.SESSION_SECRET = 'development-test-secret';

            jest.isolateModules(() => {
                jest.doMock('express-session', () => {
                    const mockSession = jest.fn(options => {
                        mockSessionOptions = options;
                        return jest.fn();
                    });

                    return mockSession;
                });

                jest.doMock('connect-pg-simple', () => {
                    return () => class MockStore {
                        constructor() {}
                    };
                });

                jest.doMock('../src/config/db', () => ({
                    query: jest.fn()
                }));

                require('../src/middleware/session');

                expect(mockSessionOptions.cookie.secure).toBe(false);
                expect(mockSessionOptions.cookie.httpOnly).toBe(true);
                expect(mockSessionOptions.cookie.sameSite).toBe('lax');
            });
        } finally {
            if (originalNodeEnv === undefined) {
                delete process.env.NODE_ENV;
            } else {
                process.env.NODE_ENV = originalNodeEnv;
            }

            if (originalSecret === undefined) {
                delete process.env.SESSION_SECRET;
            } else {
                process.env.SESSION_SECRET = originalSecret;
            }
        }
    });
});

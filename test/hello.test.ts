import request from 'supertest';
import { app } from '../src/index';
// const app = startServer();

describe('API Tests', () => {
    it('should respond with a 200 status', async () => {
        const response = await request(app).get('/'); // Adjust the endpoint as necessary
        expect(response.status).toBe(200);
    });
});
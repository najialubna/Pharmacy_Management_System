
jest.mock("../config/db", () => ({
    query: jest.fn()
}));

process.env.JWT_SECRET = "test-secret-key-for-jest";

const request = require("supertest");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const app = require("../server");
const db = require("../config/db");

describe("Auth API Tests", () => {

    beforeEach(() => {
        db.query.mockReset();
    });

    test("should login successfully with valid credentials", async () => {
        const hashedPassword = await bcrypt.hash("123456", 10);

        db.query.mockImplementation((sql, params, callback) => {
            callback(null, [{
                id: 1,
                username: "admin",
                password: hashedPassword,
                role: "admin"
            }]);
        });

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                username: "admin",
                password: "123456"
            });

        expect(response.status).toBe(200);
        expect(response.body.message).toBe("Login Successful");
        expect(response.body.user.username).toBe("admin");
        expect(response.body.user.role).toBe("admin");

        const decoded = jwt.verify(
            response.body.token,
            process.env.JWT_SECRET
        );

        expect(decoded.id).toBe(1);
    });

    test("should reject invalid username", async () => {
        db.query.mockImplementation((sql, params, callback) => {
            callback(null, []);
        });

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                username: "unknown",
                password: "123456"
            });

        expect(response.status).toBe(401);
        expect(response.body.message)
            .toBe("Invalid username or password");
    });

    test("should reject incorrect password", async () => {
        const hashedPassword = await bcrypt.hash("correct123", 10);

        db.query.mockImplementation((sql, params, callback) => {
            callback(null, [{
                id: 1,
                username: "admin",
                password: hashedPassword,
                role: "admin"
            }]);
        });

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                username: "admin",
                password: "wrong123"
            });

        expect(response.status).toBe(401);
        expect(response.body.message)
            .toBe("Invalid username or password");
    });

    test("should reject invalid login information", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                username: "a",
                password: "123"
            });

        expect(response.status).toBe(400);
        expect(db.query).not.toHaveBeenCalled();
    });

    test("should handle database error", async () => {
        db.query.mockImplementation((sql, params, callback) => {
            callback(new Error("Database error"), null);
        });

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                username: "admin",
                password: "123456"
            });

        expect(response.status).toBe(500);
        expect(response.body.message).toBe("Server error");
    });

});

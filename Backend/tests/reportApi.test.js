
jest.mock("../config/db", () => ({
    query: jest.fn()
}));

process.env.JWT_SECRET = "test-secret-key-for-jest";

const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../server");
const db = require("../config/db");

function createToken(role = "admin") {
    return jwt.sign(
        { id: 1, role },
        process.env.JWT_SECRET,
        { algorithm: "HS256" }
    );
}

describe("Report API Tests", () => {

    beforeEach(() => {
        db.query.mockReset();
    });

    test("should reject request without token", async () => {
        const response = await request(app)
            .get("/api/reports/daily");

        expect(response.status).toBe(401);
    });

    test("should reject cashier access", async () => {
        const token = createToken("cashier");

        const response = await request(app)
            .get("/api/reports/monthly")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(403);
    });

    test("should generate daily report", async () => {
        const token = createToken();

        db.query.mockImplementation((sql, params, callback) => {
            callback(null, [{
                period: "2026-12-11",
                total_transactions: 4,
                total_items_sold: 13,
                total_sales: "86.00",
                total_profit: "20.00"
            }]);
        });

        const response = await request(app)
            .get("/api/reports/daily")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0].total_transactions).toBe(4);
    });

    test("should generate monthly report", async () => {
        const token = createToken();

        db.query.mockImplementation((sql, params, callback) => {
            callback(null, [{
                period: "2026-12",
                total_transactions: 4,
                total_sales: "86.00"
            }]);
        });

        const response = await request(app)
            .get("/api/reports/monthly")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body[0].period).toBe("2026-12");
    });

    test("should generate yearly report", async () => {
        const token = createToken();

        db.query.mockImplementation((sql, params, callback) => {
            callback(null, [{
                period: 2026,
                total_transactions: 10
            }]);
        });

        const response = await request(app)
            .get("/api/reports/yearly")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body[0].period).toBe(2026);
    });

    test("should generate custom date report", async () => {
        const token = createToken();

        db.query.mockImplementation((sql, params, callback) => {
            callback(null, [{
                period: "2026-12-01",
                total_sales: "50.00"
            }]);
        });

        const response = await request(app)
            .get("/api/reports/custom?startDate=2026-12-01&endDate=2026-12-11")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(db.query.mock.calls[0][1]).toEqual([
            "2026-12-01",
            "2026-12-11"
        ]);
    });

    test("should reject invalid custom date", async () => {
        const token = createToken();

        const response = await request(app)
            .get("/api/reports/custom?startDate=invalid&endDate=2026-12-11")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(400);
        expect(db.query).not.toHaveBeenCalled();
    });

    test("should reject start date later than end date", async () => {
        const token = createToken();

        const response = await request(app)
            .get("/api/reports/custom?startDate=2026-12-12&endDate=2026-12-11")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(400);
        expect(db.query).not.toHaveBeenCalled();
    });

    test("should handle database error", async () => {
        const token = createToken();

        db.query.mockImplementation((sql, params, callback) => {
            callback(new Error("Database error"), null);
        });

        const response = await request(app)
            .get("/api/reports/daily")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(500);
        expect(response.body.message).toBe("Failed to generate report");
    });

});
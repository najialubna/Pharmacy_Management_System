
jest.mock("../config/db", () => ({
    query: jest.fn(),
    getConnection: jest.fn()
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

function mockConnection(stock = 100) {
    const connection = {
        beginTransaction: jest.fn(callback => callback(null)),
        release: jest.fn(),
        rollback: jest.fn(callback => callback()),
        commit: jest.fn(callback => callback(null)),

        query: jest.fn((sql, params, callback) => {
            if (sql.includes("SELECT quantity")) {
                callback(null, [{
                    quantity: stock,
                    purchase_price: 5
                }]);
            } else {
                callback(null, { affectedRows: 1 });
            }
        })
    };

    db.getConnection.mockImplementation(callback => {
        callback(null, connection);
    });

    return connection;
}

describe("Sales API Tests", () => {

    beforeEach(() => {
        db.query.mockReset();
        db.getConnection.mockReset();
    });

    test("should reject request without token", async () => {
        const response = await request(app)
            .get("/api/sales");

        expect(response.status).toBe(401);
    });

    test("should fetch sales successfully", async () => {
        const token = createToken();

        db.query.mockImplementation((sql, callback) => {
            callback(null, [
                { id: 1, customer: "Rahim", total: 20 }
            ]);
        });

        const response = await request(app)
            .get("/api/sales")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0].customer).toBe("Rahim");
    });

    test("should reject incorrect sale total", async () => {
        const token = createToken();

        const response = await request(app)
            .post("/api/sales")
            .set("Authorization", `Bearer ${token}`)
            .send({
                medicine_id: 1,
                customer: "Rahim",
                quantity: 2,
                price: 10,
                total: 50
            });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe("Invalid total amount");
        expect(db.getConnection).not.toHaveBeenCalled();
    });

    test("should complete sale and update stock successfully", async () => {
        const token = createToken();
        const connection = mockConnection(100);

        const response = await request(app)
            .post("/api/sales")
            .set("Authorization", `Bearer ${token}`)
            .send({
                medicine_id: 1,
                customer: "Rahim",
                quantity: 2,
                price: 10,
                total: 20
            });

        expect(response.status).toBe(200);

        expect(response.body.message).toBe(
            "Sale Added & Stock Updated Successfully"
        );

        expect(connection.beginTransaction).toHaveBeenCalled();
        expect(connection.commit).toHaveBeenCalled();
        expect(connection.release).toHaveBeenCalled();
    });

    test("should reject sale when stock is insufficient", async () => {
        const token = createToken();
        const connection = mockConnection(1);

        const response = await request(app)
            .post("/api/sales")
            .set("Authorization", `Bearer ${token}`)
            .send({
                medicine_id: 1,
                customer: "Rahim",
                quantity: 5,
                price: 10,
                total: 50
            });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe("Insufficient stock");

        expect(connection.rollback).toHaveBeenCalled();
        expect(connection.release).toHaveBeenCalled();
        expect(connection.commit).not.toHaveBeenCalled();
    });

});

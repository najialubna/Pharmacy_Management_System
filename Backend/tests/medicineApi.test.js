
jest.mock("../config/db", () => ({
    query: jest.fn()
}));

process.env.JWT_SECRET = "test-secret-key-for-jest";

const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../server");
const db = require("../config/db");

function createToken(role) {
    return jwt.sign(
        { id: 1, role: role },
        process.env.JWT_SECRET,
        { algorithm: "HS256" }
    );
}

describe("Medicine API Tests", () => {

    beforeEach(() => {
        db.query.mockReset();
    });

    test("should reject request without token", async () => {
        const response = await request(app)
            .get("/api/medicines");

        expect(response.status).toBe(401);
    });

    test("should reject cashier from adding medicine", async () => {
        const token = createToken("cashier");

        const response = await request(app)
            .post("/api/medicines")
            .set("Authorization", `Bearer ${token}`)
            .send({});

        expect(response.status).toBe(403);
    });

    test("should fetch medicines successfully", async () => {
        const token = createToken("admin");

        db.query.mockImplementation((sql, callback) => {
            callback(null, [
                { id: 1, name: "Napa", quantity: 100 }
            ]);
        });

        const response = await request(app)
            .get("/api/medicines")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0].name).toBe("Napa");
    });

    test("should add medicine successfully", async () => {
        const token = createToken("admin");

        db.query.mockImplementation((sql, params, callback) => {
            callback(null, { insertId: 101 });
        });

        const response = await request(app)
            .post("/api/medicines")
            .set("Authorization", `Bearer ${token}`)
            .send({
                name: "Napa",
                category: "Tablet",
                company: "Beximco",
                purchase_price: 5,
                price: 8,
                quantity: 100,
                expiry_date: "2027-12-31",
                image: ""
            });

        expect(response.status).toBe(201);
        expect(response.body.id).toBe(101);
    });

});

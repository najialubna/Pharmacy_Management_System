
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

describe("Notification API Tests", () => {

    beforeEach(() => {
        db.query.mockReset();
    });

    test("should reject request without token", async () => {
        const response = await request(app)
            .get("/api/notifications");

        expect(response.status).toBe(401);
    });

    test("should fetch active notifications successfully", async () => {
        const token = createToken();

        db.query.mockImplementation((sql, callback) => {
            callback(null, [
                {
                    id: 1,
                    medicine_id: 1,
                    alert_type: "LOW_STOCK",
                    message: "Napa has only 5 units remaining.",
                    medicine_name: "Napa",
                    current_quantity: 5
                }
            ]);
        });

        const response = await request(app)
            .get("/api/notifications")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0].alert_type).toBe("LOW_STOCK");
    });

    test("should mark notification as read", async () => {
        const token = createToken();

        db.query.mockImplementation((sql, params, callback) => {
            callback(null, { affectedRows: 1 });
        });

        const response = await request(app)
            .patch("/api/notifications/1/read")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body.message).toBe(
            "Notification marked as read"
        );
    });

    test("should reject invalid notification ID", async () => {
        const token = createToken();

        const response = await request(app)
            .patch("/api/notifications/0/read")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(400);
        expect(db.query).not.toHaveBeenCalled();
    });

    test("should return 404 when notification does not exist", async () => {
        const token = createToken();

        db.query.mockImplementation((sql, params, callback) => {
            callback(null, { affectedRows: 0 });
        });

        const response = await request(app)
            .patch("/api/notifications/999/read")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(404);
        expect(response.body.message).toBe("Notification not found");
    });

});

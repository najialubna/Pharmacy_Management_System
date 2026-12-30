
jest.mock("../config/db", () => ({
    query: jest.fn()
}));

process.env.JWT_SECRET = "test-secret-key-for-jest";

const request = require("supertest");
const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");
const app = require("../server");

function createToken(role = "admin") {
    return jwt.sign(
        { id: 1, role },
        process.env.JWT_SECRET,
        { algorithm: "HS256" }
    );
}

describe("Upload API Tests", () => {

    const testImagePath = path.join(__dirname, "test-image.png");

    beforeAll(() => {
        // A small PNG file for upload testing
        const pngBuffer = Buffer.from(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p5sAAAAASUVORK5CYII=",
            "base64"
        );

        fs.writeFileSync(testImagePath, pngBuffer);
    });

    afterAll(() => {
        if (fs.existsSync(testImagePath)) {
            fs.unlinkSync(testImagePath);
        }
    });

    test("should reject upload without token", async () => {
        const response = await request(app)
            .post("/api/upload");

        expect(response.status).toBe(401);
    });

    test("should reject cashier upload", async () => {
        const token = createToken("cashier");

        const response = await request(app)
            .post("/api/upload")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(403);
    });

    test("should upload valid image successfully", async () => {
        const token = createToken("admin");

        const response = await request(app)
            .post("/api/upload")
            .set("Authorization", `Bearer ${token}`)
            .attach("image", testImagePath);

        expect(response.status).toBe(200);
        expect(response.body.message)
            .toBe("Image uploaded successfully");

        expect(response.body.image).toMatch(/\.png$/);

        const uploadedPath = path.join(
            __dirname,
            "../uploads",
            response.body.image
        );

        expect(fs.existsSync(uploadedPath)).toBe(true);

        // Remove uploaded test image
        if (fs.existsSync(uploadedPath)) {
            fs.unlinkSync(uploadedPath);
        }
    });

    test("should reject unsupported file type", async () => {
        const token = createToken("admin");

        const response = await request(app)
            .post("/api/upload")
            .set("Authorization", `Bearer ${token}`)
            .attach("image", Buffer.from("test file"), {
                filename: "test.txt",
                contentType: "text/plain"
            });

        expect(response.status).toBe(400);
        expect(response.body.message)
            .toContain("Only JPG, PNG, WEBP and GIF");
    });

    test("should reject image larger than 2MB", async () => {
        const token = createToken("admin");

        const largeImage = Buffer.alloc(2 * 1024 * 1024 + 1);

        const response = await request(app)
            .post("/api/upload")
            .set("Authorization", `Bearer ${token}`)
            .attach("image", largeImage, {
                filename: "large.png",
                contentType: "image/png"
            });

        expect(response.status).toBe(400);
    });

    test("should reject request without image", async () => {
        const token = createToken("admin");

        const response = await request(app)
            .post("/api/upload")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(400);
        expect(response.body.message).toBe("No image uploaded");
    });

});

const {
    reportDateSchema
} = require("../validation/reportValidation");
const {
    loginSchema
} = require("../validation/authValidation");

const {
    medicineSchema,
    medicineIdSchema
} = require("../validation/medicineValidation");

const {
    notificationIdSchema
} = require("../validation/notificationValidation");

const {
    salesSchema
} = require("../validation/salesValidation");

describe("Authentication Validation Tests", () => {
    test("should accept valid login information", () => {
        const result = loginSchema.validate({
            username: "admin",
            password: "1234"
        });

        expect(result.error).toBeUndefined();
    });

    test("should reject empty username", () => {
        const result = loginSchema.validate({
            username: "",
            password: "1234"
        });

        expect(result.error).toBeDefined();
    });
});

describe("Medicine Validation Tests", () => {
    const validMedicine = {
        name: "Napa",
        category: "Tablet",
        company: "Beximco",
        purchase_price: 5,
        price: 8,
        quantity: 100,
        expiry_date: "2027-12-31",
        image: ""
    };

    test("should accept valid medicine information", () => {
        const result = medicineSchema.validate(validMedicine);

        expect(result.error).toBeUndefined();
    });

    test("should reject negative medicine quantity", () => {
        const result = medicineSchema.validate({
            ...validMedicine,
            quantity: -5
        });

        expect(result.error).toBeDefined();
    });

    test("should reject invalid medicine ID", () => {
        const result = medicineIdSchema.validate({
            id: -1
        });

        expect(result.error).toBeDefined();
    });
});

describe("Notification Validation Tests", () => {
    test("should accept a valid notification ID", () => {
        const result = notificationIdSchema.validate({
            id: 1
        });

        expect(result.error).toBeUndefined();
    });

    test("should reject an invalid notification ID", () => {
        const result = notificationIdSchema.validate({
            id: 0
        });

        expect(result.error).toBeDefined();
    });
});

describe("Sales Validation Tests", () => {
    const validSale = {
        medicine_id: 1,
        customer: "Rahim",
        quantity: 2,
        price: 10,
        total: 20
    };

    test("should accept valid sales information", () => {
        const result = salesSchema.validate(validSale);

        expect(result.error).toBeUndefined();
    });

    test("should reject negative sales quantity", () => {
        const result = salesSchema.validate({
            ...validSale,
            quantity: -2
        });

        expect(result.error).toBeDefined();
    });
});
describe("Report Validation Tests", () => {
    test("should accept valid date range", () => {
        const result = reportDateSchema.validate({
            startDate: "2026-12-01",
            endDate: "2026-12-10"
        });

        expect(result.error).toBeUndefined();
    });

    test("should reject invalid date format", () => {
        const result = reportDateSchema.validate({
            startDate: "01-12-2026",
            endDate: "2026-12-10"
        });

        expect(result.error).toBeDefined();
    });

    test("should reject start date after end date", () => {
        const result = reportDateSchema.validate({
            startDate: "2026-12-20",
            endDate: "2026-12-10"
        });

        expect(result.error).toBeDefined();
    });
});
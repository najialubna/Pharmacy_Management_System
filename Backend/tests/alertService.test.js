
jest.mock("../config/db", () => ({
    query: jest.fn()
}));

jest.mock("nodemailer", () => ({
    createTransport: jest.fn(() => ({
        sendMail: jest.fn().mockResolvedValue({})
    }))
}));

process.env.LOW_STOCK_THRESHOLD = "10";
process.env.EXPIRY_ALERT_DAYS = "30";

const db = require("../config/db");
const { checkMedicineAlerts } = require("../services/alertService");

describe("Medicine Alert Engine Tests", () => {

    beforeEach(() => {
        db.query.mockReset();
    });

    test("should create LOW_STOCK alert", async () => {

        db.query
            .mockImplementationOnce((sql, params, callback) => {
                callback(null, [{
                    id: 1,
                    name: "Napa",
                    quantity: 5,
                    expiry_date: "2027-12-31"
                }]);
            })
            .mockImplementationOnce((sql, params, callback) => {
                callback(null, []);
            })
            .mockImplementation((sql, params, callback) => {
                callback(null, { insertId: 1 });
            });

        const result = await checkMedicineAlerts();

        expect(result.totalMedicines).toBe(1);
        expect(result.totalActiveAlerts).toBe(1);

        expect(db.query).toHaveBeenCalledWith(
            expect.stringContaining("INSERT INTO notifications"),
            [1, "LOW_STOCK", expect.any(String)],
            expect.any(Function)
        );
    });

    test("should create EXPIRY_SOON alert", async () => {

        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + 10);

        const expiryDate = [
            futureDate.getFullYear(),
            String(futureDate.getMonth() + 1).padStart(2, "0"),
            String(futureDate.getDate()).padStart(2, "0")
        ].join("-");

        db.query
            .mockImplementationOnce((sql, params, callback) => {
                callback(null, [{
                    id: 2,
                    name: "Ace",
                    quantity: 100,
                    expiry_date: expiryDate
                }]);
            })
            .mockImplementationOnce((sql, params, callback) => {
                callback(null, []);
            })
            .mockImplementation((sql, params, callback) => {
                callback(null, { insertId: 2 });
            });

        const result = await checkMedicineAlerts();

        expect(result.totalActiveAlerts).toBe(1);

        expect(db.query).toHaveBeenCalledWith(
            expect.stringContaining("INSERT INTO notifications"),
            [2, "EXPIRY_SOON", expect.any(String)],
            expect.any(Function)
        );
    });

    test("should create EXPIRED alert", async () => {

        db.query
            .mockImplementationOnce((sql, params, callback) => {
                callback(null, [{
                    id: 3,
                    name: "Old Medicine",
                    quantity: 100,
                    expiry_date: "2020-01-01"
                }]);
            })
            .mockImplementationOnce((sql, params, callback) => {
                callback(null, []);
            })
            .mockImplementation((sql, params, callback) => {
                callback(null, { insertId: 3 });
            });

        const result = await checkMedicineAlerts();

        expect(result.totalActiveAlerts).toBe(1);

        expect(db.query).toHaveBeenCalledWith(
            expect.stringContaining("INSERT INTO notifications"),
            [3, "EXPIRED", expect.any(String)],
            expect.any(Function)
        );
    });

    test("should resolve alert when medicine stock becomes normal", async () => {

        db.query
            .mockImplementationOnce((sql, params, callback) => {
                callback(null, [{
                    id: 4,
                    name: "Napa",
                    quantity: 100,
                    expiry_date: "2027-12-31"
                }]);
            })
            .mockImplementationOnce((sql, params, callback) => {
                callback(null, [{
                    id: 10,
                    medicine_id: 4,
                    alert_type: "LOW_STOCK",
                    message: "Napa has only 5 units remaining."
                }]);
            })
            .mockImplementation((sql, params, callback) => {
                callback(null, { affectedRows: 1 });
            });

        await checkMedicineAlerts();

        expect(db.query).toHaveBeenCalledWith(
            expect.stringContaining("UPDATE notifications"),
            [10],
            expect.any(Function)
        );
    });

});

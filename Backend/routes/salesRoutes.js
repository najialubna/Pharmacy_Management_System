const express = require("express");
const router = express.Router();
const db = require("../config/db");

const { verifyToken, allowRoles } = require("../middleware/authMiddleware");
const { validateBody } = require("../middleware/validation");
const { salesSchema } = require("../validation/salesValidation");

// Add New Sale
router.post(
    "/",
    verifyToken,
    allowRoles("admin", "pharmacist", "cashier"),
    validateBody(salesSchema),
    (req, res) => {

        const {
            medicine_id,
            customer,
            quantity,
            price,
            total
        } = req.body;

        // Check total calculation
        if (Math.abs(Number(total) - Number(quantity) * Number(price)) > 0.01) {
            return res.status(400).json({
                message: "Invalid total amount"
            });
        }

        db.getConnection((connectionError, connection) => {

            if (connectionError) {
                return res.status(500).json({
                    message: "Database connection failed"
                });
            }

            connection.beginTransaction((transactionError) => {

                if (transactionError) {
                    connection.release();
                    return res.status(500).json({
                        message: "Transaction failed"
                    });
                }

                connection.query(
                    `SELECT quantity, purchase_price
                     FROM medicines
                     WHERE id = ?
                     FOR UPDATE`,
                    [medicine_id],
                    (err, medicines) => {

                        if (err || medicines.length === 0) {
                            return connection.rollback(() => {
                                connection.release();

                                res.status(err ? 500 : 404).json({
                                    message: err ? "Database error" : "Medicine not found"
                                });
                            });
                        }

                        const medicine = medicines[0];

                        if (medicine.quantity < quantity) {
                            return connection.rollback(() => {
                                connection.release();

                                res.status(400).json({
                                    message: "Insufficient stock"
                                });
                            });
                        }

                        const costPrice = Number(medicine.purchase_price || 0);

                        connection.query(
                            `INSERT INTO sales
                            (medicine_id, customer, quantity, price, total, cost_price)
                            VALUES (?, ?, ?, ?, ?, ?)`,
                            [medicine_id, customer, quantity, price, total, costPrice],
                            (saleError) => {

                                if (saleError) {
                                    return connection.rollback(() => {
                                        connection.release();

                                        res.status(500).json({
                                            message: "Failed to Add Sale"
                                        });
                                    });
                                }

                                connection.query(
                                    `UPDATE medicines
                                     SET quantity = quantity - ?
                                     WHERE id = ?`,
                                    [quantity, medicine_id],
                                    (updateError) => {

                                        if (updateError) {
                                            return connection.rollback(() => {
                                                connection.release();

                                                res.status(500).json({
                                                    message: "Stock Update Failed"
                                                });
                                            });
                                        }

                                        connection.commit((commitError) => {

                                            if (commitError) {
                                                return connection.rollback(() => {
                                                    connection.release();

                                                    res.status(500).json({
                                                        message: "Sale Failed"
                                                    });
                                                });
                                            }

                                            connection.release();

                                            res.json({
                                                message: "Sale Added & Stock Updated Successfully"
                                            });
                                        });
                                    }
                                );
                            }
                        );
                    }
                );
            });
        });
    }
);

// View All Sales
router.get(
    "/",
    verifyToken,
    allowRoles("admin", "pharmacist", "cashier"),
    (req, res) => {

        db.query(
            "SELECT * FROM sales ORDER BY sale_date DESC",
            (err, result) => {

                if (err) {
                    return res.status(500).json({
                        message: "Failed to Fetch Sales"
                    });
                }

                res.json(result);
            }
        );
    }
);

module.exports = router;



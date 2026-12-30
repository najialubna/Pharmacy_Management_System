const express = require("express");
const router = express.Router();
const db = require("../config/db");

const { verifyToken, allowRoles } = require("../middleware/authMiddleware");
const { validateBody, validateParams } = require("../middleware/validation");
const { medicineSchema, medicineIdSchema } = require("../validation/medicineValidation");


router.post(
    "/",
    verifyToken,
    allowRoles("admin", "pharmacist"),
    validateBody(medicineSchema),
    (req, res) => {

        const {
            name, category, company, purchase_price,
            price, quantity, expiry_date, image
        } = req.body;

        const sql = `
            INSERT INTO medicines
            (name, category, company, purchase_price, price,
             quantity, expiry_date, image)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;

        db.query(sql, [
            name, category, company, purchase_price,
            price, quantity, expiry_date, image || null
        ], (err, result) => {

            if (err) {
                console.log("Database Error:", err);
                return res.status(500).json({
                    message: "Failed to Add Medicine"
                });
            }

            res.status(201).json({
                message: "Medicine Added Successfully",
                id: result.insertId
            });
        });
    }
);


router.get(
    "/",
    verifyToken,
    allowRoles("admin", "pharmacist", "cashier"),
    (req, res) => {

        db.query("SELECT * FROM medicines", (err, result) => {

            if (err) {
                console.log("Fetch Error:", err);
                return res.status(500).json({
                    message: "Failed to Fetch Medicines"
                });
            }

            res.json(result);
        });
    }
);


router.put(
    "/:id",
    verifyToken,
    allowRoles("admin", "pharmacist"),
    validateParams(medicineIdSchema),
    validateBody(medicineSchema),
    (req, res) => {

        const id = Number(req.params.id);

        const {
            name, category, company, purchase_price,
            price, quantity, expiry_date, image
        } = req.body;

        const sql = `
            UPDATE medicines
            SET name = ?,
                category = ?,
                company = ?,
                purchase_price = ?,
                price = ?,
                quantity = ?,
                expiry_date = ?,
                image = ?
            WHERE id = ?
        `;

        db.query(sql, [
            name, category, company, purchase_price,
            price, quantity, expiry_date, image || null, id
        ], (err, result) => {

            if (err) {
                console.log("Update Error:", err);
                return res.status(500).json({
                    message: "Update Failed"
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Medicine Not Found"
                });
            }

            res.json({
                message: "Medicine Updated Successfully"
            });
        });
    }
);


router.delete(
    "/:id",
    verifyToken,
    allowRoles("admin"),
    validateParams(medicineIdSchema),
    (req, res) => {

        const id = Number(req.params.id);

        db.query(
            "DELETE FROM medicines WHERE id = ?",
            [id],
            (err, result) => {

                if (err) {
                    console.log("Delete Error:", err);
                    return res.status(500).json({
                        message: "Delete Failed"
                    });
                }

                if (result.affectedRows === 0) {
                    return res.status(404).json({
                        message: "Medicine Not Found"
                    });
                }

                res.json({
                    message: "Medicine Deleted Successfully"
                });
            }
        );
    }
);

module.exports = router;

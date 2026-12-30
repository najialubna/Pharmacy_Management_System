const express = require("express");
const router = express.Router();

const db = require("../config/db");
const { verifyToken, allowRoles } = require("../middleware/authMiddleware");
const { validateParams } = require("../middleware/validation");
const { notificationIdSchema } = require("../validation/notificationValidation");


router.get(
    "/",
    verifyToken,
    allowRoles("admin", "pharmacist", "cashier"),
    (req, res) => {
        const sql = `
            SELECT
                notifications.*,
                medicines.name AS medicine_name,
                medicines.quantity AS current_quantity,
                medicines.expiry_date
            FROM notifications
            LEFT JOIN medicines
            ON notifications.medicine_id = medicines.id
            WHERE notifications.status = 'active'
            ORDER BY notifications.created_at DESC
        `;

        db.query(sql, (err, results) => {
            if (err) {
                console.log("Notification Fetch Error:", err);
                return res.status(500).json({
                    message: "Failed to fetch notifications"
                });
            }

            res.json(results);
        });
    }
);


router.patch(
    "/:id/read",
    verifyToken,
    allowRoles("admin", "pharmacist", "cashier"),
    validateParams(notificationIdSchema),
    (req, res) => {
        const sql = `
            UPDATE notifications
            SET is_read = 1
            WHERE id = ? AND status = 'active'
        `;

        db.query(sql, [Number(req.params.id)], (err, result) => {
            if (err) {
                console.log("Notification Update Error:", err);
                return res.status(500).json({
                    message: "Failed to update notification"
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Notification not found"
                });
            }

            res.json({
                message: "Notification marked as read"
            });
        });
    }
);

module.exports = router;


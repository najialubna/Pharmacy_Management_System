const express = require("express");
const router = express.Router();
const db = require("../config/db");

const { verifyToken, allowRoles } = require("../middleware/authMiddleware");
const { validateQuery } = require("../middleware/validation");
const { reportDateSchema } = require("../validation/reportValidation");

function getReport(sql, params, res) {
    db.query(sql, params, (err, results) => {
        if (err) {
            console.log("Report Database Error:", err);
            return res.status(500).json({
                message: "Failed to generate report"
            });
        }

        res.json(results);
    });
}


router.get("/daily", verifyToken, allowRoles("admin", "pharmacist"), (req, res) => {

    const sql = `
        SELECT
            DATE(sale_date) AS period,
            COUNT(*) AS total_transactions,
            SUM(quantity) AS total_items_sold,
            SUM(total) AS total_sales,
            SUM(
                CASE
                    WHEN cost_price > 0
                    THEN (price - cost_price) * quantity
                    ELSE NULL
                END
            ) AS total_profit
        FROM sales
        WHERE sale_date >= CURDATE()
          AND sale_date < CURDATE() + INTERVAL 1 DAY
        GROUP BY DATE(sale_date)
        ORDER BY DATE(sale_date)
    `;

    getReport(sql, [], res);
});


router.get("/monthly", verifyToken, allowRoles("admin", "pharmacist"), (req, res) => {

    const sql = `
        SELECT
            DATE_FORMAT(sale_date, '%Y-%m') AS period,
            COUNT(*) AS total_transactions,
            SUM(quantity) AS total_items_sold,
            SUM(total) AS total_sales,
            SUM(
                CASE
                    WHEN cost_price > 0
                    THEN (price - cost_price) * quantity
                    ELSE NULL
                END
            ) AS total_profit
        FROM sales
        GROUP BY DATE_FORMAT(sale_date, '%Y-%m')
        ORDER BY DATE_FORMAT(sale_date, '%Y-%m') DESC
    `;

    getReport(sql, [], res);
});


router.get("/yearly", verifyToken, allowRoles("admin", "pharmacist"), (req, res) => {

    const sql = `
        SELECT
            YEAR(sale_date) AS period,
            COUNT(*) AS total_transactions,
            SUM(quantity) AS total_items_sold,
            SUM(total) AS total_sales,
            SUM(
                CASE
                    WHEN cost_price > 0
                    THEN (price - cost_price) * quantity
                    ELSE NULL
                END
            ) AS total_profit
        FROM sales
        GROUP BY YEAR(sale_date)
        ORDER BY YEAR(sale_date) DESC
    `;

    getReport(sql, [], res);
});


router.get(
    "/custom",
    verifyToken,
    allowRoles("admin", "pharmacist"),
    validateQuery(reportDateSchema),
    (req, res) => {

        const { startDate, endDate } = req.validatedQuery;

        const sql = `
            SELECT
                DATE(sale_date) AS period,
                COUNT(*) AS total_transactions,
                SUM(quantity) AS total_items_sold,
                SUM(total) AS total_sales,
                SUM(
                    CASE
                        WHEN cost_price > 0
                        THEN (price - cost_price) * quantity
                        ELSE NULL
                    END
                ) AS total_profit
            FROM sales
            WHERE sale_date >= ?
              AND sale_date < DATE_ADD(?, INTERVAL 1 DAY)
            GROUP BY DATE(sale_date)
            ORDER BY DATE(sale_date) ASC
        `;

        getReport(sql, [startDate, endDate], res);
    }
);

module.exports = router;


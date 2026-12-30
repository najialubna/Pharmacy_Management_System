const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const db = require("../config/db");

const { validateBody } = require("../middleware/validation");
const { loginSchema } = require("../validation/authValidation");


const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,

    message: {
        message: "Too many login attempts. Try again later."
    }
});


router.post(
    "/login",
    loginLimiter,
    validateBody(loginSchema),
    (req, res) => {
        const { username, password } = req.body;

        db.query(
            "SELECT * FROM users WHERE username = ?",
            [username],
            async (err, results) => {
                if (err) {
                    console.log("Login Database Error:", err);
                    return res.status(500).json({
                        message: "Server error"
                    });
                }

                if (results.length === 0) {
                    return res.status(401).json({
                        message: "Invalid username or password"
                    });
                }

                const user = results[0];

                try {
                    const isMatch = await bcrypt.compare(
                        password,
                        user.password
                    );

                    if (!isMatch) {
                        return res.status(401).json({
                            message: "Invalid username or password"
                        });
                    }

                    if (!process.env.JWT_SECRET) {
                        return res.status(500).json({
                            message: "JWT configuration error"
                        });
                    }

                    const token = jwt.sign(
                        {
                            id: user.id,
                            username: user.username,
                            role: user.role
                        },
                        process.env.JWT_SECRET,
                        { expiresIn: "1h" }
                    );

                    return res.json({
                        message: "Login Successful",
                        token,
                        user: {
                            id: user.id,
                            username: user.username,
                            role: user.role
                        }
                    });

                } catch (error) {
                    console.log("Login Error:", error);
                    return res.status(500).json({
                        message: "Login failed"
                    });
                }
            }
        );
    }
);

module.exports = router;


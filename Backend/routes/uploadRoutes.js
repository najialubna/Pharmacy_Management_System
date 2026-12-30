
const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const { verifyToken, allowRoles } = require("../middleware/authMiddleware");

const uploadDir = path.join(__dirname, "..", "uploads");

if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },

    filename: function (req, file, cb) {
        const extension = path.extname(file.originalname).toLowerCase();
        const filename = Date.now() + "-" + Math.round(Math.random() * 1E9) + extension;
        cb(null, filename);
    }
});

const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 2 * 1024 * 1024
    },
    fileFilter: function (req, file, cb) {
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Only JPG, PNG, WEBP and GIF images are allowed."));
        }
    }
});

router.post(
    "/",
    verifyToken,
    allowRoles("admin", "pharmacist"),
    (req, res, next) => {
        upload.single("image")(req, res, function (err) {
            if (err) {
                return res.status(400).json({
                    message: err.message || "Image upload failed"
                });
            }

            next();
        });
    },
    (req, res) => {

        if (!req.file) {
            return res.status(400).json({
                message: "No image uploaded"
            });
        }

        res.json({
            message: "Image uploaded successfully",
            image: req.file.filename
        });
    }
);

module.exports = router;

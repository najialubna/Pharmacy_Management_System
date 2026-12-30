
const express = require("express");
const path = require("path");
const cors = require("cors");

const app = express();

app.use(cors({
    origin: [
        "http://localhost:5000",
        "http://127.0.0.1:5000",
        "http://localhost:5500",
        "http://127.0.0.1:5500"
    ]
}));

app.use(express.json({ limit: "1mb" }));

const uploadsPath = path.join(__dirname, "uploads");
app.use("/uploads", express.static(uploadsPath));

const { startAlertScheduler } = require("./jobs/alertScheduler");

const medicineRoutes = require("./routes/medicineRoutes");
const salesRoutes = require("./routes/salesRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const authRoutes = require("./routes/authRoutes");
const reportRoutes = require("./routes/reportRoutes");
const uploadRoutes = require("./routes/uploadRoutes");

app.use("/api/medicines", medicineRoutes);
app.use("/api/sales", salesRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/upload", uploadRoutes);

const frontendPath = path.join(__dirname, "..");

app.use(express.static(frontendPath));

app.get("/login.html", (req, res) => {
    res.sendFile(path.join(frontendPath, "login.html"));
});

app.get("/", (req, res) => {
    res.sendFile(path.join(frontendPath, "login.html"));
});

app.use("/api", (req, res) => {
    res.status(404).json({
        message: "API endpoint not found"
    });
});

app.use((err, req, res, next) => {
    console.error("Server Error:", err.message);

    res.status(err.status || 500).json({
        message: "Something went wrong on the server"
    });
});


if (require.main === module) {
    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
        console.log(`Server Running on Port ${PORT}`);
        startAlertScheduler();
    });
}

module.exports = app;


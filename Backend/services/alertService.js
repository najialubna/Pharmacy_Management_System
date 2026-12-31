
const db = require("../config/db");
const nodemailer = require("nodemailer");

const LOW_STOCK_THRESHOLD = Number(process.env.LOW_STOCK_THRESHOLD || 10);
const EXPIRY_ALERT_DAYS = Number(process.env.EXPIRY_ALERT_DAYS || 30);

function query(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.query(sql, params, (err, result) => {
            if (err) reject(err);
            else resolve(result);
        });
    });
}

function getDateString(value) {
    if (!value) return null;

    if (value instanceof Date) {
        const year = value.getFullYear();
        const month = String(value.getMonth() + 1).padStart(2, "0");
        const day = String(value.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    return String(value).slice(0, 10);
}

function getDaysDifference(expiryDate) {
    const today = new Date();

    const todayString =
        `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    const todayDate = new Date(`${todayString}T00:00:00Z`);
    const expiry = new Date(`${expiryDate}T00:00:00Z`);

    return Math.floor(
        (expiry - todayDate) / (1000 * 60 * 60 * 24)
    );
}

async function sendAlertEmail(alert) {
    if (
        !process.env.SMTP_USER ||
        !process.env.SMTP_PASS ||
        !process.env.ALERT_EMAIL_TO
    ) {
        console.log("Email settings missing. Email skipped.");
        return;
    }

    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: Number(process.env.SMTP_PORT || 465),
        secure: Number(process.env.SMTP_PORT || 465) === 465,
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
        }
    });

    try {
        await transporter.sendMail({
            from: `"Pharmacy Management System" <${process.env.SMTP_USER}>`,
            to: process.env.ALERT_EMAIL_TO,
            subject: `Medicine Alert: ${alert.alert_type}`,
            text: `
Medicine Alert

Medicine: ${alert.medicine_name}
Alert Type: ${alert.alert_type}

Message: ${alert.message}
            `
        });

        console.log("Alert Email Sent:", alert.message);

    } catch (error) {
        console.error("Email Sending Failed:", error.message);
    }
}

async function checkMedicineAlerts() {
    try {
        const medicines = await query(
            "SELECT * FROM medicines"
        );

        const activeAlerts = await query(
            "SELECT * FROM notifications WHERE status = 'active'"
        );

        const desiredAlerts = new Map();

        for (const medicine of medicines) {

            // LOW STOCK ALERT
            if (
                medicine.quantity !== null &&
                Number(medicine.quantity) <= LOW_STOCK_THRESHOLD
            ) {
                desiredAlerts.set(
                    `${medicine.id}:LOW_STOCK`,
                    {
                        medicine_id: medicine.id,
                        medicine_name: medicine.name,
                        alert_type: "LOW_STOCK",
                        message: `${medicine.name} has only ${medicine.quantity} units remaining.`
                    }
                );
            }

            // EXPIRY ALERT
            const expiryDate = getDateString(medicine.expiry_date);

            if (expiryDate) {
                const daysLeft = getDaysDifference(expiryDate);

                if (daysLeft < 0) {
                    desiredAlerts.set(
                        `${medicine.id}:EXPIRED`,
                        {
                            medicine_id: medicine.id,
                            medicine_name: medicine.name,
                            alert_type: "EXPIRED",
                            message: `${medicine.name} has expired.`
                        }
                    );

                } else if (daysLeft <= EXPIRY_ALERT_DAYS) {
                    desiredAlerts.set(
                        `${medicine.id}:EXPIRY_SOON`,
                        {
                            medicine_id: medicine.id,
                            medicine_name: medicine.name,
                            alert_type: "EXPIRY_SOON",
                            message: `${medicine.name} will expire in ${daysLeft} days.`
                        }
                    );
                }
            }
        }

        const activeMap = new Map();

        for (const alert of activeAlerts) {
            const key = `${alert.medicine_id}:${alert.alert_type}`;
            activeMap.set(key, alert);
        }

        // CREATE NEW ALERT OR UPDATE EXISTING MESSAGE
        for (const [key, alert] of desiredAlerts) {

            const existingAlert = activeMap.get(key);

            if (!existingAlert) {

                await query(
                    `INSERT INTO notifications
                    (medicine_id, alert_type, message)
                    VALUES (?, ?, ?)`,
                    [
                        alert.medicine_id,
                        alert.alert_type,
                        alert.message
                    ]
                );

                console.log("New Alert:", alert.message);

                await sendAlertEmail(alert);

            } else {

                // Update old message without changing Read status
                if (existingAlert.message !== alert.message) {

                    await query(
                        `UPDATE notifications
                         SET message = ?
                         WHERE id = ?`,
                        [
                            alert.message,
                            existingAlert.id
                        ]
                    );

                    console.log(
                        "Alert Message Updated:",
                        alert.message
                    );
                }
            }
        }

        // RESOLVE ALERTS THAT ARE NO LONGER NEEDED
        for (const alert of activeAlerts) {

            const key = `${alert.medicine_id}:${alert.alert_type}`;

            if (!desiredAlerts.has(key)) {

                await query(
                    `UPDATE notifications
                     SET status = 'resolved',
                         resolved_at = NOW()
                     WHERE id = ?`,
                    [alert.id]
                );

                console.log("Alert Resolved:", alert.message);
            }
        }

        console.log("Medicine Alert Scan Completed!");

        return {
            totalMedicines: medicines.length,
            totalActiveAlerts: desiredAlerts.size
        };

    } catch (error) {
        console.error("Alert Service Error:", error);
        throw error;
    }
}

module.exports = { checkMedicineAlerts };


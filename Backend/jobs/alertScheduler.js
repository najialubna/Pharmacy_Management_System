const cron = require("node-cron");
const { checkMedicineAlerts } = require("../services/alertService");

function startAlertScheduler() {
    
    checkMedicineAlerts();

    
    cron.schedule("0 8 * * *", async () => {
        console.log("Running Daily Medicine Alert Scan...");

        try {
            await checkMedicineAlerts();
        } catch (error) {
            console.error("Scheduled Alert Scan Failed:", error);
        }
    }, {
        timezone: "Asia/Dhaka"
    });

    console.log("Medicine Alert Scheduler Started!");
}

module.exports = { startAlertScheduler };
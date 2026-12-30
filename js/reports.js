
let currentReport = [];
let salesChart = null;

async function loadReport() {
    const reportType = document.getElementById("reportType").value;
    const token = localStorage.getItem("token");

    const message = document.getElementById("reportMessage");
    const table = document.getElementById("reportTable");

    let apiUrl = `/api/reports/${reportType}`;

    if (reportType === "custom") {
        const startDate = document.getElementById("startDate").value;
        const endDate = document.getElementById("endDate").value;

        if (!startDate || !endDate) {
            message.textContent = "Please select both dates.";
            return;
        }

        if (startDate > endDate) {
            message.textContent = "Start Date cannot be after End Date.";
            return;
        }

        apiUrl += `?startDate=${startDate}&endDate=${endDate}`;
    }

    message.textContent = "Loading report...";
    table.innerHTML = "";

    try {
        const response = await fetch(apiUrl, {
            method: "GET",
            headers: {
                "Authorization": "Bearer " + token
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to load report");
        }

        currentReport = Array.isArray(data) ? data : [];

        displaySummary(currentReport);
        displayTable(currentReport);
        displayChart(currentReport);

        message.textContent = "Report generated successfully.";

    } catch (error) {
        console.error("Report Error:", error);
        message.textContent = error.message;
        table.innerHTML =
            `<tr><td colspan="5">Unable to load report.</td></tr>`;
    }
}

function displaySummary(data) {
    const transactions = data.reduce(
        (sum, row) => sum + Number(row.total_transactions || 0), 0
    );

    const items = data.reduce(
        (sum, row) => sum + Number(row.total_items_sold || 0), 0
    );

    const sales = data.reduce(
        (sum, row) => sum + Number(row.total_sales || 0), 0
    );

    const profits = data
        .filter(row => row.total_profit !== null)
        .map(row => Number(row.total_profit));

    document.getElementById("totalTransactions").textContent = transactions;
    document.getElementById("totalItems").textContent = items;

    document.getElementById("totalSales").textContent =
        "৳" + sales.toFixed(2);

    document.getElementById("totalProfit").textContent =
        profits.length > 0
            ? "৳" + profits.reduce((sum, value) => sum + value, 0).toFixed(2)
            : "N/A";
}

function displayTable(data) {
    const table = document.getElementById("reportTable");

    if (data.length === 0) {
        table.innerHTML =
            `<tr><td colspan="5">No sales records found.</td></tr>`;
        return;
    }

    table.innerHTML = data.map(row => `
        <tr>
            <td>${row.period}</td>
            <td>${Number(row.total_transactions || 0)}</td>
            <td>${Number(row.total_items_sold || 0)}</td>
            <td>৳${Number(row.total_sales || 0).toFixed(2)}</td>
            <td>${
                row.total_profit === null
                    ? "N/A"
                    : "৳" + Number(row.total_profit).toFixed(2)
            }</td>
        </tr>
    `).join("");
}

function displayChart(data) {
    const ctx = document.getElementById("salesChart").getContext("2d");

    if (salesChart) {
        salesChart.destroy();
    }

    salesChart = new Chart(ctx, {
        type: "bar",
        data: {
            labels: data.map(row => row.period),
            datasets: [
                {
                    label: "Total Sales (BDT)",
                    data: data.map(row => Number(row.total_sales || 0))
                },
                {
                    label: "Total Profit (BDT)",
                    data: data.map(row =>
                        row.total_profit === null
                            ? null
                            : Number(row.total_profit)
                    )
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

function exportCSV() {
    if (currentReport.length === 0) {
        alert("Please generate a report first.");
        return;
    }

    const headers = [
        "Period",
        "Transactions",
        "Items Sold",
        "Total Sales",
        "Total Profit"
    ];

    const rows = currentReport.map(row => [
        row.period,
        row.total_transactions,
        row.total_items_sold,
        row.total_sales,
        row.total_profit === null ? "N/A" : row.total_profit
    ]);

    const csv = [
        headers.join(","),
        ...rows.map(row => row.join(","))
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "pharmacy_report.csv";
    link.click();

    URL.revokeObjectURL(url);
}

function exportPDF() {
    if (currentReport.length === 0) {
        alert("Please generate a report first.");
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text("Pharmacy Management System", 14, 18);

    doc.setFontSize(14);
    doc.text("Advanced Sales Report", 14, 28);

    const rows = currentReport.map(row => [
        row.period,
        row.total_transactions,
        row.total_items_sold,
        "BDT " + Number(row.total_sales || 0).toFixed(2),
        row.total_profit === null
            ? "N/A"
            : "BDT " + Number(row.total_profit).toFixed(2)
    ]);

    doc.autoTable({
        startY: 38,
        head: [[
            "Period",
            "Transactions",
            "Items Sold",
            "Total Sales",
            "Total Profit"
        ]],
        body: rows
    });

    doc.save("pharmacy_report.pdf");
}

document.addEventListener("DOMContentLoaded", loadReport);


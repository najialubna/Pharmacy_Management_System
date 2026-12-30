
window.token = localStorage.getItem("token");

async function apiFetch(url, options = {}) {
    const token = localStorage.getItem("token");

    const response = await fetch(url, {
        ...options,
        headers: {
            ...(options.headers || {}),
            "Authorization": `Bearer ${token}`
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Request Failed");
    }

    return data;
}

async function getMedicines() {
    const data = await apiFetch("/api/medicines");

    return Array.isArray(data) ? data : data.medicines || [];
}



const form = document.getElementById("medicineForm");

if (form) {
    form.addEventListener("submit", async function (e) {
        e.preventDefault();

        const medicine = {
            name: document.getElementById("name").value,
            category: document.getElementById("category").value,
            company: document.getElementById("company").value,
            price: document.getElementById("price").value,
            quantity: document.getElementById("quantity").value,
            expiry_date: document.getElementById("expiry").value
        };

        try {
            const data = await apiFetch("/api/medicines", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(medicine)
            });

            alert(data.message || "Medicine Added Successfully");
            form.reset();

        } catch (error) {
            console.log(error);
            alert(error.message);
        }
    });
}




const table = document.getElementById("medicineTable");

if (table) {
    getMedicines()
        .then(medicines => {
            table.innerHTML = "";

            medicines.forEach(medicine => {
                let imageHTML = "No Image";

                if (medicine.image) {
                    imageHTML = `
                        <img src="/uploads/${medicine.image}"
                             width="60" height="60"
                             style="object-fit:cover; border-radius:5px;">
                    `;
                }

                table.innerHTML += `
                    <tr>
                        <td>${imageHTML}</td>
                        <td>${medicine.name}</td>
                        <td>${medicine.category}</td>
                        <td>${medicine.price} Tk</td>
                        <td>${medicine.quantity}</td>
                        <td>
                            <button onclick="editMedicine(${medicine.id})">Edit</button>
                            <button onclick="deleteMedicine(${medicine.id})">Delete</button>
                        </td>
                    </tr>
                `;
            });
        })
        .catch(error => {
            console.log(error);
            alert("Failed to load medicines: " + error.message);
        });
}



function searchMedicine() {
    const input = document.getElementById("search").value.toLowerCase();
    const rows = document.querySelectorAll("#medicineTable tr");

    rows.forEach(row => {
        const medicine = row.cells[1].textContent.toLowerCase();
        row.style.display = medicine.includes(input) ? "" : "none";
    });
}




async function deleteMedicine(id) {
    if (!confirm("Are you sure you want to delete this medicine?")) return;

    try {
        const data = await apiFetch(`/api/medicines/${id}`, {
            method: "DELETE"
        });

        alert(data.message || "Medicine Deleted");
        location.reload();

    } catch (error) {
        console.log(error);
        alert(error.message);
    }
}

async function editMedicine(id) {
    try {
        const medicines = await getMedicines();

        const medicine = medicines.find(
            item => String(item.id) === String(id)
        );

        if (!medicine) {
            alert("Medicine not found.");
            return;
        }

        const name = prompt("Enter Medicine Name:", medicine.name);
        if (name === null) return;

        const category = prompt("Enter Category:", medicine.category);
        if (category === null) return;

        const company = prompt("Enter Company:", medicine.company);
        if (company === null) return;

        const purchase_price = prompt(
            "Enter Purchase Price:",
            medicine.purchase_price
        );
        if (purchase_price === null) return;

        const price = prompt("Enter Selling Price:", medicine.price);
        if (price === null) return;

        const quantity = prompt("Enter Quantity:", medicine.quantity);
        if (quantity === null) return;

        const expiryDate = String(medicine.expiry_date).slice(0, 10);

        const expiry_date = prompt(
            "Enter Expiry Date (YYYY-MM-DD):",
            expiryDate
        );
        if (expiry_date === null) return;

        if (
            !name.trim() ||
            !category.trim() ||
            !company.trim() ||
            Number(purchase_price) <= 0 ||
            Number(price) <= 0 ||
            Number(quantity) < 0 ||
            !/^\d{4}-\d{2}-\d{2}$/.test(expiry_date)
        ) {
            alert("Please provide valid medicine information.");
            return;
        }

        const data = await apiFetch(`/api/medicines/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name,
                category,
                company,
                purchase_price: Number(purchase_price),
                price: Number(price),
                quantity: Number(quantity),
                expiry_date
            })
        });

        alert(data.message || "Medicine Updated");
        location.reload();

    } catch (error) {
        console.log(error);
        alert(error.message);
    }
}

const inventoryTable = document.getElementById("inventoryTable");

if (inventoryTable) {
    getMedicines()
        .then(medicines => {
            let lowStock = 0;
            let outStock = 0;

            document.getElementById("totalMedicine").innerText = medicines.length;
            inventoryTable.innerHTML = "";

            medicines.forEach(medicine => {
                let status = "Available";

                if (Number(medicine.quantity) === 0) {
                    status = "Out of Stock";
                    outStock++;
                } else if (Number(medicine.quantity) <= 10) {
                    status = "Low Stock";
                    lowStock++;
                }

                inventoryTable.innerHTML += `
                    <tr>
                        <td>${medicine.name}</td>
                        <td>${medicine.category}</td>
                        <td>${medicine.price} Tk</td>
                        <td>${medicine.quantity}</td>
                        <td>${status}</td>
                    </tr>
                `;
            });

            document.getElementById("lowStock").innerText = lowStock;
            document.getElementById("outStock").innerText = outStock;
        })
        .catch(error => {
            console.log(error);
            alert("Inventory Load Failed: " + error.message);
        });
}


const salesForm = document.getElementById("salesForm");

if (salesForm) {
    const medicineSelect = document.getElementById("saleMedicine");
    const salePrice = document.getElementById("salePrice");
    const saleQuantity = document.getElementById("saleQuantity");

    let availableMedicines = [];

    getMedicines()
        .then(medicines => {
            availableMedicines = medicines;

            medicineSelect.innerHTML =
                '<option value="">Select Medicine</option>';

            medicines.forEach(medicine => {
                medicineSelect.innerHTML += `
                    <option value="${medicine.id}">
                        ${medicine.name} (Stock: ${medicine.quantity})
                    </option>
                `;
            });
        })
        .catch(error => {
            console.log(error);
            alert(error.message);
        });

    medicineSelect.addEventListener("change", function () {
        const medicine = availableMedicines.find(
            item => String(item.id) === medicineSelect.value
        );

        if (medicine) {
            salePrice.value = medicine.price;
            saleQuantity.max = medicine.quantity;
        } else {
            salePrice.value = "";
            saleQuantity.removeAttribute("max");
        }
    });

    apiFetch("/api/sales")
        .then(sales => {
            const salesTable = document.getElementById("salesTable");
            salesTable.innerHTML = "";

            sales.forEach(sale => {
                salesTable.innerHTML += `
                    <tr>
                        <td>${sale.id}</td>
                        <td>${sale.customer}</td>
                        <td>${sale.medicine_id}</td>
                        <td>${sale.quantity}</td>
                        <td>${sale.total} Tk</td>
                    </tr>
                `;
            });
        })
        .catch(error => {
            console.log(error);
            alert("Sales Load Failed: " + error.message);
        });

    salesForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const quantity = Number(saleQuantity.value);
        const medicine = availableMedicines.find(
            item => String(item.id) === medicineSelect.value
        );

        if (!medicine) {
            alert("Please select a medicine.");
            return;
        }

        if (quantity <= 0 || quantity > Number(medicine.quantity)) {
            alert("Invalid quantity or insufficient stock.");
            return;
        }

        const price = Number(medicine.price);

        const sale = {
            medicine_id: medicine.id,
            customer: document.getElementById("customer").value,
            quantity: quantity,
            price: price,
            total: quantity * price
        };

        try {
            const data = await apiFetch("/api/sales", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(sale)
            });

            alert(data.message || "Sale Added Successfully");
            location.reload();

        } catch (error) {
            console.log(error);
            alert(error.message);
        }
    });
}

async function loadNotifications() {
    const notificationList = document.getElementById("notificationList");
    const notificationCount = document.getElementById("notificationCount");

    if (!notificationList || !notificationCount) return;

    try {
       const notifications = await apiFetch("/api/notifications");

        notificationCount.textContent = notifications.length;

        if (notifications.length === 0) {
            notificationList.innerHTML = "<p>No active notifications.</p>";
            return;
        }

        notificationList.innerHTML = notifications.map(notification => `
            <div class="card notification-card">
                <h3>${notification.medicine_name || "Unknown Medicine"}</h3>

                <p><strong>Alert:</strong> ${notification.alert_type}</p>

                <p>${notification.message}</p>

                <p><strong>Quantity:</strong> ${notification.current_quantity ?? "N/A"}</p>

                <p><strong>Expiry Date:</strong> ${notification.expiry_date
                    ? String(notification.expiry_date).slice(0, 10)
                    : "N/A"}</p>

                <p><strong>Status:</strong> ${Number(notification.is_read) ? "Read" : "Unread"}</p>

                ${Number(notification.is_read) === 0 ? `
                    <button onclick="markNotificationRead(${notification.id})">
                        Mark as Read
                    </button>
                ` : ""}
            </div>
        `).join("");

    } catch (error) {
        console.error("Notification Error:", error);
        notificationList.innerHTML = "<p>Unable to load notifications.</p>";
    }
}

async function markNotificationRead(id) {
    try {
        const response = await apiFetch(`/api/notifications/${id}/read`, {
            method: "PATCH"
        });

      

        loadNotifications();

    } catch (error) {
        console.error("Mark Read Error:", error);
        alert("Could not update notification.");
    }
}

document.addEventListener("DOMContentLoaded", loadNotifications);
const API_URL = "http://localhost:5000/api/medicines";

const table = document.getElementById("medicineTable");

const authToken = localStorage.getItem("token");
const user = JSON.parse(localStorage.getItem("user") || "{}");

if (!authToken) {
    window.location.replace("login.html");
}

function handleUnauthorized() {
    alert("Session expired or invalid. Please login again.");
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.replace("login.html");
}

async function loadMedicines() {
    if (!table || !authToken) return;

    try {
        const response = await fetch(API_URL, {
            headers: {
                "Authorization": "Bearer " + authToken
            }
        });

        if (response.status === 401) {
            handleUnauthorized();
            return;
        }

        if (!response.ok) {
            throw new Error("Failed to load medicines");
        }

        const medicines = await response.json();
        table.innerHTML = "";

        medicines.forEach((medicine) => {
            let imageHTML = "No Image";

            if (medicine.image) {
                imageHTML = `
                    <img
                       src="http://localhost:5000/uploads/${medicine.image}"
                        width="60"
                        height="60"
                        alt="Medicine Image"
                        style="object-fit: cover; border-radius: 5px;">
                `;
            }

            let actionHTML = "";

            if (user.role === "admin") {
                actionHTML = `
                    <button onclick="editMedicine(${medicine.id})">Edit</button>
                    <button onclick="deleteMedicine(${medicine.id})">Delete</button>
                `;
            } else if (user.role === "pharmacist") {
                actionHTML = `
                    <button onclick="editMedicine(${medicine.id})">Edit</button>
                `;
            } else if (user.role === "cashier") {
                actionHTML = "View Only";
            }

            table.innerHTML += `
                <tr>
                    <td>${imageHTML}</td>
                    <td>${medicine.name}</td>
                    <td>${medicine.category}</td>
                    <td>${medicine.price} Tk</td>
                    <td>${medicine.quantity}</td>
                    <td>${actionHTML}</td>
                </tr>
            `;
        });

    } catch (error) {
        console.log(error);
        alert("Failed to Load Medicines");
    }
}

function searchMedicine() {
    const input = document
        .getElementById("search")
        .value.toLowerCase();

    const rows = document.querySelectorAll("#medicineTable tr");

    rows.forEach((row) => {
        const medicine = row.cells[1]?.textContent.toLowerCase() || "";
        row.style.display = medicine.includes(input) ? "" : "none";
    });
}

async function deleteMedicine(id) {
    if (user.role !== "admin") {
        alert("You do not have permission.");
        return;
    }

    if (!confirm("Are you sure you want to delete this medicine?")) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE",
            headers: {
                "Authorization": "Bearer " + authToken
            }
        });

        if (response.status === 401) {
            handleUnauthorized();
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Delete Failed");
            return;
        }

        alert(data.message);
        loadMedicines();

    } catch (error) {
        console.log(error);
        alert("Delete Failed");
    }
}

async function editMedicine(id) {
    if (!["admin", "pharmacist"].includes(user.role)) {
        alert("You do not have permission.");
        return;
    }

    const name = prompt("Medicine Name");
    if (name === null) return;

    const category = prompt("Category");
    if (category === null) return;

    const company = prompt("Company");
    if (company === null) return;

    const price = prompt("Price");
    if (price === null) return;

    const quantity = prompt("Quantity");
    if (quantity === null) return;

    const expiry_date = prompt("Expiry Date (YYYY-MM-DD)");
    if (expiry_date === null) return;

    try {
        const getResponse = await fetch(API_URL, {
            headers: {
                "Authorization": "Bearer " + authToken
            }
        });

        if (getResponse.status === 401) {
            handleUnauthorized();
            return;
        }

        if (!getResponse.ok) {
            throw new Error("Failed to get medicine data");
        }

        const medicines = await getResponse.json();

        const existingMedicine = medicines.find(
            medicine => medicine.id == id
        );

        if (!existingMedicine) {
            alert("Medicine not found");
            return;
        }

        const response = await fetch(`${API_URL}/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + authToken
            },
            body: JSON.stringify({
                name,
                category,
                company,
                price,
                quantity,
                expiry_date,
                image: existingMedicine.image
            })
        });

        if (response.status === 401) {
            handleUnauthorized();
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Update Failed");
            return;
        }

        alert(data.message);
        loadMedicines();

    } catch (error) {
        console.log(error);
        alert("Update Failed");
    }
}

loadMedicines();

console.log("Token being used:", authToken);
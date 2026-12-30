
const form = document.getElementById("medicineForm");

if (form) {
    form.addEventListener("submit", async function (e) {
        e.preventDefault();

        const token = localStorage.getItem("token");

        if (!token) {
            alert("Please Login First");
            window.location.href = "login.html";
            return;
        }

        try {
            const imageInput = document.getElementById("image");
            const imageFile = imageInput.files[0];

            let imageName = null;

            // Image Upload
            if (imageFile) {
                const formData = new FormData();
                formData.append("image", imageFile);

                const uploadResponse = await fetch("/api/upload", {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${token}`
                    },
                    body: formData
                });

                const uploadData = await uploadResponse.json();

                if (!uploadResponse.ok) {
                    alert(uploadData.message || "Image upload failed");
                    return;
                }

                imageName = uploadData.image;
            }

            // Medicine Data
            const medicine = {
                name: document.getElementById("name").value,
                category: document.getElementById("category").value,
                company: document.getElementById("company").value,

                purchase_price: Number(
                    document.getElementById("purchase_price").value
                ),

                price: Number(
                    document.getElementById("price").value
                ),

                quantity: Number(
                    document.getElementById("quantity").value
                ),

                expiry_date: document.getElementById("expiry").value,
                image: imageName
            };

            if (
                medicine.purchase_price <= 0 ||
                medicine.price <= 0 ||
                medicine.quantity < 0
            ) {
                alert("Please enter valid price and quantity.");
                return;
            }

            
            const response = await fetch("/api/medicines", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify(medicine)
            });

            const data = await response.json();

            if (!response.ok) {
                alert(data.message || "Failed to add medicine");
                return;
            }

            alert(data.message || "Medicine added successfully");

            form.reset();

        } catch (error) {
            console.error(error);
            alert("Failed to Connect Backend");
        }
    });
}


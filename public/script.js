// Connect to the Node.js backend
const API_URL = "/api";

// Get parking information from the database
async function getParkingSlots() {
    try {
        const response = await fetch(`${API_URL}/slots`);

        if (!response.ok) {
            throw new Error("Could not load parking slots");
        }

        return await response.json();

    } catch (error) {
        alert("Unable to connect to the parking server.");
        console.error(error);
        return [];
    }
}

// Display parking slots
function displayParkingSlots(slots) {
    const parkingGrid = document.getElementById("parkingGrid");

    parkingGrid.innerHTML = "";

    slots.forEach(slot => {
        const slotElement = document.createElement("div");

        slotElement.className = slot.occupied ?
            "parking-slot occupied" :
            "parking-slot";

        const heading = document.createElement("h3");
        heading.textContent = slot.id;

        const status = document.createElement("p");
        status.textContent = slot.occupied ?
            "🔴 Occupied" :
            "🟢 Available";

        slotElement.appendChild(heading);
        slotElement.appendChild(status);

        slotElement.addEventListener("click", () => {
            if (slot.occupied) {
                alert(
                    `Slot ${slot.id} is occupied by ${slot.vehicleNumber}`
                );
            } else {
                bookParkingSlot(slot.id);
            }
        });

        parkingGrid.appendChild(slotElement);
    });
}

// Book a parking slot
async function bookParkingSlot(slotId) {
    const ownerName = prompt("Enter vehicle owner's name:");

    if (!ownerName || !ownerName.trim()) {
        alert("Booking cancelled. Owner name is required.");
        return;
    }

    const vehicleNumber = prompt("Enter vehicle registration number:");

    if (!vehicleNumber || !vehicleNumber.trim()) {
        alert("Booking cancelled. Vehicle number is required.");
        return;
    }

    const vehicleType = prompt("Enter vehicle type (Car/Bike):");

    if (!vehicleType || !vehicleType.trim()) {
        alert("Booking cancelled. Vehicle type is required.");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/book/${slotId}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                ownerName: ownerName.trim(),
                vehicleNumber: vehicleNumber.trim(),
                vehicleType: vehicleType.trim()
            })
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.message);
            await updateDashboard();
            return;
        }

        alert(result.message);
        await updateDashboard();

    } catch (error) {
        alert("Booking failed. Please check your server.");
        console.error(error);
    }
}

// Release a parking slot
async function releaseParkingSlot(slotId) {
    const confirmation = confirm(
        `Are you sure you want to release slot ${slotId}?`
    );

    if (!confirmation) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/release/${slotId}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.message);
            await updateDashboard();
            return;
        }

        alert(result.message);
        await updateDashboard();

    } catch (error) {
        alert("Unable to release the parking slot.");
        console.error(error);
    }
}

// Display vehicle details
function displayVehicles(slots) {
    const vehicleTable = document.getElementById("vehicleTable");
    const emptyMessage = document.getElementById("emptyMessage");

    vehicleTable.innerHTML = "";

    const occupiedSlots = slots.filter(slot => slot.occupied);

    emptyMessage.style.display =
        occupiedSlots.length === 0 ? "block" : "none";

    occupiedSlots.forEach(slot => {
        const row = document.createElement("tr");

        const values = [
            slot.id,
            slot.vehicleNumber,
            slot.vehicleType,
            slot.ownerName
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");
        const releaseButton = document.createElement("button");

        releaseButton.textContent = "Release";
        releaseButton.style.background = "#dc2626";
        releaseButton.style.color = "white";
        releaseButton.style.border = "none";
        releaseButton.style.padding = "8px 12px";
        releaseButton.style.borderRadius = "6px";

        releaseButton.addEventListener("click", () => {
            releaseParkingSlot(slot.id);
        });

        actionCell.appendChild(releaseButton);
        row.appendChild(actionCell);

        vehicleTable.appendChild(row);
    });
}

// Update dashboard information
async function updateDashboard() {
    const slots = await getParkingSlots();

    if (slots.length === 0) {
        return;
    }

    const occupiedCount =
        slots.filter(slot => slot.occupied).length;

    const availableCount = slots.length - occupiedCount;

    document.getElementById("totalSlots").textContent = slots.length;

    document.getElementById("occupiedSlots").textContent =
        occupiedCount;

    document.getElementById("availableSlots").textContent =
        availableCount;

    displayParkingSlots(slots);

    function displayVehicles(slots) {
        const vehicleTable = document.getElementById("vehicleTable");
        const emptyMessage = document.getElementById("emptyMessage");
        const searchInput = document.getElementById("vehicleSearch");

        vehicleTable.innerHTML = "";

        const occupiedSlots = slots.filter(slot => slot.occupied);

        const searchText = searchInput ?
            searchInput.value.trim().toLowerCase() :
            "";

        const filteredVehicles = occupiedSlots.filter(slot =>
            slot.vehicleNumber.toLowerCase().includes(searchText) ||
            slot.ownerName.toLowerCase().includes(searchText)
        );

        emptyMessage.style.display =
            filteredVehicles.length === 0 ? "block" : "none";

        emptyMessage.textContent = occupiedSlots.length === 0 ?
            "No vehicles are currently parked." :
            "No matching vehicles found.";

        filteredVehicles.forEach(slot => {
            const row = document.createElement("tr");

            const values = [
                slot.id,
                slot.vehicleNumber,
                slot.vehicleType,
                slot.ownerName
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            const actionCell = document.createElement("td");
            const releaseButton = document.createElement("button");

            releaseButton.textContent = "Release";
            releaseButton.style.background = "#dc2626";
            releaseButton.style.color = "white";
            releaseButton.style.border = "none";
            releaseButton.style.padding = "8px 12px";
            releaseButton.style.borderRadius = "6px";

            releaseButton.addEventListener("click", () => {
                releaseParkingSlot(slot.id);
            });

            actionCell.appendChild(releaseButton);
            row.appendChild(actionCell);

            vehicleTable.appendChild(row);
        });
    }

    // Search vehicles while typing
    document.getElementById("vehicleSearch").addEventListener(
        "input",
        async() => {
            const slots = await getParkingSlots();

            if (slots.length > 0) {
                displayVehicles(slots);
            }
        }
    );
}

// Load dashboard when website opens
updateDashboard();
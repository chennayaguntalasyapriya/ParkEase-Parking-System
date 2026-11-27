const express = require("express");
const Database = require("better-sqlite3");
const path = require("path");

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());

// Serve frontend files
app.use(express.static(path.join(__dirname, "../public")));

// Connect to SQLite database
const db = new Database(
    path.join(__dirname, "../parking.db")
);

// Create parking slots table
db.exec(`
    CREATE TABLE IF NOT EXISTS parking_slots (
        id TEXT PRIMARY KEY,
        occupied INTEGER DEFAULT 0,
        vehicleNumber TEXT DEFAULT '',
        vehicleType TEXT DEFAULT '',
        ownerName TEXT DEFAULT ''
    )
`);

// Insert 12 parking slots if they don't already exist
const insertSlot = db.prepare(`
    INSERT OR IGNORE INTO parking_slots (id)
    VALUES (?)
`);

for (let i = 1; i <= 12; i++) {
    insertSlot.run(`A${i}`);
}

// Get all parking slots
app.get("/api/slots", (req, res) => {
    const slots = db.prepare(`
        SELECT * FROM parking_slots ORDER BY id
    `).all();

    res.json(slots);
});

// Book a parking slot
app.post("/api/book/:id", (req, res) => {
    const { id } = req.params;
    const { ownerName, vehicleNumber, vehicleType } = req.body;

    if (!ownerName ||
        !vehicleNumber ||
        !vehicleType ||
        !ownerName.trim() ||
        !vehicleNumber.trim() ||
        !vehicleType.trim()
    ) {
        return res.status(400).json({
            message: "Please enter all vehicle details."
        });
    }

    const slot = db.prepare(`
        SELECT * FROM parking_slots WHERE id = ?
    `).get(id);

    if (!slot) {
        return res.status(404).json({
            message: "Parking slot not found."
        });
    }

    if (slot.occupied) {
        return res.status(409).json({
            message: "This parking slot is already occupied."
        });
    }

    const result = db.prepare(`
        UPDATE parking_slots
        SET occupied = 1,
            ownerName = ?,
            vehicleNumber = ?,
            vehicleType = ?
        WHERE id = ? AND occupied = 0
    `).run(
        ownerName.trim(),
        vehicleNumber.trim().toUpperCase(),
        vehicleType.trim(),
        id
    );

    if (result.changes === 0) {
        return res.status(409).json({
            message: "This parking slot is no longer available."
        });
    }

    res.json({
        message: `Slot ${id}
        booked successfully.`
    });
});

// Release a parking slot
app.delete("/api/release/:id", (req, res) => {
    const { id } = req.params;

    const result = db.prepare(`
        UPDATE parking_slots
        SET occupied = 0,
            ownerName = '',
            vehicleNumber = '',
            vehicleType = ''
        WHERE id = ? AND occupied = 1
    `).run(id);

    if (result.changes === 0) {
        return res.status(404).json({
            message: "Occupied parking slot not found."
        });
    }

    res.json({
        message: `Slot ${id}
        released successfully.`
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Parking System running at http: //localhost:${PORT}`);
});
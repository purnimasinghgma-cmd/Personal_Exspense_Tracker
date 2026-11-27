
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./config/db");
const transactionRoutes = require("./routes/transactions");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Frontend files
app.use(express.static("public"));

// Chart.js
app.use(
    "/chartjs",
    express.static("node_modules/chart.js/dist")
);

// Test database connection
app.get("/test-db", (req, res) => {
    db.query("SELECT VERSION() AS version", (err, result) => {
        if (err) {
            return res.status(500).json({
                success: false,
                error: err.message
            });
        }

        res.json({
            success: true,
            message: "MySQL Connected Successfully!",
            version: result[0].version
        });
    });
});

// Connect transaction routes
app.use("/api/transactions", transactionRoutes);

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log("================================");
    console.log("Personal Expense Tracker");
    console.log("Server running on port " + PORT);
    console.log("Frontend: http://localhost:" + PORT);
    console.log("API: http://localhost:" + PORT + "/api/transactions");
    console.log("================================");
});

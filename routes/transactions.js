
const express = require("express");
const router = express.Router();
const db = require("../config/db");

// GET all transactions
router.get("/", (req, res) => {
    const sql = "SELECT * FROM transactions ORDER BY id DESC";

    db.query(sql, (err, result) => {
        if (err) {
            console.log("GET Error:", err.message);

            return res.status(500).json({
                success: false,
                error: err.message
            });
        }

        return res.status(200).json(result);
    });
});

// ADD transaction
router.post("/", (req, res) => {
    const { description, amount, type } = req.body || {};

    // Validate input
    if (
        typeof description !== "string" ||
        !description.trim() ||
        amount === undefined ||
        amount === null ||
        !Number.isFinite(Number(amount)) ||
        Number(amount) <= 0 ||
        !["income", "expense"].includes(type)
    ) {
        return res.status(400).json({
            success: false,
            error: "Invalid transaction details"
        });
    }

    const sql = `
        INSERT INTO transactions (description, amount, type)
        VALUES (?, ?, ?)
    `;

    db.query(
        sql,
        [description.trim(), Number(amount), type],
        (err, result) => {
            if (err) {
                console.log("POST Error:", err.message);

                return res.status(500).json({
                    success: false,
                    error: err.message
                });
            }

            return res.status(201).json({
                success: true,
                message: "Transaction added successfully",
                id: result.insertId,
                description: description.trim(),
                amount: Number(amount),
                type: type
            });
        }
    );
});

// DELETE transaction
router.delete("/:id", (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            success: false,
            error: "Invalid transaction ID"
        });
    }

    db.query(
        "DELETE FROM transactions WHERE id = ?",
        [id],
        (err, result) => {
            if (err) {
                console.log("DELETE Error:", err.message);

                return res.status(500).json({
                    success: false,
                    error: err.message
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    error: "Transaction not found"
                });
            }

            return res.status(200).json({
                success: true,
                message: "Transaction deleted successfully"
            });
        }
    );
});

module.exports = router;

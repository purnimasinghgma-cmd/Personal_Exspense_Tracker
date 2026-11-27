
const API_URL = "/api/transactions";

let incomeExpenseChart = null;

// Safely read server response
async function readResponse(response) {
    const text = await response.text();

    if (!text) {
        throw new Error("Server returned an empty response. Check server.js.");
    }

    try {
        return JSON.parse(text);
    } catch {
        throw new Error("Server returned an invalid response: " + text.slice(0, 150));
    }
}

// Load transactions when page opens
document.addEventListener("DOMContentLoaded", () => {
    loadTransactions();

    const themeToggle = document.getElementById("themeToggle");

    if (themeToggle) {
        applySavedTheme();

        themeToggle.addEventListener("click", toggleTheme);
    }
});

// Fetch transactions from MySQL
async function loadTransactions() {
    try {
        const response = await fetch(API_URL);
        const transactions = await readResponse(response);

        if (!response.ok) {
            throw new Error(transactions.error || "Unable to fetch transactions");
        }

        if (!Array.isArray(transactions)) {
            throw new Error("Invalid transaction data received");
        }

        displayTransactions(transactions);
        updateSummary(transactions);
        updateChart(transactions);

    } catch (error) {
        console.error("Loading Error:", error);

        document.getElementById("transactionList").innerHTML =
            `<tr><td colspan="5">${error.message}</td></tr>`;
    }
}

// Display transactions
function displayTransactions(transactions) {
    const transactionList = document.getElementById("transactionList");

    transactionList.innerHTML = "";

    if (transactions.length === 0) {
        transactionList.innerHTML =
            `<tr><td colspan="5">No transactions found.</td></tr>`;
        return;
    }

    transactions.forEach((transaction) => {
        const row = document.createElement("tr");

        const descriptionCell = document.createElement("td");
        descriptionCell.textContent = transaction.description;

        const amountCell = document.createElement("td");
        amountCell.textContent =
            "₹" + Number(transaction.amount).toFixed(2);

        amountCell.className =
            transaction.type === "income" ? "income-text" : "expense-text";

        const typeCell = document.createElement("td");
        typeCell.textContent = transaction.type.toUpperCase();

        const dateCell = document.createElement("td");
        const date = new Date(transaction.created_at);
        dateCell.textContent = date.toLocaleDateString("en-IN");

        const actionCell = document.createElement("td");

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";

        deleteButton.addEventListener("click", () => {
            deleteTransaction(transaction.id);
        });

        actionCell.appendChild(deleteButton);

        row.append(
            descriptionCell,
            amountCell,
            typeCell,
            dateCell,
            actionCell
        );

        transactionList.appendChild(row);
    });
}

// Calculate income, expense and balance
function updateSummary(transactions) {
    let totalIncome = 0;
    let totalExpense = 0;

    transactions.forEach((transaction) => {
        const amount = Number(transaction.amount);

        if (transaction.type === "income") {
            totalIncome += amount;
        } else {
            totalExpense += amount;
        }
    });

    const balance = totalIncome - totalExpense;

    document.getElementById("balance").textContent =
        "₹" + balance.toFixed(2);

    document.getElementById("income").textContent =
        "₹" + totalIncome.toFixed(2);

    document.getElementById("expense").textContent =
        "₹" + totalExpense.toFixed(2);
}

// Income vs Expense Chart
function updateChart(transactions) {
    if (typeof Chart === "undefined") {
        console.error("Chart.js library could not be loaded.");
        return;
    }

    let totalIncome = 0;
    let totalExpense = 0;

    transactions.forEach((transaction) => {
        const amount = Number(transaction.amount);

        if (transaction.type === "income") {
            totalIncome += amount;
        } else {
            totalExpense += amount;
        }
    });

    const canvas = document.getElementById("incomeExpenseChart");

    if (!canvas) return;

    if (incomeExpenseChart) {
        incomeExpenseChart.destroy();
    }

    incomeExpenseChart = new Chart(canvas.getContext("2d"), {
        type: "bar",

        data: {
            labels: ["Income", "Expense"],
            datasets: [{
                label: "Amount (₹)",
                data: [totalIncome, totalExpense],
                backgroundColor: ["#11998e", "#ee0979"],
                borderRadius: 8,
                barThickness: 80
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: false
                },

                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return "₹" + Number(context.raw).toFixed(2);
                        }
                    }
                }
            },

            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return "₹" + value;
                        }
                    }
                }
            }
        }
    });
}

// Add new transaction
document.getElementById("transactionForm").addEventListener(
    "submit",
    async function(event) {
        event.preventDefault();

        const description =
            document.getElementById("description").value.trim();

        const amount =
            Number(document.getElementById("amount").value);

        const type =
            document.getElementById("type").value;

        if (!description || !Number.isFinite(amount) || amount <= 0) {
            alert("Please enter valid transaction details.");
            return;
        }

        try {
            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    description,
                    amount,
                    type
                })
            });

            const result = await readResponse(response);

            if (!response.ok) {
                throw new Error(result.error || "Failed to add transaction");
            }

            alert("Transaction added successfully!");

            document.getElementById("transactionForm").reset();

            await loadTransactions();

        } catch (error) {
            console.error("Add Error:", error);
            alert(error.message);
        }
    }
);

// Delete transaction
async function deleteTransaction(id) {
    const confirmDelete = confirm(
        "Are you sure you want to delete this transaction?"
    );

    if (!confirmDelete) return;

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        const result = await readResponse(response);

        if (!response.ok) {
            throw new Error(result.error || "Unable to delete transaction");
        }

        alert("Transaction deleted successfully!");

        await loadTransactions();

    } catch (error) {
        console.error("Delete Error:", error);
        alert(error.message);
    }
}

// Light Mode / Dark Mode
const themeToggle = document.getElementById("themeToggle");

function applySavedTheme() {
    const savedTheme = localStorage.getItem("expenseTrackerTheme");

    if (savedTheme === "dark") {
        document.body.classList.add("dark-mode");
        if (themeToggle) themeToggle.textContent = "☀️ Light Mode";
    } else {
        document.body.classList.remove("dark-mode");
        if (themeToggle) themeToggle.textContent = "🌙 Dark Mode";
    }
}

function toggleTheme() {
    document.body.classList.toggle("dark-mode");

    const isDarkMode =
        document.body.classList.contains("dark-mode");

    if (isDarkMode) {
        localStorage.setItem("expenseTrackerTheme", "dark");
        themeToggle.textContent = "☀️ Light Mode";
    } else {
        localStorage.setItem("expenseTrackerTheme", "light");
        themeToggle.textContent = "🌙 Dark Mode";
    }
}

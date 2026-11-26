
const STORAGE_KEY = "myFinanceTransactions";

const percentages = {
    saving: 0.30,
    investing: 0.30,
    consuming: 0.30,
    sadaqa: 0.10
};

let transactions = [];
let editingId = null;

// LOAD SAVED DATA
try {
    const savedData = localStorage.getItem(STORAGE_KEY);
    transactions = savedData ? JSON.parse(savedData) : [];

    if (!Array.isArray(transactions)) {
        transactions = [];
    }
} catch (error) {
    transactions = [];
}

// HELPERS
function money(amount) {
    return Number(amount).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }) + " DH";
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function localDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// SUPPORT OLD AND NEW DATE FORMATS
function getTransactionDateKey(item) {
    if (!item.date) return "";

    if (/^\d{4}-\d{2}-\d{2}$/.test(item.date)) {
        return item.date;
    }

    const date = new Date(item.date);

    if (Number.isNaN(date.getTime())) return "";

    return localDateString(date);
}

function formatDate(dateKey) {
    if (!dateKey) return "Unknown date";

    const [year, month, day] = dateKey.split("-").map(Number);

    return new Date(year, month - 1, day).toLocaleDateString("en-GB");
}

function getTotal(type, list = transactions) {
    return list
        .filter(item => item.type === type)
        .reduce((sum, item) => sum + Number(item.amount), 0);
}

function isValidDateKey(dateKey) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
        return false;
    }

    const [year, month, day] = dateKey.split("-").map(Number);
    const date = new Date(year, month - 1, day);

    return (
        date.getFullYear() === year &&
        date.getMonth() === month - 1 &&
        date.getDate() === day
    );
}

// ADD TRANSACTION
function addTransaction(type, amount, dateKey) {
    const value = Number(amount);

    if (!Number.isFinite(value) || value <= 0) {
        alert("Please enter a valid amount.");
        return false;
    }

    if (!isValidDateKey(dateKey)) {
        alert("Please select a valid date.");
        return false;
    }

    transactions.unshift({
        id: Date.now().toString() + Math.random().toString(16).slice(2),
        type: type,
        amount: value,
        date: dateKey
    });

    saveData();
    updateDashboard();

    return true;
}

// FORM DATE INPUTS
const formDateIds = {
    income: "incomeDate",
    consuming: "consumingDate",
    saving: "savingDate",
    investing: "investingDate",
    sadaqa: "sadaqaDate"
};

// SET DEFAULT DATE TO TODAY
Object.values(formDateIds).forEach(id => {
    document.getElementById(id).value = localDateString();
});

// ADD FROM FORM
function addFromInput(inputId, type) {
    const input = document.getElementById(inputId);
    const dateInput = document.getElementById(formDateIds[type]);

    const success = addTransaction(
        type,
        input.value,
        dateInput.value
    );

    if (success) {
        input.value = "";
        dateInput.value = localDateString();

        if (type === "sadaqa") {
            showSadaqaPopup();
        }
    }
}

// BUTTON EVENTS
document.getElementById("addIncomeButton").addEventListener("click", () => {
    addFromInput("incomeAmount", "income");
});

document.getElementById("addConsumingButton").addEventListener("click", () => {
    addFromInput("consumingAmount", "consuming");
});

document.getElementById("addSavingButton").addEventListener("click", () => {
    addFromInput("savingAmount", "saving");
});

document.getElementById("addInvestingButton").addEventListener("click", () => {
    addFromInput("investingAmount", "investing");
});

document.getElementById("addSadaqaButton").addEventListener("click", () => {
    addFromInput("sadaqaAmount", "sadaqa");
});

// SADAQA POPUP
function showSadaqaPopup() {
    document.getElementById("sadaqaPopup").classList.add("show");
}

function closeSadaqaPopup() {
    document.getElementById("sadaqaPopup").classList.remove("show");
}

document.getElementById("closeSadaqaPopup").addEventListener("click", closeSadaqaPopup);

document.getElementById("sadaqaPopup").addEventListener("click", event => {
    if (event.target.id === "sadaqaPopup") {
        closeSadaqaPopup();
    }
});

// DASHBOARD
function updateDashboard() {
    const income = getTotal("income");
    const consuming = getTotal("consuming");
    const saving = getTotal("saving");
    const investing = getTotal("investing");
    const sadaqa = getTotal("sadaqa");

    // Saving is recorded but is not deducted from balance.
    const balance = income - consuming - investing - sadaqa;

    document.getElementById("totalBalance").textContent = money(balance);
    document.getElementById("totalIncome").textContent = money(income);
    document.getElementById("totalConsuming").textContent = money(consuming);

    document.getElementById("totalSaving").textContent = money(saving);
    document.getElementById("totalInvesting").textContent = money(investing);
    document.getElementById("totalConsumingCard").textContent = money(consuming);
    document.getElementById("totalSadaqa").textContent = money(sadaqa);

    // Allocation based on total income
    const allocatedSaving = income * percentages.saving;
    const allocatedInvesting = income * percentages.investing;
    const allocatedConsuming = income * percentages.consuming;
    const allocatedSadaqa = income * percentages.sadaqa;

    document.getElementById("chartSaving").textContent = money(allocatedSaving);
    document.getElementById("chartInvesting").textContent = money(allocatedInvesting);
    document.getElementById("chartConsuming").textContent = money(allocatedConsuming);
    document.getElementById("chartSadaqa").textContent = money(allocatedSadaqa);

    drawChart(
        allocatedSaving,
        allocatedInvesting,
        allocatedConsuming,
        allocatedSadaqa
    );

    renderHistory();
    updateReport();
}

// DONUT CHART
function drawChart(saving, investing, consuming, sadaqa) {
    const canvas = document.getElementById("allocationChart");
    const ctx = canvas.getContext("2d");

    const size = 520;

    canvas.width = size;
    canvas.height = size;

    ctx.clearRect(0, 0, size, size);

    const values = [saving, investing, consuming, sadaqa];
    const colors = ["#3988ed", "#a78bfa", "#efaa45", "#22c58b"];

    const total = values.reduce((sum, value) => sum + value, 0);

    const center = size / 2;
    const radius = 185;
    const thickness = 65;

    if (total === 0) {
        ctx.beginPath();
        ctx.arc(center, center, radius, 0, Math.PI * 2);
        ctx.strokeStyle = "#26344a";
        ctx.lineWidth = thickness;
        ctx.stroke();
    } else {
        let startAngle = -Math.PI / 2;

        values.forEach((value, index) => {
            const angle = (value / total) * Math.PI * 2;

            ctx.beginPath();
            ctx.arc(
                center,
                center,
                radius,
                startAngle,
                startAngle + angle
            );

            ctx.strokeStyle = colors[index];
            ctx.lineWidth = thickness;
            ctx.lineCap = "butt";
            ctx.stroke();

            startAngle += angle;
        });
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f1f5f9";
    ctx.font = "bold 38px Arial";
    ctx.fillText(total === 0 ? "0%" : "100%", center, center - 8);

    ctx.fillStyle = "#8c9bb1";
    ctx.font = "20px Arial";
    ctx.fillText("Allocation", center, center + 32);
}

// TRANSACTION HISTORY
function renderHistory() {
    const list = document.getElementById("transactionList");
    const emptyMessage = document.getElementById("emptyMessage");

    list.innerHTML = "";

    if (transactions.length === 0) {
        emptyMessage.style.display = "block";
        return;
    }

    emptyMessage.style.display = "none";

    transactions.forEach(item => {
        const row = document.createElement("div");
        row.className = "transaction-item";

        const info = document.createElement("div");
        info.className = "transaction-info";

        const title = document.createElement("strong");
        title.textContent =
            item.type.charAt(0).toUpperCase() + item.type.slice(1);

        const date = document.createElement("small");
        date.textContent = formatDate(getTransactionDateKey(item));

        info.appendChild(title);
        info.appendChild(date);

        const right = document.createElement("div");
        right.className = "transaction-right";

        const amount = document.createElement("span");
        amount.className = "transaction-amount " +
            (item.type === "income" ? "positive" : "negative");

        amount.textContent =
            (item.type === "income" ? "+" : "-") + money(item.amount);

        const editButton = document.createElement("button");
        editButton.className = "edit-button";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", () => {
            openEditModal(item.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-button";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            deleteTransaction(item.id);
        });

        right.appendChild(amount);
        right.appendChild(editButton);
        right.appendChild(deleteButton);

        row.appendChild(info);
        row.appendChild(right);

        list.appendChild(row);
    });
}

// EDIT TRANSACTION
function openEditModal(id) {
    const item = transactions.find(transaction => transaction.id === id);

    if (!item) return;

    editingId = id;

    document.getElementById("editType").value = item.type;
    document.getElementById("editAmount").value = item.amount;
    document.getElementById("editDate").value = getTransactionDateKey(item);

    document.getElementById("editModal").classList.add("show");
}

function closeEditModal() {
    editingId = null;
    document.getElementById("editModal").classList.remove("show");
}

document.getElementById("cancelEditButton").addEventListener("click", closeEditModal);

document.getElementById("editModal").addEventListener("click", event => {
    if (event.target.id === "editModal") {
        closeEditModal();
    }
});

document.getElementById("saveEditButton").addEventListener("click", () => {
    if (!editingId) return;

    const item = transactions.find(transaction => transaction.id === editingId);

    if (!item) {
        closeEditModal();
        return;
    }

    const newType = document.getElementById("editType").value;
    const newAmount = Number(document.getElementById("editAmount").value);
    const newDate = document.getElementById("editDate").value;

    const allowedTypes = [
        "income",
        "consuming",
        "saving",
        "investing",
        "sadaqa"
    ];

    if (!allowedTypes.includes(newType)) {
        alert("Please select a valid category.");
        return;
    }

    if (!Number.isFinite(newAmount) || newAmount <= 0) {
        alert("Please enter a valid amount.");
        return;
    }

    if (!isValidDateKey(newDate)) {
        alert("Please select a valid date.");
        return;
    }

    item.type = newType;
    item.amount = newAmount;
    item.date = newDate;

    saveData();
    closeEditModal();
    updateDashboard();

    if (newType === "sadaqa") {
        showSadaqaPopup();
    }
});

// DELETE TRANSACTION
function deleteTransaction(id) {
    const confirmed = confirm("Delete this transaction?");

    if (!confirmed) return;

    transactions = transactions.filter(item => item.id !== id);

    saveData();
    updateDashboard();
}

// CLEAR HISTORY
document.getElementById("clearHistoryButton").addEventListener("click", () => {
    if (transactions.length === 0) return;

    const confirmed = confirm("Are you sure you want to delete all history?");

    if (confirmed) {
        transactions = [];
        saveData();
        updateDashboard();
    }
});

// FINANCIAL REPORTS
const reportPeriod = document.getElementById("reportPeriod");
const reportDate = document.getElementById("reportDate");

reportDate.value = localDateString();

reportPeriod.addEventListener("change", updateReport);
reportDate.addEventListener("change", updateReport);

// GET REPORT DATE RANGE
function getReportRange() {
    if (!isValidDateKey(reportDate.value)) {
        return null;
    }

    const [year, month, day] = reportDate.value.split("-").map(Number);

    let startDate;
    let endDate;

    if (reportPeriod.value === "daily") {
        startDate = new Date(year, month - 1, day);
        endDate = new Date(year, month - 1, day + 1);

    } else if (reportPeriod.value === "weekly") {
        startDate = new Date(year, month - 1, day);

        const weekday = startDate.getDay();
        const difference = weekday === 0 ? -6 : 1 - weekday;

        startDate.setDate(startDate.getDate() + difference);

        endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + 7);

    } else {
        startDate = new Date(year, month - 1, 1);
        endDate = new Date(year, month, 1);
    }

    const lastDay = new Date(endDate);
    lastDay.setDate(lastDay.getDate() - 1);

    return {
        startKey: localDateString(startDate),
        endKey: localDateString(endDate),
        displayEnd: localDateString(lastDay)
    };
}

// FILTER TRANSACTIONS
function getReportTransactions() {
    const range = getReportRange();

    if (!range) return [];

    return transactions.filter(item => {
        const dateKey = getTransactionDateKey(item);

        return dateKey >= range.startKey && dateKey < range.endKey;
    });
}

// UPDATE REPORT
function updateReport() {
    const range = getReportRange();

    if (!range) return;

    const list = getReportTransactions();

    const income = getTotal("income", list);
    const consuming = getTotal("consuming", list);
    const saving = getTotal("saving", list);
    const investing = getTotal("investing", list);
    const sadaqa = getTotal("sadaqa", list);

    const balance = income - consuming - investing - sadaqa;

    document.getElementById("reportIncome").textContent = money(income);
    document.getElementById("reportConsuming").textContent = money(consuming);
    document.getElementById("reportSaving").textContent = money(saving);
    document.getElementById("reportInvesting").textContent = money(investing);
    document.getElementById("reportSadaqa").textContent = money(sadaqa);
    document.getElementById("reportBalance").textContent = money(balance);

    document.getElementById("reportRange").textContent =
        reportPeriod.value.toUpperCase() + " REPORT: " +
        formatDate(range.startKey) + " - " + formatDate(range.displayEnd);

    renderReportTransactions(list);
}

// REPORT TRANSACTION LIST
function renderReportTransactions(list) {
    const container = document.getElementById("reportTransactions");

    container.innerHTML = "";

    if (list.length === 0) {
        const empty = document.createElement("p");
        empty.className = "report-empty";
        empty.textContent = "No transactions in this period.";

        container.appendChild(empty);
        return;
    }

    list.forEach(item => {
        const row = document.createElement("div");
        row.className = "report-transaction";

        const left = document.createElement("span");
        left.textContent =
            item.type.charAt(0).toUpperCase() + item.type.slice(1) +
            " · " + formatDate(getTransactionDateKey(item));

        const right = document.createElement("span");
        right.textContent =
            (item.type === "income" ? "+" : "-") + money(item.amount);

        right.className = item.type === "income" ? "positive" : "negative";

        row.appendChild(left);
        row.appendChild(right);

        container.appendChild(row);
    });
}

// PDF EXPORT
document.getElementById("downloadPdfButton").addEventListener("click", downloadPDF);

function downloadPDF() {
    if (!window.jspdf || !window.jspdf.jsPDF) {
        alert("PDF library could not load. Check your internet connection and try again.");
        return;
    }

    const range = getReportRange();

    if (!range) {
        alert("Please select a valid date.");
        return;
    }

    const list = getReportTransactions();

    const income = getTotal("income", list);
    const consuming = getTotal("consuming", list);
    const saving = getTotal("saving", list);
    const investing = getTotal("investing", list);
    const sadaqa = getTotal("sadaqa", list);

    const balance = income - consuming - investing - sadaqa;

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    let y = 20;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("MY FINANCE", 15, y);

    y += 10;

    doc.setFontSize(12);
    doc.text("Financial Report", 15, y);

    y += 9;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    doc.text("Period: " + reportPeriod.value.toUpperCase(), 15, y);
    y += 7;

    doc.text(
        "Dates: " + formatDate(range.startKey) + " - " + formatDate(range.displayEnd),
        15,
        y
    );

    y += 12;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("Financial Summary", 15, y);

    y += 9;

    const summary = [
        ["Total Income", money(income)],
        ["Total Consuming", money(consuming)],
        ["Total Saving", money(saving)],
        ["Total Investing", money(investing)],
        ["Total Sadaqa", money(sadaqa)],
        ["Period Balance", money(balance)]
    ];

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);

    summary.forEach(([label, value]) => {
        doc.text(label, 15, y);
        doc.text(value, 195, y, { align: "right" });
        y += 8;
    });

    y += 8;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("Transaction History", 15, y);

    y += 9;

    doc.setFontSize(9);

    if (list.length === 0) {
        doc.setFont("helvetica", "normal");
        doc.text("No transactions in this period.", 15, y);
    } else {
        list.forEach((item, index) => {
            if (y > 275) {
                doc.addPage();
                y = 20;
            }

            const type = item.type.toUpperCase();
            const sign = item.type === "income" ? "+" : "-";

            doc.setFont("helvetica", "normal");
            doc.text(`${index + 1}. ${type}`, 15, y);
            doc.text(formatDate(getTransactionDateKey(item)), 85, y);
            doc.text(sign + money(item.amount), 195, y, {
                align: "right"
            });

            y += 7;
        });
    }

    const pageCount = doc.internal.getNumberOfPages();

    for (let page = 1; page <= pageCount; page++) {
        doc.setPage(page);
        doc.setFontSize(8);

        doc.text(
            `MY FINANCE - Page ${page} of ${pageCount}`,
            105,
            290,
            { align: "center" }
        );
    }

    doc.save(`MY-FINANCE-${reportPeriod.value}-${localDateString()}.pdf`);
}

// START APP
updateDashboard();

import React, { useState } from "react";
import jsPDF from "jspdf";

// Base64 font string placeholder (replace with actual base64 string)
const NOTO_BENGALI_BASE64 = '';

export default function Settings() {
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState("");
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  // Data reset modal state
  const [resetStep, setResetStep] = useState(0); // 0: hidden, 1: warn1, 2: warn2, 3: confirm
  const [resetting, setResetting] = useState(false);
  // Data reset logic
  const handleResetData = () => {
    setResetStep(1);
  };

  const handleResetNext = () => {
    setResetStep((prev) => prev + 1);
  };

  const handleResetCancel = () => {
    setResetStep(0);
  };

  const handleResetConfirm = () => {
    setResetting(true);
    // Remove all business data keys
    const keys = [
      "invoices",
      "leatherBizInvoices", // <-- Add this key for invoice page
      "expenses",
      "supplierPayments",
      "investments",
      "products",
      "suppliers",
      "history",
      "cash",
      // Add more keys if needed
    ];
    keys.forEach((k) => localStorage.removeItem(k));
    setTimeout(() => {
      setResetting(false);
      setResetStep(0);
      window.location.reload();
    }, 800);
  };

  const handleBackupDownload = () => {
    setShowMonthPicker(true);
  };

  const handleMonthSelect = () => {
    if (!selectedMonth) return;
    // Gather all business data for the selected month
    const month = Number(selectedMonth);
    const year = Number(selectedYear);
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const monthName = monthNames[month - 1] || `Month ${month}`;
    // Invoices
    const invoices = JSON.parse(localStorage.getItem("invoices") || "[]").filter(inv => {
      const d = new Date(inv.date);
      return d.getMonth() + 1 === month && d.getFullYear() === year;
    });
    // Expenses
    const expenses = JSON.parse(localStorage.getItem("expenses") || "[]").filter(e => {
      const d = new Date(e.date);
      return d.getMonth() + 1 === month && d.getFullYear() === year;
    });
    // Supplier Payments
    const supplierPayments = JSON.parse(localStorage.getItem("supplierPayments") || "[]").filter(e => {
      const d = new Date(e.date);
      return d.getMonth() + 1 === month && d.getFullYear() === year;
    });
    // Investments
    const investments = JSON.parse(localStorage.getItem("investments") || "[]").filter(e => {
      const d = new Date(e.date);
      return d.getMonth() + 1 === month && d.getFullYear() === year;
    });
    // Products (all, not filtered by month)
    const products = JSON.parse(localStorage.getItem("products") || "[]");

    // Calculate totals
    const totalSales = invoices.reduce((sum, inv) => sum + (Number(inv.codAmount) || 0), 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const totalSupplier = supplierPayments.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const totalInvestments = investments.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const profit = totalSales - totalExpenses - totalSupplier;

    // Generate PDF (English, professional layout)
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    let y = 18;
    doc.setFontSize(20);
    doc.setTextColor(40, 40, 90);
    doc.text(`${monthName} ${year} Business Report`, 105, y, { align: "center" });
    y += 10;
    // Summary box
    doc.setFillColor(240, 240, 255);
    doc.roundedRect(20, y, 170, 22, 4, 4, 'F');
    doc.setFontSize(13);
    doc.setTextColor(30, 30, 30);
    doc.text(`Total Sales: Tk ${totalSales}`, 30, y + 8);
    doc.text(`Total Expenses: Tk ${totalExpenses}`, 80, y + 8);
    doc.text(`Total Supplier Payments: Tk ${totalSupplier}`, 30, y + 16);
    doc.text(`Profit/Loss: Tk ${profit}`, 120, y + 16);
    y += 28;

    // Sales Table
    doc.setFontSize(14);
    doc.setTextColor(40, 40, 90);
    doc.text("Sales (Invoices)", 20, y);
    y += 6;
    doc.setFontSize(11);
    doc.setTextColor(0, 0, 0);
    doc.text("#", 20, y);
    doc.text("Date", 28, y);
    doc.text("Customer", 60, y);
    doc.text("Amount", 120, y);
    doc.text("Received", 150, y);
    y += 5;
    invoices.forEach((inv, i) => {
      doc.text(`${i + 1}`, 20, y);
      doc.text((inv.date || '').split('T')[0], 28, y);
      doc.text(inv.customer || '', 60, y, { maxWidth: 55 });
      doc.text(`Tk ${inv.codAmount || 0}`, 120, y);
      doc.text(inv.status === 'cod_collected' ? 'Yes' : 'No', 150, y);
      y += 5;
      if (y > 270) { doc.addPage(); y = 18; }
    });
    y += 6;

    // Expenses Table
    doc.setFontSize(14);
    doc.setTextColor(40, 40, 90);
    doc.text("Expenses", 20, y);
    y += 6;
    doc.setFontSize(11);
    doc.setTextColor(0, 0, 0);
    doc.text("#", 20, y);
    doc.text("Date", 28, y);
    doc.text("Category", 60, y);
    doc.text("Amount", 120, y);
    y += 5;
    expenses.forEach((e, i) => {
      doc.text(`${i + 1}`, 20, y);
      doc.text((e.date || '').split('T')[0], 28, y);
      doc.text(e.category || '', 60, y, { maxWidth: 55 });
      doc.text(`Tk ${e.amount || 0}`, 120, y);
      y += 5;
      if (y > 270) { doc.addPage(); y = 18; }
    });
    y += 6;

    // Supplier Payments Table
    doc.setFontSize(14);
    doc.setTextColor(40, 40, 90);
    doc.text("Supplier Payments", 20, y);
    y += 6;
    doc.setFontSize(11);
    doc.setTextColor(0, 0, 0);
    doc.text("#", 20, y);
    doc.text("Date", 28, y);
    doc.text("Supplier", 60, y);
    doc.text("Amount", 120, y);
    y += 5;
    supplierPayments.forEach((e, i) => {
      doc.text(`${i + 1}`, 20, y);
      doc.text((e.date || '').split('T')[0], 28, y);
      doc.text(e.supplier || '', 60, y, { maxWidth: 55 });
      doc.text(`Tk ${e.amount || 0}`, 120, y);
      y += 5;
      if (y > 270) { doc.addPage(); y = 18; }
    });
    y += 6;

    // Investments Table
    doc.setFontSize(14);
    doc.setTextColor(40, 40, 90);
    doc.text("Investments", 20, y);
    y += 6;
    doc.setFontSize(11);
    doc.setTextColor(0, 0, 0);
    doc.text("#", 20, y);
    doc.text("Date", 28, y);
    doc.text("Amount", 60, y);
    y += 5;
    investments.forEach((e, i) => {
      doc.text(`${i + 1}`, 20, y);
      doc.text((e.date || '').split('T')[0], 28, y);
      doc.text(`Tk ${e.amount || 0}`, 60, y);
      y += 5;
      if (y > 270) { doc.addPage(); y = 18; }
    });

    doc.save(`${year}-${month}-${monthName}-business-report.pdf`);
    setShowMonthPicker(false);
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">সেটিংস</h1>
      <div className="bg-white rounded-xl p-6 border shadow max-w-lg mx-auto">
        <h2 className="text-lg font-semibold mb-2">অ্যাপ সেটিংস</h2>
        <ul className="space-y-3 text-gray-700">
          <li>
            <button
              className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded shadow font-semibold"
              onClick={handleBackupDownload}
            >
              ব্যাকআপ ডাউনলোড
            </button>
            {showMonthPicker && (
              <div className="mt-4 flex gap-2 items-center">
                <select
                  value={selectedMonth}
                  onChange={e => setSelectedMonth(e.target.value)}
                  className="border rounded px-2 py-1"
                >
                  <option value="">মাস নির্বাচন করুন</option>
                  {[...Array(12)].map((_, i) => (
                    <option key={i + 1} value={i + 1}>{i + 1}</option>
                  ))}
                </select>
                <input
                  type="number"
                  value={selectedYear}
                  onChange={e => setSelectedYear(e.target.value)}
                  className="border rounded px-2 py-1 w-20"
                  min="2000"
                  max={new Date().getFullYear()}
                />
                <button
                  className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded"
                  onClick={handleMonthSelect}
                >
                  ডাউনলোড
                </button>
                <button
                  className="ml-2 text-xs text-gray-500 hover:text-red-600"
                  onClick={() => setShowMonthPicker(false)}
                >
                  বাতিল
                </button>
              </div>
            )}
          </li>
          <li>
            <button
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded shadow font-semibold"
              onClick={handleResetData}
            >
              ডেটা রিসেট করুন
            </button>
          </li>
          <li>ডেটা রিস্টোর</li>
          <li>ইউজার ম্যানেজমেন্ট (শীঘ্রই আসছে)</li>
        </ul>
        {/* Data Reset Modal */}
        {resetStep > 0 && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
            <div className="bg-white rounded-xl p-6 border shadow max-w-sm w-full">
              {resetStep === 1 && (
                <>
                  <div className="text-lg font-bold text-red-600 mb-2">সতর্কতা!</div>
                  <div className="mb-4">আপনি সমস্ত ব্যবসার ডেটা মুছে ফেলতে যাচ্ছেন। এটি করলে সকল ইনভয়েস, খরচ, সাপ্লায়ার, হিস্টোরি, প্রোডাক্ট, ক্যাশ ইত্যাদি ডেটা চিরতরে মুছে যাবে।</div>
                  <div className="flex gap-2 justify-end">
                    <button className="px-4 py-1 rounded bg-gray-200" onClick={handleResetCancel}>বাতিল</button>
                    <button className="px-4 py-1 rounded bg-orange-500 text-white" onClick={handleResetNext}>পরবর্তী</button>
                  </div>
                </>
              )}
              {resetStep === 2 && (
                <>
                  <div className="text-lg font-bold text-red-700 mb-2">আরও সতর্কতা!</div>
                  <div className="mb-4">আপনি নিশ্চিত তো? এই কাজটি করলে পূর্বের সব ডেটা আর ফেরত পাওয়া যাবে না।</div>
                  <div className="flex gap-2 justify-end">
                    <button className="px-4 py-1 rounded bg-gray-200" onClick={handleResetCancel}>বাতিল</button>
                    <button className="px-4 py-1 rounded bg-orange-600 text-white" onClick={handleResetNext}>পরবর্তী</button>
                  </div>
                </>
              )}
              {resetStep === 3 && (
                <>
                  <div className="text-lg font-bold text-red-800 mb-2">CONFIRM</div>
                  <div className="mb-4">সব ডেটা ডিলিট করতে <span className="font-bold">CONFIRM</span> লিখুন:</div>
                  <input
                    type="text"
                    className="border rounded px-2 py-1 w-full mb-3"
                    autoFocus
                    onChange={e => {
                      if (e.target.value === "CONFIRM") {
                        handleResetConfirm();
                      }
                    }}
                    disabled={resetting}
                  />
                  <div className="flex gap-2 justify-end">
                    <button className="px-4 py-1 rounded bg-gray-200" onClick={handleResetCancel} disabled={resetting}>বাতিল</button>
                  </div>
                  {resetting && <div className="mt-2 text-xs text-gray-500">ডেটা মুছে ফেলা হচ্ছে...</div>}
                </>
              )}
            </div>
          </div>
        )}
        <div className="mt-6 text-xs text-gray-400">আপনার ব্যবসার তথ্য নিরাপদে সংরক্ষণ করুন।</div>
      </div>
    </div>
  );
}

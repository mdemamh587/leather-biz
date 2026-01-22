import React, { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';

function History() {
  const [transactions, setTransactions] = useState([]);
  const [notification, setNotification] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [category, setCategory] = useState('');

  useEffect(() => {
    // Gather all transactions from localStorage
    const expenses = JSON.parse(localStorage.getItem('expenses') || '[]');
    const supplierPayments = JSON.parse(localStorage.getItem('supplierPayments') || '[]');
    const cods = JSON.parse(localStorage.getItem('cods') || '[]');
    const investments = JSON.parse(localStorage.getItem('investments') || '[]');
    const productChanges = JSON.parse(localStorage.getItem('products') || '[]');
    // Merge and sort by date (assuming each has a date field)
    const all = [...expenses, ...supplierPayments, ...cods, ...investments, ...productChanges].sort((a, b) => new Date(b.date) - new Date(a.date));
    setTransactions(all);
    setNotification(localStorage.getItem('lastNotification') || '');
  }, []);

  // Example data structure for ledger
  const [ledger, setLedger] = useState([
    // { date, type, description, amount, balance }
  ]);
  const [selectedMonth, setSelectedMonth] = useState('');

  // ...existing code...

  // Group by month
  const months = Array.from(new Set(ledger.map(l => l.date.slice(0,7))));
  const filteredLedger = selectedMonth ? ledger.filter(l => l.date.startsWith(selectedMonth)) : ledger;

  function exportToExcel(transactions) {
    const ws = XLSX.utils.json_to_sheet(transactions);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Transactions');
    XLSX.writeFile(wb, 'history.xlsx');
  }

  const filteredTransactions = transactions.filter(t => {
    const date = new Date(t.date);
    const matchMonth = month ? date.getMonth() + 1 === Number(month) : true;
    const matchYear = year ? date.getFullYear() === Number(year) : true;
    const matchCategory = category ? t.category === category : true;
    return matchMonth && matchYear && matchCategory;
  });

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4 text-amber-900">লেনদেনের ইতিহাস</h1>
      {notification && (
        <div className="bg-green-100 border-l-4 border-green-500 text-green-700 p-4 rounded-md mb-4">
          {notification}
        </div>
      )}
      <div className="mb-4 flex gap-2 items-center">
        <label className="font-semibold">মাস নির্বাচন করুন:</label>
        <select value={selectedMonth} onChange={e=>setSelectedMonth(e.target.value)} className="border px-3 py-2 rounded">
          <option value="">সব</option>
          {months.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
        <button onClick={() => exportToExcel(transactions)} className="bg-green-700 text-white px-4 py-2 rounded font-semibold ml-auto">Export to Excel</button>
      </div>
      <div className="mb-4 flex gap-2">
        <select value={month} onChange={e => setMonth(e.target.value)} className="border px-3 py-2 rounded">
          <option value="">মাস</option>
          {[...Array(12)].map((_, i) => <option key={i+1} value={i+1}>{i+1}</option>)}
        </select>
        <input type="number" value={year} onChange={e => setYear(e.target.value)} placeholder="বছর" className="border px-3 py-2 rounded" />
        <input type="text" value={category} onChange={e => setCategory(e.target.value)} placeholder="ক্যাটাগরি" className="border px-3 py-2 rounded" />
      </div>
      <div className="bg-white rounded shadow p-4 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-amber-100">
              <th className="border px-2 py-1">ক্রম</th>
              <th className="border px-2 py-1">তারিখ</th>
              <th className="border px-2 py-1">টাইপ</th>
              <th className="border px-2 py-1">বর্ণনা</th>
              <th className="border px-2 py-1">যোগ (+) / খরচ (-)</th>
              <th className="border px-2 py-1">নতুন ব্যালেন্স</th>
            </tr>
          </thead>
          <tbody>
            {filteredLedger.map((row, idx) => (
              <tr key={idx}>
                <td className="border px-2 py-1 text-center">{idx+1}</td>
                <td className="border px-2 py-1">{row.date}</td>
                <td className="border px-2 py-1">{row.type}</td>
                <td className="border px-2 py-1">{row.description}</td>
                <td className={`border px-2 py-1 text-right ${row.amount > 0 ? 'text-green-700' : 'text-red-700'}`}>{row.amount > 0 ? '+' : ''}৳{row.amount}</td>
                <td className="border px-2 py-1 text-right font-bold">৳{row.balance}</td>
              </tr>
            ))}
            {filteredLedger.length === 0 && (
              <tr><td colSpan={6} className="text-center py-4 text-gray-400">কোনো লেনদেন নেই</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default History;

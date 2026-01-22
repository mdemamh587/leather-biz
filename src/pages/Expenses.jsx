import React, { useState, useEffect } from 'react';

const EXPENSE_CATEGORIES = [
  'পরিবহন',
  'মার্কেটিং',
  'প্যাকেজিং সামগ্রী',
  'কন্টেন্ট তৈরী',
  'উপস্থিতি/বিল',
  'বেতন',
  'অন্যান্য',
];

function Expenses({ onExpenseAdd }) {
  const [expenses, setExpenses] = useState([]);
  const [form, setForm] = useState({
    category: '',
    description: '',
    date: '',
    amount: '',
    reference: '',
    addedBy: 'মালিক', // Default user
  });
  const [showConfirm, setShowConfirm] = useState(false);
  const [pendingExpense, setPendingExpense] = useState(null);

  useEffect(() => {
    // Update totalExpenses in localStorage whenever expenses change
    localStorage.setItem('totalExpenses', expenses.reduce((sum, e) => sum + e.amount, 0));
  }, [expenses]);

  const handleChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = e => {
    e.preventDefault();
    if (!form.category || !form.amount || !form.date) return;
    setPendingExpense({ ...form, amount: parseFloat(form.amount) });
    setShowConfirm(true);
  };

  const confirmExpense = () => {
    setExpenses([pendingExpense, ...expenses]);
    setForm({ category: '', description: '', date: '', amount: '', reference: '', addedBy: 'মালিক' });
    setShowConfirm(false);
    setPendingExpense(null);
    if (onExpenseAdd) onExpenseAdd(pendingExpense);
    // Update cash and show notification
    const prevCash = Number(localStorage.getItem('cash') || 0);
    const newCash = prevCash - pendingExpense.amount;
    localStorage.setItem('cash', newCash);
    localStorage.setItem('lastNotification', `আপডেট সফল! বর্তমান নগদ ব্যালেন্স: ৳${newCash}`);
    // ...existing code...
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4 text-amber-900">খরচের হিসাব</h1>
      <form onSubmit={handleSubmit} className="mb-6 bg-white p-4 rounded shadow">
        <div className="mb-3">
          <label className="block mb-1 font-semibold">খরচের খাত</label>
          <select name="category" value={form.category} onChange={handleChange} className="w-full border px-3 py-2 rounded">
            <option value="">নির্বাচন করুন</option>
            {EXPENSE_CATEGORIES.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
        <div className="mb-3">
          <label className="block mb-1 font-semibold">বিবরণ</label>
          <input name="description" value={form.description} onChange={handleChange} className="w-full border px-3 py-2 rounded" placeholder="বিবরণ" />
        </div>
        <div className="mb-3">
          <label className="block mb-1 font-semibold">তারিখ</label>
          <input type="date" name="date" value={form.date} onChange={handleChange} className="w-full border px-3 py-2 rounded" />
        </div>
        <div className="mb-3">
          <label className="block mb-1 font-semibold">টাকার পরিমাণ</label>
          <input type="number" name="amount" value={form.amount} onChange={handleChange} className="w-full border px-3 py-2 rounded" min="0" />
        </div>
        <div className="mb-3">
          <label className="block mb-1 font-semibold">রেফারেন্স/চালান নং</label>
          <input name="reference" value={form.reference} onChange={handleChange} className="w-full border px-3 py-2 rounded" placeholder="রেফারেন্স/চালান নং" />
        </div>
        <button type="submit" className="bg-amber-700 text-white px-6 py-2 rounded font-semibold">খরচ যোগ করুন</button>
      </form>

      {/* Confirmation Popup */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded shadow-lg max-w-sm w-full">
            <h2 className="text-lg font-bold mb-2 text-amber-900">নিশ্চিত করুন</h2>
            <p className="mb-4">এই খরচ মোট নগদ থেকে কাটা হবে। অবশিষ্ট নগদ হবে <span className="font-bold text-green-700">৳ [নতুন ব্যালেন্স]</span>।</p>
            <div className="flex gap-4 justify-end">
              <button className="bg-gray-300 px-4 py-2 rounded" onClick={()=>setShowConfirm(false)}>বাতিল</button>
              <button className="bg-amber-700 text-white px-4 py-2 rounded font-semibold" onClick={confirmExpense}>নিশ্চিত করুন</button>
            </div>
          </div>
        </div>
      )}

      <h2 className="text-xl font-bold mb-2 text-amber-800">খরচের ইতিহাস</h2>
      <div className="bg-white rounded shadow p-4">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-amber-100">
              <th className="border px-2 py-1">ক্রম</th>
              <th className="border px-2 py-1">তারিখ</th>
              <th className="border px-2 py-1">ক্যাটাগরি</th>
              <th className="border px-2 py-1">বিবরণ</th>
              <th className="border px-2 py-1">রেফারেন্স</th>
              <th className="border px-2 py-1">পরিমাণ</th>
              <th className="border px-2 py-1">যোগ করেছেন</th>
            </tr>
          </thead>
          <tbody>
            {expenses.map((exp, idx) => (
              <tr key={idx}>
                <td className="border px-2 py-1 text-center">{idx+1}</td>
                <td className="border px-2 py-1">{exp.date}</td>
                <td className="border px-2 py-1">{exp.category}</td>
                <td className="border px-2 py-1">{exp.description}</td>
                <td className="border px-2 py-1">{exp.reference}</td>
                <td className="border px-2 py-1 text-right">৳{exp.amount}</td>
                <td className="border px-2 py-1">{exp.addedBy}</td>
              </tr>
            ))}
            {expenses.length === 0 && (
              <tr><td colSpan={7} className="text-center py-4 text-gray-400">কোনো খরচ যোগ করা হয়নি</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Expenses;

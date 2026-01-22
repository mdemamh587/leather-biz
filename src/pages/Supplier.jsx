import React, { useState, useEffect } from 'react';

const SUPPLIERS = [
  'আলম ট্রেডার্স',
  'রহিম এন্টারপ্রাইজ',
  'সাদিক লেদার',
];

function Supplier() {
  const [payments, setPayments] = useState([]);
  const [form, setForm] = useState({
    supplier: '',
    date: '',
    amount: '',
    memo: '',
  });
  const [showConfirm, setShowConfirm] = useState(false);
  const [pendingPayment, setPendingPayment] = useState(null);

  const handleChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = e => {
    e.preventDefault();
    if (!form.supplier || !form.amount || !form.date) return;
    setPendingPayment({ ...form, amount: parseFloat(form.amount) });
    setShowConfirm(true);
  };

  useEffect(() => {
    // Update totalSupplierPayments in localStorage whenever payments change
    localStorage.setItem('totalSupplierPayments', payments.reduce((sum, p) => sum + p.amount, 0));
  }, [payments]);

  const confirmPayment = () => {
    setPayments([pendingPayment, ...payments]);
    setForm({ supplier: '', date: '', amount: '', memo: '' });
    setShowConfirm(false);
    setPendingPayment(null);
    // Update cash and show notification
    const prevCash = Number(localStorage.getItem('cash') || 0);
    const newCash = prevCash - pendingPayment.amount;
    localStorage.setItem('cash', newCash);
    localStorage.setItem('lastNotification', `আপডেট সফল! বর্তমান নগদ ব্যালেন্স: ৳${newCash}`);
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4 text-amber-900">সরবরাহকারী পেমেন্ট</h1>
      <form onSubmit={handleSubmit} className="mb-6 bg-white p-4 rounded shadow">
        <div className="mb-3">
          <label className="block mb-1 font-semibold">সরবরাহকারী</label>
          <select name="supplier" value={form.supplier} onChange={handleChange} className="w-full border px-3 py-2 rounded">
            <option value="">নির্বাচন করুন</option>
            {SUPPLIERS.map(sup => (
              <option key={sup} value={sup}>{sup}</option>
            ))}
          </select>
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
          <label className="block mb-1 font-semibold">মেমো</label>
          <input name="memo" value={form.memo} onChange={handleChange} className="w-full border px-3 py-2 rounded" placeholder="মেমো" />
        </div>
        <button type="submit" className="bg-amber-700 text-white px-6 py-2 rounded font-semibold">পেমেন্ট করুন</button>
      </form>

      {/* Confirmation Popup */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded shadow-lg max-w-sm w-full">
            <h2 className="text-lg font-bold mb-2 text-amber-900">নিশ্চিত করুন</h2>
            <p className="mb-4">এই পেমেন্ট মোট নগদ থেকে কাটা হবে। অবশিষ্ট নগদ হবে <span className="font-bold text-green-700">৳ [নতুন ব্যালেন্স]</span>।</p>
            <div className="flex gap-4 justify-end">
              <button className="bg-gray-300 px-4 py-2 rounded" onClick={()=>setShowConfirm(false)}>বাতিল</button>
              <button className="bg-amber-700 text-white px-4 py-2 rounded font-semibold" onClick={confirmPayment}>নিশ্চিত করুন</button>
            </div>
          </div>
        </div>
      )}

      <h2 className="text-xl font-bold mb-2 text-amber-800">পেমেন্ট ইতিহাস</h2>
      <div className="bg-white rounded shadow p-4">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-amber-100">
              <th className="border px-2 py-1">ক্রম</th>
              <th className="border px-2 py-1">তারিখ</th>
              <th className="border px-2 py-1">সরবরাহকারী</th>
              <th className="border px-2 py-1">মেমো</th>
              <th className="border px-2 py-1">পরিমাণ</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((pay, idx) => (
              <tr key={idx}>
                <td className="border px-2 py-1 text-center">{idx+1}</td>
                <td className="border px-2 py-1">{pay.date}</td>
                <td className="border px-2 py-1">{pay.supplier}</td>
                <td className="border px-2 py-1">{pay.memo}</td>
                <td className="border px-2 py-1 text-right">৳{pay.amount}</td>
              </tr>
            ))}
            {payments.length === 0 && (
              <tr><td colSpan={5} className="text-center py-4 text-gray-400">কোনো পেমেন্ট হয়নি</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Supplier;

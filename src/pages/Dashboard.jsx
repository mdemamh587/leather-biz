import React, { useState, useEffect } from 'react';
import { CreditCard, AlertCircle } from 'lucide-react';

function Dashboard() {
  const [stats, setStats] = React.useState([
    { title: 'মোট ক্যাশ', value: 'লোড হচ্ছে...', icon: <CreditCard />, color: 'bg-green-500', change: '' },
  ]);
  const [cash, setCash] = useState(0);
  const [notification, setNotification] = useState('');
  const [showInvestmentModal, setShowInvestmentModal] = useState(false);
  const [investmentAmount, setInvestmentAmount] = useState('');
  const [monthlyIncome, setMonthlyIncome] = useState(0);
  const [monthlyExpense, setMonthlyExpense] = useState(0);

  React.useEffect(() => {
    async function fetchStats() {
      try {
        const { getDashboardStats } = await import('../services/firebase');
        const dashboard = await getDashboardStats();
  
      } catch (e) {
        // fallback
      }
    }
    fetchStats();
  }, []);

  useEffect(() => {
    // ...existing code...
    // Example calculation:
    // cash = initialInvestment + totalCOD - totalExpenses - totalSupplierPayments
    const initialInvestment = Number(localStorage.getItem('initialInvestment') || 0);
    const totalCOD = Number(localStorage.getItem('totalCOD') || 0);
    const totalExpenses = Number(localStorage.getItem('totalExpenses') || 0);
    const totalSupplierPayments = Number(localStorage.getItem('totalSupplierPayments') || 0);
    setCash(initialInvestment + totalCOD - totalExpenses - totalSupplierPayments);
  }, []);

  useEffect(() => {
    // Calculate current month
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // Calculate monthly income from invoices (COD)
    const invoices = JSON.parse(localStorage.getItem('invoices') || '[]');
    const monthInvoices = invoices.filter(inv => {
      const d = new Date(inv.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear && inv.codReceived;
    });
    const income = monthInvoices.reduce((sum, inv) => sum + (inv.codAmount || 0), 0);
    setMonthlyIncome(income);

    // Calculate monthly expense from supplier payments and expenses
    const supplierPayments = JSON.parse(localStorage.getItem('supplierPayments') || '[]');
    const expenses = JSON.parse(localStorage.getItem('expenses') || '[]');
    const monthSupplier = supplierPayments.filter(e => {
      const d = new Date(e.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });
    const monthExpenses = expenses.filter(e => {
      const d = new Date(e.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });
    const expenseTotal = monthSupplier.reduce((sum, e) => sum + (e.amount || 0), 0) + monthExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    setMonthlyExpense(expenseTotal);
  }, []);

  // Example notification trigger
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(''), 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  useEffect(() => {
    // Read cash and notification from localStorage
    setCash(Number(localStorage.getItem('cash') || 0));
    setNotification(localStorage.getItem('lastNotification') || '');
  }, []);

  useEffect(() => {
    const handleVisibility = () => {
      setCash(Number(localStorage.getItem('cash') || 0));
      setNotification(localStorage.getItem('lastNotification') || '');
    };
    window.addEventListener('focus', handleVisibility);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('focus', handleVisibility);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const clearNotification = () => {
    localStorage.removeItem('lastNotification');
    setNotification('');
  };

  const handleAddInvestment = () => {
    const prevCash = Number(localStorage.getItem('cash') || 0);
    const newCash = prevCash + Number(investmentAmount);
    localStorage.setItem('cash', newCash);
    // Save investment history
    const investments = JSON.parse(localStorage.getItem('investments') || '[]');
    investments.unshift({ amount: Number(investmentAmount), date: new Date().toISOString() });
    localStorage.setItem('investments', JSON.stringify(investments));
    localStorage.setItem('lastNotification', `নতুন বিনিয়োগ: ৳${investmentAmount} যোগ হয়েছে। বর্তমান নগদ ব্যালেন্স: ৳${newCash}`);
    setShowInvestmentModal(false);
    setInvestmentAmount('');
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-8">ড্যাশবোর্ড</h1>
      
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, index) => (
          <div key={index} className="bg-white rounded-xl p-6 border shadow">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm text-gray-500">{stat.title}</p>
                <p className="text-2xl font-bold mt-2" dangerouslySetInnerHTML={{__html: stat.value}}></p>
                <p className="text-xs text-gray-500 mt-1">{stat.change}</p>
              </div>
              <div className={`p-3 rounded-lg ${stat.color} text-white`}>
                {stat.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* বর্তমান মাসের মোট আয় */}
        <div className="bg-white rounded-xl p-6 border shadow flex flex-col justify-between">
          <div>
            <p className="text-sm text-gray-500">বর্তমান মাসের মোট আয়</p>
            <p className="text-2xl font-bold mt-2 text-blue-700">৳ {monthlyIncome}</p>
          </div>
          <p className="text-xs text-gray-500 mt-1">Invoice থেকে</p>
        </div>
        {/* বর্তমান মাসের মোট খরচ */}
        <div className="bg-white rounded-xl p-6 border shadow flex flex-col justify-between">
          <div>
            <p className="text-sm text-gray-500">বর্তমান মাসের মোট খরচ</p>
            <p className="text-2xl font-bold mt-2 text-red-700">৳ {monthlyExpense}</p>
          </div>
          <p className="text-xs text-gray-500 mt-1">Expenses থেকে</p>
        </div>
        {/* সরবরাহকারীকে বাকি দেনা */}
        <div className="bg-white rounded-xl p-6 border shadow flex flex-col justify-between">
          <div>
            <p className="text-sm text-gray-500">সরবরাহকারীকে বাকি দেনা</p>
            <p className="text-2xl font-bold mt-2 text-orange-700">৳ [বাকি দেনা]</p>
          </div>
          <p className="text-xs text-gray-500 mt-1">Supplier থেকে</p>
        </div>
      </div>

      {/* Last Update */}
      <div className="mb-6 text-right text-xs text-gray-500">হালনাগাদ: শেষ আপডেট [তারিখ ও সময়]</div>

      {/* Navigation Buttons */}
      <div className="mt-8 flex flex-wrap gap-4 justify-center">
        <a href="/invoices" className="bg-amber-700 hover:bg-amber-800 text-white px-6 py-3 rounded-lg font-semibold shadow">ইনভয়েস</a>
        <a href="/storage" className="bg-amber-700 hover:bg-amber-800 text-white px-6 py-3 rounded-lg font-semibold shadow">স্টোরেজ</a>
        <a href="/products" className="bg-amber-700 hover:bg-amber-800 text-white px-6 py-3 rounded-lg font-semibold shadow">প্রোডাক্ট</a>
        <a href="/expenses" className="bg-amber-700 hover:bg-amber-800 text-white px-6 py-3 rounded-lg font-semibold shadow">খরচ</a>
        <button onClick={() => setShowInvestmentModal(true)} className="bg-green-700 hover:bg-green-800 text-white px-6 py-3 rounded-lg font-semibold shadow">নতুন বিনিয়োগ যোগ করুন</button>
      </div>

      <div className="mt-10 text-center">
        <h2 className="text-xl font-bold text-amber-900 mb-2">মোট ক্যাশ</h2>
        {/* ...existing code... */}
        <div className="text-3xl font-bold text-green-700">৳ {cash}</div>
      </div>
      
      {/* Success Message */}
      <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
        <p className="font-medium text-green-800">✅ Dashboard সফলভাবে লোড হয়েছে!</p>
        <p className="text-sm text-gray-600 mt-1">
          এখন Products Page এ যান এবং পণ্য ম্যানেজমেন্ট শুরু করুন।
        </p>
      </div>

      {/* Notification */}
      {notification && (
        <div className="fixed top-4 right-4 bg-green-600 text-white px-6 py-3 rounded shadow-lg z-50">
          {notification}
          <button onClick={clearNotification} className="ml-4 text-white underline">
            ক্লিয়ার করুন
          </button>
        </div>
      )}

      {/* Add Investment Modal */}
      {showInvestmentModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 max-w-sm w-full">
            <h2 className="text-lg font-bold mb-4">নতুন বিনিয়োগ যোগ করুন</h2>
            <input
              type="number"
              value={investmentAmount}
              onChange={e => setInvestmentAmount(e.target.value)}
              placeholder="বিনিয়োগের পরিমাণ"
              className="border rounded-lg p-2 w-full mb-4"
            />
            <div className="flex justify-end gap-2">
              <button onClick={handleAddInvestment} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-semibold shadow">
                যোগ করুন
              </button>
              <button onClick={() => setShowInvestmentModal(false)} className="bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded-lg font-semibold shadow">
                বাতিল
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
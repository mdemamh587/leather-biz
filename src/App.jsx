import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Import Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Supplier from './pages/Supplier'; // Use only this import
import Invoices from './pages/Invoices';
import Storage from './pages/Storage'; // New Page
import Expenses from './pages/Expenses';  
import History from './pages/History';
import Settings from './pages/Settings';


// Import Layout
import Layout from './components/layout/Layout';

function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-100 flex flex-col items-center justify-center p-8">
      <h1 className="text-3xl font-bold text-gray-800 mb-4">Leather Wallah</h1>
      <p className="text-gray-600 mb-6">Business Management System</p>
      <a href="/login" className="bg-amber-600 text-white px-6 py-3 rounded-lg font-medium">
        লগইন করুন
      </a>
    </div>
  );
}

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check login status from localStorage
    const storedUser = localStorage.getItem('user');
    setIsLoggedIn(!!storedUser);
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="h-12 w-12 border-4 border-amber-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-gray-600">লোড হচ্ছে...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<Login />} />
        
        {/* Protected Routes */}
        <Route element={<Layout />}>
          <Route 
            path="/dashboard" 
            element={isLoggedIn ? <Dashboard /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/products" 
            element={isLoggedIn ? <Products /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/suppliers" 
            element={isLoggedIn ? <Supplier /> : <Navigate to="/login" />} 
          />  
          <Route 
            path="/invoices" 
            element={isLoggedIn ? <Invoices /> : <Navigate to="/login" />} 
          />  
          <Route 
            path="/storage" 
            element={isLoggedIn ? <Storage /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/expenses" 
            element={isLoggedIn ? <Expenses /> : <Navigate to="/login" />} 
          />  
          <Route 
            path="/history" 
            element={isLoggedIn ? <History /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/supplier" 
            element={isLoggedIn ? <Supplier /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/settings" 
            element={isLoggedIn ? <Settings /> : <Navigate to="/login" />} 
          />
        </Route>
        
        {/* Catch all */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const ALLOWED_PHONE = '01620552365'; // এখানে আপনার নির্দিষ্ট ফোন নম্বর দিন
const ALLOWED_PASSWORD = '77889900';   // এখানে আপনার নির্দিষ্ট পাসওয়ার্ড দিন

function Login() {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (phone === ALLOWED_PHONE && password === ALLOWED_PASSWORD) {
      localStorage.setItem('user', JSON.stringify({ phone })); // Must use 'user' for App.jsx
      setError('');
      navigate('/dashboard');
    } else {
      setError('Wrong phone number or password!');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 to-orange-100">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-xl shadow-md w-full max-w-sm">
        <h2 className="text-2xl font-bold mb-6 text-amber-800 text-center">Login</h2>
        <div className="mb-4">
          <label className="block mb-1 font-semibold">Phone Number</label>
          <input
            type="text"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            className="w-full border px-3 py-2 rounded"
            placeholder="017XXXXXXXX"
            required
          />
        </div>
        <div className="mb-4">
          <label className="block mb-1 font-semibold">Password</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="w-full border px-3 py-2 rounded"
            placeholder="Password"
            required
          />
        </div>
        {error && <div className="mb-4 text-red-600 text-sm text-center">{error}</div>}
        <button type="submit" className="w-full bg-amber-700 text-white py-2 rounded font-semibold hover:bg-amber-800 transition">Login</button>
      </form>
    </div>
  );
}

export default Login;
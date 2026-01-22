import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';

function Layout() {
  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <Sidebar />
      
      {/* Main Content */}
      <main className="flex-1 overflow-auto bg-gray-50">
        <Outlet /> {/* This renders Dashboard, Products, etc. */}
      </main>
    </div>
  );
}

export default Layout;
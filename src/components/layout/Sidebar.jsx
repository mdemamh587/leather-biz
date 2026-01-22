import React from 'react';
import { 
  Home, Package, Users, FileText, 
  TrendingUp, CreditCard, Settings,
  LogOut, Store, Bell, HelpCircle,
  BarChart3, ShoppingBag, Wallet,
  ChevronRight, UserCircle,
  Layers // ✅ নতুন icon import
} from 'lucide-react';

function Sidebar() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  
  const menuItems = [
    { icon: <Home />, label: 'ড্যাশবোর্ড', path: '/dashboard', badge: null },    { icon: <Package />, label: 'পণ্য', path: '/products', badge: null },    { icon: <Layers />, label: 'স্টোরেজ', path: '/storage', badge: null }, // ✅ নতুন menu
    { icon: <Users />, label: 'সাপ্লাইয়ার', path: '/suppliers', badge: null },
    { icon: <FileText />, label: 'ইনভয়েস', path: '/invoices', badge: null },
    { icon: <CreditCard />, label: 'খরচ', path: '/expenses', badge: null },
    { icon: <Settings />, label: 'সেটিংস', path: '/settings', badge: null },
  ];

  const handleLogout = () => {
    if (window.confirm('লগ আউট করতে চান?')) {
      localStorage.clear();
      window.location.href = '/login';
    }
  };

  return (
    <div className="w-72 bg-gradient-to-b from-leather-dark to-leather-primary text-white flex flex-col h-screen shadow-xl">
      {/* Header */}
      <div className="p-6 border-b border-leather-secondary">
        <div className="flex items-center gap-3 mb-6">
          <div className="relative">
            <div className="h-12 w-12 bg-white rounded-xl flex items-center justify-center shadow-lg">
              <Store className="h-6 w-6 text-leather-primary" />
            </div>
            <div className="absolute -bottom-1 -right-1 h-5 w-5 bg-green-500 rounded-full border-2 border-leather-dark"></div>
          </div>
          <div>
            <h1 className="text-xl font-bold">Leather Wallah</h1>
            <p className="text-leather-accent text-sm">Professional Suite</p>
          </div>
        </div>
        
        {/* User Profile */}
        <div className="bg-leather-secondary/30 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-gradient-to-br from-leather-accent to-leather-gold rounded-full flex items-center justify-center">
              <UserCircle className="h-6 w-6 text-leather-dark" />
            </div>
            <div className="flex-1">
              <p className="font-medium">{user.name || 'মালিক'}</p>
              <p className="text-leather-accent text-xs">{user.business || 'Leather Wallah'}</p>
            </div>
            <Bell className="h-5 w-5 text-leather-accent" />
          </div>
        </div>
      </div>

      {/* Menu */}
      <nav className="flex-1 p-4 overflow-y-auto">
        <div className="mb-4">
          <p className="text-leather-accent text-xs font-medium uppercase tracking-wider mb-3 px-2">
            মেইন মেনু
          </p>
          <ul className="space-y-1">
            {menuItems.map((item, index) => (
              <li key={index}>
                <a
                  href={item.path}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-leather-secondary/50 transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 bg-leather-secondary/30 rounded-lg flex items-center justify-center group-hover:bg-leather-secondary">
                      {item.icon}
                    </div>
                    <span className="font-medium">{item.label}</span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {item.badge && (
                      <span className={`px-2 py-0.5 rounded text-xs ${
                        item.badge === 'new' 
                          ? 'bg-red-500 text-white' 
                          : 'bg-white/20 text-leather-accent'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                    <ChevronRight className="h-4 w-4 text-leather-accent opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </a>
              </li>
            ))}
            <li>
              <a href="/history" className="sidebar-link bg-gradient-to-r from-amber-500 to-orange-800 text-white font-bold rounded-lg shadow-md px-4 py-2 mb-2 hover:scale-105 transition-transform">
                হিস্ট্রি
              </a>
            </li>
          </ul>
        </div>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-leather-secondary">
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 p-3 rounded-lg hover:bg-leather-secondary/50 transition-all group"
        >
          <div className="h-8 w-8 bg-red-500/20 rounded-lg flex items-center justify-center group-hover:bg-red-500/30">
            <LogOut className="h-4 w-4 text-red-400" />
          </div>
          <span className="font-medium">লগ আউট</span>
        </button>
        
        <div className="mt-4 flex items-center justify-between text-xs text-leather-accent">
          <a href="#" className="hover:text-white flex items-center gap-1">
            <HelpCircle className="h-3 w-3" />
            হেল্প
          </a>
          <span>v2.0</span>
        </div>
      </div>
    </div>
  );
}

export default Sidebar;
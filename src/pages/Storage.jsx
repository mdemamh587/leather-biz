// Utility: Storage থেকে মোট স্টক ক্যালকুলেট করে Products page-এর currentStock আপডেট
import { updateProduct } from "../services/firebase";

// সব storageItems থেকে নির্দিষ্ট productId অনুযায়ী মোট স্টক বের করে updateProduct দিয়ে Products page-এর stock আপডেট
const syncProductStockWithStorage = async (productId, allStorageItems) => {
  // সব storage item থেকে নির্দিষ্ট productId এর quantity যোগফল
  const totalStock = allStorageItems
    .filter(item => item.productId === productId)
    .reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  // Products page-এর stock আপডেট
  try {
    await updateProduct(productId, { currentStock: totalStock });
    // ...existing code...
  } catch (e) {
    // ...existing code...
  }
};
import React, { useState, useEffect } from 'react';
import { COLORS } from '../utils/colors';
import { 
  Package, MapPin, Layers, Filter, Search, 
  Plus, Edit2, Trash2, Eye, BarChart,
  Home, Warehouse, Grid, List, Download,
  RefreshCw, AlertCircle, ChevronLeft, ChevronRight
} from 'lucide-react';
import {
  getStorageItems,
  addStorageItem,
  deleteStorageItem,
  getStorageLocations,
  updateStockFromInvoice,
  getProducts
} from "../services/firebase";

function Storage() {
  // Storage locations
  const [locations, setLocations] = useState([
    { id: 1, name: 'বাসা (প্রধান স্টক)', type: 'home', capacity: 500 },
    { id: 2, name: 'বাসা (বিছানার নিচে)', type: 'home', capacity: 100 },
    { id: 3, name: 'গুদাম', type: 'warehouse', capacity: 2000 },
    { id: 4, name: 'দোকান (বুয়িং স্টক)', type: 'shop', capacity: 300 },
  ]);
  
  // Storage items from Firebase
  const [storageItems, setStorageItems] = useState([]);
  
  // Products from Firebase
  const [products, setProducts] = useState([]);
  
  // Loading states
  const [loading, setLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(true);
  
  // Form states
  const [showAddForm, setShowAddForm] = useState(false);
  const [newItem, setNewItem] = useState({
    productId: '',
    productName: '',
    locationId: 1,
    shelf: '',
    row: '',
    column: '',
    color: '',
    size: '',
    design: '',
    quantity: '',
    description: ''
  });

  // Edit states
  const [editingItem, setEditingItem] = useState(null);
  const [showEditForm, setShowEditForm] = useState(false);

  // Filter states
  const [filterLocation, setFilterLocation] = useState('all');
  const [filterProduct, setFilterProduct] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  // Fetch data from Firebase
  const fetchData = async () => {
    try {
      setRefreshing(true);
      setLoading(true);
      
      // Fetch storage items and products
      const [items, prods] = await Promise.all([
        getStorageItems(),
        getProducts()
      ]);
      
      setStorageItems(items);
      
      // Map products for dropdown
      const productList = prods.map(prod => ({
        id: prod.id,
        name: prod.name || prod.productName || "নামহীন পণ্য",
        sellingPrice: prod.sellingPrice || 0,
        currentStock: prod.currentStock || 0,
        category: prod.category || "N/A"
      }));
      
      setProducts(productList);
      setProductsLoading(false);
      
      // ...existing code...
      
    } catch (error) {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Separate useEffect for products
  useEffect(() => {
    const loadProductsData = async () => {
      try {
        setProductsLoading(true);
        // ...existing code...
        
        const productsList = await getProducts();
        // ...existing code...
        
        const productList = productsList.map(prod => ({
          id: prod.id,
          name: prod.name || prod.productName || "নামহীন পণ্য",
          sellingPrice: prod.sellingPrice || 0,
          currentStock: prod.currentStock || 0,
          category: prod.category || "N/A"
        }));
        
        setProducts(productList);
        setProductsLoading(false);
      } catch (error) {
        // ...existing code...
        setProducts([]);
        setProductsLoading(false);
      }
    };
    
    loadProductsData();
  }, []);

  // Initial data load for storage items
  useEffect(() => {
    const loadStorageData = async () => {
      try {
        setLoading(true);
        // ...existing code...
        
        const items = await getStorageItems();
        setStorageItems(items);
        setLoading(false);
      } catch (error) {
        // ...existing code...
        setLoading(false);
      }
    };
    
    loadStorageData();
  }, []);

  // Calculate total items per location
  const locationStats = locations.map(location => {
    const itemsInLocation = storageItems.filter(item => item.locationId === location.id);
    const totalItems = itemsInLocation.reduce((sum, item) => sum + item.quantity, 0);
    const utilization = location.capacity > 0 ? (totalItems / location.capacity) * 100 : 0;
    
    return {
      ...location,
      totalItems,
      utilization: Math.round(utilization)
    };
  });

  // Filter items
  const filteredItems = storageItems.filter(item => {
    if (filterLocation !== 'all' && item.locationId.toString() !== filterLocation) return false;
    if (filterProduct && !item.productName.toLowerCase().includes(filterProduct.toLowerCase())) return false;
    return true;
  });

  // Pagination calculations
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredItems.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);

  // Add new storage item to Firebase
  const handleAddItem = async (e) => {
    e.preventDefault();
    
    try {
      // Validation
      if (!newItem.productName || !newItem.quantity) {
        setShowAddForm(false);
        return;
      }
      // Check if product exists in Firebase
      const selectedProduct = products.find(p => p.name === newItem.productName);
      if (!selectedProduct) {
        setShowAddForm(false);
        return;
      }
      // Removed bulk (N/A) entry restriction. You can now add any entry directly, regardless of bulk entry existence.
      // ...existing code...
      const selectedLocation = locations.find(loc => loc.id === newItem.locationId);
      const newStorageItem = {
        productId: selectedProduct.id,
        productName: newItem.productName,
        location: selectedLocation?.name || 'বাসা (প্রধান স্টক)',
        locationId: newItem.locationId,
        shelf: newItem.shelf,
        row: Number(newItem.row) || 0,
        column: Number(newItem.column) || 0,
        color: newItem.color,
        size: newItem.size,
        quantity: Number(newItem.quantity),
        totalStock: Number(newItem.quantity),
        description: newItem.description,
        addedDate: new Date().toISOString()
      };
      // Save to Firebase
      const { addStorageItem } = await import('../services/firebase');
      const addedItem = await addStorageItem(newStorageItem);
      // Update local state with the new item from Firebase
      setStorageItems(prev => [...prev, addedItem]);
      // Reset form
      setNewItem({
        productId: '',
        productName: '',
        locationId: 1,
        shelf: '',
        row: '',
        column: '',
        color: '',
        size: '',
        quantity: '',
        description: ''
      });
      setShowAddForm(false);
      // ...existing code...
    } catch (error) {
      // ...existing code...
    }
  };

  // Edit storage item
  const handleEditItem = (item) => {
    setEditingItem(item);
    setNewItem({
      productId: item.productId,
      productName: item.productName,
      locationId: item.locationId,
      shelf: item.shelf || '',
      row: item.row || '',
      column: item.column || '',
      color: item.color || '',
      size: item.size || '',
      quantity: item.quantity,
      description: item.description || ''
    });
    setShowEditForm(true);
  };

  // Update storage item in Firebase
  const handleUpdateItem = async (e) => {
    e.preventDefault();
    try {
      if (!editingItem) return;
      const updatedItem = {
        ...editingItem,
        ...newItem,
        quantity: Number(newItem.quantity),
        totalStock: Number(newItem.quantity),
        updatedDate: new Date().toISOString()
      };
      // Update in Firebase
      try {
        const { updateStorageItem } = await import('../services/updateStorageItem');
        await updateStorageItem(editingItem.id, updatedItem);
      } catch (e) {
        // ...existing code...
      }
      // Update local state
      setStorageItems(prev => prev.map(item =>
        item.id === editingItem.id ? { ...item, ...updatedItem } : item
      ));
      setEditingItem(null);
      setShowEditForm(false);
      setNewItem({
        productId: '',
        productName: '',
        locationId: 1,
        shelf: '',
        row: '',
        column: '',
        color: '',
        size: '',
        quantity: '',
        description: ''
      });
      alert('✅ স্টক আইটেম আপডেট করা হয়েছে!');
    } catch (error) {
      console.error('❌ Error updating item:', error);
      alert('❌ আপডেট করতে সমস্যা হয়েছে: ' + error.message);
    }
  };

  // ...existing code...

  // Delete storage item from Firebase
  const handleDeleteItem = async (id) => {
    if (window.confirm('আপনি কি এই স্টক আইটেম ডিলিট করতে চান? এই একশন রিভার্স করা যাবে না।')) {
      try {
        await deleteStorageItem(id);
        
        // Update local state
        setStorageItems(prev => prev.filter(item => item.id !== id));
        
        alert('✅ স্টক আইটেম Firebase থেকে সফলভাবে ডিলিট করা হয়েছে!');
      } catch (error) {
        console.error('❌ Error deleting item:', error);
        alert('❌ ডিলিট করতে সমস্যা হয়েছে: ' + error.message);
      }
    }
  };

  // Get location icon
  const getLocationIcon = (type) => {
    switch(type) {
      case 'home': return <Home className="h-5 w-5" />;
      case 'warehouse': return <Warehouse className="h-5 w-5" />;
      case 'shop': return <Package className="h-5 w-5" />;
      default: return <MapPin className="h-5 w-5" />;
    }
  };

  // Refresh data
  const handleRefresh = () => {
    fetchData();
  };

  // Pagination functions
  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const goToPrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  // Loading state for products
  if (products.length === 0 && productsLoading) {
    return (
      <div className="p-6 bg-gray-50 min-h-screen flex flex-col items-center justify-center">
        <Package className="h-16 w-16 text-gray-300 mb-4" />
        <p className="text-gray-700 text-lg">Firebase থেকে পণ্য লোড হচ্ছে...</p>
        <button
          onClick={fetchData}
          className="mt-4 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
        >
          <RefreshCw className="h-4 w-4" />
          আবার চেষ্টা করুন
        </button>
      </div>
    );
  }

  // Main loading state
  if (loading && storageItems.length === 0) {
    return (
      <div className="p-6 bg-gray-50 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="h-12 w-12 text-green-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-700 text-lg">স্টোরেজ ডেটা লোড হচ্ছে...</p>
          <p className="text-gray-500 text-sm mt-2">Firebase থেকে ডেটা আনছে</p>
        </div>
      </div>
    );
  }

  function handleStockUpdate(productId, newStock) {
    // Update product stock in localStorage
    const products = JSON.parse(localStorage.getItem('products') || '[]');
    const updatedProducts = products.map(p => p.id === productId ? { ...p, stock: newStock } : p);
    localStorage.setItem('products', JSON.stringify(updatedProducts));
    localStorage.setItem('lastNotification', `স্টোরেজ আপডেট: পণ্য #${productId} এর নতুন স্টক: ${newStock}`);
  }

  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 md:mb-8 gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl md:text-2xl lg:text-3xl font-bold text-gray-800">স্টোরেজ ও ইনভেন্টরি</h1>
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="p-2 bg-white rounded-lg border hover:bg-gray-50 transition-colors"
              title="ডেটা রিফ্রেশ করুন"
            >
              <RefreshCw className={`h-4 w-4 md:h-5 md:w-5 text-gray-600 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <p className="text-gray-600 text-sm md:text-base mt-1">Firebase এর সাথে সিঙ্ক করা পণ্যের অবস্থান ট্র্যাক করুন</p>
          <div className="flex items-center gap-2 mt-2">
            <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded">Firebase Connected</span>
            <span className="text-xs text-gray-500">{storageItems.length} items loaded</span>
            <span className="text-xs text-blue-500">{products.length} products</span>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">

          
          <button
            onClick={() => setShowAddForm(true)}
            className="bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 text-white px-4 py-2 md:px-5 md:py-3 rounded-lg flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all duration-300 text-sm md:text-base"
          >
            <Plus className="h-4 w-4 md:h-5 md:w-5" />
            <span className="font-semibold">নতুন স্টক যোগ</span>
          </button>
        </div>
      </div>

      {/* Location Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6 md:mb-8">
        {locationStats.map(location => (
          <div key={location.id} className="bg-white p-4 md:p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div className={`p-1.5 md:p-2 rounded-lg ${
                    location.type === 'home' ? 'bg-blue-100 text-blue-600' :
                    location.type === 'warehouse' ? 'bg-purple-100 text-purple-600' :
                    'bg-amber-100 text-amber-600'
                  }`}>
                    {getLocationIcon(location.type)}
                  </div>
                  <div>
                    <p className="font-medium text-gray-800 text-sm md:text-base">{location.name}</p>
                    <p className="text-xs text-gray-500">ধারণক্ষমতা: {location.capacity}</p>
                  </div>
                </div>
                <div className="mt-3">
                  <div className="flex justify-between text-xs md:text-sm mb-1">
                    <span className="text-gray-600">ব্যবহার</span>
                    <span className="font-medium">{location.utilization}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5 md:h-2">
                    <div 
                      className={`h-1.5 md:h-2 rounded-full ${
                        location.utilization > 80 ? 'bg-red-500' :
                        location.utilization > 60 ? 'bg-yellow-500' :
                        'bg-green-500'
                      }`}
                      style={{ width: `${Math.min(location.utilization, 100)}%` }}
                    ></div>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xl md:text-2xl font-bold text-gray-800">{location.totalItems}</p>
                <p className="text-xs text-gray-500">পণ্য</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="mb-6 bg-white p-4 rounded-xl border border-gray-200">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">লোকেশন ফিল্টার</label>
            <select
              value={filterLocation}
              onChange={(e) => {
                setFilterLocation(e.target.value);
                setCurrentPage(1); // Reset to first page on filter change
              }}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm md:text-base"
            >
              <option value="all">সকল লোকেশন</option>
              {locations.map(location => (
                <option key={location.id} value={location.id}>{location.name}</option>
              ))}
            </select>
          </div>
          
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">পণ্য খুঁজুন</label>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 md:h-5 md:w-5 text-gray-400" />
              <input
                type="text"
                value={filterProduct}
                onChange={(e) => {
                  setFilterProduct(e.target.value);
                  setCurrentPage(1); // Reset to first page on filter change
                }}
                placeholder="পণ্যের নাম দিয়ে খুঁজুন..."
                className="w-full pl-9 md:pl-10 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm md:text-base"
              />
            </div>
          </div>
          
          <div className="flex items-end gap-2">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="px-4 py-3 bg-green-100 hover:bg-green-200 text-green-700 rounded-lg font-medium flex items-center gap-2 text-sm md:text-base"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'লোড হচ্ছে...' : 'রিফ্রেশ'}
            </button>
            
            <button
              onClick={() => {
                setFilterLocation('all');
                setFilterProduct('');
                setCurrentPage(1);
              }}
              className="px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium text-sm md:text-base"
            >
              ফিল্টার রিসেট
            </button>
          </div>
        </div>
      </div>

      {/* Add Form Modal */}
      {(showAddForm || showEditForm) && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-2 md:p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-4 md:p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 md:mb-6 pb-3 md:pb-4 border-b">
              <div>
                <h2 className="text-xl md:text-2xl font-bold text-gray-800">
                  {showEditForm ? 'স্টক আপডেট করুন' : 'নতুন স্টক যোগ করুন'}
                </h2>
                <p className="text-gray-600 text-xs md:text-sm mt-1">পণ্যের অবস্থান ও বিবরণ Firebase এ সংরক্ষণ করুন</p>
              </div>
              <button
                onClick={() => {
                  setShowAddForm(false);
                  setShowEditForm(false);
                  setEditingItem(null);
                  setNewItem({
                    productId: '',
                    productName: '',
                    locationId: 1,
                    shelf: '',
                    row: '',
                    column: '',
                    color: '',
                    size: '',
                    quantity: '',
                    description: ''
                  });
                }}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <span className="text-2xl text-gray-500">×</span>
              </button>
            </div>
            
            <form onSubmit={showEditForm ? handleUpdateItem : handleAddItem} className="space-y-4 md:space-y-6">
              {/* Product Selection */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    পণ্য নির্বাচন <span className="text-red-500">*</span>
                  </label>
                  
                  {productsLoading ? (
                    // Loading state
                    <div className="p-3 border border-gray-300 rounded-lg bg-gray-50 flex items-center gap-2">
                      <div className="h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-gray-600 text-sm">Firebase থেকে পণ্য লোড হচ্ছে...</span>
                    </div>
                  ) : products.length === 0 ? (
                    // No products state
                    <div className="p-3 md:p-4 border border-yellow-300 rounded-lg bg-yellow-50">
                      <div className="flex items-start gap-2">
                        <div className="h-4 w-4 md:h-5 md:w-5 bg-yellow-500 rounded-full flex items-center justify-center mt-0.5 flex-shrink-0">
                          <span className="text-white text-xs">!</span>
                        </div>
                        <div>
                          <p className="text-yellow-800 font-medium text-sm md:text-base">কোনো পণ্য পাওয়া যায়নি</p>
                          <p className="text-yellow-700 text-xs md:text-sm mt-1">
                            Firebase Products কালেকশনে পণ্য যোগ করুন অথবা 
                            <a href="/products" className="text-blue-600 hover:underline ml-1">
                              Products পেজে যান
                            </a>
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    // Products dropdown
                    <div>
                      <select
                        value={newItem.productName}
                        onChange={(e) => setNewItem({...newItem, productName: e.target.value})}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-white shadow-sm text-sm md:text-base"
                        required
                        disabled={showEditForm} // Disable in edit mode
                      >
                        <option value="">-- পণ্য নির্বাচন করুন --</option>
                        {products.map(product => (
                          <option key={product.id} value={product.name}>
                            {product.name} - ৳{product.sellingPrice} (স্টক: {product.currentStock})
                          </option>
                        ))}
                      </select>
                      <div className="flex justify-between items-center mt-2">
                        <p className="text-xs text-gray-500">
                          {products.length} টি পণ্য পাওয়া গেছে
                        </p>
                        {!showEditForm && (
                          <button
                            type="button"
                            onClick={handleRefresh}
                            className="text-xs text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1"
                          >
                            <RefreshCw className="h-3 w-3" />
                            রিফ্রেশ
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    লোকেশন <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={newItem.locationId}
                    onChange={(e) => setNewItem({...newItem, locationId: Number(e.target.value)})}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm md:text-base"
                    required
                  >
                    {locations.map(location => (
                      <option key={location.id} value={location.id}>{location.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              
              {/* Location Details */}
              <div className="bg-gray-50 p-3 md:p-4 rounded-lg">
                <h3 className="font-medium text-gray-800 mb-3 flex items-center gap-2 text-sm md:text-base">
                  <MapPin className="h-4 w-4 md:h-5 md:w-5" />
                  অবস্থানের বিস্তারিত
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
                  <div>
                    <label className="block text-xs md:text-sm text-gray-700 mb-1">শেলফ/বক্স নং</label>
                    <input
                      type="text"
                      value={newItem.shelf}
                      onChange={(e) => setNewItem({...newItem, shelf: e.target.value})}
                      className="w-full p-2 md:p-3 border border-gray-300 rounded-lg text-sm md:text-base"
                      placeholder="যেমন: শেলফ A"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-xs md:text-sm text-gray-700 mb-1">রো</label>
                    <input
                      type="number"
                      value={newItem.row}
                      onChange={(e) => setNewItem({...newItem, row: e.target.value})}
                      className="w-full p-2 md:p-3 border border-gray-300 rounded-lg text-sm md:text-base"
                      placeholder="যেমন: 2"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-xs md:text-sm text-gray-700 mb-1">কলাম</label>
                    <input
                      type="number"
                      value={newItem.column}
                      onChange={(e) => setNewItem({...newItem, column: e.target.value})}
                      className="w-full p-2 md:p-3 border border-gray-300 rounded-lg text-sm md:text-base"
                      placeholder="যেমন: 3"
                    />
                  </div>
                </div>
              </div>
              
              {/* Product Details */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">কালার</label>
                  <select
                    value={newItem.color}
                    onChange={(e) => setNewItem({...newItem, color: e.target.value})}
                    className="w-full p-3 border border-gray-300 rounded-lg text-sm md:text-base"
                  >
                    {COLORS.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">সাইজ</label>
                  <select
                    value={newItem.size}
                    onChange={(e) => setNewItem({...newItem, size: e.target.value})}
                    className="w-full p-3 border border-gray-300 rounded-lg text-sm md:text-base"
                  >
                    <option value="">সাইজ নির্বাচন করুন</option>
                    <option value="39">39</option>
                    <option value="40">40</option>
                    <option value="41">41</option>
                    <option value="42">42</option>
                    <option value="43">43</option>
                    <option value="44">44</option>
                    <option value="S">S</option>
                    <option value="M">M</option>
                    <option value="L">L</option>
                    <option value="XL">XL</option>
                    <option value="N/A">N/A</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    পরিমাণ <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={newItem.quantity}
                    onChange={(e) => setNewItem({...newItem, quantity: e.target.value})}
                    className="w-full p-3 border border-gray-300 rounded-lg text-sm md:text-base"
                    placeholder="যেমন: 10"
                    required
                    min="1"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ডিজাইন</label>
                <select
                  value={newItem.design}
                  onChange={(e) => setNewItem({...newItem, design: e.target.value})}
                  className="w-full p-3 border border-gray-300 rounded-lg text-sm md:text-base"
                >
                  <option value="">ডিজাইন নির্বাচন করুন</option>
                  <option value="sidebelt">Sidebelt</option>
                  <option value="non-sidebelt">Non Sidebelt</option>
                  <option value="bothside-elastic">Bothide Elastic</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">বিবরণ</label>
                <textarea
                  value={newItem.description}
                  onChange={(e) => setNewItem({...newItem, description: e.target.value})}
                  className="w-full p-3 border border-gray-300 rounded-lg text-sm md:text-base"
                  placeholder="যেমন: প্রিমিয়াম লেদার, ফুল স্টিচিং, বিশেষ নোট..."
                  rows="2"
                />
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t">
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 text-white py-3 rounded-lg font-bold text-base md:text-lg transition-all"
                >
                  <div className="flex items-center justify-center gap-2">
                    <Package className="h-4 w-4 md:h-5 md:w-5" />
                    {showEditForm ? 'আপডেট করুন' : 'Firebase এ সংরক্ষণ করুন'}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setShowEditForm(false);
                    setEditingItem(null);
                    setNewItem({
                      productId: '',
                      productName: '',
                      locationId: 1,
                      shelf: '',
                      row: '',
                      column: '',
                      color: '',
                      size: '',
                      quantity: '',
                      description: ''
                    });
                  }}
                  className="px-4 sm:px-8 bg-gray-200 hover:bg-gray-300 py-3 rounded-lg font-bold text-base md:text-lg transition-all"
                >
                  বাতিল
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mobile View - Cards */}
      <div className="md:hidden space-y-4 mb-6">
        {currentItems.map((item) => (
          <div key={item.id} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-10 w-10 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Package className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="font-bold text-gray-800 text-sm">{item.productName}</p>
                    <div className="flex items-center gap-1 mt-1">
                      <div className={`p-1 rounded ${
                        locations.find(l => l.id === item.locationId)?.type === 'home' ? 'bg-blue-100' :
                        locations.find(l => l.id === item.locationId)?.type === 'warehouse' ? 'bg-purple-100' :
                        'bg-amber-100'
                      }`}>
                        {getLocationIcon(locations.find(l => l.id === item.locationId)?.type || 'home')}
                      </div>
                      <span className="text-xs text-gray-600">{item.location}</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-1 mb-3">
                  {item.color && (
                    <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                      {item.color}
                    </span>
                  )}
                  {item.size && (
                    <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">
                      Size: {item.size}
                    </span>
                  )}
                </div>
                
                <div className="mb-3">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      item.quantity <= 3 ? 'bg-red-100 text-red-700' :
                      item.quantity <= 10 ? 'bg-yellow-100 text-yellow-700' :
                      'bg-green-100 text-green-700'
                    }`}>
                      {item.quantity} পিস
                    </span>
                    {item.quantity <= 3 && (
                      <span className="text-xs text-red-500 font-medium flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        Low Stock!
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Total: {item.totalStock} পিস • {item.shelf} • Row: {item.row} • Col: {item.column}
                  </p>
                </div>
                
                {item.description && (
                  <p className="text-xs text-gray-600 line-clamp-2 mb-3">{item.description}</p>
                )}
              </div>
            </div>
            
            <div className="flex gap-2 pt-3 border-t">
              <button
                onClick={() => testStockForItem(item)}
                className="flex-1 bg-blue-50 text-blue-700 hover:bg-blue-100 py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1"
              >
                <Eye className="h-3 w-3" />
                টেস্ট সেল
              </button>
              <button
                onClick={() => handleEditItem(item)}
                className="flex-1 bg-green-50 text-green-700 hover:bg-green-100 py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1"
              >
                <Edit2 className="h-3 w-3" />
                এডিট
              </button>
              <button
                onClick={() => handleDeleteItem(item.id)}
                className="flex-1 bg-red-50 text-red-700 hover:bg-red-100 py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1"
              >
                <Trash2 className="h-3 w-3" />
                ডিলিট
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Storage Items Table - Desktop */}
      <div className="hidden md:block bg-white rounded-2xl border border-gray-200 shadow-lg overflow-hidden">
        <div className="p-5 border-b bg-gradient-to-r from-gray-50 to-white">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h2 className="font-bold text-xl text-gray-800">স্টক আইটেমসমূহ</h2>
              <div className="flex items-center gap-3 mt-1">
                <p className="text-gray-600 text-sm">
                  মোট {filteredItems.length} টি আইটেম ({filterLocation === 'all' ? 'সকল লোকেশন' : 
                  locations.find(l => l.id.toString() === filterLocation)?.name})
                </p>
                {refreshing && (
                  <div className="flex items-center gap-1 text-green-600 text-xs">
                    <RefreshCw className="h-3 w-3 animate-spin" />
                    Firebase থেকে আপডেট হচ্ছে...
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <button 
                onClick={handleRefresh}
                className="px-4 py-2 border border-green-300 bg-green-50 text-green-700 rounded-lg text-sm hover:bg-green-100 flex items-center gap-2"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                Firebase Sync
              </button>
              <button className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 flex items-center gap-2">
                <Download className="h-4 w-4" />
                এক্সপোর্ট
              </button>
            </div>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-4 text-left text-sm font-semibold text-gray-700">পণ্য</th>
                <th className="p-4 text-left text-sm font-semibold text-gray-700">অবস্থান</th>
                <th className="p-4 text-left text-sm font-semibold text-gray-700">কালার/সাইজ</th>
                <th className="p-4 text-left text-sm font-semibold text-gray-700">স্টক</th>
                <th className="p-4 text-left text-sm font-semibold text-gray-700">বিবরণ</th>
                <th className="p-4 text-left text-sm font-semibold text-gray-700">কার্যক্রম</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {currentItems.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 bg-green-100 rounded-lg flex items-center justify-center">
                        <Package className="h-5 w-5 text-green-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{item.productName}</p>
                        <p className="text-xs text-gray-500">
                          {item.shelf} • Row: {item.row} • Col: {item.column}
                        </p>
                      </div>
                    </div>
                  </td>
                  
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <div className={`p-1 rounded ${
                        locations.find(l => l.id === item.locationId)?.type === 'home' ? 'bg-blue-100' :
                        locations.find(l => l.id === item.locationId)?.type === 'warehouse' ? 'bg-purple-100' :
                        'bg-amber-100'
                      }`}>
                        {getLocationIcon(locations.find(l => l.id === item.locationId)?.type || 'home')}
                      </div>
                      <span className="text-gray-700">{item.location}</span>
                    </div>
                  </td>
                  
                  <td className="p-4">
                    <div className="flex gap-2">
                      {item.color && (
                        <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                          {item.color}
                        </span>
                      )}
                      {item.size && (
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">
                          Size: {item.size}
                        </span>
                      )}
                    </div>
                  </td>
                  
                  <td className="p-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          item.quantity <= 3 ? 'bg-red-100 text-red-700' :
                          item.quantity <= 10 ? 'bg-yellow-100 text-yellow-700' :
                          'bg-green-100 text-green-700'
                        }`}>
                          {item.quantity} পিস
                        </span>
                        {item.quantity <= 3 && (
                          <span className="text-xs text-red-500 font-medium flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            Low Stock!
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Total: {item.totalStock} পিস
                      </p>
                    </div>
                  </td>
                  
                  <td className="p-4">
                    <p className="text-sm text-gray-600 line-clamp-2">{item.description}</p>
                  </td>
                  
                  <td className="p-4">
                    <div className="flex gap-2">
                      <button
                        onClick={() => testStockForItem(item)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="স্টক টেস্ট"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleEditItem(item)}
                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                        title="এডিট"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteItem(item.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        title="ডিলিট"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t flex justify-between items-center">
            <div className="text-sm text-gray-600">
              পৃষ্ঠা {currentPage} of {totalPages} • 
              দেখানো হচ্ছে {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, filteredItems.length)} of {filteredItems.length} আইটেম
            </div>
            <div className="flex gap-2">
              <button
                onClick={goToPrevPage}
                disabled={currentPage === 1}
                className="px-3 py-1 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
              >
                <ChevronLeft className="h-4 w-4" />
                আগের
              </button>
              <div className="flex gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-8 h-8 rounded-lg text-sm ${
                        currentPage === pageNum
                          ? 'bg-green-600 text-white'
                          : 'border border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>
              <button
                onClick={goToNextPage}
                disabled={currentPage === totalPages}
                className="px-3 py-1 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
              >
                পরের
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
        
        {/* Empty State */}
        {filteredItems.length === 0 && !loading && (
          <div className="text-center py-12">
            <Layers className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">Firebase এ কোনো স্টক আইটেম পাওয়া যায়নি</p>
            <p className="text-gray-400 mt-1">নতুন স্টক যোগ করুন শুরু করতে</p>
            <button
              onClick={() => setShowAddForm(true)}
              className="mt-4 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              প্রথম স্টক যোগ করুন
            </button>
          </div>
        )}
        
        {/* Loading State */}
        {loading && (
          <div className="text-center py-12">
            <RefreshCw className="h-12 w-12 text-green-600 animate-spin mx-auto mb-4" />
            <p className="text-gray-700">স্টক আইটেম লোড হচ্ছে...</p>
            <p className="text-gray-500 text-sm mt-1">Firebase থেকে ডেটা আনছে</p>
          </div>
        )}
      </div>

      {/* Mobile Pagination */}
      {totalPages > 1 && (
        <div className="md:hidden bg-white p-4 rounded-xl border border-gray-200 mt-4">
          <div className="flex justify-between items-center">
            <button
              onClick={goToPrevPage}
              disabled={currentPage === 1}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
            >
              <ChevronLeft className="h-4 w-4" />
              আগের
            </button>
            <div className="text-sm text-gray-600">
              পৃষ্ঠা {currentPage} / {totalPages}
            </div>
            <button
              onClick={goToNextPage}
              disabled={currentPage === totalPages}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
            >
              পরের
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="text-center text-xs text-gray-500 mt-2">
            {filteredItems.length} টি আইটেম • ১০টি করে দেখানো হচ্ছে
          </div>
        </div>
      )}

      {/* Firebase Integration Guide */}
      <div className="mt-6 md:mt-8 p-4 md:p-6 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-2xl border border-blue-200">
        <h3 className="font-bold text-lg md:text-xl mb-3 md:mb-4 text-blue-800">📦 Firebase & Invoice সংযোগ গাইড</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
          <div className="p-3 md:p-4 bg-white rounded-lg border border-blue-100">
            <div className="text-blue-600 font-bold text-base md:text-lg mb-2">1. Firebase Storage</div>
            <p className="text-xs md:text-sm text-gray-600">
              সব স্টক ডেটা এখন Firebase Cloud এ সংরক্ষিত
            </p>
            <div className="mt-2 text-xs md:text-sm text-blue-500">
              ✅ Real-time sync<br/>
              ✅ Automatic backup<br/>
              ✅ Multi-device access
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Storage;
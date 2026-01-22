import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, AlertCircle } from 'lucide-react';
import { getProducts, addProduct, updateProduct, deleteProduct } from '../services/firebase';

function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    costPrice: '',
    sellingPrice: '',
    currentStock: '',
    minStock: '',
    description: ''
  });

  // Load products
  useEffect(() => {
    const loadProducts = async () => {
      try {
        setLoading(true);
        const data = await getProducts();
        setProducts(data);
      } catch (error) {
        // ...existing code...
        alert('পণ্য লোড করতে সমস্যা হয়েছে।');
      } finally {
        setLoading(false);
      }
    };
    loadProducts();
  }, []);

  // Handle form submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.sellingPrice) {
      alert('পণ্যের নাম এবং বিক্রয় মূল্য আবশ্যক।');
      return;
    }

    try {
      const productPayload = {
        ...formData,
        costPrice: parseFloat(formData.costPrice) || 0,
        sellingPrice: parseFloat(formData.sellingPrice),
        currentStock: parseInt(formData.currentStock) || 0,
        minStock: parseInt(formData.minStock) || 0
      };

      // ...existing code...

      let newProduct = null;
      if (editingId) {
        // Update existing product
        await updateProduct(editingId, productPayload);
        handleEditProduct(editingId, productPayload);
        alert('পণ্য আপডেট হয়েছে।');
      } else {
        // Add new product
        newProduct = await addProduct(productPayload);
        handleAddProduct(newProduct);
        alert('পণ্য যোগ হয়েছে।');
        // Also add a bulk entry in Storage with color/size/design as N/A
        try {
          const { addStorageItem } = await import('../services/firebase');
          await addStorageItem({
            productId: newProduct.id,
            productName: newProduct.name,
            color: 'N/A',
            size: 'N/A',
            design: 'N/A',
            quantity: newProduct.currentStock,
            totalStock: newProduct.currentStock,
            location: 'বাসা (প্রধান স্টক)',
            locationId: 1,
            description: newProduct.description || '',
            addedDate: new Date().toISOString()
          });
        } catch (e) {
          alert('স্টোরেজ bulk entry যোগ করতে সমস্যা হয়েছে: ' + e.message);
        }
      }
      // Reload products
      const data = await getProducts();
      setProducts(data);
      // Reset form
      setFormData({
        name: '',
        category: '',
        costPrice: '',
        sellingPrice: '',
        currentStock: '',
        minStock: '',
        description: ''
      });
      setShowForm(false);
      setEditingId(null);
    } catch (error) {
      // ...existing code...
      const errorMessage = error.message || 'অজানা ত্রুটি';
      alert(`পণ্য সংরক্ষণে সমস্যা: ${errorMessage}`);
    }
  };

  // Handle edit
  const handleEdit = (product) => {
    setFormData(product);
    setEditingId(product.id);
    setShowForm(true);
  };

  // Handle delete
  const handleDelete = async (id) => {
    if (!window.confirm('এই পণ্য মুছে ফেলতে নিশ্চিত?')) return;
    
    try {
      await deleteProduct(id);
      handleDeleteProduct(id);
      setProducts(products.filter(p => p.id !== id));
      alert('পণ্য মুছে ফেলা হয়েছে।');
    } catch (error) {
      // ...existing code...
      alert('পণ্য মুছতে সমস্যা হয়েছে।');
    }
  };

  // Filter products
  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  function handleAddProduct(newProduct) {
    const products = JSON.parse(localStorage.getItem('products') || '[]');
    const updatedProducts = [newProduct, ...products];
    localStorage.setItem('products', JSON.stringify(updatedProducts));
    localStorage.setItem('lastNotification', `নতুন পণ্য যোগ হয়েছে: ${newProduct.name}`);
  }

  function handleEditProduct(productId, updatedFields) {
    const products = JSON.parse(localStorage.getItem('products') || '[]');
    const updatedProducts = products.map(p => p.id === productId ? { ...p, ...updatedFields } : p);
    localStorage.setItem('products', JSON.stringify(updatedProducts));
    localStorage.setItem('lastNotification', `পণ্য #${productId} আপডেট হয়েছে`);
  }

  function handleDeleteProduct(productId) {
    const products = JSON.parse(localStorage.getItem('products') || '[]');
    const updatedProducts = products.filter(p => p.id !== productId);
    localStorage.setItem('products', JSON.stringify(updatedProducts));
    localStorage.setItem('lastNotification', `পণ্য #${productId} ডিলিট হয়েছে`);
  }

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <div className="inline-block animate-spin">
            <div className="h-8 w-8 border-4 border-amber-600 border-t-transparent rounded-full"></div>
          </div>
          <p className="mt-4 text-gray-600">পণ্য লোড হচ্ছে...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">পণ্য ব্যবস্থাপনা</h1>
        <button
          onClick={() => {
            setFormData({
              name: '',
              category: '',
              costPrice: '',
              sellingPrice: '',
              currentStock: '',
              minStock: '',
              description: ''
            });
            setEditingId(null);
            setShowForm(!showForm);
          }}
          className="bg-amber-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-amber-700"
        >
          <Plus size={20} />
          নতুন পণ্য
        </button>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-3 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="পণ্য খুঁজুন..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-600"
          />
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-white rounded-lg p-6 mb-6 border shadow">
          <h2 className="text-lg font-bold mb-4">
            {editingId ? 'পণ্য সম্পাদনা' : 'নতুন পণ্য যোগ করুন'}
          </h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                পণ্যের নাম *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-600"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ক্যাটেগরি
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({...formData, category: e.target.value})}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-600"
              >
                <option value="">নির্বাচন করুন</option>
                <option value="বুট">বুট</option>
                <option value="জুতা">জুতা</option>
                <option value="বেল্ট">বেল্ট</option>
                <option value="ওয়ালেট">ওয়ালেট</option>
                <option value="ব্যাগ">ব্যাগ</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ক্রয় মূল্য
              </label>
              <input
                type="number"
                value={formData.costPrice}
                onChange={(e) => setFormData({...formData, costPrice: e.target.value})}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                বিক্রয় মূল্য *
              </label>
              <input
                type="number"
                value={formData.sellingPrice}
                onChange={(e) => setFormData({...formData, sellingPrice: e.target.value})}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-600"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                বর্তমান স্টক
              </label>
              <input
                type="number"
                value={formData.currentStock}
                onChange={(e) => setFormData({...formData, currentStock: e.target.value})}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ন্যূনতম স্টক
              </label>
              <input
                type="number"
                value={formData.minStock}
                onChange={(e) => setFormData({...formData, minStock: e.target.value})}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-600"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                বিবরণ
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-600"
                rows="3"
              ></textarea>
            </div>

            <div className="md:col-span-2 flex gap-2">
              <button
                type="submit"
                className="flex-1 bg-amber-600 text-white py-2 rounded-lg hover:bg-amber-700"
              >
                {editingId ? 'আপডেট করুন' : 'যোগ করুন'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}
                className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-400"
              >
                বাতিল করুন
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Products Table */}
      <div className="bg-white rounded-lg border shadow overflow-hidden">
        {filteredProducts.length === 0 ? (
          <div className="p-8 text-center">
            <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-2" />
            <p className="text-gray-600">কোনো পণ্য পাওয়া যায়নি</p>
            <button
              onClick={() => setShowForm(true)}
              className="mt-4 text-amber-600 hover:text-amber-700 font-medium"
            >
              প্রথম পণ্য যোগ করুন
            </button>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">পণ্য নাম</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">ক্যাটেগরি</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">বিক্রয় মূল্য</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">স্টক</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((product) => (
                <tr key={product.id} className="border-b hover:bg-gray-50">
                  <td className="px-6 py-3">{product.name}</td>
                  <td className="px-6 py-3">{product.category || '-'}</td>
                  <td className="px-6 py-3"><span style={{fontSize:'1.3em',fontWeight:'bold'}}>৳</span>{product.sellingPrice}</td>
                  <td className="px-6 py-3">
                    <span className={`px-2 py-1 rounded text-sm font-medium ${
                      (product.currentStock || 0) <= (product.minStock || 0)
                        ? 'bg-red-100 text-red-800'
                        : 'bg-green-100 text-green-800'
                    }`}>
                      {product.currentStock || 0}
                    </span>
                  </td>
                  <td className="px-6 py-3 flex gap-2">
                    <button
                      onClick={() => handleEdit(product)}
                      className="text-blue-600 hover:text-blue-800"
                      title="সম্পাদনা করুন"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button
                      onClick={() => handleDelete(product.id)}
                      className="text-red-600 hover:text-red-800"
                      title="মুছুন"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default Products;

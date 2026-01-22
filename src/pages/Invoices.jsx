import React, { useState, useEffect } from 'react';
import { COLORS } from '../utils/colors';
import { 
  Plus, FileText, Printer, Truck, CheckCircle, 
  XCircle, Search, User, Package, Calendar,
  DollarSign, CreditCard, Tag, X, PackagePlus,
  CheckSquare, Hash, RefreshCw
} from 'lucide-react';
import { updateStockFromInvoice, getProducts, updateProduct } from '../services/firebase';

function Invoices() {
  const [invoices, setInvoices] = useState(() => {
    try {
      const savedInvoices = localStorage.getItem('leatherBizInvoices');
      if (savedInvoices) {
        const parsed = JSON.parse(savedInvoices);
        if (Array.isArray(parsed)) {
          return parsed.map(inv => ({
            ...inv,
            customer: inv.customer || inv.customerName || '',
            phone: inv.phone || inv.customerPhone || '',
          }));
        }
      }
    } catch (e) {
      // Ignore parse errors and fall back to default
    }
    return [
      // ...existing code...
    ];
  });

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedProductDetails, setSelectedProductDetails] = useState({
    size: '',
    color: '',
    design: '',
    description: ''
  });

  const [newInvoice, setNewInvoice] = useState({
    customerName: '',
    customerPhone: '',
    deliveryAddress: '',
    deliveryPartner: 'সুন্দরবন কুরিয়ার',
    deliveryCharge: 0,
    extraCharge: 0,
    discount: 0,
    notes: '',
    productDetails: [],
    products: [],
    totalAmount: 0
  });

  const [allProducts, setAllProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    // Clear all existing invoices from localStorage on mount
    localStorage.removeItem('invoices');
  }, []);

  const loadProducts = async () => {
    const products = await getProducts();
    setAllProducts(products);
  };

  const generateInvoiceId = () => {
    // Find the max numeric ID in invoices, increment by 1
    const maxId = invoices.reduce((max, inv) => {
      const num = parseInt(inv.id, 10);
      return !isNaN(num) && num > max ? num : max;
    }, 0);
    return maxId + 1;
  };

  const handleCreateInvoice = async () => {
    if (!newInvoice.customerName || newInvoice.productDetails.length === 0) {
      alert('গ্রাহক নাম এবং কমপক্ষে একটি পণ্য নির্বাচন করুন');
      return;
    }

    try {
      const deliveryCharge = parseInt(newInvoice.deliveryCharge) || 0;
      const extraCharge = parseInt(newInvoice.extraCharge) || 0;
      const discount = parseInt(newInvoice.discount) || 0;
      const codAmount = newInvoice.totalAmount + deliveryCharge + extraCharge - discount;
      const newInv = {
        id: generateInvoiceId(),
        customer: newInvoice.customerName,
        phone: newInvoice.customerPhone,
        amount: newInvoice.totalAmount,
        deliveryCharge,
        extraCharge,
        discount,
        codAmount,
        status: 'created',
        date: new Date().toISOString().split('T')[0],
        deliveryAddress: newInvoice.deliveryAddress,
        deliveryPartner: newInvoice.deliveryPartner,
        notes: newInvoice.notes,
        items: newInvoice.productDetails.map(p => `${p.productName} (${p.quantity})`),
        productDetails: newInvoice.productDetails
      };

      // Update stock for each product in the invoice
      for (const product of newInvoice.productDetails) {
        await updateStockFromInvoice(product.productName, product.color, product.size, product.quantity);
        
        // Also update total stock on Products page
        const productsData = await getProducts();
        const productToUpdate = productsData.find(p => p.name === product.productName);
        if (productToUpdate) {
          const newStock = (productToUpdate.stock || 0) - product.quantity;
          await updateProduct(productToUpdate.id, { stock: Math.max(0, newStock) });
        }
        // Sync product stock with storage after invoice creation
        try {
          const { getStorageItems } = await import('../services/firebase');
          const { syncProductStockWithStorage } = await import('./Storage');
          const allStorageItems = await getStorageItems();
          if (productToUpdate) {
            await syncProductStockWithStorage(productToUpdate.id, allStorageItems);
          }
        } catch (e) {
          // ...existing code...
        }
      }

      // Add invoice to state
      const updatedInvoices = [...invoices, newInv];
      setInvoices(updatedInvoices);
      localStorage.setItem('leatherBizInvoices', JSON.stringify(updatedInvoices));

      // Print invoice
      setTimeout(() => {
        printInvoice(newInv);
      }, 300);

      alert('ইনভয়েস #' + newInv.id + ' সফলভাবে তৈরি হয়েছে!');
      resetInvoiceForm();
      setShowCreateForm(false);
    } catch (error) {
      // ...existing code...
      alert('ত্রুটি: ' + error.message);
    }
  };

  const resetInvoiceForm = () => {
    setNewInvoice({
      customerName: '',
      customerPhone: '',
      deliveryAddress: '',
      deliveryPartner: 'সুন্দরবন কুরিয়ার',
      deliveryCharge: 0,
      extraCharge: 0,
      discount: 0,
      notes: '',
      productDetails: [],
      products: [],
      totalAmount: 0
    });
    setSelectedProductDetails({ size: '', color: '', description: '' });
  };

  const addProductToInvoice = (product) => {
    if (!selectedProductDetails.size && product.category === 'জুতা') {
      alert('সাইজ নির্বাচন করুন');
      return;
    }

    const price = product.sellingPrice || 0;
    const newProduct = {
      productName: product.name,
      size: selectedProductDetails.size || 'N/A',
      color: selectedProductDetails.color || 'N/A',
      design: selectedProductDetails.design || 'N/A',
      description: selectedProductDetails.description || product.description || '',
      quantity: 1,
      price: price
    };

    const updatedProducts = [...newInvoice.productDetails, newProduct];
    const total = updatedProducts.reduce((sum, p) => sum + (p.price * p.quantity), 0);

    setNewInvoice({
      ...newInvoice,
      productDetails: updatedProducts,
      totalAmount: total
    });

    // Do not reset selectedProductDetails here; let user select next product details
  };

  const removeProductFromInvoice = (index) => {
    const updatedProducts = newInvoice.productDetails.filter((_, i) => i !== index);
    const total = updatedProducts.reduce((sum, p) => sum + (p.price * p.quantity), 0);

    setNewInvoice({
      ...newInvoice,
      productDetails: updatedProducts,
      totalAmount: total
    });
  };

  const updateProductQuantity = (index, quantity) => {
    const updatedProducts = [...newInvoice.productDetails];
    updatedProducts[index].quantity = Math.max(1, quantity);
    const total = updatedProducts.reduce((sum, p) => sum + (p.price * p.quantity), 0);

    setNewInvoice({
      ...newInvoice,
      productDetails: updatedProducts,
      totalAmount: total
    });
  };

  const printInvoice = (invoice) => {
    const printWindow = window.open('', '', 'width=900,height=700');
    const totalAmount = invoice.amount + invoice.deliveryCharge + invoice.extraCharge - invoice.discount;

    printWindow.document.write(`
      <html>
        <head>
          <title>Invoice #${invoice.id}</title>
          <style>
            @page { size: A4; margin: 0.5in; }
            body { font-family: 'Noto Sans', 'SolaimanLipi', Arial, sans-serif; margin: 0; background: #f7f2e7; }
            .brand-header {
              text-align: center;
              padding: 24px 0 10px 0;
            }
            .logo {
              margin-bottom: 8px;
            }
            .logo img {
              height: 48px;
            }
            .brand-title {
              font-size: 2.2rem;
              font-weight: 700;
              color: #8B4513;
              letter-spacing: 2px;
              margin-bottom: 2px;
            }
            .brand-subtitle {
              font-size: 1.1rem;
              color: #7c5a2a;
              margin-bottom: 10px;
            }
            .invoice-title {
              font-size: 1.7rem;
              font-weight: 700;
              color: #8B4513;
              margin-bottom: 10px;
              text-align: left;
              border-bottom: 2px solid #8B4513;
              padding-bottom: 4px;
            }
            .invoice-meta {
              font-size: 1rem;
              color: #7c5a2a;
              margin-bottom: 10px;
              display: flex;
              justify-content: space-between;
            }
            .invoice-table {
              width: 100%;
              border-collapse: collapse;
              margin: 18px 0 10px 0;
              background: #fff;
              border-radius: 8px;
              overflow: hidden;
              box-shadow: 0 2px 8px #0001;
            }
            .invoice-table th, .invoice-table td {
              border: 1px solid #bfa77a;
              padding: 10px 8px;
              text-align: left;
              font-size: 1rem;
            }
            .invoice-table th {
              background: #8B4513;
              color: #fff;
              font-size: 1.1rem;
              font-weight: 700;
              letter-spacing: 1px;
            }
            .invoice-table tr:nth-child(even) td {
              background: #f7ede2;
            }
            .subtotal-row td {
              font-weight: bold;
              background: #f3e1d3;
              color: #8B4513;
            }
            .summary {
              margin-top: 10px;
              font-size: 1.1rem;
              text-align: right;
            }
            .footer {
              margin-top: 18px;
              text-align: center;
              font-size: 1rem;
              color: #8B4513;
              border-top: 1px dashed #D2691E;
              padding-top: 8px;
            }
            .offer {
              margin-top: 18px;
              padding: 10px 8px;
              background: #f7ede2;
              border: 2px dashed #D2691E;
              border-radius: 10px;
              text-align: center;
              font-size: 1.1rem;
              color: #8B4513;
              font-weight: 600;
            }
            .offer .fb {
              color: #1877f2;
              font-weight: 700;
              font-size: 1rem;
              margin-top: 2px;
              display: block;
            }
            .signature {
              margin-top: 18px;
              text-align: left;
              font-size: 1.1rem;
              color: #333;
              font-family: 'SolaimanLipi', 'Noto Sans', Arial, sans-serif;
            }
          </style>
        </head>
        <body>
          <div class="brand-header">
            <div class="logo">
              <img src="https://i.ibb.co/6bQ7QyB/w-logo.png" alt="Leather Wallah Logo" />
            </div>
            <div class="brand-title">Leather Wallah</div>
            <div class="brand-subtitle">Hazaribagh, Dhaka</div>
          </div>
          <div class="invoice-container">
            <div class="invoice-title">INVOICE</div>
            <div class="invoice-meta">
              <span>Invoice #${invoice.id}</span>
              <span>Date: ${invoice.date}</span>
            </div>
            <table class="invoice-table">
              <tr>
                <th>QTY</th>
                <th>Description</th>
                <th>Color</th>
                <th>Size</th>
                <th>Design</th>
                <th>Unit Price</th>
                <th>Amount</th>
              </tr>
              ${invoice.productDetails.map(item => `
                <tr>
                  <td>${item.quantity}</td>
                  <td>${item.productName}</td>
                  <td>${item.color}</td>
                  <td>${item.size}</td>
                  <td>${item.design || item.desine || ''}</td>
                  <td>${item.price}</td>
                  <td>${item.price * item.quantity}</td>
                </tr>
              `).join('')}
            </table>
            <table class="invoice-table">
              <tr class="subtotal-row">
                <td colspan="6">Subtotal</td>
                <td>${invoice.amount}</td>
              </tr>
              <tr>
                <td colspan="6">Sales Tax (0%)</td>
                <td>0</td>
              </tr>
              <tr class="subtotal-row">
                <td colspan="6"><b>Total (৳)</b></td>
                <td><b>${totalAmount}</b></td>
              </tr>
            </table>
            <div class="offer">
              ধন্যবাদ আমাদের সেবা গ্রহন করার জন্যে<br>
              <span style="font-size:0.95rem; color:#333; font-weight:400;">আপনার প্রোডাক্টের সাথে একটি ফটো রিভিউ দিন এবং উপভোগ করুন ৫% বিশেষ ছাড়।
আপনার ফটো রিভিউ প্রকাশ করা হবে আমাদের অফিসিয়াল ফেসবুক পেজে 👇</span>
              <span class="fb">fb.com/leatherwallah</span>
            </div>
            <div class="signature">
              স্বাক্ষর:<br><br>
              <span style="font-family: cursive; font-size:1.3em;"></span>
              <div class="bengali-tips" style="margin-top: 1.2em; font-size: 1.05em; color: #444; background: #fffbe6; border-radius: 6px; padding: 0.7em 1em; border: 1px solid #ffe0b2;">
                <b>বিঃদ্রঃ</b>
                <ul style="margin-top: 0.5em; padding-left: 1.2em;">
                  <li>পণ্য গ্রহণের সময় ভালোভাবে যাচাই করুন।</li>
                  <li>প্রয়োজনে ডেলিভারি ম্যানের সামনে খুলে দেখুন।</li>
                  <li>কোন সমস্যা থাকলে ২৪ ঘণ্টার মধ্যে আমাদের জানাবেন।</li>
                  <li>রিটার্ন/এক্সচেঞ্জের জন্য ইনভয়েসটি সংরক্ষণ করুন।</li>
                </ul>
              </div>
            </div>
            <div class="footer">
              © ${new Date().getFullYear()} Leather Wallah
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const filteredInvoices = invoices.filter(invoice =>
    (invoice.customer && invoice.customer.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (invoice.id && invoice.id.toString().includes(searchTerm))
  );

  const handleStatusChange = (id, newStatus) => {
    let updated = invoices.map(inv => {
      if (inv.id !== id) return inv;
      let updatedInv = { ...inv, status: newStatus };
      // Only run stock logic if status is changing
      // Remove all stock logic except for 'sent' and 'returned' (handled in button)
      if (newStatus === 'cod_collected') {
        updatedInv = { ...updatedInv, status: 'cod_collected', codCollectedDate: new Date().toISOString().split('T')[0] };
      }
      return updatedInv;
    });
    setInvoices(updated);
    localStorage.setItem('leatherBizInvoices', JSON.stringify(updated));
  };

  function handleCODReceived(invoice) {
    // Add COD amount to cash
    const prevCash = Number(localStorage.getItem('cash') || 0);
    const newCash = prevCash + invoice.codAmount;
    localStorage.setItem('cash', newCash);
    localStorage.setItem('lastNotification', `আপডেট সফল! COD অর্ডার #${invoice.id} থেকে ৳${invoice.codAmount} যোগ হয়েছে। বর্তমান নগদ ব্যালেন্স: ৳${newCash}`);
    handleStatusChange(invoice.id, 'cod_collected');
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-amber-900 flex items-center gap-3">
              <FileText className="w-8 h-8 text-amber-700" />
              ইনভয়েস ম্যানেজমেন্ট
            </h1>
            <p className="text-amber-600 mt-2">সমস্ত বিক্রয় এবং ডেলিভারি রেকর্ড</p>
          </div>
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="bg-amber-700 hover:bg-amber-800 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
          >
            <Plus className="w-5 h-5" />
            নতুন ইনভয়েস
          </button>
        </div>

        {/* Create Invoice Form */}
        {showCreateForm && (
          <div className="bg-white rounded-lg shadow-lg p-6 mb-8 border-2 border-amber-200">
            <h2 className="text-2xl font-bold text-amber-900 mb-6 flex items-center gap-2">
              <PackagePlus className="w-6 h-6" />
              নতুন ইনভয়েস তৈরি করুন
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">গ্রাহক নাম *</label>
                <input
                  type="text"
                  value={newInvoice.customerName}
                  onChange={(e) => setNewInvoice({ ...newInvoice, customerName: e.target.value })}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-amber-500"
                  placeholder="গ্রাহকের নাম লিখুন"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">ফোন নম্বর</label>
                <input
                  type="tel"
                  value={newInvoice.customerPhone}
                  onChange={(e) => setNewInvoice({ ...newInvoice, customerPhone: e.target.value })}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-amber-500"
                  placeholder="০১৭১১২২৩৩৪৪"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-2">ডেলিভারি ঠিকানা</label>
                <textarea
                  value={newInvoice.deliveryAddress}
                  onChange={(e) => setNewInvoice({ ...newInvoice, deliveryAddress: e.target.value })}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-amber-500"
                  placeholder="সম্পূর্ণ ডেলিভারি ঠিকানা"
                  rows="3"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">ডেলিভারি পার্টনার</label>
                <select
                  value={newInvoice.deliveryPartner}
                  onChange={(e) => setNewInvoice({ ...newInvoice, deliveryPartner: e.target.value })}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-amber-500"
                >
                  <option>সুন্দরবন কুরিয়ার</option>
                  <option>সাকিব এক্সপ্রেস</option>
                  <option>পাঠাও</option>
                  <option>স্থানীয় ডেলিভারি</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">ডেলিভারি চার্জ</label>
                <input
                  type="number"
                  value={newInvoice.deliveryCharge}
                  onChange={(e) => setNewInvoice({ ...newInvoice, deliveryCharge: parseInt(e.target.value) || 0 })}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-amber-500"
                  placeholder="0"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">অতিরিক্ত চার্জ</label>
                <input
                  type="number"
                  value={newInvoice.extraCharge}
                  onChange={(e) => setNewInvoice({ ...newInvoice, extraCharge: parseInt(e.target.value) || 0 })}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-amber-500"
                  placeholder="0"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">ছাড়</label>
                <input
                  type="number"
                  value={newInvoice.discount}
                  onChange={(e) => setNewInvoice({ ...newInvoice, discount: parseInt(e.target.value) || 0 })}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-amber-500"
                  placeholder="0"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-2">নোটস</label>
                <textarea
                  value={newInvoice.notes}
                  onChange={(e) => setNewInvoice({ ...newInvoice, notes: e.target.value })}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-amber-500"
                  placeholder="অতিরিক্ত নোটস"
                  rows="2"
                />
              </div>
            </div>

            {/* Product Selection */}
            <div className="bg-amber-50 p-4 rounded-lg mb-6 border-2 border-amber-200">
              <h3 className="font-semibold text-amber-900 mb-4 flex items-center gap-2">
                <Package className="w-5 h-5" />
                পণ্য যোগ করুন
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">

                <select
                  onChange={e => {
                    const product = allProducts.find(p => p.id === e.target.value);
                    if (product) {
                      setNewInvoice({ ...newInvoice, selectedProductId: product.id });
                      // Do not add product immediately; wait for user to select size/color/design
                    }
                  }}
                  className="px-3 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-amber-500"
                >
                  <option value="">পণ্য নির্বাচন করুন</option>
                  {allProducts.map(product => (
                    <option key={product.id} value={product.id}>{product.name}</option>
                  ))}
                </select>

                {/* Size Dropdown */}
                <select
                  value={selectedProductDetails.size}
                  onChange={e => setSelectedProductDetails({ ...selectedProductDetails, size: e.target.value })}
                  className="px-3 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-amber-500"
                >
                  <option value="">সাইজ নির্বাচন করুন</option>
                  <option value="38">38</option>
                  <option value="39">39</option>
                  <option value="40">40</option>
                  <option value="41">41</option>
                  <option value="42">42</option>
                  <option value="43">43</option>
                  <option value="44">44</option>
                  <option value="45">45</option>
                  <option value="46">46</option>
                  <option value="L">L</option>
                  <option value="M">M</option>
                  <option value="S">S</option>
                  <option value="N/A">N/A</option>
                </select>

                {/* Color Dropdown */}
                <select
                  value={selectedProductDetails.color}
                  onChange={e => setSelectedProductDetails({ ...selectedProductDetails, color: e.target.value })}
                  className="px-3 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-amber-500"
                >
                  {COLORS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>

                <select
                  value={selectedProductDetails.design}
                  onChange={(e) => setSelectedProductDetails({ ...selectedProductDetails, design: e.target.value })}
                  className="px-3 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-amber-500"
                >
                  <option value="">ডিজাইন নির্বাচন করুন</option>
                  <option value="sidebelt">Sidebelt</option>
                  <option value="non-sidebelt">Non Sidebelt</option>
                  <option value="bothside-elastic">Bothside Elastic</option>
                </select>

                <input
                  type="text"
                  value={selectedProductDetails.description}
                  onChange={(e) => setSelectedProductDetails({ ...selectedProductDetails, description: e.target.value })}
                  placeholder="বিবরণ"
                  className="px-3 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  className="bg-amber-700 hover:bg-amber-800 text-white px-4 py-2 rounded-lg mt-2"
                  onClick={() => {
                    const product = allProducts.find(p => p.id === newInvoice.selectedProductId);
                    if (product) {
                      addProductToInvoice(product);
                      setSelectedProductDetails({ size: '', color: '', design: '', description: '' });
                    } else {
                      alert('পণ্য নির্বাচন করুন');
                    }
                  }}
                >
                  পণ্য যোগ করুন
                </button>
              </div>
            </div>

            {/* Products in Invoice */}
            {newInvoice.productDetails.length > 0 && (
              <div className="mb-6 overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-amber-700 text-white">
                      <th className="border-2 border-amber-700 px-4 py-2 text-left">পণ্য</th>
                      <th className="border-2 border-amber-700 px-4 py-2 text-left">রঙ</th>
                      <th className="border-2 border-amber-700 px-4 py-2 text-left">সাইজ</th>
                      <th className="border-2 border-amber-700 px-4 py-2 text-left">ডিজাইন</th>
                      <th className="border-2 border-amber-700 px-4 py-2 text-center">পরিমাণ</th>
                      <th className="border-2 border-amber-700 px-4 py-2 text-right">দাম</th>
                      <th className="border-2 border-amber-700 px-4 py-2 text-right">সর্বমোট</th>
                      <th className="border-2 border-amber-700 px-4 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {newInvoice.productDetails.map((product, index) => (
                      <tr key={index} className="hover:bg-amber-50">
                        <td className="border-2 border-gray-300 px-4 py-2">{product.productName}</td>
                        <td className="border-2 border-gray-300 px-4 py-2">{product.color}</td>
                        <td className="border-2 border-gray-300 px-4 py-2">{product.size}</td>
                        <td className="border-2 border-gray-300 px-4 py-2">{product.design}</td>
                        <td className="border-2 border-gray-300 px-4 py-2 text-center">
                          <input
                            type="number"
                            value={product.quantity}
                            onChange={(e) => updateProductQuantity(index, parseInt(e.target.value))}
                            className="w-16 px-2 py-1 border-2 border-gray-300 rounded text-center"
                            min="1"
                          />
                        </td>
                        <td className="border-2 border-gray-300 px-4 py-2 text-right">৳{product.price}</td>
                        <td className="border-2 border-gray-300 px-4 py-2 text-right">৳{product.price * product.quantity}</td>
                        <td className="border-2 border-gray-300 px-4 py-2 text-center">
                          <button
                            onClick={() => removeProductFromInvoice(index)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Invoice Summary */}
            <div className="bg-amber-100 p-4 rounded-lg mb-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-gray-700">পণ্যের মোট দাম:</p>
                  <p className="text-2xl font-bold text-amber-900">৳{newInvoice.totalAmount}</p>
                </div>
                <div>
                  <p className="text-gray-700">চূড়ান্ত পরিশোধ:</p>
                  <p className="text-2xl font-bold text-amber-900">
                    ৳{newInvoice.totalAmount + newInvoice.deliveryCharge + newInvoice.extraCharge - newInvoice.discount}
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={handleCreateInvoice}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <CheckCircle className="w-5 h-5" />
                ইনভয়েস তৈরি করুন
              </button>
              <button
                onClick={() => {
                  setShowCreateForm(false);
                  resetInvoiceForm();
                }}
                className="flex-1 bg-gray-500 hover:bg-gray-600 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
              >
                বাতিল করুন
              </button>
            </div>
          </div>
        )}

        {/* Invoices List - cleaned, no test button, no unnecessary text */}
        <div className="space-y-4">
          {((filteredInvoices && filteredInvoices.length > 0) ? filteredInvoices : invoices).map((invoice) => {
            // Defensive: always default missing fields
            const items = Array.isArray(invoice.items) ? invoice.items : [];
            const productDetails = Array.isArray(invoice.productDetails) ? invoice.productDetails : [];
            return (
              <div key={invoice.id} className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-amber-600 hover:shadow-xl transition-shadow">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Hash className="w-5 h-5 text-amber-600" />
                      <h3 className="text-xl font-bold text-amber-900">ইনভয়েস #{invoice.id}</h3>
                    </div>
                    <p className="text-gray-600 flex items-center gap-2 mb-1">
                      <User className="w-4 h-4" />
                      {invoice.customer} - {invoice.phone}
                    </p>
                  </div>
                  <div className="md:text-right flex flex-col items-end gap-2">
                    <p className="text-3xl font-bold text-amber-700 mb-2"><span style={{fontSize:'1.3em',fontWeight:'bold'}}>৳</span>{invoice.codAmount}</p>
                    <div className="flex gap-2 flex-wrap">
                      <button
                        onClick={() => printInvoice(invoice)}
                        className="bg-amber-100 hover:bg-amber-200 text-amber-800 px-3 py-1 rounded flex items-center gap-1 border border-amber-200"
                        title="প্রিন্ট"
                      >
                        <Printer className="w-4 h-4" /> প্রিন্ট
                      </button>
                      {/* Status flow buttons */}
                      {invoice.status === 'created' && (
                        <button
                          onClick={() => handleStatusChange(invoice.id, 'sent')}
                          className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded flex items-center gap-1"
                        >
                          <Truck className="w-4 h-4" /> Sent
                        </button>
                      )}
                      {invoice.status === 'sent' && (
                        <>
                          <button
                            onClick={() => handleStatusChange(invoice.id, 'delivered')}
                            className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded flex items-center gap-1"
                          >
                            <CheckCircle className="w-4 h-4" /> Delivered
                          </button>
                          <button
                            onClick={() => handleStatusChange(invoice.id, 'cancelled')}
                            className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded flex items-center gap-1"
                          >
                            <XCircle className="w-4 h-4" /> Cancel
                          </button>
                        </>
                      )}
                      {invoice.status === 'delivered' && (
                        <button
                          onClick={() => handleCODReceived(invoice)}
                          className="bg-amber-700 hover:bg-amber-800 text-white px-3 py-1 rounded flex items-center gap-1"
                        >
                          <DollarSign className="w-4 h-4" /> COD Received
                        </button>
                      )}
                      {invoice.status === 'cancelled' && (
                        <button
                          onClick={async () => {
                            // Return stock for each product
                            for (const product of invoice.productDetails) {
                              await updateStockFromInvoice(product.productName, product.color, product.size, -product.quantity);
                            }
                            handleStatusChange(invoice.id, 'returned');
                          }}
                          className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-1 rounded flex items-center gap-1"
                        >
                          <RefreshCw className="w-4 h-4" /> Return
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                {/* Invoice Items Preview */}
                <div className="mt-4 pt-4 border-t-2 border-gray-200">
                  <p className="text-sm font-semibold text-gray-700 mb-2">পণ্যসমূহ:</p>
                  <div className="flex flex-wrap gap-2">
                    {items.map((item, index) => (
                      <span key={index} className="bg-amber-100 text-amber-900 px-3 py-1 rounded-full text-sm">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
                {/* Invoice Details */}
                {(invoice.deliveryCharge > 0 || invoice.extraCharge > 0 || invoice.discount > 0) && (
                  <div className="mt-4 pt-4 border-t-2 border-gray-200 text-sm text-gray-600">
                    <div className="grid grid-cols-3 gap-4">
                      {invoice.deliveryCharge > 0 && <p>ডেলিভারি: ৳{invoice.deliveryCharge}</p>}
                      {invoice.extraCharge > 0 && <p>অতিরিক্ত: ৳{invoice.extraCharge}</p>}
                      {invoice.discount > 0 && <p>ছাড়: -৳{invoice.discount}</p>}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default Invoices;

import { useState, useEffect, useRef } from 'react';
import { Product, CartItem, Transaction, AIChatMessage, Page } from './types';
import { getProducts, saveProducts, getTransactions, saveTransaction, getSettings, saveSettings, formatCurrency, generateDemoTransactions } from './store';
import { getAIResponse } from './aiAssistant';
import { v4 as uuidv4 } from 'uuid';
import {
  ShoppingCart, Package, BarChart3, Bot, Settings, LayoutDashboard,
  Plus, Minus, Trash2, Search, CreditCard, Wallet, Smartphone,
  TrendingUp, TrendingDown, DollarSign, Users, AlertTriangle,
  CheckCircle, X, Download, Calendar, Filter, ChevronDown,
  Receipt, Star, Zap, Info, ArrowRight, RefreshCw, Edit, Save
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts';

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [showPayment, setShowPayment] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [lastTransaction, setLastTransaction] = useState<Transaction | null>(null);
  const [cartDiscount, setCartDiscount] = useState(0);
  const [aiMessages, setAiMessages] = useState<AIChatMessage[]>([]);
  const [aiInput, setAiInput] = useState('');
  const [settings, setSettings] = useState(getSettings());
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [reportPeriod, setReportPeriod] = useState<'today' | 'week' | 'month'>('today');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prods = getProducts();
    setProducts(prods);
    let txs = getTransactions();
    if (txs.length === 0) {
      txs = generateDemoTransactions();
    }
    setTransactions(txs);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [aiMessages]);

  const categories = ['Semua', ...Array.from(new Set(products.map(p => p.category)))];
  const filteredProducts = products.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchCategory = selectedCategory === 'Semua' || p.category === selectedCategory;
    return matchSearch && matchCategory;
  });

  // Cart functions
  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1, discount: 0 }];
    });
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.product.id === productId) {
        const newQty = item.quantity + delta;
        if (newQty <= 0) return item;
        if (newQty > item.product.stock) return item;
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  const cartSubtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const cartTax = Math.round((cartSubtotal - cartDiscount) * (settings.taxRate / 100));
  const cartTotal = cartSubtotal - cartDiscount + cartTax;

  // Payment
  const processPayment = (method: 'cash' | 'card' | 'ewallet', amountPaid: number) => {
    const transaction: Transaction = {
      id: uuidv4(),
      items: [...cart],
      subtotal: cartSubtotal,
      discount: cartDiscount,
      tax: cartTax,
      total: cartTotal,
      paymentMethod: method,
      amountPaid,
      change: method === 'cash' ? amountPaid - cartTotal : 0,
      date: new Date().toISOString(),
      cashierName: settings.cashierName,
    };

    // Update stock
    const updatedProducts = products.map(p => {
      const cartItem = cart.find(item => item.product.id === p.id);
      if (cartItem) {
        return { ...p, stock: p.stock - cartItem.quantity };
      }
      return p;
    });

    setProducts(updatedProducts);
    saveProducts(updatedProducts);
    saveTransaction(transaction);
    setTransactions(prev => [...prev, transaction]);
    setLastTransaction(transaction);
    setCart([]);
    setCartDiscount(0);
    setShowPayment(false);
    setShowReceipt(true);
  };

  // AI Chat
  const sendAiMessage = () => {
    if (!aiInput.trim()) return;
    
    const userMsg: AIChatMessage = {
      id: uuidv4(),
      role: 'user',
      content: aiInput,
      timestamp: new Date().toISOString(),
    };
    
    setAiMessages(prev => [...prev, userMsg]);
    
    setTimeout(() => {
      const response = getAIResponse(aiInput, transactions, products);
      const aiMsg: AIChatMessage = {
        id: uuidv4(),
        role: 'assistant',
        content: response,
        timestamp: new Date().toISOString(),
      };
      setAiMessages(prev => [...prev, aiMsg]);
    }, 500);
    
    setAiInput('');
  };

  // Dashboard stats
  const todayTx = transactions.filter(t => new Date(t.date).toDateString() === new Date().toDateString());
  const todayRevenue = todayTx.reduce((sum, t) => sum + t.total, 0);
  const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
  const weekTx = transactions.filter(t => new Date(t.date) >= weekAgo);
  const weekRevenue = weekTx.reduce((sum, t) => sum + t.total, 0);
  const lowStockProducts = products.filter(p => p.stock < 15);

  // Report data
  const getReportData = () => {
    let filtered = transactions;
    if (reportPeriod === 'today') {
      filtered = todayTx;
    } else if (reportPeriod === 'week') {
      filtered = weekTx;
    } else {
      const monthAgo = new Date(); monthAgo.setDate(monthAgo.getDate() - 30);
      filtered = transactions.filter(t => new Date(t.date) >= monthAgo);
    }
    return filtered;
  };

  const reportTx = getReportData();
  const reportRevenue = reportTx.reduce((sum, t) => sum + t.total, 0);
  const reportItems = reportTx.reduce((sum, t) => sum + t.items.reduce((s, i) => s + i.quantity, 0), 0);

  // Chart data
  const dailySalesData = () => {
    const days: Record<string, number> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' });
      days[key] = 0;
    }
    transactions.forEach(t => {
      const d = new Date(t.date);
      const key = d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' });
      if (key in days) days[key] += t.total;
    });
    return Object.entries(days).map(([name, total]) => ({ name, total }));
  };

  const paymentMethodData = () => {
    const methods = { cash: 0, card: 0, ewallet: 0 };
    reportTx.forEach(t => { methods[t.paymentMethod]++; });
    return [
      { name: 'Tunai', value: methods.cash, color: '#10b981' },
      { name: 'Kartu', value: methods.card, color: '#3b82f6' },
      { name: 'E-Wallet', value: methods.ewallet, color: '#8b5cf6' },
    ];
  };

  const topProductsData = () => {
    const productSales: Record<string, { name: string; qty: number }> = {};
    reportTx.forEach(t => {
      t.items.forEach(item => {
        if (!productSales[item.product.id]) {
          productSales[item.product.id] = { name: item.product.name, qty: 0 };
        }
        productSales[item.product.id].qty += item.quantity;
      });
    });
    return Object.values(productSales).sort((a, b) => b.qty - a.qty).slice(0, 6);
  };

  // Sidebar navigation
  const navItems = [
    { id: 'dashboard' as Page, icon: LayoutDashboard, label: 'Dashboard' },
    { id: 'pos' as Page, icon: ShoppingCart, label: 'Kasir (POS)' },
    { id: 'products' as Page, icon: Package, label: 'Produk' },
    { id: 'reports' as Page, icon: BarChart3, label: 'Laporan' },
    { id: 'ai-assistant' as Page, icon: Bot, label: 'AI Assistant' },
    { id: 'settings' as Page, icon: Settings, label: 'Pengaturan' },
  ];

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col shadow-sm">
        <div className="p-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-gray-800 text-sm">{settings.storeName}</h1>
              <p className="text-xs text-gray-500">Sistem Kasir Pintar</p>
            </div>
          </div>
        </div>
        
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setCurrentPage(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                currentPage === item.id
                  ? 'bg-blue-50 text-blue-700 shadow-sm'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-800'
              }`}
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-100">
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-3">
            <p className="text-xs font-medium text-blue-700">💡 Tips</p>
            <p className="text-xs text-gray-600 mt-1">Gunakan AI Assistant untuk analisis otomatis!</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {/* DASHBOARD */}
        {currentPage === 'dashboard' && (
          <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">Dashboard</h2>
                <p className="text-gray-500 text-sm mt-1">Ringkasan performa toko Anda</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500">{new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                <p className="text-xs text-gray-400">Kasir: {settings.cashierName}</p>
              </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Pendapatan Hari Ini</p>
                    <p className="text-2xl font-bold text-gray-800 mt-1">{formatCurrency(todayRevenue)}</p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-green-600" />
                  </div>
                </div>
                <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" /> {todayTx.length} transaksi
                </p>
              </div>

              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Total Transaksi</p>
                    <p className="text-2xl font-bold text-gray-800 mt-1">{transactions.length}</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <Receipt className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
                <p className="text-xs text-blue-600 mt-2 flex items-center gap-1">
                  <Users className="w-3 h-3" /> {weekTx.length} minggu ini
                </p>
              </div>

              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Pendapatan Minggu Ini</p>
                    <p className="text-2xl font-bold text-gray-800 mt-1">{formatCurrency(weekRevenue)}</p>
                  </div>
                  <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-purple-600" />
                  </div>
                </div>
                <p className="text-xs text-purple-600 mt-2">7 hari terakhir</p>
              </div>

              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Produk Stok Menipis</p>
                    <p className="text-2xl font-bold text-gray-800 mt-1">{lowStockProducts.length}</p>
                  </div>
                  <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6 text-orange-600" />
                  </div>
                </div>
                <p className="text-xs text-orange-600 mt-2">Perlu restock segera</p>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <h3 className="font-semibold text-gray-800 mb-4">📈 Penjualan 7 Hari Terakhir</h3>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={dailySalesData()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${(v/1000)}k`} />
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                    <Bar dataKey="total" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <h3 className="font-semibold text-gray-800 mb-4">💳 Metode Pembayaran</h3>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie data={paymentMethodData()} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                      {paymentMethodData().map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <h3 className="font-semibold text-gray-800 mb-4">⚡ Aksi Cepat</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <button onClick={() => setCurrentPage('pos')} className="flex items-center gap-3 p-4 bg-blue-50 rounded-xl hover:bg-blue-100 transition">
                  <ShoppingCart className="w-5 h-5 text-blue-600" />
                  <span className="text-sm font-medium text-blue-700">Mulai Kasir</span>
                </button>
                <button onClick={() => setCurrentPage('reports')} className="flex items-center gap-3 p-4 bg-purple-50 rounded-xl hover:bg-purple-100 transition">
                  <BarChart3 className="w-5 h-5 text-purple-600" />
                  <span className="text-sm font-medium text-purple-700">Lihat Laporan</span>
                </button>
                <button onClick={() => setCurrentPage('ai-assistant')} className="flex items-center gap-3 p-4 bg-green-50 rounded-xl hover:bg-green-100 transition">
                  <Bot className="w-5 h-5 text-green-600" />
                  <span className="text-sm font-medium text-green-700">AI Assistant</span>
                </button>
                <button onClick={() => setCurrentPage('products')} className="flex items-center gap-3 p-4 bg-orange-50 rounded-xl hover:bg-orange-100 transition">
                  <Package className="w-5 h-5 text-orange-600" />
                  <span className="text-sm font-medium text-orange-700">Kelola Produk</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* POS PAGE */}
        {currentPage === 'pos' && (
          <div className="flex h-full">
            {/* Product List */}
            <div className="flex-1 p-5 overflow-auto">
              <div className="mb-4">
                <h2 className="text-xl font-bold text-gray-800">Kasir (POS)</h2>
                <p className="text-sm text-gray-500">Pilih produk untuk ditambahkan ke keranjang</p>
              </div>

              {/* Search & Filter */}
              <div className="flex gap-3 mb-4">
                <div className="flex-1 relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Cari produk..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex gap-1 bg-white border border-gray-200 rounded-xl p-1">
                  {categories.map(cat => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                        selectedCategory === cat ? 'bg-blue-500 text-white' : 'text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Products Grid */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {filteredProducts.map(product => (
                  <button
                    key={product.id}
                    onClick={() => addToCart(product)}
                    disabled={product.stock === 0}
                    className={`p-4 bg-white rounded-xl border border-gray-100 text-left hover:shadow-md hover:border-blue-200 transition-all ${
                      product.stock === 0 ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    <div className="w-full h-16 bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg mb-3 flex items-center justify-center">
                      <Package className="w-6 h-6 text-gray-400" />
                    </div>
                    <h4 className="font-medium text-sm text-gray-800 truncate">{product.name}</h4>
                    <p className="text-blue-600 font-bold text-sm mt-1">{formatCurrency(product.price)}</p>
                    <p className={`text-xs mt-1 ${product.stock < 10 ? 'text-red-500' : 'text-gray-400'}`}>
                      Stok: {product.stock}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Cart */}
            <div className="w-96 bg-white border-l border-gray-200 flex flex-col">
              <div className="p-4 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-gray-800 flex items-center gap-2">
                    <ShoppingCart className="w-5 h-5" />
                    Keranjang ({cart.length})
                  </h3>
                  {cart.length > 0 && (
                    <button onClick={() => setCart([])} className="text-xs text-red-500 hover:text-red-700">
                      Kosongkan
                    </button>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-auto p-4 space-y-3">
                {cart.length === 0 ? (
                  <div className="text-center py-12">
                    <ShoppingCart className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-sm text-gray-400">Keranjang kosong</p>
                    <p className="text-xs text-gray-300 mt-1">Klik produk untuk menambahkan</p>
                  </div>
                ) : (
                  cart.map(item => (
                    <div key={item.product.id} className="bg-gray-50 rounded-xl p-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="text-sm font-medium text-gray-800">{item.product.name}</h4>
                          <p className="text-xs text-gray-500">{formatCurrency(item.product.price)} x {item.quantity}</p>
                        </div>
                        <button onClick={() => removeFromCart(item.product.id)} className="text-red-400 hover:text-red-600 p-1">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-2">
                          <button onClick={() => updateCartQty(item.product.id, -1)} className="w-7 h-7 bg-white border border-gray-200 rounded-lg flex items-center justify-center hover:bg-gray-100">
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-sm font-medium w-8 text-center">{item.quantity}</span>
                          <button onClick={() => updateCartQty(item.product.id, 1)} className="w-7 h-7 bg-white border border-gray-200 rounded-lg flex items-center justify-center hover:bg-gray-100">
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <p className="text-sm font-bold text-gray-800">{formatCurrency(item.product.price * item.quantity)}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Cart Summary */}
              {cart.length > 0 && (
                <div className="p-4 border-t border-gray-100 space-y-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      placeholder="Diskon (Rp)"
                      value={cartDiscount || ''}
                      onChange={e => setCartDiscount(Number(e.target.value) || 0)}
                      className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal</span>
                      <span>{formatCurrency(cartSubtotal)}</span>
                    </div>
                    {cartDiscount > 0 && (
                      <div className="flex justify-between text-green-600">
                        <span>Diskon</span>
                        <span>-{formatCurrency(cartDiscount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-gray-600">
                      <span>Pajak ({settings.taxRate}%)</span>
                      <span>{formatCurrency(cartTax)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-lg text-gray-800 pt-2 border-t">
                      <span>Total</span>
                      <span>{formatCurrency(cartTotal)}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowPayment(true)}
                    className="w-full py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-medium hover:from-blue-600 hover:to-blue-700 transition shadow-lg shadow-blue-500/25"
                  >
                    Bayar Sekarang
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PRODUCTS PAGE */}
        {currentPage === 'products' && (
          <div className="p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">Manajemen Produk</h2>
                <p className="text-sm text-gray-500 mt-1">Kelola produk, stok, dan harga</p>
              </div>
              <button
                onClick={() => { setEditingProduct(null); setShowProductForm(true); }}
                className="flex items-center gap-2 px-4 py-2.5 bg-blue-500 text-white rounded-xl text-sm font-medium hover:bg-blue-600 transition"
              >
                <Plus className="w-4 h-4" /> Tambah Produk
              </button>
            </div>

            {/* Product Form Modal */}
            {showProductForm && (
              <ProductFormModal
                product={editingProduct}
                onSave={(product) => {
                  let updated: Product[];
                  if (editingProduct) {
                    updated = products.map(p => p.id === product.id ? product : p);
                  } else {
                    updated = [...products, { ...product, id: uuidv4() }];
                  }
                  setProducts(updated);
                  saveProducts(updated);
                  setShowProductForm(false);
                }}
                onClose={() => setShowProductForm(false)}
              />
            )}

            {/* Products Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Produk</th>
                      <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Kategori</th>
                      <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Harga</th>
                      <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Stok</th>
                      <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {products.map(product => (
                      <tr key={product.id} className="hover:bg-gray-50">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-gray-100 rounded-lg flex items-center justify-center">
                              <Package className="w-4 h-4 text-gray-500" />
                            </div>
                            <span className="text-sm font-medium text-gray-800">{product.name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <span className="px-2 py-1 bg-gray-100 rounded-md text-xs text-gray-600">{product.category}</span>
                        </td>
                        <td className="px-5 py-3 text-sm text-gray-800">{formatCurrency(product.price)}</td>
                        <td className="px-5 py-3">
                          <span className={`text-sm font-medium ${product.stock < 10 ? 'text-red-600' : product.stock < 20 ? 'text-orange-600' : 'text-green-600'}`}>
                            {product.stock}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex gap-2">
                            <button
                              onClick={() => { setEditingProduct(product); setShowProductForm(true); }}
                              className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-lg"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                const updated = products.filter(p => p.id !== product.id);
                                setProducts(updated);
                                saveProducts(updated);
                              }}
                              className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* REPORTS PAGE */}
        {currentPage === 'reports' && (
          <div className="p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">Laporan Penjualan</h2>
                <p className="text-sm text-gray-500 mt-1">Analisis performa penjualan toko</p>
              </div>
              <div className="flex gap-2 bg-white border border-gray-200 rounded-xl p-1">
                {(['today', 'week', 'month'] as const).map(period => (
                  <button
                    key={period}
                    onClick={() => setReportPeriod(period)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                      reportPeriod === period ? 'bg-blue-500 text-white' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {period === 'today' ? 'Hari Ini' : period === 'week' ? 'Minggu Ini' : 'Bulan Ini'}
                  </button>
                ))}
              </div>
            </div>

            {/* Report Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <p className="text-sm text-gray-500">Total Pendapatan</p>
                <p className="text-2xl font-bold text-gray-800 mt-1">{formatCurrency(reportRevenue)}</p>
                <p className="text-xs text-gray-400 mt-2">{reportTx.length} transaksi</p>
              </div>
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <p className="text-sm text-gray-500">Total Item Terjual</p>
                <p className="text-2xl font-bold text-gray-800 mt-1">{reportItems}</p>
                <p className="text-xs text-gray-400 mt-2">Rata-rata {reportTx.length > 0 ? Math.round(reportItems / reportTx.length) : 0} item/transaksi</p>
              </div>
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <p className="text-sm text-gray-500">Rata-rata per Transaksi</p>
                <p className="text-2xl font-bold text-gray-800 mt-1">{formatCurrency(reportTx.length > 0 ? reportRevenue / reportTx.length : 0)}</p>
                <p className="text-xs text-gray-400 mt-2">Nilai transaksi rata-rata</p>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <h3 className="font-semibold text-gray-800 mb-4">📊 Penjualan Harian</h3>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={dailySalesData()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${(v/1000)}k`} />
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                    <Line type="monotone" dataKey="total" stroke="#3b82f6" strokeWidth={3} dot={{ fill: '#3b82f6', r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <h3 className="font-semibold text-gray-800 mb-4">🏆 Produk Terlaris</h3>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={topProductsData()} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis type="number" tick={{ fontSize: 12 }} />
                    <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={100} />
                    <Tooltip />
                    <Bar dataKey="qty" fill="#8b5cf6" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Transaction History */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <h3 className="font-semibold text-gray-800 mb-4">📋 Riwayat Transaksi</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="text-left px-4 py-2 text-xs font-medium text-gray-500">Waktu</th>
                      <th className="text-left px-4 py-2 text-xs font-medium text-gray-500">Item</th>
                      <th className="text-left px-4 py-2 text-xs font-medium text-gray-500">Total</th>
                      <th className="text-left px-4 py-2 text-xs font-medium text-gray-500">Pembayaran</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {reportTx.slice(-20).reverse().map(tx => (
                      <tr key={tx.id} className="hover:bg-gray-50">
                        <td className="px-4 py-2 text-sm text-gray-600">
                          {new Date(tx.date).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-800">
                          {tx.items.map(i => i.product.name).join(', ').substring(0, 40)}...
                        </td>
                        <td className="px-4 py-2 text-sm font-medium text-gray-800">{formatCurrency(tx.total)}</td>
                        <td className="px-4 py-2">
                          <span className={`px-2 py-1 rounded-md text-xs font-medium ${
                            tx.paymentMethod === 'cash' ? 'bg-green-100 text-green-700' :
                            tx.paymentMethod === 'card' ? 'bg-blue-100 text-blue-700' :
                            'bg-purple-100 text-purple-700'
                          }`}>
                            {tx.paymentMethod === 'cash' ? '💵 Tunai' : tx.paymentMethod === 'card' ? '💳 Kartu' : '📱 E-Wallet'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* AI ASSISTANT PAGE */}
        {currentPage === 'ai-assistant' && (
          <div className="flex flex-col h-full">
            <div className="p-5 border-b border-gray-100 bg-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-green-400 to-blue-500 rounded-xl flex items-center justify-center">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-800">AI Assistant (Claude-Based)</h2>
                  <p className="text-xs text-gray-500">Tanya apapun tentang toko Anda • Analisis otomatis • Prediksi penjualan</p>
                </div>
              </div>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-auto p-5 space-y-4">
              {aiMessages.length === 0 && (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-gradient-to-br from-green-100 to-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Bot className="w-8 h-8 text-blue-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-800">Halo! Saya AI Assistant Anda 🤖</h3>
                  <p className="text-sm text-gray-500 mt-2 max-w-md mx-auto">
                    Saya bisa membantu menganalisis penjualan, mengecek stok, memberikan tips, dan membuat prediksi. Coba tanyakan sesuatu!
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center mt-6 max-w-lg mx-auto">
                    {['Bagaimana penjualan hari ini?', 'Produk apa yang paling laris?', 'Bagaimana status stok?', 'Beri saya tips kasir'].map(q => (
                      <button
                        key={q}
                        onClick={() => { setAiInput(q); }}
                        className="px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-600 hover:bg-blue-50 hover:border-blue-200 transition"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {aiMessages.map(msg => (
                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[70%] rounded-2xl px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-blue-500 text-white'
                      : 'bg-white border border-gray-100 shadow-sm'
                  }`}>
                    <div className={`text-sm whitespace-pre-line ${msg.role === 'user' ? 'text-white' : 'text-gray-700'}`}>
                      {msg.content.split('**').map((part, i) => 
                        i % 2 === 1 ? <strong key={i}>{part}</strong> : <span key={i}>{part}</span>
                      )}
                    </div>
                    <p className={`text-xs mt-1 ${msg.role === 'user' ? 'text-blue-200' : 'text-gray-400'}`}>
                      {new Date(msg.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            {/* Chat Input */}
            <div className="p-4 border-t border-gray-100 bg-white">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={aiInput}
                  onChange={e => setAiInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && sendAiMessage()}
                  placeholder="Tanya AI Assistant... (contoh: 'Bagaimana penjualan hari ini?')"
                  className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={sendAiMessage}
                  disabled={!aiInput.trim()}
                  className="px-5 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-xl font-medium hover:from-blue-600 hover:to-purple-600 transition disabled:opacity-50"
                >
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SETTINGS PAGE */}
        {currentPage === 'settings' && (
          <div className="p-6 space-y-5 max-w-2xl">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">Pengaturan</h2>
              <p className="text-sm text-gray-500 mt-1">Konfigurasi sistem kasir Anda</p>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama Toko</label>
                <input
                  type="text"
                  value={settings.storeName}
                  onChange={e => setSettings({ ...settings, storeName: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama Kasir</label>
                <input
                  type="text"
                  value={settings.cashierName}
                  onChange={e => setSettings({ ...settings, cashierName: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Pajak (%)</label>
                <input
                  type="number"
                  value={settings.taxRate}
                  onChange={e => setSettings({ ...settings, taxRate: Number(e.target.value) })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Footer Struk</label>
                <textarea
                  value={settings.receiptFooter}
                  onChange={e => setSettings({ ...settings, receiptFooter: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={2}
                />
              </div>
              <button
                onClick={() => { saveSettings(settings); alert('Pengaturan berhasil disimpan! ✅'); }}
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-500 text-white rounded-xl text-sm font-medium hover:bg-blue-600 transition"
              >
                <Save className="w-4 h-4" /> Simpan Pengaturan
              </button>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h3 className="font-semibold text-gray-800 mb-3">🗑️ Reset Data</h3>
              <p className="text-sm text-gray-500 mb-4">Hapus semua data transaksi dan kembalikan ke kondisi awal.</p>
              <button
                onClick={() => {
                  if (confirm('Yakin ingin menghapus semua data transaksi?')) {
                    localStorage.clear();
                    window.location.reload();
                  }
                }}
                className="px-4 py-2 bg-red-50 text-red-600 rounded-xl text-sm font-medium hover:bg-red-100 transition"
              >
                Reset Semua Data
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Payment Modal */}
      {showPayment && (
        <PaymentModal
          total={cartTotal}
          onPay={processPayment}
          onClose={() => setShowPayment(false)}
        />
      )}

      {/* Receipt Modal */}
      {showReceipt && lastTransaction && (
        <ReceiptModal
          transaction={lastTransaction}
          storeName={settings.storeName}
          footer={settings.receiptFooter}
          onClose={() => setShowReceipt(false)}
        />
      )}
    </div>
  );
}

// Payment Modal Component
function PaymentModal({ total, onPay, onClose }: { total: number; onPay: (method: 'cash' | 'card' | 'ewallet', amount: number) => void; onClose: () => void }) {
  const [method, setMethod] = useState<'cash' | 'card' | 'ewallet'>('cash');
  const [cashAmount, setCashAmount] = useState('');
  const quickAmounts = [10000, 20000, 50000, 100000, 200000];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-gray-800">Pembayaran</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="text-center mb-5">
          <p className="text-sm text-gray-500">Total Pembayaran</p>
          <p className="text-3xl font-bold text-blue-600">{formatCurrency(total)}</p>
        </div>

        {/* Payment Methods */}
        <div className="grid grid-cols-3 gap-2 mb-5">
          <button
            onClick={() => setMethod('cash')}
            className={`p-3 rounded-xl border-2 text-center transition ${method === 'cash' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}
          >
            <Wallet className="w-5 h-5 mx-auto mb-1 text-green-600" />
            <span className="text-xs font-medium">Tunai</span>
          </button>
          <button
            onClick={() => setMethod('card')}
            className={`p-3 rounded-xl border-2 text-center transition ${method === 'card' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}
          >
            <CreditCard className="w-5 h-5 mx-auto mb-1 text-blue-600" />
            <span className="text-xs font-medium">Kartu</span>
          </button>
          <button
            onClick={() => setMethod('ewallet')}
            className={`p-3 rounded-xl border-2 text-center transition ${method === 'ewallet' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}
          >
            <Smartphone className="w-5 h-5 mx-auto mb-1 text-purple-600" />
            <span className="text-xs font-medium">E-Wallet</span>
          </button>
        </div>

        {method === 'cash' && (
          <div className="space-y-3 mb-5">
            <div>
              <label className="text-sm text-gray-600 mb-1 block">Jumlah Uang</label>
              <input
                type="number"
                value={cashAmount}
                onChange={e => setCashAmount(e.target.value)}
                placeholder="Masukkan jumlah uang..."
                className="w-full px-4 py-3 border border-gray-200 rounded-xl text-lg font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
            </div>
            <div className="grid grid-cols-5 gap-2">
              {quickAmounts.map(amount => (
                <button
                  key={amount}
                  onClick={() => setCashAmount(String(amount))}
                  className="py-2 bg-gray-100 rounded-lg text-xs font-medium hover:bg-gray-200 transition"
                >
                  {(amount / 1000)}k
                </button>
              ))}
            </div>
            {Number(cashAmount) >= total && (
              <div className="bg-green-50 rounded-xl p-3 text-center">
                <p className="text-sm text-green-700">Kembalian: <strong>{formatCurrency(Number(cashAmount) - total)}</strong></p>
              </div>
            )}
          </div>
        )}

        {method !== 'cash' && (
          <div className="bg-blue-50 rounded-xl p-4 mb-5 text-center">
            <p className="text-sm text-blue-700">Pembayaran non-tunai akan langsung diproses sebesar {formatCurrency(total)}</p>
          </div>
        )}

        <button
          onClick={() => {
            const amount = method === 'cash' ? Number(cashAmount) : total;
            if (method === 'cash' && amount < total) return;
            onPay(method, amount);
          }}
          disabled={method === 'cash' && Number(cashAmount) < total}
          className="w-full py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-medium hover:from-green-600 hover:to-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <CheckCircle className="w-5 h-5 inline mr-2" />
          Konfirmasi Pembayaran
        </button>
      </div>
    </div>
  );
}

// Receipt Modal Component
function ReceiptModal({ transaction, storeName, footer, onClose }: { transaction: Transaction; storeName: string; footer: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-sm p-6">
        <div className="text-center mb-4">
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <CheckCircle className="w-6 h-6 text-green-600" />
          </div>
          <h3 className="text-lg font-bold text-gray-800">Pembayaran Berhasil!</h3>
        </div>

        <div className="bg-gray-50 rounded-xl p-4 font-mono text-xs space-y-2 mb-4">
          <div className="text-center border-b border-dashed border-gray-300 pb-2 mb-2">
            <p className="font-bold text-sm">{storeName}</p>
            <p className="text-gray-500">{new Date(transaction.date).toLocaleString('id-ID')}</p>
            <p className="text-gray-500">Kasir: {transaction.cashierName}</p>
          </div>
          
          {transaction.items.map((item, i) => (
            <div key={i} className="flex justify-between">
              <span>{item.product.name} x{item.quantity}</span>
              <span>{formatCurrency(item.product.price * item.quantity)}</span>
            </div>
          ))}
          
          <div className="border-t border-dashed border-gray-300 pt-2 mt-2 space-y-1">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatCurrency(transaction.subtotal)}</span></div>
            {transaction.discount > 0 && <div className="flex justify-between text-green-600"><span>Diskon</span><span>-{formatCurrency(transaction.discount)}</span></div>}
            <div className="flex justify-between"><span>Pajak</span><span>{formatCurrency(transaction.tax)}</span></div>
            <div className="flex justify-between font-bold text-sm border-t border-dashed border-gray-300 pt-1 mt-1"><span>TOTAL</span><span>{formatCurrency(transaction.total)}</span></div>
            <div className="flex justify-between"><span>Bayar ({transaction.paymentMethod === 'cash' ? 'Tunai' : transaction.paymentMethod === 'card' ? 'Kartu' : 'E-Wallet'})</span><span>{formatCurrency(transaction.amountPaid)}</span></div>
            {transaction.change > 0 && <div className="flex justify-between"><span>Kembali</span><span>{formatCurrency(transaction.change)}</span></div>}
          </div>

          <div className="text-center border-t border-dashed border-gray-300 pt-2 mt-2">
            <p>{footer}</p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-3 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600 transition"
        >
          Selesai
        </button>
      </div>
    </div>
  );
}

// Product Form Modal
function ProductFormModal({ product, onSave, onClose }: { product: Product | null; onSave: (p: Product) => void; onClose: () => void }) {
  const [form, setForm] = useState<Product>(product || { id: '', name: '', price: 0, stock: 0, category: 'Makanan' });

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-gray-800">{product ? 'Edit Produk' : 'Tambah Produk Baru'}</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nama Produk</label>
            <input
              type="text"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Masukkan nama produk"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
            <select
              value={form.category}
              onChange={e => setForm({ ...form, category: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="Makanan">Makanan</option>
              <option value="Minuman">Minuman</option>
              <option value="Snack">Snack</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Harga (Rp)</label>
              <input
                type="number"
                value={form.price || ''}
                onChange={e => setForm({ ...form, price: Number(e.target.value) })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Stok</label>
              <input
                type="number"
                value={form.stock || ''}
                onChange={e => setForm({ ...form, stock: Number(e.target.value) })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-medium hover:bg-gray-50 transition">
            Batal
          </button>
          <button
            onClick={() => { if (form.name && form.price > 0) onSave(form); }}
            disabled={!form.name || form.price <= 0}
            className="flex-1 py-2.5 bg-blue-500 text-white rounded-xl text-sm font-medium hover:bg-blue-600 transition disabled:opacity-50"
          >
            {product ? 'Simpan Perubahan' : 'Tambah Produk'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;

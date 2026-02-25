import React, { useState, useEffect } from 'react';
import { 
  Package, 
  ClipboardList, 
  CheckCircle2, 
  XCircle, 
  Plus, 
  LayoutDashboard, 
  User, 
  ShieldCheck,
  Loader2,
  RefreshCw,
  Search,
  Filter,
  Trash2,
  Send,
  Save,
  Bookmark,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { InventoryItem, RequestItem, Size, Preset, CartItem } from './types';

const SIZES: Size[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

export default function App() {
  const [view, setView] = useState<'user' | 'admin'>('user');
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);

  // Form state
  const [selectedItem, setSelectedItem] = useState<number | null>(null);
  const [selectedSize, setSelectedSize] = useState<Size | ''>('');
  const [requesterName, setRequesterName] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [isSavingPreset, setIsSavingPreset] = useState(false);
  const [presetName, setPresetName] = useState('');

  // New Item state
  const [newItem, setNewItem] = useState({
    name: '',
    brand: 'GreenHill',
    category: 'Tops',
    has_sizes: true,
    quantity: 0,
    xs: 0, s: 0, m: 0, l: 0, xl: 0, xxl: 0, xxxl: 0
  });

  const BRANDS = ['GreenHill', 'TopTen', 'RDX'];

  const fetchData = async () => {
    setLoading(true);
    try {
      const [invRes, reqRes, preRes] = await Promise.all([
        fetch('/api/inventory'),
        fetch('/api/requests'),
        fetch('/api/presets')
      ]);
      const invData = await invRes.json();
      const reqData = await reqRes.json();
      const preData = await preRes.json();
      setInventory(invData);
      setRequests(reqData);
      setPresets(preData);
    } catch (error) {
      console.error("Failed to fetch data", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddToCart = () => {
    if (!selectedItem) return;
    const item = inventory.find(i => i.id === selectedItem);
    if (!item) return;

    if (item.has_sizes && !selectedSize) {
      alert("Please select a size");
      return;
    }

    const newItem = {
      item_id: item.id,
      item_name: item.name,
      size: item.has_sizes ? selectedSize as Size : null,
      brand: item.brand
    };

    setCart([...cart, newItem]);
    setSelectedSize('');
    setSelectedItem(null);
  };

  const removeFromCart = (index: number) => {
    setCart(cart.filter((_, i) => i !== index));
  };

  const handleSavePreset = async () => {
    if (!presetName || cart.length === 0) return;
    try {
      const res = await fetch('/api/presets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: presetName, items: cart })
      });
      if (res.ok) {
        setPresetName('');
        setIsSavingPreset(false);
        fetchData();
      }
    } catch (error) {
      alert("Error saving preset");
    }
  };

  const loadPreset = (preset: Preset) => {
    try {
      const items = JSON.parse(preset.items) as CartItem[];
      setCart([...cart, ...items]);
    } catch (error) {
      alert("Error loading preset");
    }
  };

  const deletePreset = async (id: number) => {
    if (!confirm("Delete this preset?")) return;
    try {
      const res = await fetch(`/api/presets/${id}`, { method: 'DELETE' });
      if (res.ok) fetchData();
    } catch (error) {
      alert("Error deleting preset");
    }
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0 || !requesterName) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart,
          requester_name: requesterName
        })
      });

      if (res.ok) {
        setCart([]);
        setRequesterName('');
        fetchData();
        alert("Requests submitted successfully!");
      } else {
        const err = await res.json();
        alert(err.error || "Failed to submit requests");
      }
    } catch (error) {
      alert("Error submitting requests");
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproval = async (id: number, status: 'approved' | 'rejected') => {
    try {
      const res = await fetch(`/api/requests/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });

      if (res.ok) {
        fetchData();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to update request");
      }
    } catch (error) {
      alert("Error updating request");
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newItem)
      });
      if (res.ok) {
        setIsAddingItem(false);
        setNewItem({
          name: '', brand: 'GreenHill', category: 'Tops', has_sizes: true, quantity: 0,
          xs: 0, s: 0, m: 0, l: 0, xl: 0, xxl: 0, xxxl: 0
        });
        fetchData();
      }
    } catch (error) {
      alert("Error adding item");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/inventory/${editingItem.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingItem)
      });
      if (res.ok) {
        setEditingItem(null);
        fetchData();
      }
    } catch (error) {
      alert("Error updating stock");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F4] text-[#141414] font-sans">
      {/* Navigation */}
      <nav className="bg-white border-b border-[#141414]/10 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2">
              <div className="bg-[#141414] p-2 rounded-lg">
                <Package className="w-6 h-6 text-white" />
              </div>
              <span className="font-bold text-xl tracking-tight">BRAVE <span className="font-light italic text-[#141414]/60">Inventory</span></span>
            </div>
            <div className="flex gap-2 bg-[#F5F5F4] p-1 rounded-full border border-[#141414]/5">
              <button 
                onClick={() => setView('user')}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium transition-all ${view === 'user' ? 'bg-white shadow-sm text-[#141414]' : 'text-[#141414]/50 hover:text-[#141414]'}`}
              >
                <User className="w-4 h-4" />
                Request
              </button>
              <button 
                onClick={() => setView('admin')}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium transition-all ${view === 'admin' ? 'bg-white shadow-sm text-[#141414]' : 'text-[#141414]/50 hover:text-[#141414]'}`}
              >
                <ShieldCheck className="w-4 h-4" />
                Admin
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
            <Loader2 className="w-10 h-10 animate-spin text-[#141414]/20" />
            <p className="text-sm font-mono uppercase tracking-widest text-[#141414]/40">Loading Inventory...</p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {view === 'user' ? (
              <motion.div 
                key="user-view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="grid grid-cols-1 lg:grid-cols-3 gap-8"
              >
                {/* Request Form */}
                <div className="lg:col-span-1">
                    <div className="space-y-6">
                      <h2 className="text-lg font-bold mb-6 flex items-center gap-2">
                        <Plus className="w-5 h-5" />
                        New Request
                      </h2>
                      
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-[#141414]/40 mb-1.5">Select Item</label>
                          <select 
                            value={selectedItem || ''} 
                            onChange={(e) => {
                              setSelectedItem(Number(e.target.value));
                              setSelectedSize('');
                            }}
                            className="w-full bg-[#F5F5F4] border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-[#141414]/10 transition-all outline-none"
                          >
                            <option value="">Choose a product...</option>
                            {inventory.map(item => (
                              <option key={item.id} value={item.id}>[{item.brand}] {item.name}</option>
                            ))}
                          </select>
                        </div>

                        {selectedItem && (
                          <motion.div 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="space-y-4"
                          >
                            {inventory.find(i => i.id === selectedItem)?.has_sizes ? (
                              <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-[#141414]/40 mb-1.5">Size</label>
                                <div className="grid grid-cols-4 gap-2">
                                  {SIZES.map(size => {
                                    const item = inventory.find(i => i.id === selectedItem);
                                    const stock = item ? (item[size.toLowerCase() as keyof InventoryItem] as number) : 0;
                                    const isOutOfStock = stock <= 0;

                                    return (
                                      <button
                                        key={size}
                                        type="button"
                                        disabled={isOutOfStock}
                                        onClick={() => setSelectedSize(size)}
                                        className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                                          selectedSize === size 
                                            ? 'bg-[#141414] text-white border-[#141414]' 
                                            : isOutOfStock
                                              ? 'bg-gray-100 text-gray-300 border-gray-100 cursor-not-allowed'
                                              : 'bg-white text-[#141414] border-[#141414]/10 hover:border-[#141414]/30'
                                        }`}
                                      >
                                        {size}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            ) : (
                              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                                <p className="text-xs font-bold text-emerald-700">One Size / Standard</p>
                                <p className="text-[10px] text-emerald-600">Stock available: {inventory.find(i => i.id === selectedItem)?.quantity}</p>
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={handleAddToCart}
                              className="w-full py-3 bg-[#141414]/5 text-[#141414] rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-[#141414]/10 transition-all flex items-center justify-center gap-2"
                            >
                              <Plus className="w-3 h-3" /> Add to Request List
                            </button>
                          </motion.div>
                        )}
                      </div>

                      {cart.length > 0 && (
                        <div className="space-y-3 pt-4 border-t border-[#141414]/5">
                          <div className="flex justify-between items-center">
                            <label className="block text-xs font-bold uppercase tracking-wider text-[#141414]/40">Your Request List ({cart.length})</label>
                            <button 
                              onClick={() => setIsSavingPreset(true)}
                              className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/40 hover:text-[#141414] flex items-center gap-1 transition-all"
                            >
                              <Save className="w-3 h-3" /> Save as Preset
                            </button>
                          </div>
                          
                          {isSavingPreset && (
                            <motion.div 
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              className="bg-[#141414] p-3 rounded-xl space-y-2"
                            >
                              <div className="flex justify-between items-center">
                                <span className="text-[10px] font-bold text-white/40 uppercase">Save Preset</span>
                                <button onClick={() => setIsSavingPreset(false)}><X className="w-3 h-3 text-white/40" /></button>
                              </div>
                              <div className="flex gap-2">
                                <input 
                                  type="text" 
                                  value={presetName}
                                  onChange={(e) => setPresetName(e.target.value)}
                                  placeholder="Preset name..."
                                  className="flex-1 bg-white/10 border-none rounded-lg px-3 py-1.5 text-xs text-white outline-none"
                                />
                                <button 
                                  onClick={handleSavePreset}
                                  className="bg-white text-[#141414] px-3 py-1.5 rounded-lg text-xs font-bold"
                                >
                                  Save
                                </button>
                              </div>
                            </motion.div>
                          )}

                          <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                            {cart.map((item, idx) => (
                              <div key={idx} className="flex items-center justify-between p-3 bg-white border border-[#141414]/5 rounded-xl shadow-sm">
                                <div className="flex flex-col">
                                  <span className="text-[10px] font-bold text-[#141414]/40 uppercase">{item.brand}</span>
                                  <span className="text-sm font-bold">{item.item_name} {item.size && `(${item.size})`}</span>
                                </div>
                                <button 
                                  onClick={() => removeFromCart(idx)}
                                  className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {presets.length > 0 && (
                        <div className="space-y-3 pt-4 border-t border-[#141414]/5">
                          <label className="block text-xs font-bold uppercase tracking-wider text-[#141414]/40">Presets / Kits</label>
                          <div className="grid grid-cols-1 gap-2">
                            {presets.map(preset => (
                              <div key={preset.id} className="group flex items-center justify-between p-3 bg-[#F5F5F4] rounded-xl border border-transparent hover:border-[#141414]/10 transition-all">
                                <button 
                                  onClick={() => loadPreset(preset)}
                                  className="flex items-center gap-3 flex-1 text-left"
                                >
                                  <div className="bg-[#141414]/5 p-2 rounded-lg">
                                    <Bookmark className="w-3 h-3 text-[#141414]/40" />
                                  </div>
                                  <div className="flex flex-col">
                                    <span className="text-xs font-bold">{preset.name}</span>
                                    <span className="text-[10px] text-[#141414]/40">
                                      {JSON.parse(preset.items).length} items
                                    </span>
                                  </div>
                                </button>
                                <button 
                                  onClick={() => deletePreset(preset.id)}
                                  className="opacity-0 group-hover:opacity-100 p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <form onSubmit={handleRequestSubmit} className="space-y-4 pt-4 border-t border-[#141414]/5">
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-[#141414]/40 mb-1.5">Your Name</label>
                          <input 
                            type="text" 
                            value={requesterName}
                            onChange={(e) => setRequesterName(e.target.value)}
                            placeholder="Enter your full name"
                            className="w-full bg-[#F5F5F4] border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-[#141414]/10 transition-all outline-none"
                            required
                          />
                        </div>

                        <button 
                          type="submit" 
                          disabled={submitting || cart.length === 0 || !requesterName}
                          className="w-full bg-[#141414] text-white py-4 rounded-xl font-bold text-sm hover:bg-[#141414]/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-[#141414]/10"
                        >
                          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                          Submit All Requests
                        </button>
                      </form>
                    </div>
                </div>

                {/* Inventory Overview for User */}
                <div className="lg:col-span-2 space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold">Available Inventory</h2>
                    <button onClick={fetchData} className="p-2 hover:bg-white rounded-full transition-all text-[#141414]/40 hover:text-[#141414]">
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {inventory.map(item => (
                      <div key={item.id} className="bg-white rounded-2xl p-5 border border-[#141414]/5 shadow-sm hover:shadow-md transition-all group">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <div className="flex gap-2 items-center mb-1">
                              <span className="text-[10px] font-bold uppercase tracking-widest text-[#141414]/30">{item.category}</span>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 bg-[#141414] text-white rounded uppercase tracking-tighter">{item.brand}</span>
                            </div>
                            <h3 className="font-bold text-lg">{item.name}</h3>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {item.has_sizes ? SIZES.map(size => {
                            const stock = item[size.toLowerCase() as keyof InventoryItem] as number;
                            return (
                              <div key={size} className={`px-2.5 py-1 rounded-md text-[10px] font-bold border ${stock > 0 ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-red-50 text-red-700 border-red-100 opacity-50'}`}>
                                {size}: {stock}
                              </div>
                            );
                          }) : (
                            <div className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${item.quantity > 0 ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-red-50 text-red-700 border-red-100 opacity-50'}`}>
                              Stock: {item.quantity}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="admin-view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                {/* Admin Stats */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-white p-6 rounded-2xl border border-[#141414]/5 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#141414]/40 mb-1">Total Items</p>
                    <p className="text-3xl font-bold">{inventory.length}</p>
                  </div>
                  <div className="bg-white p-6 rounded-2xl border border-[#141414]/5 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#141414]/40 mb-1">Pending Requests</p>
                    <p className="text-3xl font-bold text-amber-600">{requests.filter(r => r.status === 'pending').length}</p>
                  </div>
                  <div className="bg-white p-6 rounded-2xl border border-[#141414]/5 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#141414]/40 mb-1">Approved Today</p>
                    <p className="text-3xl font-bold text-emerald-600">
                      {requests.filter(r => r.status === 'approved' && new Date(r.created_at).toDateString() === new Date().toDateString()).length}
                    </p>
                  </div>
                  <button 
                    onClick={() => setIsAddingItem(true)}
                    className="bg-[#141414] text-white p-6 rounded-2xl border border-[#141414]/5 shadow-sm flex flex-col items-center justify-center gap-2 hover:bg-[#141414]/90 transition-all"
                  >
                    <Plus className="w-6 h-6" />
                    <span className="text-xs font-bold uppercase tracking-wider">Add New Item</span>
                  </button>
                </div>

                {/* Add Item Modal */}
                {isAddingItem && (
                  <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <motion.div 
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="bg-white rounded-3xl p-8 max-w-2xl w-full shadow-2xl border border-[#141414]/10"
                    >
                      <div className="flex justify-between items-center mb-6">
                        <h2 className="text-2xl font-bold">Add New Product</h2>
                        <button onClick={() => setIsAddingItem(false)} className="p-2 hover:bg-[#F5F5F4] rounded-full transition-all">
                          <XCircle className="w-6 h-6" />
                        </button>
                      </div>
                      <form onSubmit={handleAddItem} className="space-y-6">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-[#141414]/40 mb-1.5">Product Name</label>
                            <input 
                              type="text" 
                              value={newItem.name}
                              onChange={(e) => setNewItem({...newItem, name: e.target.value})}
                              className="w-full bg-[#F5F5F4] border-none rounded-xl px-4 py-3 text-sm outline-none"
                              placeholder="e.g. Pro-Compression Shorts"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-[#141414]/40 mb-1.5">Brand</label>
                            <select 
                              value={newItem.brand}
                              onChange={(e) => setNewItem({...newItem, brand: e.target.value})}
                              className="w-full bg-[#F5F5F4] border-none rounded-xl px-4 py-3 text-sm outline-none"
                            >
                              {BRANDS.map(b => <option key={b} value={b}>{b}</option>)}
                            </select>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-[#141414]/40 mb-1.5">Category</label>
                            <select 
                              value={newItem.category}
                              onChange={(e) => setNewItem({...newItem, category: e.target.value})}
                              className="w-full bg-[#F5F5F4] border-none rounded-xl px-4 py-3 text-sm outline-none"
                            >
                              <option value="Tops">Tops</option>
                              <option value="Bottoms">Bottoms</option>
                              <option value="Accessories">Accessories</option>
                              <option value="Outerwear">Outerwear</option>
                              <option value="Equipment">Equipment</option>
                            </select>
                          </div>
                          <div className="flex items-end pb-2">
                            <label className="flex items-center gap-3 cursor-pointer">
                              <input 
                                type="checkbox" 
                                checked={newItem.has_sizes}
                                onChange={(e) => setNewItem({...newItem, has_sizes: e.target.checked})}
                                className="w-5 h-5 rounded border-[#141414]/10 accent-[#141414]"
                              />
                              <span className="text-xs font-bold uppercase tracking-wider text-[#141414]/60">Has Sizes</span>
                            </label>
                          </div>
                        </div>

                        {newItem.has_sizes ? (
                          <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-[#141414]/40 mb-3">Initial Stock Levels</label>
                            <div className="grid grid-cols-7 gap-2">
                              {SIZES.map(size => (
                                <div key={size}>
                                  <label className="block text-[10px] text-center font-bold mb-1">{size}</label>
                                  <input 
                                    type="number" 
                                    value={newItem[size.toLowerCase() as keyof typeof newItem] as number}
                                    onChange={(e) => setNewItem({...newItem, [size.toLowerCase()]: Number(e.target.value)})}
                                    className="w-full bg-[#F5F5F4] border-none rounded-lg px-2 py-2 text-center text-xs outline-none"
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-[#141414]/40 mb-1.5">Total Quantity</label>
                            <input 
                              type="number" 
                              value={newItem.quantity}
                              onChange={(e) => setNewItem({...newItem, quantity: Number(e.target.value)})}
                              className="w-full bg-[#F5F5F4] border-none rounded-xl px-4 py-3 text-sm outline-none"
                              required
                            />
                          </div>
                        )}
                        <button 
                          type="submit" 
                          disabled={submitting}
                          className="w-full bg-[#141414] text-white py-4 rounded-2xl font-bold hover:bg-[#141414]/90 transition-all flex items-center justify-center gap-2"
                        >
                          {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
                          Create Product
                        </button>
                      </form>
                    </motion.div>
                  </div>
                )}

                {/* Edit Stock Modal */}
                {editingItem && (
                  <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <motion.div 
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-[#141414]/10"
                    >
                      <div className="flex justify-between items-center mb-6">
                        <div>
                          <h2 className="text-2xl font-bold">Update Stock</h2>
                          <p className="text-sm text-[#141414]/40">{editingItem.name}</p>
                        </div>
                        <button onClick={() => setEditingItem(null)} className="p-2 hover:bg-[#F5F5F4] rounded-full transition-all">
                          <XCircle className="w-6 h-6" />
                        </button>
                      </div>
                      <form onSubmit={handleUpdateStock} className="space-y-6">
                        {editingItem.has_sizes ? (
                          <div className="grid grid-cols-4 gap-4">
                            {SIZES.map(size => (
                              <div key={size}>
                                <label className="block text-xs font-bold text-center mb-1.5">{size}</label>
                                <input 
                                  type="number" 
                                  value={editingItem[size.toLowerCase() as keyof InventoryItem] as number}
                                  onChange={(e) => setEditingItem({...editingItem, [size.toLowerCase()]: Number(e.target.value)})}
                                  className="w-full bg-[#F5F5F4] border-none rounded-xl px-2 py-3 text-center text-sm outline-none focus:ring-2 focus:ring-[#141414]/10"
                                />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-[#141414]/40 mb-1.5">Total Quantity</label>
                            <input 
                              type="number" 
                              value={editingItem.quantity}
                              onChange={(e) => setEditingItem({...editingItem, quantity: Number(e.target.value)})}
                              className="w-full bg-[#F5F5F4] border-none rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#141414]/10"
                            />
                          </div>
                        )}
                        <button 
                          type="submit" 
                          disabled={submitting}
                          className="w-full bg-[#141414] text-white py-4 rounded-2xl font-bold hover:bg-[#141414]/90 transition-all flex items-center justify-center gap-2"
                        >
                          {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <RefreshCw className="w-5 h-5" />}
                          Update Inventory
                        </button>
                      </form>
                    </motion.div>
                  </div>
                )}

                {/* Requests Table */}
                <div className="bg-white rounded-2xl shadow-sm border border-[#141414]/5 overflow-hidden">
                  <div className="p-6 border-b border-[#141414]/5 flex justify-between items-center">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                      <ClipboardList className="w-5 h-5" />
                      Approval Queue
                    </h2>
                    <div className="flex gap-2">
                      <div className="relative">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#141414]/30" />
                        <input type="text" placeholder="Search requests..." className="pl-9 pr-4 py-2 bg-[#F5F5F4] rounded-full text-xs outline-none focus:ring-2 focus:ring-[#141414]/5" />
                      </div>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-[#F5F5F4]/50 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">
                        <tr>
                          <th className="px-6 py-4">Requester</th>
                          <th className="px-6 py-4">Item</th>
                          <th className="px-6 py-4">Size</th>
                          <th className="px-6 py-4">Date</th>
                          <th className="px-6 py-4">Status</th>
                          <th className="px-6 py-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#141414]/5">
                        {requests.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-6 py-12 text-center text-sm text-[#141414]/30 italic">No requests found</td>
                          </tr>
                        ) : (
                          requests.map(req => (
                            <tr key={req.id} className="hover:bg-[#F5F5F4]/30 transition-all">
                              <td className="px-6 py-4">
                                <span className="font-bold text-sm">{req.requester_name}</span>
                              </td>
                              <td className="px-6 py-4">
                                <span className="text-sm">{req.item_name}</span>
                              </td>
                              <td className="px-6 py-4">
                                <span className="px-2 py-1 bg-[#141414]/5 rounded text-[10px] font-bold">{req.size || 'N/A'}</span>
                              </td>
                              <td className="px-6 py-4">
                                <span className="text-xs text-[#141414]/50">{new Date(req.created_at).toLocaleDateString()}</span>
                              </td>
                              <td className="px-6 py-4">
                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                  req.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                                  req.status === 'approved' ? 'bg-emerald-100 text-emerald-700' :
                                  'bg-red-100 text-red-700'
                                }`}>
                                  {req.status}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right">
                                {req.status === 'pending' && (
                                  <div className="flex justify-end gap-2">
                                    <button 
                                      onClick={() => handleApproval(req.id, 'approved')}
                                      className="p-1.5 hover:bg-emerald-50 text-emerald-600 rounded-lg transition-all"
                                      title="Approve"
                                    >
                                      <CheckCircle2 className="w-5 h-5" />
                                    </button>
                                    <button 
                                      onClick={() => handleApproval(req.id, 'rejected')}
                                      className="p-1.5 hover:bg-red-50 text-red-600 rounded-lg transition-all"
                                      title="Reject"
                                    >
                                      <XCircle className="w-5 h-5" />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Detailed Inventory Management */}
                <div className="bg-white rounded-2xl shadow-sm border border-[#141414]/5 overflow-hidden">
                  <div className="p-6 border-b border-[#141414]/5 flex justify-between items-center">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                      <LayoutDashboard className="w-5 h-5" />
                      Inventory Control
                    </h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-[#F5F5F4]/50 text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">
                        <tr>
                          <th className="px-6 py-4">Brand</th>
                          <th className="px-6 py-4">Item Name</th>
                          {SIZES.map(s => <th key={s} className="px-4 py-4 text-center">{s}</th>)}
                          <th className="px-6 py-4 text-center">Qty</th>
                          <th className="px-6 py-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#141414]/5">
                        {inventory.map(item => (
                          <tr key={item.id} className="hover:bg-[#F5F5F4]/30 transition-all">
                            <td className="px-6 py-4">
                              <span className="text-[10px] font-bold px-1.5 py-0.5 bg-[#141414] text-white rounded uppercase tracking-tighter">{item.brand}</span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex flex-col">
                                <span className="font-bold text-sm">{item.name}</span>
                                <span className="text-[10px] text-[#141414]/40 uppercase tracking-widest">{item.category}</span>
                              </div>
                            </td>
                            {SIZES.map(size => {
                              const stock = item[size.toLowerCase() as keyof InventoryItem] as number;
                              return (
                                <td key={size} className="px-4 py-4 text-center">
                                  {item.has_sizes ? (
                                    <span className={`text-sm font-mono ${stock < 5 ? 'text-red-500 font-bold' : 'text-[#141414]'}`}>
                                      {stock}
                                    </span>
                                  ) : (
                                    <span className="text-xs text-[#141414]/20">-</span>
                                  )}
                                </td>
                              );
                            })}
                            <td className="px-6 py-4 text-center">
                              {!item.has_sizes ? (
                                <span className={`text-sm font-mono font-bold ${item.quantity < 5 ? 'text-red-500' : 'text-[#141414]'}`}>
                                  {item.quantity}
                                </span>
                              ) : (
                                <span className="text-xs text-[#141414]/20">-</span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <button 
                                onClick={() => setEditingItem(item)}
                                className="p-2 hover:bg-[#141414] hover:text-white rounded-lg transition-all text-[#141414]/40"
                              >
                                <RefreshCw className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-[#141414]/5">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2 opacity-30">
            <Package className="w-4 h-4" />
            <span className="text-xs font-bold tracking-widest uppercase">BRAVE Inventory v1.0</span>
          </div>
          <p className="text-xs text-[#141414]/30 font-mono">© 2026 BRAVE Logistics. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

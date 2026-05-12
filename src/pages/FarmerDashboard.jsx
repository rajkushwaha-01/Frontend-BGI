import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useStore from '../store/useStore';
import { productsAPI, ordersAPI, aiAPI } from '../api/axios';

export default function FarmerDashboard() {
  const { user, t, language } = useStore();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    revenue: 0,
    pendingOrders: 0,
    lowStock: 0,
    outOfStock: 0
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [deletingId, setDeletingId] = useState(null);
  const [radiusInput, setRadiusInput] = useState(
    user?.deliveryRadiusKm || 20
  );
  const [updatingRadius, setUpdatingRadius] = useState(false);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [prodRes, ordRes, suggRes] = await Promise.all([
        productsAPI.getMyProducts(),
        ordersAPI.getFarmerOrders({ limit: 5 }),
        aiAPI.getSmartSuggestions()
      ]);

      const prods = prodRes.data.products || [];
      const ords = ordRes.data.orders || [];
      const suggs = suggRes.data.suggestions || [];

      setProducts(prods);
      setOrders(ords);
      setSuggestions(suggs);

      // Calculate stats
      const totalRevenue = ords
        .filter(o => o.status === 'delivered')
        .reduce((sum, o) => sum + o.totalAmount, 0);

      const pendingOrders = ords.filter(o => o.status === 'placed').length;
      const lowStock = prods.filter(
        p => p.quantityAvailable > 0 && p.quantityAvailable < 10
      ).length;
      const outOfStock = prods.filter(p => p.quantityAvailable === 0).length;

      setStats({
        totalProducts: prods.length,
        totalOrders: ords.length,
        revenue: totalRevenue,
        pendingOrders,
        lowStock,
        outOfStock
      });
    } catch (err) {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm(t('farmer.deleteConfirm'))) return;
    setDeletingId(productId);
    try {
      await productsAPI.delete(productId);
      toast.success(t('farmer.productDeleted'));
      setProducts(prev => prev.filter(p => p._id !== productId));
      setStats(prev => ({ ...prev, totalProducts: prev.totalProducts - 1 }));
    } catch {
      toast.error('Failed to delete product');
    } finally {
      setDeletingId(null);
    }
  };

  const handleUpdateRadius = async () => {
    setUpdatingRadius(true);
    try {
      const { authAPI } = await import('../api/axios');
      await authAPI.updateProfile({ deliveryRadiusKm: radiusInput });
      toast.success(t('farmer.radiusUpdated'));
    } catch {
      toast.error('Failed to update radius');
    } finally {
      setUpdatingRadius(false);
    }
  };

  const handleOrderStatus = async (orderId, status) => {
    try {
      await ordersAPI.updateStatus(orderId, status);
      toast.success(`Order marked as ${status}`);
      fetchAll();
    } catch {
      toast.error('Failed to update order');
    }
  };

  const handleCreateBatches = async () => {
    try {
      const { data } = await ordersAPI.createBatches(5);
      toast.success(data.message || t('farmer.batchCreated'));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create batches');
    }
  };

  const getStockBadge = (product) => {
    if (product.quantityAvailable === 0)
      return <span className="badge badge-red">Out of Stock</span>;
    if (product.quantityAvailable < 10)
      return <span className="badge badge-yellow">Low Stock</span>;
    return <span className="badge badge-green">In Stock</span>;
  };

  const getOrderStatusBadge = (status) => {
    const map = {
      placed:           'badge-blue',
      confirmed:        'badge-green',
      packed:           'badge-yellow',
      assigned:         'badge-yellow',
      out_for_delivery: 'badge-yellow',
      delivered:        'badge-green',
      cancelled:        'badge-red'
    };
    return (
      <span className={`badge ${map[status] || 'badge-gray'} capitalize`}>
        {t(`orders.statusLabels.${status}`) || status}
      </span>
    );
  };

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="page-container animate-fadein">

      {/* ── Header ───────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center
                      justify-between gap-4 mb-8">
        <div>
          <h1 className="section-title">
            {t('farmer.dashboard')}
          </h1>
          <p className="text-gray-500 mt-1">
            {language === 'hi'
              ? `स्वागत है, ${user?.name}!`
              : `Welcome back, ${user?.name}!`}
          </p>
        </div>
        <Link to="/farmer/products/add" className="btn-primary flex items-center gap-2">
          + {t('farmer.addProduct')}
        </Link>
      </div>

      {/* ── Smart Suggestions ─────────────────────────────── */}
      {suggestions.length > 0 && (
        <div className="mb-6 space-y-2">
          {suggestions.slice(0, 3).map((s, i) => (
            <div
              key={i}
              className={`flex items-start gap-3 p-4 rounded-xl border
                ${s.priority === 'high'
                  ? 'bg-red-50 border-red-100'
                  : s.priority === 'medium'
                  ? 'bg-yellow-50 border-yellow-100'
                  : 'bg-green-50 border-green-100'
                }`}
            >
              <span className="text-xl flex-shrink-0">{s.icon}</span>
              <p className="text-sm text-gray-700">
                {language === 'hi' ? s.hi : s.en}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* ── Stats Grid ────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard
          emoji="🌿"
          value={stats.totalProducts}
          label={t('farmer.totalProducts')}
          color="text-primary-700"
          bg="bg-primary-50"
        />
        <StatCard
          emoji="📦"
          value={stats.totalOrders}
          label={t('farmer.totalOrders')}
          color="text-blue-700"
          bg="bg-blue-50"
        />
        <StatCard
          emoji="💰"
          value={`₹${stats.revenue.toLocaleString('en-IN')}`}
          label={t('farmer.revenue')}
          color="text-earth-700"
          bg="bg-earth-50"
        />
        <StatCard
          emoji="🛎️"
          value={stats.pendingOrders}
          label={t('farmer.pendingOrders')}
          color="text-orange-700"
          bg="bg-orange-50"
          urgent={stats.pendingOrders > 0}
        />
      </div>

      {/* ── Quick Actions ─────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {[
          {
            icon: '🤖',
            label: 'AI Price Advisor',
            onClick: () => navigate('/farmer/ai-insights'),
            color: 'bg-purple-50 hover:bg-purple-100 border-purple-100'
          },
          {
            icon: '📋',
            label: 'Manage Orders',
            onClick: () => navigate('/farmer/orders'),
            color: 'bg-blue-50 hover:bg-blue-100 border-blue-100'
          },
          {
            icon: '🗺️',
            label: 'Create Batches',
            onClick: handleCreateBatches,
            color: 'bg-earth-50 hover:bg-earth-100 border-earth-100'
          },
          {
            icon: '➕',
            label: 'Add Product',
            onClick: () => navigate('/farmer/products/add'),
            color: 'bg-primary-50 hover:bg-primary-100 border-primary-100'
          }
        ].map((action, i) => (
          <button
            key={i}
            onClick={action.onClick}
            className={`flex flex-col items-center gap-2 p-4 rounded-2xl
              border-2 ${action.color} transition-all duration-150
              active:scale-95`}
          >
            <span className="text-2xl">{action.icon}</span>
            <span className="text-xs font-semibold text-gray-700 text-center">
              {action.label}
            </span>
          </button>
        ))}
      </div>

      {/* ── Tabs ──────────────────────────────────────────── */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-6 w-fit">
        {['overview', 'products', 'orders', 'settings'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-medium
              transition-all duration-150 capitalize
              ${activeTab === tab
                ? 'bg-white text-gray-800 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
              }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* ── Tab: Overview ─────────────────────────────────── */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Recent Orders */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-800">Recent Orders</h3>
              <Link to="/farmer/orders"
                className="text-sm text-primary-600 hover:underline">
                View all →
              </Link>
            </div>
            {orders.length === 0 ? (
              <EmptyState emoji="📦" text="No orders yet" />
            ) : (
              <div className="space-y-3">
                {orders.slice(0, 5).map(order => (
                  <div key={order._id}
                    className="flex items-center justify-between
                               py-3 border-b border-gray-50 last:border-0">
                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        {order.consumer?.name}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {order.items?.length} item(s) ·{' '}
                        ₹{order.totalAmount}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      {getOrderStatusBadge(order.status)}
                      {order.status === 'placed' && (
                        <button
                          onClick={() => handleOrderStatus(order._id, 'confirmed')}
                          className="text-xs text-primary-600 font-medium
                                     hover:underline"
                        >
                          Confirm →
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Stock Overview */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-800">Stock Overview</h3>
              <button
                onClick={() => setActiveTab('products')}
                className="text-sm text-primary-600 hover:underline"
              >
                Manage →
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="text-center p-3 bg-green-50 rounded-xl">
                <p className="text-2xl font-bold text-green-700">
                  {products.filter(p => p.quantityAvailable >= 10).length}
                </p>
                <p className="text-xs text-green-600 mt-0.5">In Stock</p>
              </div>
              <div className="text-center p-3 bg-yellow-50 rounded-xl">
                <p className="text-2xl font-bold text-yellow-700">
                  {stats.lowStock}
                </p>
                <p className="text-xs text-yellow-600 mt-0.5">Low Stock</p>
              </div>
              <div className="text-center p-3 bg-red-50 rounded-xl">
                <p className="text-2xl font-bold text-red-700">
                  {stats.outOfStock}
                </p>
                <p className="text-xs text-red-600 mt-0.5">Out of Stock</p>
              </div>
            </div>

            {/* Top products by stock */}
            <div className="space-y-2">
              {products.slice(0, 4).map(p => (
                <div key={p._id}
                  className="flex items-center justify-between py-2
                             border-b border-gray-50 last:border-0">
                  <div className="flex items-center gap-2">
                    {p.images?.[0] ? (
                      <img src={p.images[0]} alt={p.name}
                        className="w-8 h-8 rounded-lg object-cover" />
                    ) : (
                      <div className="w-8 h-8 rounded-lg bg-primary-100
                                      flex items-center justify-center text-sm">
                        🌿
                      </div>
                    )}
                    <span className="text-sm font-medium text-gray-700 truncate
                                     max-w-[120px]">
                      {p.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500">
                      {p.quantityAvailable} {p.unit}
                    </span>
                    {getStockBadge(p)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Tab: Products ─────────────────────────────────── */}
      {activeTab === 'products' && (
        <div className="card overflow-hidden">
          <div className="p-5 border-b border-gray-100 flex items-center
                          justify-between">
            <h3 className="font-bold text-gray-800">
              {t('farmer.myProducts')} ({products.length})
            </h3>
            <Link to="/farmer/products/add" className="btn-primary text-sm py-2">
              + Add
            </Link>
          </div>

          {products.length === 0 ? (
            <div className="p-10">
              <EmptyState
                emoji="🌿"
                text="No products listed yet"
                sub="Add your first product to start selling"
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 text-xs font-semibold
                                 text-gray-500 uppercase tracking-wider">
                    <th className="px-5 py-3 text-left">Product</th>
                    <th className="px-5 py-3 text-left">Price</th>
                    <th className="px-5 py-3 text-left">Stock</th>
                    <th className="px-5 py-3 text-left">Status</th>
                    <th className="px-5 py-3 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {products.map(product => (
                    <tr key={product._id}
                      className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {product.images?.[0] ? (
                            <img src={product.images[0]}
                              alt={product.name}
                              className="w-10 h-10 rounded-xl object-cover
                                         flex-shrink-0" />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-primary-50
                                            flex items-center justify-center
                                            text-lg flex-shrink-0">
                              🌿
                            </div>
                          )}
                          <div>
                            <p className="font-medium text-gray-800 text-sm">
                              {product.name}
                            </p>
                            <p className="text-xs text-gray-400 capitalize">
                              {product.category}
                              {product.isOrganic && ' · 🌱 Organic'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="font-semibold text-primary-700">
                          ₹{product.pricePerUnit}
                        </span>
                        <span className="text-xs text-gray-400">
                          /{product.unit}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-sm text-gray-700">
                          {product.quantityAvailable} {product.unit}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {getStockBadge(product)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              navigate(`/farmer/products/edit/${product._id}`)
                            }
                            className="text-xs px-3 py-1.5 rounded-lg
                                       bg-primary-50 text-primary-700
                                       hover:bg-primary-100 font-medium
                                       transition-colors"
                          >
                            {t('edit')}
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(product._id)}
                            disabled={deletingId === product._id}
                            className="text-xs px-3 py-1.5 rounded-lg
                                       bg-red-50 text-red-600
                                       hover:bg-red-100 font-medium
                                       transition-colors"
                          >
                            {deletingId === product._id ? '...' : t('delete')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── Tab: Orders ───────────────────────────────────── */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-gray-800">{t('farmer.orders')}</h3>
            <Link to="/farmer/orders"
              className="text-sm text-primary-600 hover:underline">
              View all orders →
            </Link>
          </div>

          {orders.length === 0 ? (
            <div className="card p-10">
              <EmptyState emoji="📋" text="No orders yet" />
            </div>
          ) : (
            orders.map(order => (
              <div key={order._id} className="card p-5">
                <div className="flex flex-col sm:flex-row sm:items-center
                                justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      {getOrderStatusBadge(order.status)}
                      <span className="text-xs text-gray-400">
                        #{order._id.slice(-6).toUpperCase()}
                      </span>
                    </div>
                    <p className="font-semibold text-gray-800">
                      {order.consumer?.name}
                    </p>
                    <p className="text-sm text-gray-500">
                      {order.items?.length} item(s) · ₹{order.totalAmount} ·{' '}
                      {order.paymentMethod?.toUpperCase()}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      📍 {order.deliveryAddress?.city},{' '}
                      {order.deliveryAddress?.state}
                    </p>
                  </div>

                  {/* Action buttons based on status */}
                  <div className="flex flex-wrap gap-2">
                    {order.status === 'placed' && (
                      <>
                        <button
                          onClick={() =>
                            handleOrderStatus(order._id, 'confirmed')
                          }
                          className="btn-primary text-sm py-2"
                        >
                          ✓ Confirm
                        </button>
                        <button
                          onClick={() =>
                            handleOrderStatus(order._id, 'cancelled')
                          }
                          className="btn-secondary text-sm py-2 text-red-500"
                        >
                          ✕ Cancel
                        </button>
                      </>
                    )}
                    {order.status === 'confirmed' && (
                      <button
                        onClick={() =>
                          handleOrderStatus(order._id, 'packed')
                        }
                        className="btn-primary text-sm py-2"
                      >
                        📦 Mark Packed
                      </button>
                    )}
                    {order.status === 'packed' && (
                      <button
                        onClick={handleCreateBatches}
                        className="btn-earth text-sm py-2"
                      >
                        🗺️ Create Batch
                      </button>
                    )}
                  </div>
                </div>

                {/* Items list */}
                <div className="mt-3 pt-3 border-t border-gray-50">
                  <div className="flex flex-wrap gap-2">
                    {order.items?.map((item, i) => (
                      <span key={i}
                        className="text-xs bg-gray-50 text-gray-600
                                   px-2 py-1 rounded-lg">
                        {item.name} × {item.quantity} {item.unit}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── Tab: Settings ─────────────────────────────────── */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Delivery Radius */}
          <div className="card p-6">
            <h3 className="font-bold text-gray-800 mb-4">
              📍 {t('farmer.deliveryRadius')}
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              Consumers outside this radius won't see your products.
              Current: <strong>{user?.deliveryRadiusKm} km</strong>
            </p>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="1"
                  max="100"
                  value={radiusInput}
                  onChange={e => setRadiusInput(Number(e.target.value))}
                  className="flex-1 accent-primary-600"
                />
                <span className="text-lg font-bold text-primary-700 w-16 text-right">
                  {radiusInput} km
                </span>
              </div>
              <div className="flex gap-2">
                {[5, 10, 20, 50].map(r => (
                  <button
                    key={r}
                    onClick={() => setRadiusInput(r)}
                    className={`px-3 py-1 rounded-lg text-sm font-medium
                      transition-colors
                      ${radiusInput === r
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                  >
                    {r} km
                  </button>
                ))}
              </div>
              <button
                onClick={handleUpdateRadius}
                disabled={updatingRadius}
                className="btn-primary w-full"
              >
                {updatingRadius ? 'Updating...' : t('farmer.updateRadius')}
              </button>
            </div>
          </div>

          {/* Farm Info */}
          <div className="card p-6">
            <h3 className="font-bold text-gray-800 mb-4">
              🌾 Farm Information
            </h3>
            <div className="space-y-3">
              {[
                { label: 'Farmer Name', value: user?.name },
                { label: 'Farm Name', value: user?.farmName || 'Not set' },
                { label: 'Phone', value: user?.phone },
                { label: 'City', value: user?.location?.city || 'Not set' },
                { label: 'Farm Size', value: user?.farmSizeAcres
                  ? `${user.farmSizeAcres} acres` : 'Not set' },
                { label: 'Rating', value: user?.rating?.count > 0
                  ? `★ ${user.rating.average} (${user.rating.count} reviews)`
                  : 'No ratings yet' }
              ].map((item, i) => (
                <div key={i}
                  className="flex justify-between py-2 border-b
                             border-gray-50 last:border-0">
                  <span className="text-sm text-gray-500">{item.label}</span>
                  <span className="text-sm font-medium text-gray-800">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
            <Link to="/profile"
              className="btn-secondary w-full mt-4 text-center block text-sm">
              Edit Profile
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────

function StatCard({ emoji, value, label, color, bg, urgent }) {
  return (
    <div className={`card p-5 relative overflow-hidden
      ${urgent ? 'border-orange-200' : ''}`}>
      {urgent && (
        <div className="absolute top-0 right-0 w-2 h-2 bg-orange-500
                        rounded-full m-2 animate-ping" />
      )}
      <div className={`w-10 h-10 ${bg} rounded-xl flex items-center
                       justify-center text-xl mb-3`}>
        {emoji}
      </div>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  );
}

function EmptyState({ emoji, text, sub }) {
  return (
    <div className="text-center py-8">
      <div className="text-4xl mb-2">{emoji}</div>
      <p className="text-gray-500 font-medium">{text}</p>
      {sub && <p className="text-gray-400 text-sm mt-1">{sub}</p>}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="page-container animate-pulse">
      <div className="h-8 bg-gray-200 rounded w-48 mb-6" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="card p-5">
            <div className="w-10 h-10 bg-gray-200 rounded-xl mb-3" />
            <div className="h-6 bg-gray-200 rounded w-16 mb-1" />
            <div className="h-3 bg-gray-200 rounded w-24" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5 h-64 bg-gray-100" />
        <div className="card p-5 h-64 bg-gray-100" />
      </div>
    </div>
  );
}
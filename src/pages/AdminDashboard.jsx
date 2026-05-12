import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie,
  Cell, Legend
} from 'recharts';
import useStore from '../store/useStore';
import { authAPI, aiAPI, ordersAPI } from '../api/axios';

const PIE_COLORS = [
  '#16a34a', '#2563eb', '#d97706', '#dc2626',
  '#7c3aed', '#0891b2', '#be185d'
];

export default function AdminDashboard() {
  const { t, language } = useStore();

  const [activeTab,     setActiveTab]     = useState('overview');
  const [analytics,     setAnalytics]     = useState(null);
  const [farmers,       setFarmers]       = useState([]);
  const [allUsers,      setAllUsers]      = useState([]);
  const [allOrders,     setAllOrders]     = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [approvingId,   setApprovingId]   = useState(null);
  const [togglingId,    setTogglingId]    = useState(null);
  const [userRoleFilter, setUserRoleFilter] = useState('all');

  useEffect(() => {
    fetchAll();
  }, []);

  useEffect(() => {
    if (activeTab === 'users')   fetchUsers();
    if (activeTab === 'orders')  fetchOrders();
  }, [activeTab, userRoleFilter]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [analyticsRes, farmersRes] = await Promise.all([
        aiAPI.getAdminAnalytics(),
        authAPI.getFarmers('pending')
      ]);
      setAnalytics(analyticsRes.data);
      setFarmers(farmersRes.data.farmers || []);
    } catch {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const role = userRoleFilter === 'all' ? '' : userRoleFilter;
      const { data } = await authAPI.getAllUsers(role);
      setAllUsers(data.users || []);
    } catch {
      toast.error('Failed to load users');
    }
  };

  const fetchOrders = async () => {
    try {
      const { data } = await ordersAPI.getAdminOrders({ limit: 20 });
      setAllOrders(data.orders || []);
    } catch {
      toast.error('Failed to load orders');
    }
  };

  const handleApprove = async (farmerId, approved) => {
    setApprovingId(farmerId);
    try {
      await authAPI.approveFarmer(farmerId, approved);
      toast.success(approved
        ? t('admin.farmerApproved')
        : t('admin.farmerRejected')
      );
      // Remove from pending list
      setFarmers(prev => prev.filter(f => f._id !== farmerId));
      // Refresh counts
      fetchAll();
    } catch {
      toast.error('Failed to update farmer status');
    } finally {
      setApprovingId(null);
    }
  };

  const handleToggleUser = async (userId) => {
    setTogglingId(userId);
    try {
      await authAPI.toggleUser(userId);
      toast.success(t('admin.userToggled'));
      fetchUsers();
    } catch {
      toast.error('Failed to toggle user');
    } finally {
      setTogglingId(null);
    }
  };

  // Format revenue chart data
  const revenueChartData = analytics?.revenueByMonth?.map(r => ({
    name: `${r._id.year}-${String(r._id.month).padStart(2, '0')}`,
    revenue: Math.round(r.revenue),
    orders: r.orders
  })) || [];

  // Format order status pie data
  const orderStatusData = analytics?.orderStatus?.map(s => ({
    name: s._id,
    value: s.count
  })) || [];

  if (loading) {
    return (
      <div className="page-container animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-48 mb-6" />
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="card p-5 h-24 bg-gray-100" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card h-64 bg-gray-100" />
          <div className="card h-64 bg-gray-100" />
        </div>
      </div>
    );
  }

  return (
    <div className="page-container animate-fadein">

      {/* ── Header ───────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="section-title">{t('admin.dashboard')}</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Platform overview and management
          </p>
        </div>
        {farmers.length > 0 && (
          <div className="flex items-center gap-2 bg-orange-50
                          border border-orange-200 px-4 py-2 rounded-xl">
            <span className="text-orange-600 font-bold text-lg animate-pulse">
              {farmers.length}
            </span>
            <span className="text-orange-700 text-sm font-medium">
              pending approvals
            </span>
          </div>
        )}
      </div>

      {/* ── Stats Grid ────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        {[
          {
            emoji: '👨‍🌾',
            value: analytics?.counts?.totalFarmers || 0,
            label: t('admin.totalFarmers'),
            color: 'text-primary-700',
            bg:    'bg-primary-50'
          },
          {
            emoji: '⏳',
            value: analytics?.counts?.pendingFarmers || 0,
            label: t('admin.pendingApprovals'),
            color: 'text-orange-700',
            bg:    'bg-orange-50',
            urgent: (analytics?.counts?.pendingFarmers || 0) > 0
          },
          {
            emoji: '🛒',
            value: analytics?.counts?.totalConsumers || 0,
            label: t('admin.totalConsumers'),
            color: 'text-blue-700',
            bg:    'bg-blue-50'
          },
          {
            emoji: '🌿',
            value: analytics?.counts?.totalProducts || 0,
            label: t('admin.totalProducts'),
            color: 'text-green-700',
            bg:    'bg-green-50'
          },
          {
            emoji: '📦',
            value: analytics?.counts?.totalOrders || 0,
            label: t('admin.totalOrders'),
            color: 'text-purple-700',
            bg:    'bg-purple-50'
          }
        ].map((s, i) => (
          <div key={i} className={`card p-5 relative
            ${s.urgent ? 'border-orange-200 border-2' : ''}`}>
            {s.urgent && (
              <div className="absolute top-2 right-2 w-2 h-2
                              bg-orange-500 rounded-full animate-ping" />
            )}
            <div className={`w-9 h-9 ${s.bg} rounded-xl
                             flex items-center justify-center
                             text-lg mb-2`}>
              {s.emoji}
            </div>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* ── Tabs ──────────────────────────────────────────── */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-6
                      overflow-x-auto">
        {[
          { key: 'overview',  label: '📊 Overview' },
          { key: 'approvals', label: `⏳ Approvals${farmers.length > 0 ? ` (${farmers.length})` : ''}` },
          { key: 'users',     label: '👥 Users' },
          { key: 'orders',    label: '📦 Orders' }
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium
              whitespace-nowrap transition-all duration-150 flex-shrink-0
              ${activeTab === tab.key
                ? 'bg-white text-gray-800 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ════════════════════════════════════════════════════
          TAB: OVERVIEW
      ════════════════════════════════════════════════════ */}
      {activeTab === 'overview' && (
        <div className="space-y-6">

          {/* Revenue Chart */}
          <div className="card p-6">
            <h3 className="font-bold text-gray-800 mb-4">
              💰 {t('admin.revenueChart')}
            </h3>
            {revenueChartData.length === 0 ? (
              <div className="h-48 flex items-center justify-center
                              text-gray-400">
                No revenue data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={revenueChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    tickFormatter={v => `₹${v}`}
                  />
                  <Tooltip
                    formatter={(val, name) => [
                      name === 'revenue' ? `₹${val}` : val,
                      name === 'revenue' ? 'Revenue' : 'Orders'
                    ]}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e5e7eb',
                      fontSize: '12px'
                    }}
                  />
                  <Legend />
                  <Bar dataKey="revenue" fill="#16a34a"
                    radius={[6, 6, 0, 0]} name="Revenue" />
                  <Bar dataKey="orders" fill="#93c5fd"
                    radius={[6, 6, 0, 0]} name="Orders" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* Order Status Pie */}
            <div className="card p-6">
              <h3 className="font-bold text-gray-800 mb-4">
                📊 {t('admin.ordersByStatus')}
              </h3>
              {orderStatusData.length === 0 ? (
                <div className="h-48 flex items-center justify-center
                                text-gray-400">
                  No order data
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={orderStatusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ name, percent }) =>
                        `${name} ${(percent * 100).toFixed(0)}%`
                      }
                      labelLine={false}
                    >
                      {orderStatusData.map((_, i) => (
                        <Cell
                          key={i}
                          fill={PIE_COLORS[i % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        fontSize: '12px'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Top Products */}
            <div className="card p-6">
              <h3 className="font-bold text-gray-800 mb-4">
                🏆 {t('admin.topProducts')}
              </h3>
              {analytics?.topProducts?.length === 0 ? (
                <div className="text-center text-gray-400 py-8">
                  No sales data yet
                </div>
              ) : (
                <div className="space-y-3">
                  {analytics?.topProducts?.map((p, i) => (
                    <div key={i}
                      className="flex items-center gap-3 py-2
                                 border-b border-gray-50 last:border-0">
                      <span className={`w-6 h-6 rounded-full flex items-center
                        justify-center text-xs font-bold text-white
                        ${i === 0 ? 'bg-yellow-500'
                          : i === 1 ? 'bg-gray-400'
                          : i === 2 ? 'bg-amber-600'
                          : 'bg-gray-200 text-gray-600'}`}>
                        {i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800
                                      truncate capitalize">
                          {p.name}
                        </p>
                        <p className="text-xs text-gray-400">
                          {p.totalSold} units sold
                        </p>
                      </div>
                      <p className="text-sm font-semibold text-primary-700
                                    flex-shrink-0">
                        ₹{p.totalRevenue?.toFixed(0)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════
          TAB: FARMER APPROVALS
      ════════════════════════════════════════════════════ */}
      {activeTab === 'approvals' && (
        <div>
          <h3 className="font-bold text-gray-800 mb-4">
            {t('admin.pendingFarmers')}
          </h3>

          {farmers.length === 0 ? (
            <div className="card p-16 text-center">
              <div className="text-5xl mb-3">✅</div>
              <p className="text-gray-500 font-medium">
                No pending approvals
              </p>
              <p className="text-gray-400 text-sm mt-1">
                All farmers have been reviewed
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {farmers.map(farmer => (
                <div key={farmer._id} className="card p-5">
                  <div className="flex flex-col sm:flex-row
                                  sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-primary-100 rounded-full
                                      flex items-center justify-center
                                      font-bold text-primary-700 text-lg
                                      flex-shrink-0">
                        {farmer.name?.charAt(0)?.toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800">
                          {farmer.name}
                        </p>
                        <p className="text-sm text-gray-500">
                          {farmer.email} · {farmer.phone}
                        </p>
                        <div className="flex flex-wrap gap-2 mt-1">
                          {farmer.farmName && (
                            <span className="badge badge-green text-xs">
                              🌾 {farmer.farmName}
                            </span>
                          )}
                          {farmer.farmSizeAcres > 0 && (
                            <span className="badge badge-gray text-xs">
                              {farmer.farmSizeAcres} acres
                            </span>
                          )}
                          {farmer.location?.city && (
                            <span className="badge badge-blue text-xs">
                              📍 {farmer.location.city},{' '}
                              {farmer.location.state}
                            </span>
                          )}
                          <span className="badge badge-gray text-xs">
                            Delivery: {farmer.deliveryRadiusKm} km
                          </span>
                        </div>
                        <p className="text-xs text-gray-400 mt-1">
                          Registered:{' '}
                          {new Date(farmer.createdAt).toLocaleDateString(
                            'en-IN', {
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric'
                            }
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3 flex-shrink-0">
                      <button
                        onClick={() => handleApprove(farmer._id, false)}
                        disabled={approvingId === farmer._id}
                        className="px-5 py-2.5 rounded-xl border-2
                                   border-red-200 text-red-600 font-semibold
                                   text-sm hover:bg-red-50 transition-colors
                                   active:scale-95"
                      >
                        {approvingId === farmer._id ? '...' : '✕ Reject'}
                      </button>
                      <button
                        onClick={() => handleApprove(farmer._id, true)}
                        disabled={approvingId === farmer._id}
                        className="btn-primary text-sm px-5"
                      >
                        {approvingId === farmer._id
                          ? 'Processing...'
                          : `✓ ${t('admin.approveFarmer')}`}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ════════════════════════════════════════════════════
          TAB: ALL USERS
      ════════════════════════════════════════════════════ */}
      {activeTab === 'users' && (
        <div>
          {/* Role filter */}
          <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
            {['all', 'farmer', 'consumer', 'delivery'].map(role => (
              <button
                key={role}
                onClick={() => setUserRoleFilter(role)}
                className={`px-4 py-2 rounded-full text-sm font-medium
                  whitespace-nowrap flex-shrink-0 transition-colors
                  ${userRoleFilter === role
                    ? 'bg-primary-600 text-white'
                    : 'bg-white border border-gray-200 text-gray-600'
                  }`}
              >
                {role === 'all' ? 'All Users'
                  : role === 'farmer' ? '👨‍🌾 Farmers'
                  : role === 'consumer' ? '🛒 Consumers'
                  : '🚚 Delivery'}
              </button>
            ))}
          </div>

          {allUsers.length === 0 ? (
            <div className="card p-10 text-center text-gray-400">
              No users found
            </div>
          ) : (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 text-xs font-semibold
                                   text-gray-500 uppercase tracking-wider">
                      <th className="px-5 py-3 text-left">User</th>
                      <th className="px-5 py-3 text-left">Role</th>
                      <th className="px-5 py-3 text-left">Location</th>
                      <th className="px-5 py-3 text-left">Status</th>
                      <th className="px-5 py-3 text-left">Joined</th>
                      <th className="px-5 py-3 text-left">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {allUsers.map(u => (
                      <tr key={u._id}
                        className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-primary-100
                                            rounded-full flex items-center
                                            justify-center font-bold
                                            text-primary-700 text-sm
                                            flex-shrink-0">
                              {u.name?.charAt(0)?.toUpperCase()}
                            </div>
                            <div>
                              <p className="font-medium text-gray-800 text-sm">
                                {u.name}
                              </p>
                              <p className="text-xs text-gray-400">
                                {u.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`badge capitalize
                            ${u.role === 'farmer'   ? 'badge-green'
                              : u.role === 'admin'  ? 'badge-red'
                              : u.role === 'delivery' ? 'badge-blue'
                              : 'badge-gray'}`}>
                            {u.role}
                          </span>
                          {u.role === 'farmer' && (
                            <span className={`badge ml-1
                              ${u.isApproved ? 'badge-green' : 'badge-yellow'}`}>
                              {u.isApproved ? 'Approved' : 'Pending'}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-sm text-gray-500">
                          {u.location?.city
                            ? `${u.location.city}, ${u.location.state}`
                            : '—'}
                        </td>
                        <td className="px-5 py-4">
                          <span className={`badge
                            ${u.isActive ? 'badge-green' : 'badge-red'}`}>
                            {u.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-xs text-gray-400">
                          {new Date(u.createdAt).toLocaleDateString('en-IN')}
                        </td>
                        <td className="px-5 py-4">
                          <button
                            onClick={() => handleToggleUser(u._id)}
                            disabled={togglingId === u._id}
                            className={`text-xs px-3 py-1.5 rounded-lg
                              font-medium transition-colors
                              ${u.isActive
                                ? 'bg-red-50 text-red-600 hover:bg-red-100'
                                : 'bg-green-50 text-green-600 hover:bg-green-100'
                              }`}
                          >
                            {togglingId === u._id
                              ? '...'
                              : u.isActive
                              ? t('admin.deactivateUser')
                              : t('admin.activateUser')}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ════════════════════════════════════════════════════
          TAB: ALL ORDERS
      ════════════════════════════════════════════════════ */}
      {activeTab === 'orders' && (
        <div>
          <h3 className="font-bold text-gray-800 mb-4">
            All Orders ({allOrders.length})
          </h3>

          {allOrders.length === 0 ? (
            <div className="card p-10 text-center text-gray-400">
              No orders found
            </div>
          ) : (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 text-xs font-semibold
                                   text-gray-500 uppercase tracking-wider">
                      <th className="px-5 py-3 text-left">Order ID</th>
                      <th className="px-5 py-3 text-left">Consumer</th>
                      <th className="px-5 py-3 text-left">Farmer</th>
                      <th className="px-5 py-3 text-left">Amount</th>
                      <th className="px-5 py-3 text-left">Status</th>
                      <th className="px-5 py-3 text-left">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {allOrders.map(order => (
                      <tr key={order._id}
                        className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-5 py-4 text-xs text-gray-500 font-mono">
                          #{order._id.slice(-8).toUpperCase()}
                        </td>
                        <td className="px-5 py-4 text-sm text-gray-700">
                          {order.consumer?.name}
                          <p className="text-xs text-gray-400">
                            {order.consumer?.phone}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-sm text-gray-700">
                          {order.farmer?.farmName || order.farmer?.name}
                        </td>
                        <td className="px-5 py-4 font-semibold
                                       text-primary-700">
                          ₹{order.totalAmount}
                        </td>
                        <td className="px-5 py-4">
                          <span className={`badge capitalize
                            ${order.status === 'delivered' ? 'badge-green'
                              : order.status === 'cancelled' ? 'badge-red'
                              : order.status === 'placed' ? 'badge-blue'
                              : 'badge-yellow'}`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-xs text-gray-400">
                          {new Date(order.createdAt).toLocaleDateString(
                            'en-IN'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
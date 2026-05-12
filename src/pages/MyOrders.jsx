import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import useStore from '../store/useStore';
import { ordersAPI } from '../api/axios';

const STATUS_TABS = [
  { key: 'all',              label: 'All' },
  { key: 'placed',           label: 'Placed' },
  { key: 'confirmed',        label: 'Confirmed' },
  { key: 'out_for_delivery', label: 'On the Way' },
  { key: 'delivered',        label: 'Delivered' },
  { key: 'cancelled',        label: 'Cancelled' },
];

const STATUS_COLORS = {
  placed:           'badge-blue',
  confirmed:        'badge-green',
  packed:           'badge-yellow',
  assigned:         'badge-yellow',
  out_for_delivery: 'badge-yellow',
  delivered:        'badge-green',
  cancelled:        'badge-red',
};

const STATUS_ICONS = {
  placed:           '🛍️',
  confirmed:        '✅',
  packed:           '📦',
  assigned:         '🚚',
  out_for_delivery: '🛵',
  delivered:        '🎉',
  cancelled:        '❌',
};

export default function MyOrders() {
  const { t, language } = useStore();

  const [orders,       setOrders]       = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [activeStatus, setActiveStatus] = useState('all');
  const [page,         setPage]         = useState(1);
  const [hasMore,      setHasMore]      = useState(true);
  const [loadingMore,  setLoadingMore]  = useState(false);

  useEffect(() => {
    fetchOrders(true);
  }, [activeStatus]);

  const fetchOrders = async (reset = false) => {
    try {
      reset ? setLoading(true) : setLoadingMore(true);
      const currentPage = reset ? 1 : page;

      const params = { page: currentPage, limit: 8 };
      if (activeStatus !== 'all') params.status = activeStatus;

      const { data } = await ordersAPI.getMyOrders(params);
      const newOrders = data.orders || [];

      if (reset) {
        setOrders(newOrders);
        setPage(2);
      } else {
        setOrders(prev => [...prev, ...newOrders]);
        setPage(prev => prev + 1);
      }

      setHasMore(newOrders.length === 8);
    } catch {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-40 mb-6" />
        <div className="flex gap-2 mb-6">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-9 bg-gray-200 rounded-full w-24" />
          ))}
        </div>
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card p-5 h-32 bg-gray-100" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="page-container animate-fadein">

      {/* ── Header ───────────────────────────────────────── */}
      <h1 className="section-title mb-6">{t('orders.title')}</h1>

      {/* ── Status Filter Tabs ────────────────────────────── */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-6">
        {STATUS_TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveStatus(tab.key)}
            className={`px-4 py-2 rounded-full text-sm font-medium
              whitespace-nowrap transition-all duration-150 flex-shrink-0
              ${activeStatus === tab.key
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-white text-gray-600 border border-gray-200 hover:border-primary-300'
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Orders List ───────────────────────────────────── */}
      {orders.length === 0 ? (
        <div className="card p-16 text-center">
          <div className="text-6xl mb-4">📦</div>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">
            {t('orders.noOrders')}
          </h3>
          <p className="text-gray-400 mb-6">{t('orders.noOrdersHint')}</p>
          <Link to="/shop" className="btn-primary">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(order => (
            <OrderCard key={order._id} order={order} t={t} language={language} />
          ))}

          {/* Load more */}
          {hasMore && (
            <div className="text-center pt-4">
              <button
                onClick={() => fetchOrders(false)}
                disabled={loadingMore}
                className="btn-secondary px-8"
              >
                {loadingMore ? 'Loading...' : 'Load More'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Order Card ───────────────────────────────────────────────
function OrderCard({ order, t, language }) {
  const statusColor = STATUS_COLORS[order.status] || 'badge-gray';
  const statusIcon  = STATUS_ICONS[order.status]  || '📦';
  const statusLabel = t(`orders.statusLabels.${order.status}`) || order.status;

  return (
    <div className="card p-5 hover:shadow-soft transition-shadow">
      <div className="flex flex-col sm:flex-row sm:items-start
                      justify-between gap-4">

        {/* Left: Order info */}
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className={`badge ${statusColor}`}>
              {statusIcon} {statusLabel}
            </span>
            <span className="text-xs text-gray-400">
              #{order._id.slice(-8).toUpperCase()}
            </span>
            <span className="text-xs text-gray-400">
              {new Date(order.createdAt).toLocaleDateString('en-IN', {
                day: 'numeric', month: 'short', year: 'numeric'
              })}
            </span>
          </div>

          {/* Farmer */}
          <p className="text-sm text-gray-600 mb-2">
            👨‍🌾 {order.farmer?.farmName || order.farmer?.name}
          </p>

          {/* Items */}
          <div className="flex flex-wrap gap-1.5 mb-2">
            {order.items?.slice(0, 3).map((item, i) => (
              <span key={i}
                className="text-xs bg-gray-50 text-gray-600
                           px-2 py-1 rounded-lg">
                {item.name} × {item.quantity}
              </span>
            ))}
            {order.items?.length > 3 && (
              <span className="text-xs text-gray-400 px-2 py-1">
                +{order.items.length - 3} more
              </span>
            )}
          </div>

          {/* Delivery address */}
          <p className="text-xs text-gray-400">
            📍 {order.deliveryAddress?.address},{' '}
            {order.deliveryAddress?.city}
          </p>
        </div>

        {/* Right: Amount + Actions */}
        <div className="flex flex-col items-end gap-3">
          <div className="text-right">
            <p className="text-xl font-bold text-primary-700">
              ₹{order.totalAmount}
            </p>
            <p className="text-xs text-gray-400">
              {order.paymentMethod?.toUpperCase()} ·{' '}
              <span className={order.paymentStatus === 'paid'
                ? 'text-green-600' : 'text-yellow-600'}>
                {order.paymentStatus}
              </span>
            </p>
          </div>

          <Link
            to={`/orders/${order._id}`}
            className="btn-secondary text-sm py-2 px-4"
          >
            {t('orders.viewDetails')} →
          </Link>
        </div>
      </div>

      {/* Progress bar for active orders */}
      {!['delivered', 'cancelled'].includes(order.status) && (
        <div className="mt-4 pt-4 border-t border-gray-50">
          <OrderProgressBar status={order.status} />
        </div>
      )}
    </div>
  );
}

// ── Order Progress Bar ───────────────────────────────────────
function OrderProgressBar({ status }) {
  const steps = ['placed', 'confirmed', 'packed', 'out_for_delivery', 'delivered'];
  const currentIndex = steps.indexOf(status);

  return (
    <div className="flex items-center gap-1">
      {steps.map((step, i) => (
        <div key={step} className="flex items-center flex-1 last:flex-none">
          <div className={`w-6 h-6 rounded-full flex items-center
            justify-center text-[10px] flex-shrink-0
            ${i <= currentIndex
              ? 'bg-primary-600 text-white'
              : 'bg-gray-100 text-gray-400'
            }`}>
            {i < currentIndex ? '✓' : i + 1}
          </div>
          {i < steps.length - 1 && (
            <div className={`flex-1 h-0.5 mx-1
              ${i < currentIndex ? 'bg-primary-600' : 'bg-gray-100'}`}
            />
          )}
        </div>
      ))}
    </div>
  );
}
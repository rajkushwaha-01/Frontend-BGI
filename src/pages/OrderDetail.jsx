import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useStore from '../store/useStore';
import { ordersAPI } from '../api/axios';

const STATUS_STEPS = [
  { key: 'placed',           icon: '🛍️', label: 'Order Placed' },
  { key: 'confirmed',        icon: '✅', label: 'Confirmed' },
  { key: 'packed',           icon: '📦', label: 'Packed' },
  { key: 'out_for_delivery', icon: '🛵', label: 'On the Way' },
  { key: 'delivered',        icon: '🎉', label: 'Delivered' },
];

export default function OrderDetail() {
  const { id }             = useParams();
  const { t, language, user } = useStore();
  const navigate           = useNavigate();

  const [order,     setOrder]     = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelModal, setShowCancelModal] = useState(false);

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const fetchOrder = async () => {
    try {
      const { data } = await ordersAPI.getOne(id);
      setOrder(data.order);
    } catch {
      toast.error('Order not found');
      navigate('/orders');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!cancelReason.trim()) {
      toast.error('Please provide a cancellation reason');
      return;
    }
    setCancelling(true);
    try {
      await ordersAPI.updateStatus(id, 'cancelled', cancelReason);
      toast.success('Order cancelled');
      setShowCancelModal(false);
      fetchOrder();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel order');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-48 mb-6" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="card h-40 bg-gray-100" />
            <div className="card h-64 bg-gray-100" />
          </div>
          <div className="card h-80 bg-gray-100" />
        </div>
      </div>
    );
  }

  if (!order) return null;

  const currentStepIndex = STATUS_STEPS.findIndex(
    s => s.key === order.status
  );
  const isCancelled  = order.status === 'cancelled';
  const isDelivered  = order.status === 'delivered';
  const canCancel    = ['placed', 'confirmed'].includes(order.status)
    && user?.role === 'consumer';

  return (
    <div className="page-container animate-fadein">

      {/* ── Header ───────────────────────────────────────── */}
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-xl hover:bg-gray-100 text-gray-500"
        >
          ←
        </button>
        <div>
          <h1 className="section-title">Order Details</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            #{order._id.slice(-10).toUpperCase()}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Left Column ─────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-5">

          {/* Status Timeline */}
          <div className="card p-6">
            <h3 className="font-bold text-gray-800 mb-5">
              {t('orders.timeline')}
            </h3>

            {isCancelled ? (
              <div className="flex items-center gap-3 p-4 bg-red-50
                              rounded-xl border border-red-100">
                <span className="text-2xl">❌</span>
                <div>
                  <p className="font-semibold text-red-700">Order Cancelled</p>
                  {order.cancellationReason && (
                    <p className="text-sm text-red-500 mt-0.5">
                      Reason: {order.cancellationReason}
                    </p>
                  )}
                  <p className="text-xs text-red-400 mt-0.5">
                    {new Date(order.cancelledAt).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            ) : (
              <div className="relative">
                {/* Progress line */}
                <div className="absolute left-5 top-5 bottom-5 w-0.5
                                bg-gray-100 z-0" />
                <div
                  className="absolute left-5 top-5 w-0.5 bg-primary-500
                             z-0 transition-all duration-700"
                  style={{
                    height: currentStepIndex >= 0
                      ? `${(currentStepIndex / (STATUS_STEPS.length - 1)) * 100}%`
                      : '0%'
                  }}
                />

                <div className="space-y-4 relative z-10">
                  {STATUS_STEPS.map((step, i) => {
                    const isDone    = i <= currentStepIndex;
                    const isCurrent = i === currentStepIndex;

                    // Find timestamp from history
                    const historyEntry = order.statusHistory?.find(
                      h => h.status === step.key
                    );

                    return (
                      <div key={step.key}
                        className="flex items-start gap-4">
                        <div className={`w-10 h-10 rounded-full flex
                          items-center justify-center text-lg flex-shrink-0
                          transition-all duration-300
                          ${isDone
                            ? 'bg-primary-600 shadow-md'
                            : 'bg-gray-100'
                          }
                          ${isCurrent ? 'ring-4 ring-primary-100' : ''}`}>
                          {isDone
                            ? <span className="text-white text-sm">✓</span>
                            : <span className="text-gray-400 text-sm">
                                {step.icon}
                              </span>
                          }
                        </div>
                        <div className="flex-1 pt-2">
                          <p className={`font-medium text-sm
                            ${isDone ? 'text-gray-800' : 'text-gray-400'}`}>
                            {step.label}
                          </p>
                          {historyEntry && (
                            <p className="text-xs text-gray-400 mt-0.5">
                              {new Date(historyEntry.timestamp)
                                .toLocaleString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              {historyEntry.note && (
                                <span className="ml-2 text-gray-300">
                                  · {historyEntry.note}
                                </span>
                              )}
                            </p>
                          )}
                        </div>
                        {isCurrent && (
                          <span className="badge badge-green text-xs
                                           flex-shrink-0 mt-2">
                            Current
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Estimated delivery */}
            {!isDelivered && !isCancelled && order.estimatedDelivery && (
              <div className="mt-4 p-3 bg-primary-50 rounded-xl
                              flex items-center gap-2">
                <span>🗓️</span>
                <p className="text-sm text-primary-700">
                  <strong>Estimated delivery: </strong>
                  {new Date(order.estimatedDelivery).toLocaleDateString(
                    'en-IN', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long'
                    }
                  )}
                </p>
              </div>
            )}
          </div>

          {/* Order Items */}
          <div className="card p-6">
            <h3 className="font-bold text-gray-800 mb-4">
              Items Ordered
            </h3>
            <div className="space-y-3">
              {order.items?.map((item, i) => (
                <div key={i}
                  className="flex items-center gap-3 py-3
                             border-b border-gray-50 last:border-0">
                  <div className="w-12 h-12 rounded-xl overflow-hidden
                                  bg-gray-50 flex-shrink-0">
                    {item.image ? (
                      <img src={item.image} alt={item.name}
                        className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center
                                      justify-center text-xl">
                        🌿
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-gray-800 text-sm">
                      {item.name}
                    </p>
                    <p className="text-xs text-gray-400">
                      ₹{item.pricePerUnit}/{item.unit} ×{' '}
                      {item.quantity} {item.unit}
                    </p>
                  </div>
                  <p className="font-semibold text-primary-700">
                    ₹{item.totalPrice}
                  </p>
                </div>
              ))}
            </div>

            {/* Price breakdown */}
            <div className="mt-4 pt-4 border-t border-gray-100 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">{t('orders.subtotal')}</span>
                <span>₹{order.subtotal}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">{t('orders.deliveryCharge')}</span>
                <span className={order.deliveryCharge === 0
                  ? 'text-primary-600' : ''}>
                  {order.deliveryCharge === 0
                    ? 'FREE' : `₹${order.deliveryCharge}`}
                </span>
              </div>
              <div className="flex justify-between font-bold text-lg pt-1">
                <span>{t('orders.totalAmount')}</span>
                <span className="text-primary-700">₹{order.totalAmount}</span>
              </div>
            </div>
          </div>

          {/* Delivery Address */}
          <div className="card p-6">
            <h3 className="font-bold text-gray-800 mb-4">
              📍 {t('orders.deliveryAddress')}
            </h3>
            <p className="text-gray-700">
              {order.deliveryAddress?.address}
            </p>
            <p className="text-gray-500 text-sm mt-1">
              {order.deliveryAddress?.city},{' '}
              {order.deliveryAddress?.state} —{' '}
              {order.deliveryAddress?.pincode}
            </p>
          </div>

          {/* Cancel button */}
          {canCancel && (
            <button
              onClick={() => setShowCancelModal(true)}
              className="w-full py-3 rounded-xl border-2 border-red-200
                         text-red-600 font-medium hover:bg-red-50
                         transition-colors"
            >
              {t('orders.cancelOrder')}
            </button>
          )}
        </div>

        {/* ── Right Column ─────────────────────────────────── */}
        <div className="space-y-5">

          {/* Payment Info */}
          <div className="card p-5">
            <h3 className="font-bold text-gray-800 mb-4">
              💳 Payment
            </h3>
            <div className="space-y-3">
              {[
                {
                  label: t('orders.paymentMethod'),
                  value: order.paymentMethod?.toUpperCase()
                },
                {
                  label: t('orders.paymentStatus'),
                  value: order.paymentStatus,
                  highlight: order.paymentStatus === 'paid'
                    ? 'text-green-600'
                    : 'text-yellow-600'
                },
                {
                  label: 'Order Date',
                  value: new Date(order.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric', month: 'long', year: 'numeric'
                  })
                }
              ].map((item, i) => (
                <div key={i}
                  className="flex justify-between text-sm py-2
                             border-b border-gray-50 last:border-0">
                  <span className="text-gray-500">{item.label}</span>
                  <span className={`font-medium capitalize
                    ${item.highlight || 'text-gray-800'}`}>
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Farmer Info */}
          <div className="card p-5">
            <h3 className="font-bold text-gray-800 mb-4">
              👨‍🌾 {t('orders.farmerDetails')}
            </h3>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-primary-100 rounded-full
                              flex items-center justify-center font-bold
                              text-primary-700">
                {order.farmer?.name?.charAt(0)?.toUpperCase()}
              </div>
              <div>
                <p className="font-semibold text-gray-800">
                  {order.farmer?.name}
                </p>
                <p className="text-xs text-gray-400">
                  {order.farmer?.farmName}
                </p>
              </div>
            </div>
            
              href={`tel:${order.farmer?.phone}`}
              className="flex items-center gap-2 text-sm text-primary-600
                         font-medium hover:underline"
            >
              📞 {order.farmer?.phone}
            </a>
          </div>

          {/* Delivery Person */}
          {order.deliveryPerson && (
            <div className="card p-5">
              <h3 className="font-bold text-gray-800 mb-4">
                🚚 {t('orders.deliveryPerson')}
              </h3>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-full
                                flex items-center justify-center font-bold
                                text-blue-700">
                  {order.deliveryPerson?.name?.charAt(0)?.toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold text-gray-800">
                    {order.deliveryPerson?.name}
                  </p>
                  
                    href={`tel:${order.deliveryPerson?.phone}`}
                    className="text-sm text-primary-600 hover:underline"
                  >
                    📞 {order.deliveryPerson?.phone}
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Consumer Note */}
          {order.consumerNote && (
            <div className="card p-5">
              <h3 className="font-bold text-gray-800 mb-2">
                📝 Your Note
              </h3>
              <p className="text-sm text-gray-600 italic">
                "{order.consumerNote}"
              </p>
            </div>
          )}

          {/* Review prompt */}
          {isDelivered && (
            <div className="card p-5 bg-gradient-to-br
                            from-primary-50 to-white
                            border-primary-100 border-2">
              <div className="text-center">
                <div className="text-3xl mb-2">⭐</div>
                <p className="font-bold text-gray-800 mb-1">
                  How was your order?
                </p>
                <p className="text-sm text-gray-500 mb-3">
                  Your feedback helps farmers improve
                </p>
                <button className="btn-primary w-full text-sm">
                  {t('orders.writeReview')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Cancel Modal ─────────────────────────────────── */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center
                        justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md
                          animate-fadein">
            <h3 className="font-bold text-gray-800 text-lg mb-2">
              Cancel Order?
            </h3>
            <p className="text-gray-500 text-sm mb-4">
              Please tell us why you want to cancel this order.
              Stock will be restored automatically.
            </p>
            <textarea
              value={cancelReason}
              onChange={e => setCancelReason(e.target.value)}
              className="input-field resize-none mb-4"
              rows={3}
              placeholder="Reason for cancellation..."
            />
            <div className="flex gap-3">
              <button
                onClick={() => setShowCancelModal(false)}
                className="btn-secondary flex-1"
              >
                Keep Order
              </button>
              <button
                onClick={handleCancel}
                disabled={cancelling}
                className="flex-1 py-2.5 px-6 rounded-xl bg-red-600
                           text-white font-semibold hover:bg-red-700
                           transition-colors active:scale-95"
              >
                {cancelling ? 'Cancelling...' : 'Yes, Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
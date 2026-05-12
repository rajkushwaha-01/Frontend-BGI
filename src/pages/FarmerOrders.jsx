import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import useStore from '../store/useStore';
import { ordersAPI, deliveryAPI } from '../api/axios';

const STATUS_TABS = [
  { key: 'all', label: 'All Orders' },
  { key: 'placed', label: '🆕 New' },
  { key: 'confirmed', label: '✅ Confirmed' },
  { key: 'packed', label: '📦 Packed' },
  { key: 'assigned', label: '🚚 Assigned' },
  { key: 'delivered', label: '🎉 Delivered' },
  { key: 'cancelled', label: '❌ Cancelled' },
];

export default function FarmerOrders() {
  const { t } = useStore();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeStatus, setActiveStatus] = useState('all');
  const [summary, setSummary] = useState([]);
  const [updatingId, setUpdatingId] = useState(null);
  const [deliveryPersons, setDeliveryPersons] = useState([]);
  const [assigningOrder, setAssigningOrder] = useState(null);
  const [selectedDP, setSelectedDP] = useState('');
  const [creatingBatches, setCreatingBatches] = useState(false);

  useEffect(() => {
    fetchOrders();
    fetchDeliveryPersons();
  }, [activeStatus]);

  const fetchOrders = async () => {
    setLoading(true);

    try {
      const params = { limit: 50 };

      if (activeStatus !== 'all') {
        params.status = activeStatus;
      }

      const { data } = await ordersAPI.getFarmerOrders(params);

      setOrders(data.orders || []);
      setSummary(data.summary || []);
    } catch (error) {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const fetchDeliveryPersons = async () => {
    try {
      const { data } = await deliveryAPI.getAvailablePersons();
      setDeliveryPersons(data.deliveryPersons || []);
    } catch (error) {
      console.log(error);
    }
  };

  const handleStatusUpdate = async (
    orderId,
    status,
    note = ''
  ) => {
    setUpdatingId(orderId);

    try {
      await ordersAPI.updateStatus(orderId, status, note);

      toast.success(`Order marked as ${status}`);

      fetchOrders();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          'Failed to update status'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAssignDelivery = async (orderId) => {
    if (!selectedDP) {
      toast.error('Please select a delivery person');
      return;
    }

    try {
      await ordersAPI.assignDelivery(orderId, selectedDP);

      toast.success('Delivery person assigned!');

      setAssigningOrder(null);
      setSelectedDP('');

      fetchOrders();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          'Failed to assign'
      );
    }
  };

  const handleCreateBatches = async () => {
    setCreatingBatches(true);

    try {
      const { data } = await ordersAPI.createBatches(5);

      toast.success(
        data.message || 'Batches created!'
      );

      fetchOrders();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          'Failed to create batches'
      );
    } finally {
      setCreatingBatches(false);
    }
  };

  const getCount = (status) => {
    const found = summary.find(
      (s) => s._id === status
    );

    return found?.count || 0;
  };

  const getStatusActions = (order) => {
    switch (order.status) {
      case 'placed':
        return (
          <div className="flex gap-2">
            <button
              onClick={() =>
                handleStatusUpdate(
                  order._id,
                  'confirmed'
                )
              }
              disabled={updatingId === order._id}
              className="btn-primary text-xs py-2 px-4"
            >
              ✓ Confirm
            </button>

            <button
              onClick={() =>
                handleStatusUpdate(
                  order._id,
                  'cancelled',
                  'Cancelled by farmer'
                )
              }
              disabled={updatingId === order._id}
              className="text-xs px-4 py-2 rounded-xl border-2 border-red-200 text-red-600 hover:bg-red-50 font-medium transition-colors"
            >
              ✕ Cancel
            </button>
          </div>
        );

      case 'confirmed':
        return (
          <button
            onClick={() =>
              handleStatusUpdate(
                order._id,
                'packed'
              )
            }
            disabled={updatingId === order._id}
            className="btn-primary text-xs py-2 px-4"
          >
            📦 Mark Packed
          </button>
        );

      case 'packed':
        return (
          <div className="flex gap-2">
            <button
              onClick={() =>
                setAssigningOrder(order._id)
              }
              className="btn-secondary text-xs py-2 px-4"
            >
              👤 Assign Delivery
            </button>

            <button
              onClick={handleCreateBatches}
              disabled={creatingBatches}
              className="btn-earth text-xs py-2 px-4"
            >
              🗺️ Batch
            </button>
          </div>
        );

      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="page-container animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-40 mb-6" />

        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="card p-5 h-36 bg-gray-100"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="page-container animate-fadein">

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="section-title">
          {t('farmer.orders')}
        </h1>

        <button
          onClick={handleCreateBatches}
          disabled={creatingBatches}
          className="btn-earth flex items-center gap-2 text-sm"
        >
          {creatingBatches
            ? 'Creating...'
            : '🗺️ Create Batches'}
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mb-6">
        {[
          {
            status: 'placed',
            label: 'New',
            color:
              'bg-blue-50 text-blue-700',
          },
          {
            status: 'confirmed',
            label: 'Confirmed',
            color:
              'bg-green-50 text-green-700',
          },
          {
            status: 'packed',
            label: 'Packed',
            color:
              'bg-yellow-50 text-yellow-700',
          },
          {
            status: 'assigned',
            label: 'Assigned',
            color:
              'bg-purple-50 text-purple-700',
          },
          {
            status: 'delivered',
            label: 'Delivered',
            color:
              'bg-primary-50 text-primary-700',
          },
          {
            status: 'cancelled',
            label: 'Cancelled',
            color:
              'bg-red-50 text-red-700',
          },
        ].map((s) => (
          <button
            key={s.status}
            onClick={() =>
              setActiveStatus(s.status)
            }
            className={`${s.color} p-3 rounded-xl text-center transition-all cursor-pointer border-2 ${
              activeStatus === s.status
                ? 'border-current shadow-sm'
                : 'border-transparent'
            }`}
          >
            <p className="text-xl font-bold">
              {getCount(s.status)}
            </p>

            <p className="text-xs font-medium mt-0.5">
              {s.label}
            </p>
          </button>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-6">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() =>
              setActiveStatus(tab.key)
            }
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap flex-shrink-0 transition-all ${
              activeStatus === tab.key
                ? 'bg-primary-600 text-white'
                : 'bg-white border border-gray-200 text-gray-600'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Orders */}
      {orders.length === 0 ? (
        <div className="card p-16 text-center">
          <div className="text-5xl mb-3">
            📋
          </div>

          <p className="text-gray-500 font-medium">
            No orders found
          </p>

          <p className="text-gray-400 text-sm mt-1">
            Orders will appear here once
            consumers place them
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order._id}
              className="card p-5"
            >

              {/* Header */}
              <div className="flex flex-wrap items-center gap-2 mb-3">

                <span
                  className={`badge capitalize ${
                    order.status ===
                    'delivered'
                      ? 'badge-green'
                      : order.status ===
                        'cancelled'
                      ? 'badge-red'
                      : order.status ===
                        'placed'
                      ? 'badge-blue'
                      : 'badge-yellow'
                  }`}
                >
                  {t(
                    `orders.statusLabels.${order.status}`
                  ) || order.status}
                </span>

                <span className="text-xs text-gray-400 font-mono">
                  #
                  {order._id
                    ?.slice(-8)
                    .toUpperCase()}
                </span>

                <span className="text-xs text-gray-400">
                  {new Date(
                    order.createdAt
                  ).toLocaleDateString(
                    'en-IN',
                    {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    }
                  )}
                </span>

                {order.clusterId && (
                  <span className="badge badge-blue text-xs">
                    🗺️ Batched
                  </span>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-4">

                {/* Left */}
                <div className="flex-1">

                  <div className="flex items-center gap-3 mb-2">

                    <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center font-bold text-blue-700 text-sm flex-shrink-0">
                      {order.consumer?.name?.[0]?.toUpperCase() ||
                        '?'}
                    </div>

                    <div>
                      <p className="font-semibold text-gray-800 text-sm">
                        {order.consumer?.name ||
                          'Unknown'}
                      </p>

                      <a
                        href={`tel:${order.consumer?.phone}`}
                        className="text-xs text-primary-600 hover:underline"
                      >
                        📞{' '}
                        {order.consumer?.phone}
                      </a>
                    </div>
                  </div>

                  <p className="text-xs text-gray-500 mb-2">
                    📍{' '}
                    {
                      order
                        .deliveryAddress
                        ?.address
                    }
                    ,{' '}
                    {
                      order
                        .deliveryAddress
                        ?.city
                    }
                    ,{' '}
                    {
                      order
                        .deliveryAddress
                        ?.state
                    }{' '}
                    —{' '}
                    {
                      order
                        .deliveryAddress
                        ?.pincode
                    }
                  </p>

                  {/* Items */}
                  <div className="flex flex-wrap gap-1.5">
                    {order.items?.map(
                      (item, i) => (
                        <span
                          key={i}
                          className="text-xs bg-gray-50 text-gray-600 px-2 py-1 rounded-lg"
                        >
                          {item.name} ×{' '}
                          {item.quantity}{' '}
                          {item.unit}
                        </span>
                      )
                    )}
                  </div>

                  {order.consumerNote && (
                    <p className="text-xs text-gray-400 italic mt-2">
                      💬 "
                      {order.consumerNote}
                      "
                    </p>
                  )}
                </div>

                {/* Right */}
                <div className="flex flex-col items-end gap-3 flex-shrink-0">

                  <div className="text-right">
                    <p className="text-xl font-bold text-primary-700">
                      ₹{order.totalAmount}
                    </p>

                    <p className="text-xs text-gray-400">
                      {order.paymentMethod?.toUpperCase()}{' '}
                      ·{' '}
                      <span
                        className={
                          order.paymentStatus ===
                          'paid'
                            ? 'text-green-600'
                            : 'text-yellow-600'
                        }
                      >
                        {
                          order.paymentStatus
                        }
                      </span>
                    </p>

                    {order.deliveryCharge ===
                      0 && (
                      <p className="text-xs text-primary-600">
                        Free delivery
                      </p>
                    )}
                  </div>

                  {updatingId ===
                  order._id ? (
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <svg
                        className="animate-spin h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />

                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8v8H4z"
                        />
                      </svg>

                      Updating...
                    </div>
                  ) : (
                    getStatusActions(
                      order
                    )
                  )}
                </div>
              </div>

              {/* Assign Delivery */}
              {assigningOrder ===
                order._id && (
                <div className="mt-4 pt-4 border-t border-gray-100 animate-fadein">

                  <p className="text-sm font-semibold text-gray-700 mb-3">
                    👤 Select Delivery
                    Person
                  </p>

                  {deliveryPersons.length ===
                  0 ? (
                    <p className="text-sm text-gray-400">
                      No delivery persons
                      available
                    </p>
                  ) : (
                    <div className="flex gap-3 flex-wrap">

                      <select
                        value={selectedDP}
                        onChange={(e) =>
                          setSelectedDP(
                            e.target.value
                          )
                        }
                        className="input-field flex-1 text-sm"
                      >
                        <option value="">
                          Select person...
                        </option>

                        {deliveryPersons.map(
                          (dp) => (
                            <option
                              key={dp._id}
                              value={dp._id}
                            >
                              {dp.name} —{' '}
                              {
                                dp.availability
                              }
                              {dp.distanceFromFarmer
                                ? ` (${dp.distanceFromFarmer} km away)`
                                : ''}
                            </option>
                          )
                        )}
                      </select>

                      <button
                        onClick={() =>
                          handleAssignDelivery(
                            order._id
                          )
                        }
                        className="btn-primary text-sm px-5"
                      >
                        Assign
                      </button>

                      <button
                        onClick={() =>
                          setAssigningOrder(
                            null
                          )
                        }
                        className="btn-secondary text-sm px-4"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div> 
          ))}
        </div>
      )}
    </div>
  );
}
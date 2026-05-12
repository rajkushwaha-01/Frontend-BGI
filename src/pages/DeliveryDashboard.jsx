import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useStore from '../store/useStore';
import { deliveryAPI } from '../api/axios';

export default function DeliveryDashboard() {
  const { t, language, user } = useStore();
  const navigate = useNavigate();

  const [batches,      setBatches]      = useState([]);
  const [stats,        setStats]        = useState(null);
  const [loading,      setLoading]      = useState(true);
  const [activeTab,    setActiveTab]    = useState('batches');
  const [startingBatch, setStartingBatch] = useState(null);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [batchRes, statsRes] = await Promise.all([
        deliveryAPI.getMyBatches(),
        deliveryAPI.getStats()
      ]);
      setBatches(batchRes.data.batches || []);
      setStats(statsRes.data);
    } catch {
      toast.error('Failed to load delivery data');
    } finally {
      setLoading(false);
    }
  };

  const handleStartBatch = async (clusterId) => {
    setStartingBatch(clusterId);
    try {
      await deliveryAPI.startBatch(clusterId);
      toast.success('Delivery started!');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start batch');
    } finally {
      setStartingBatch(null);
    }
  };

  if (loading) {
    return (
      <div className="page-container animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-48 mb-6" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card p-5 h-24 bg-gray-100" />
          ))}
        </div>
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card p-5 h-40 bg-gray-100" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="page-container animate-fadein">

      {/* ── Header ───────────────────────────────────────── */}
      <div className="mb-6">
        <h1 className="section-title">{t('delivery.dashboard')}</h1>
        <p className="text-gray-500 mt-1">
          Welcome, {user?.name} 👋
        </p>
      </div>

      {/* ── Stats ─────────────────────────────────────────── */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            {
              emoji: '📦',
              value: stats.stats?.totalDelivered || 0,
              label: t('delivery.totalDelivered'),
              color: 'text-primary-700',
              bg:    'bg-primary-50'
            },
            {
              emoji: '📅',
              value: stats.stats?.monthlyDelivered || 0,
              label: t('delivery.thisMonth'),
              color: 'text-blue-700',
              bg:    'bg-blue-50'
            },
            {
              emoji: '💰',
              value: `₹${stats.stats?.monthlyEarnings || 0}`,
              label: t('delivery.earnings'),
              color: 'text-earth-700',
              bg:    'bg-earth-50'
            },
            {
              emoji: '🚚',
              value: stats.stats?.activeAssignments || 0,
              label: t('delivery.activeAssignments'),
              color: 'text-orange-700',
              bg:    'bg-orange-50',
              urgent: (stats.stats?.activeAssignments || 0) > 0
            }
          ].map((s, i) => (
            <div key={i} className={`card p-5 relative overflow-hidden
              ${s.urgent ? 'border-orange-200' : ''}`}>
              {s.urgent && (
                <div className="absolute top-2 right-2 w-2 h-2
                                bg-orange-500 rounded-full animate-ping" />
              )}
              <div className={`w-10 h-10 ${s.bg} rounded-xl
                               flex items-center justify-center
                               text-xl mb-3`}>
                {s.emoji}
              </div>
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* ── Tabs ──────────────────────────────────────────── */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-6 w-fit">
        {[
          { key: 'batches', label: '📦 Active Batches' },
          { key: 'history', label: '✅ Recent Deliveries' }
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium
              transition-all duration-150
              ${activeTab === tab.key
                ? 'bg-white text-gray-800 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Active Batches ────────────────────────────────── */}
      {activeTab === 'batches' && (
        <div className="space-y-4">
          {batches.length === 0 ? (
            <div className="card p-16 text-center">
              <div className="text-6xl mb-4">🛵</div>
              <h3 className="text-xl font-semibold text-gray-700 mb-2">
                {t('delivery.noBatches')}
              </h3>
              <p className="text-gray-400 text-sm">
                New delivery batches will appear here once assigned
              </p>
            </div>
          ) : (
            batches.map((batch, i) => (
              <BatchCard
                key={batch.clusterId}
                batch={batch}
                index={i}
                t={t}
                language={language}
                onStart={() => handleStartBatch(batch.clusterId)}
                onViewRoute={() =>
                  navigate(`/delivery/route/${batch.clusterId}`)
                }
                starting={startingBatch === batch.clusterId}
              />
            ))
          )}
        </div>
      )}

      {/* ── Recent Deliveries ─────────────────────────────── */}
      {activeTab === 'history' && (
        <div className="space-y-3">
          {stats?.recentDeliveries?.length === 0 ? (
            <div className="card p-10 text-center text-gray-400">
              No deliveries completed yet
            </div>
          ) : (
            stats?.recentDeliveries?.map((delivery, i) => (
              <div key={i} className="card p-4 flex items-center
                                      justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-full
                                  flex items-center justify-center text-lg">
                    ✅
                  </div>
                  <div>
                    <p className="font-medium text-gray-800 text-sm">
                      {delivery.deliveryAddress?.city}
                    </p>
                    <p className="text-xs text-gray-400">
                      {delivery.farmer?.farmName || delivery.farmer?.name}
                      {' · '}
                      {new Date(delivery.deliveredAt).toLocaleDateString(
                        'en-IN', { day: 'numeric', month: 'short' }
                      )}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-gray-700">
                    ₹{delivery.totalAmount}
                  </p>
                  <p className="text-xs text-green-600">+₹20</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

// ── Batch Card ───────────────────────────────────────────────
function BatchCard({ batch, index, t, language, onStart, onViewRoute, starting }) {
  const isActive = batch.status === 'out_for_delivery';

  return (
    <div className={`card p-5 border-2 transition-all
      ${isActive
        ? 'border-primary-200 bg-primary-50/30'
        : 'border-gray-100'
      }`}>

      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-bold text-gray-800">
              Batch #{index + 1}
            </span>
            {isActive ? (
              <span className="badge badge-green animate-pulse-soft">
                🟢 Active
              </span>
            ) : (
              <span className="badge badge-yellow">Assigned</span>
            )}
          </div>
          <p className="text-sm text-gray-500">
            👨‍🌾 {batch.farmer?.farmName || batch.farmer?.name}
          </p>
          <p className="text-xs text-gray-400">
            📞 {batch.farmer?.phone}
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-primary-700">
            {batch.orderCount}
          </p>
          <p className="text-xs text-gray-400">orders</p>
        </div>
      </div>

      {/* Route Stats */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        {[
          {
            icon:  '📍',
            value: `${batch.summary?.totalDistance || 0} km`,
            label: t('delivery.distance')
          },
          {
            icon:  '⏱️',
            value: `${batch.summary?.estimatedTimeMinutes || 0} ${t('delivery.mins')}`,
            label: t('delivery.estimatedTime')
          },
          {
            icon:  '💰',
            value: `₹${batch.deliveryEarnings || 0}`,
            label: t('delivery.totalEarnings')
          }
        ].map((stat, i) => (
          <div key={i}
            className="text-center p-3 bg-white rounded-xl
                       border border-gray-100">
            <p className="text-lg mb-0.5">{stat.icon}</p>
            <p className="font-bold text-gray-800 text-sm">{stat.value}</p>
            <p className="text-[10px] text-gray-400">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Stops preview */}
      {batch.route?.stops?.length > 0 && (
        <div className="mb-4">
          <p className="text-xs font-semibold text-gray-500 uppercase
                        tracking-wider mb-2">
            Delivery Stops
          </p>
          <div className="space-y-1.5">
            {batch.route.stops.slice(0, 3).map((stop, i) => (
              <div key={i}
                className="flex items-center gap-2 text-xs text-gray-600">
                <div className="w-5 h-5 rounded-full bg-primary-100
                                text-primary-700 font-bold flex items-center
                                justify-center flex-shrink-0 text-[10px]">
                  {stop.stopNumber}
                </div>
                <span className="truncate">{stop.address}, {stop.city}</span>
                <span className="text-gray-400 flex-shrink-0">
                  {stop.distanceFromPrev} km
                </span>
              </div>
            ))}
            {batch.route.stops.length > 3 && (
              <p className="text-xs text-gray-400 pl-7">
                +{batch.route.stops.length - 3} more stops
              </p>
            )}
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-3">
        <button
          onClick={onViewRoute}
          className="btn-secondary flex-1 flex items-center
                     justify-center gap-2 text-sm"
        >
          🗺️ {t('delivery.viewRoute')}
        </button>

        {!isActive ? (
          <button
            onClick={onStart}
            disabled={starting}
            className="btn-primary flex-1 flex items-center
                       justify-center gap-2 text-sm"
          >
            {starting ? (
              <>
                <svg className="animate-spin h-4 w-4" fill="none"
                  viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10"
                    stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor"
                    d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Starting...
              </>
            ) : (
              <>🚀 {t('delivery.startDelivery')}</>
            )}
          </button>
        ) : (
          <button
            onClick={onViewRoute}
            className="btn-earth flex-1 flex items-center
                       justify-center gap-2 text-sm"
          >
            📍 Continue Route
          </button>
        )}
      </div>
    </div>
  );
}
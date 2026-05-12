import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap
} from 'react-leaflet';
import L from 'leaflet';

import useStore from '../store/useStore';
import { deliveryAPI } from '../api/axios';

// Fix Leaflet default icon
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:
    'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:
    'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom colored markers
const createIcon = (color, label) =>
  L.divIcon({
    html: `
      <div style="
        background:${color};
        color:white;
        width:32px;
        height:32px;
        border-radius:50% 50% 50% 0;
        transform:rotate(-45deg);
        display:flex;
        align-items:center;
        justify-content:center;
        border:2px solid white;
        box-shadow:0 2px 8px rgba(0,0,0,0.3);
        font-size:12px;
        font-weight:bold;
      ">
        <span style="transform:rotate(45deg)">
          ${label}
        </span>
      </div>
    `,
    className: '',
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32]
  });

const FARMER_ICON = createIcon('#16a34a', '🌾');
const PENDING_ICON = (n) => createIcon('#2563eb', n);
const DONE_ICON = createIcon('#6b7280', '✓');

// Auto fit map bounds
function FitBounds({ waypoints }) {
  const map = useMap();

  useEffect(() => {
    const coords = waypoints
      .filter(
        (w) =>
          w.coordinates?.[0] != null &&
          w.coordinates?.[1] != null
      )
      .map((w) => [w.coordinates[1], w.coordinates[0]]);

    if (coords.length > 1) {
      map.fitBounds(coords, {
        padding: [40, 40]
      });
    }
  }, [map, waypoints]);

  return null;
}

export default function DeliveryRoute() {
  const { clusterId } = useParams();
  const navigate = useNavigate();

  const { t } = useStore();

  const [routeData, setRouteData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [delivering, setDelivering] = useState(null);
  const [showMap, setShowMap] = useState(true);

  useEffect(() => {
    fetchRoute();
  }, [clusterId]);

  const fetchRoute = async () => {
    try {
      const { data } = await deliveryAPI.getBatchRoute(clusterId);
      setRouteData(data);
    } catch (err) {
      toast.error('Failed to load route');
      navigate('/delivery');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkDelivered = async (orderId) => {
    setDelivering(orderId);

    let coords = {};

    try {
      const pos = await new Promise((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject)
      );

      coords = {
        currentLongitude: pos.coords.longitude,
        currentLatitude: pos.coords.latitude
      };
    } catch {
      // Ignore location error
    }

    try {
      const { data } = await deliveryAPI.markDelivered(
        orderId,
        coords
      );

      toast.success('✅ Delivery marked!');

      if (data.remainingInBatch === 0) {
        toast.success('🎉 All deliveries complete!');
        navigate('/delivery');
      } else {
        fetchRoute();
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          'Failed to mark delivered'
      );
    } finally {
      setDelivering(null);
    }
  };

  // Loading State
  if (loading) {
    return (
      <div className="page-container animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-48 mb-4" />

        <div className="h-96 bg-gray-200 rounded-2xl mb-4" />

        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="card h-20 bg-gray-100"
            />
          ))}
        </div>
      </div>
    );
  }

  if (!routeData) return null;

  const {
    waypoints,
    route,
    farmer,
    totalOrders,
    pendingCount,
    deliveredCount,
    progress
  } = routeData;

  // Polyline coords
  const polylineCoords = waypoints
    .filter(
      (w) =>
        w.coordinates?.[0] != null &&
        w.coordinates?.[1] != null
    )
    .map((w) => [w.coordinates[1], w.coordinates[0]]);

  // Map center
  const mapCenter = waypoints[0]?.coordinates
    ? [
        waypoints[0].coordinates[1],
        waypoints[0].coordinates[0]
      ]
    : [20.5937, 78.9629];

  return (
    <div className="page-container animate-fadein">

      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={() => navigate('/delivery')}
          className="p-2 rounded-xl hover:bg-gray-100 text-gray-500"
        >
          ←
        </button>

        <div className="flex-1">
          <h1 className="section-title">
            {t('delivery.routeMap')}
          </h1>

          <p className="text-sm text-gray-400">
            {farmer?.farmName || farmer?.name} ·{' '}
            {totalOrders} orders
          </p>
        </div>

        <button
          onClick={() => setShowMap(!showMap)}
          className="btn-secondary text-sm py-2"
        >
          {showMap ? '📋 List' : '🗺️ Map'}
        </button>
      </div>

      {/* Progress */}
      <div className="card p-4 mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-semibold text-gray-700">
            {t('delivery.progress')}
          </span>

          <span className="text-sm font-bold text-primary-700">
            {deliveredCount}/{totalOrders} ({progress})
          </span>
        </div>

        <div className="w-full bg-gray-100 rounded-full h-3">
          <div
            className="bg-primary-600 h-3 rounded-full transition-all duration-500"
            style={{ width: progress }}
          />
        </div>

        <div className="flex justify-between text-xs text-gray-400 mt-1.5">
          <span>
            {route?.totalDistance} km total
          </span>

          <span>
            ~{route?.estimatedTimeMinutes} mins remaining
          </span>
        </div>
      </div>

      {/* Map */}
      {showMap && (
        <div
          className="card overflow-hidden mb-4"
          style={{ height: '380px' }}
        >
          <MapContainer
            center={mapCenter}
            zoom={12}
            style={{
              height: '100%',
              width: '100%'
            }}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution="© OpenStreetMap"
            />

            <FitBounds waypoints={waypoints} />

            {/* Route line */}
            {polylineCoords.length > 1 && (
              <Polyline
                positions={polylineCoords}
                color="#16a34a"
                weight={3}
                dashArray="8 4"
                opacity={0.8}
              />
            )}

            {/* Markers */}
            {waypoints.map((wp, i) => {
              if (
                wp.coordinates?.[0] == null ||
                wp.coordinates?.[1] == null
              ) {
                return null;
              }

              const pos = [
                wp.coordinates[1],
                wp.coordinates[0]
              ];

              let icon;

              if (wp.type === 'start') {
                icon = FARMER_ICON;
              } else if (wp.isDelivered) {
                icon = DONE_ICON;
              } else {
                icon = PENDING_ICON(
                  wp.stopNumber || i + 1
                );
              }

              return (
                <Marker
                  key={i}
                  position={pos}
                  icon={icon}
                >
                  <Popup>
                    <div className="text-sm min-w-[160px]">

                      <p className="font-bold text-gray-800 mb-1">
                        {wp.type === 'start'
                          ? `🌾 ${wp.name}`
                          : `Stop ${wp.stopNumber}: ${wp.name}`}
                      </p>

                      {wp.address && (
                        <p className="text-gray-500 text-xs mb-1">
                          📍 {wp.address}, {wp.city}
                        </p>
                      )}

                      {wp.phone && (
                        <a
                          href={`tel:${wp.phone}`}
                          className="text-primary-600 text-xs"
                        >
                          📞 {wp.phone}
                        </a>
                      )}

                      {wp.distanceFromPrev && (
                        <p className="text-xs text-gray-400 mt-1">
                          {wp.distanceFromPrev} km from previous stop
                        </p>
                      )}

                      {wp.isDelivered && (
                        <p className="text-green-600 text-xs font-semibold mt-1">
                          ✅ Delivered
                        </p>
                      )}
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>
      )}

      {/* Stops */}
      <div className="space-y-3">

        <h3 className="font-bold text-gray-800">
          Delivery Stops ({pendingCount} remaining)
        </h3>

        {/* Farmer */}
        <div className="card p-4 border-2 border-primary-100 bg-primary-50/30">
          <div className="flex items-center gap-3">

            <div className="w-10 h-10 bg-primary-600 rounded-full flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
              🌾
            </div>

            <div>
              <p className="font-semibold text-gray-800">
                {t('delivery.startPoint')}
              </p>

              <p className="text-sm text-gray-600">
                {farmer?.farmName || farmer?.name}
              </p>

              <a
                href={`tel:${farmer?.phone}`}
                className="text-xs text-primary-600"
              >
                📞 {farmer?.phone}
              </a>
            </div>
          </div>
        </div>

        {/* Delivery Stops */}
        {route?.stops?.map((stop, i) => {
          const isDelivered = waypoints.find(
            (w) =>
              w.orderId?.toString() ===
              stop.orderId?.toString()
          )?.isDelivered;

          return (
            <div
              key={i}
              className={`card p-4 border-2 transition-all ${
                isDelivered
                  ? 'border-gray-100 bg-gray-50 opacity-60'
                  : 'border-blue-100'
              }`}
            >
              <div className="flex items-start gap-3">

                {/* Stop Number */}
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${
                    isDelivered
                      ? 'bg-gray-200 text-gray-500'
                      : 'bg-blue-600 text-white'
                  }`}
                >
                  {isDelivered ? '✓' : stop.stopNumber}
                </div>

                <div className="flex-1 min-w-0">

                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-gray-800 text-sm">
                      {stop.consumerName}
                    </p>

                    <span className="text-xs text-gray-400 flex-shrink-0">
                      {stop.distanceFromPrev} km
                    </span>
                  </div>

                  <p className="text-xs text-gray-500 mt-0.5 truncate">
                    📍 {stop.address}, {stop.city}
                  </p>

                  {stop.order?.consumer?.phone && (
                    <a
                      href={`tel:${stop.order.consumer.phone}`}
                      className="text-xs text-primary-600 mt-0.5 block"
                    >
                      📞 {stop.order.consumer.phone}
                    </a>
                  )}

                  {/* Order Items */}
                  {stop.order?.items && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {stop.order.items.map((item, j) => (
                        <span
                          key={j}
                          className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full"
                        >
                          {item.name} × {item.quantity}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Mark Delivered */}
              {!isDelivered && (
                <button
                  onClick={() =>
                    handleMarkDelivered(stop.orderId)
                  }
                  disabled={delivering === stop.orderId}
                  className="mt-3 w-full py-2.5 rounded-xl bg-primary-600 text-white font-semibold text-sm hover:bg-primary-700 active:scale-95 transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {delivering === stop.orderId ? (
                    <>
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

                      Marking...
                    </>
                  ) : (
                    `✅ ${t('delivery.markDelivered')}`
                  )}
                </button>
              )}

              {/* Delivered */}
              {isDelivered && (
                <div className="mt-2 text-center text-xs text-green-600 font-semibold">
                  ✅ {t('delivery.delivered')}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
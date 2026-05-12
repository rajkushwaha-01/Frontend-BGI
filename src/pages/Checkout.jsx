import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import useStore from '../store/useStore';
import { ordersAPI } from '../api/axios';

export default function Checkout() {
  const {
    cart, getCartByFarmer, getCartTotal,
    clearCart, t, language, consumerLocation, user
  } = useStore();
  const navigate  = useNavigate();
  const location  = useLocation();

  // If coming from multi-farmer cart, only checkout one farmer's items
  const specificFarmerId = location.state?.farmerId || null;

  const farmerGroups  = getCartByFarmer();
  const activeGroups  = specificFarmerId
    ? farmerGroups.filter(g => g.farmerId === specificFarmerId)
    : farmerGroups;

  const subtotal      = activeGroups.reduce(
    (sum, g) => sum + g.items.reduce(
      (s, i) => s + i.pricePerUnit * i.quantity, 0
    ), 0
  );
  const deliveryFee   = subtotal >= 500 ? 0 : 40;
  const total         = subtotal + deliveryFee;

  const [form, setForm]       = useState({
    address: user?.location?.address || '',
    city:    user?.location?.city    || '',
    state:   user?.location?.state   || '',
    pincode: '',
    longitude: consumerLocation?.longitude?.toString() || '',
    latitude:  consumerLocation?.latitude?.toString()  || '',
  });
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [consumerNote,  setConsumerNote]  = useState('');
  const [placing,       setPlacing]       = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleGetLocation = () => {
    if (!navigator.geolocation) return;
    setLocationLoading(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setForm({
          ...form,
          latitude:  pos.coords.latitude.toString(),
          longitude: pos.coords.longitude.toString()
        });
        toast.success('📍 Location captured!');
        setLocationLoading(false);
      },
      () => {
        toast.error('Could not get location');
        setLocationLoading(false);
      }
    );
  };

  const handlePlaceOrder = async () => {
    if (!form.address || !form.city || !form.state || !form.pincode) {
      toast.error('Please fill in all delivery address fields');
      return;
    }

    setPlacing(true);

    try {
      // Place one order per farmer group
      const orderPromises = activeGroups.map(group => {
        const items = group.items.map(item => ({
          productId: item.productId,
          quantity:  item.quantity
        }));

        return ordersAPI.place({
          items,
          deliveryAddress: {
            address:   form.address,
            city:      form.city,
            state:     form.state,
            pincode:   form.pincode,
            longitude: parseFloat(form.longitude) || 0,
            latitude:  parseFloat(form.latitude)  || 0,
          },
          paymentMethod,
          consumerNote
        });
      });

      const results = await Promise.all(orderPromises);

      // Clear cart items for the ordered farmers
      if (specificFarmerId) {
        activeGroups[0].items.forEach(item => {
          useStore.getState().removeFromCart(item.productId);
        });
      } else {
        clearCart();
      }

      toast.success(t('checkout.orderPlaced'));

      // Navigate to first order detail
      const firstOrderId = results[0].data.order._id;
      navigate(`/orders/${firstOrderId}`);

    } catch (err) {
      toast.error(
        err.response?.data?.message || t('checkout.orderFailed')
      );
    } finally {
      setPlacing(false);
    }
  };

  if (cart.length === 0) {
    navigate('/shop');
    return null;
  }

  return (
    <div className="page-container animate-fadein">
      <h1 className="section-title mb-6">{t('checkout.title')}</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Left: Form ──────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-5">

          {/* Delivery Address */}
          <div className="card p-6">
            <h3 className="font-bold text-gray-800 mb-5 flex items-center gap-2">
              <span className="w-7 h-7 bg-primary-100 rounded-lg
                               flex items-center justify-center text-sm">
                📍
              </span>
              {t('checkout.deliveryAddress')}
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {t('checkout.address')} *
                </label>
                <input
                  type="text"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="House no., Street, Village / Area"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    {t('checkout.city')} *
                  </label>
                  <input
                    type="text"
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    className="input-field"
                    placeholder="City"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    {t('checkout.state')} *
                  </label>
                  <input
                    type="text"
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                    className="input-field"
                    placeholder="State"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    {t('checkout.pincode')} *
                  </label>
                  <input
                    type="text"
                    name="pincode"
                    value={form.pincode}
                    onChange={handleChange}
                    className="input-field"
                    placeholder="400001"
                    maxLength={6}
                    required
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={handleGetLocation}
                    disabled={locationLoading}
                    className="w-full btn-secondary text-sm flex
                               items-center justify-center gap-2"
                  >
                    {locationLoading ? (
                      <svg className="animate-spin h-4 w-4" fill="none"
                        viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12"
                          r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor"
                          d="M4 12a8 8 0 018-8v8H4z" />
                      </svg>
                    ) : '📍'}
                    {form.latitude ? 'Located ✓' : t('checkout.useCurrentLocation')}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="card p-6">
            <h3 className="font-bold text-gray-800 mb-5 flex items-center gap-2">
              <span className="w-7 h-7 bg-primary-100 rounded-lg
                               flex items-center justify-center text-sm">
                💳
              </span>
              {t('checkout.paymentMethod')}
            </h3>

            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  value: 'cod',
                  icon:  '💵',
                  label: t('checkout.cod'),
                  desc:  'Pay when you receive'
                },
                {
                  value: 'online',
                  icon:  '📱',
                  label: t('checkout.online'),
                  desc:  'UPI, Card, Net Banking'
                }
              ].map(method => (
                <button
                  key={method.value}
                  onClick={() => setPaymentMethod(method.value)}
                  className={`p-4 rounded-xl border-2 text-left
                    transition-all duration-150
                    ${paymentMethod === method.value
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300'
                    }`}
                >
                  <div className="text-2xl mb-1">{method.icon}</div>
                  <p className="font-semibold text-sm text-gray-800">
                    {method.label}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">{method.desc}</p>
                </button>
              ))}
            </div>

            {paymentMethod === 'online' && (
              <div className="mt-3 p-3 bg-blue-50 rounded-xl">
                <p className="text-xs text-blue-700">
                  💡 Online payment integration (Razorpay/UPI) can be added.
                  Currently redirects to order confirmation.
                </p>
              </div>
            )}
          </div>

          {/* Order Note */}
          <div className="card p-6">
            <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
              <span className="w-7 h-7 bg-primary-100 rounded-lg
                               flex items-center justify-center text-sm">
                📝
              </span>
              {t('checkout.orderNote')}
            </h3>
            <textarea
              value={consumerNote}
              onChange={e => setConsumerNote(e.target.value)}
              className="input-field resize-none"
              rows={3}
              placeholder="Any special instructions for the farmer..."
              maxLength={200}
            />
            <p className="text-xs text-gray-400 mt-1 text-right">
              {consumerNote.length}/200
            </p>
          </div>
        </div>

        {/* ── Right: Order Summary ─────────────────────────── */}
        <div className="lg:col-span-1">
          <div className="card p-6 sticky top-20">
            <h3 className="font-bold text-gray-800 mb-4">
              {t('checkout.orderSummary')}
            </h3>

            {/* Items */}
            <div className="space-y-2 mb-4 max-h-52 overflow-y-auto">
              {activeGroups.map(group =>
                group.items.map(item => {
                  const name = language === 'hi' && item.nameHindi
                    ? item.nameHindi : item.name;
                  return (
                    <div key={item.productId}
                      className="flex justify-between text-sm py-1.5
                                 border-b border-gray-50 last:border-0">
                      <span className="text-gray-700 truncate max-w-[160px]">
                        {name} × {item.quantity} {item.unit}
                      </span>
                      <span className="font-medium text-gray-800 flex-shrink-0 ml-2">
                        ₹{(item.pricePerUnit * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            {/* Totals */}
            <div className="space-y-2 pt-3 border-t border-gray-100">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">{t('cart.subtotal')}</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">{t('cart.deliveryCharge')}</span>
                <span className={deliveryFee === 0
                  ? 'text-primary-600 font-medium' : ''}>
                  {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
                </span>
              </div>
              <div className="flex justify-between font-bold text-lg
                              pt-2 border-t border-gray-100">
                <span>{t('cart.totalAmount')}</span>
                <span className="text-primary-700">₹{total.toFixed(2)}</span>
              </div>
            </div>

            {/* Place Order */}
            <button
              onClick={handlePlaceOrder}
              disabled={placing}
              className="btn-primary w-full mt-5 py-3 text-base
                         flex items-center justify-center gap-2"
            >
              {placing ? (
                <>
                  <svg className="animate-spin h-5 w-5" fill="none"
                    viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10"
                      stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor"
                      d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  Placing Order...
                </>
              ) : (
                `✓ ${t('checkout.placeOrder')}`
              )}
            </button>

            <p className="text-xs text-gray-400 text-center mt-3">
              🔒 Secure order · Farm fresh guarantee
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
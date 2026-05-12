import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useStore from '../store/useStore';

export default function Cart() {
  const {
    cart, removeFromCart, updateCartQuantity,
    getCartTotal, getCartByFarmer, t, language
  } = useStore();
  const navigate = useNavigate();

  const subtotal     = getCartTotal();
  const deliveryFee  = subtotal >= 500 ? 0 : 40;
  const total        = subtotal + deliveryFee;
  const farmerGroups = getCartByFarmer();

  if (cart.length === 0) {
    return (
      <div className="page-container animate-fadein">
        <div className="max-w-md mx-auto text-center py-20">
          <div className="text-7xl mb-4">🛒</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            {t('cart.empty')}
          </h2>
          <p className="text-gray-500 mb-8">{t('cart.emptyHint')}</p>
          <Link to="/shop" className="btn-primary">
            {t('cart.shopNow')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container animate-fadein">
      <h1 className="section-title mb-6">{t('cart.title')}</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Cart Items ──────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-4">

          {/* Multi-farmer note */}
          {farmerGroups.length > 1 && (
            <div className="p-4 bg-yellow-50 rounded-xl border
                            border-yellow-100 flex items-start gap-3">
              <span className="text-xl">ℹ️</span>
              <p className="text-sm text-yellow-800">
                {t('cart.singleFarmerNote')}
              </p>
            </div>
          )}

          {/* Items grouped by farmer */}
          {farmerGroups.map(group => (
            <div key={group.farmerId} className="card overflow-hidden">

              {/* Farmer header */}
              <div className="px-5 py-3 bg-primary-50 border-b
                              border-primary-100 flex items-center gap-2">
                <span className="text-lg">👨‍🌾</span>
                <div>
                  <p className="text-sm font-semibold text-primary-800">
                    {group.farmName || group.farmerName}
                  </p>
                  <p className="text-xs text-primary-600">
                    {group.items.length} item(s)
                  </p>
                </div>
              </div>

              {/* Items */}
              <div className="divide-y divide-gray-50">
                {group.items.map(item => (
                  <CartItem
                    key={item.productId}
                    item={item}
                    language={language}
                    onRemove={() => removeFromCart(item.productId)}
                    onQuantityChange={(qty) =>
                      updateCartQuantity(item.productId, qty)
                    }
                    t={t}
                  />
                ))}
              </div>
            </div>
          ))}

          {/* Continue shopping */}
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 text-sm
                       text-primary-600 font-medium hover:underline"
          >
            ← {t('cart.continueShopping')}
          </Link>
        </div>

        {/* ── Order Summary ───────────────────────────────── */}
        <div className="lg:col-span-1">
          <div className="card p-6 sticky top-20">
            <h3 className="font-bold text-gray-800 mb-5">
              Order Summary
            </h3>

            <div className="space-y-3 mb-5">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">
                  {t('cart.subtotal')} ({cart.length} items)
                </span>
                <span className="font-medium">
                  ₹{subtotal.toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-gray-600">
                  {t('cart.deliveryCharge')}
                </span>
                {deliveryFee === 0 ? (
                  <span className="text-primary-600 font-medium">
                    {t('cart.freeDelivery')}
                  </span>
                ) : (
                  <span className="font-medium">₹{deliveryFee}</span>
                )}
              </div>

              {deliveryFee > 0 && (
                <p className="text-xs text-gray-400 bg-gray-50
                              p-2 rounded-lg">
                  💡 {t('cart.freeDeliveryHint')}
                </p>
              )}

              <div className="border-t border-gray-100 pt-3">
                <div className="flex justify-between">
                  <span className="font-bold text-gray-800">
                    {t('cart.totalAmount')}
                  </span>
                  <span className="font-bold text-xl text-primary-700">
                    ₹{total.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Separate checkout per farmer */}
            {farmerGroups.length > 1 ? (
              <div className="space-y-2">
                <p className="text-xs text-gray-500 mb-3 text-center">
                  Checkout separately per farmer:
                </p>
                {farmerGroups.map((group, i) => {
                  const groupTotal = group.items.reduce(
                    (sum, item) => sum + item.pricePerUnit * item.quantity, 0
                  );
                  return (
                    <button
                      key={group.farmerId}
                      onClick={() =>
                        navigate('/checkout', {
                          state: { farmerId: group.farmerId }
                        })
                      }
                      className="btn-primary w-full text-sm py-2.5"
                    >
                      Checkout {group.farmName || group.farmerName}
                      {' '}— ₹{groupTotal.toFixed(2)}
                    </button>
                  );
                })}
              </div>
            ) : (
              <button
                onClick={() => navigate('/checkout')}
                className="btn-primary w-full text-base py-3"
              >
                {t('cart.proceedToCheckout')} →
              </button>
            )}

            {/* Trust badges */}
            <div className="mt-5 pt-5 border-t border-gray-100">
              <div className="grid grid-cols-3 gap-3 text-center">
                {[
                  { icon: '🔒', label: 'Secure' },
                  { icon: '🌱', label: 'Fresh' },
                  { icon: '🚚', label: 'Fast' }
                ].map((badge, i) => (
                  <div key={i}>
                    <div className="text-xl mb-1">{badge.icon}</div>
                    <p className="text-[10px] text-gray-400 font-medium">
                      {badge.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Cart Item Component ──────────────────────────────────────
function CartItem({ item, language, onRemove, onQuantityChange, t }) {
  const name = language === 'hi' && item.nameHindi
    ? item.nameHindi : item.name;

  return (
    <div className="flex items-center gap-4 p-4">
      {/* Image */}
      <div className="w-16 h-16 rounded-xl overflow-hidden
                      bg-gray-50 flex-shrink-0">
        {item.image ? (
          <img src={item.image} alt={name}
            className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center
                          justify-center text-2xl">
            🌿
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold text-gray-800 truncate text-sm">
          {name}
        </h4>
        <p className="text-xs text-gray-400 mt-0.5">
          ₹{item.pricePerUnit}/{item.unit}
        </p>

        {/* Quantity controls */}
        <div className="flex items-center gap-2 mt-2">
          <button
            onClick={() => onQuantityChange(item.quantity - 1)}
            disabled={item.quantity <= item.minimumOrderQuantity}
            className="w-7 h-7 rounded-lg bg-gray-100 text-gray-700
                       font-bold flex items-center justify-center
                       hover:bg-gray-200 disabled:opacity-40
                       disabled:cursor-not-allowed transition-colors"
          >
            −
          </button>
          <span className="text-sm font-semibold w-8 text-center">
            {item.quantity}
          </span>
          <button
            onClick={() => onQuantityChange(item.quantity + 1)}
            disabled={item.quantity >= item.maxQuantity}
            className="w-7 h-7 rounded-lg bg-gray-100 text-gray-700
                       font-bold flex items-center justify-center
                       hover:bg-gray-200 disabled:opacity-40
                       disabled:cursor-not-allowed transition-colors"
          >
            +
          </button>
          <span className="text-xs text-gray-400 ml-1">
            {item.unit}
          </span>
        </div>
      </div>

      {/* Price + Remove */}
      <div className="flex flex-col items-end gap-2 flex-shrink-0">
        <span className="font-bold text-primary-700">
          ₹{(item.pricePerUnit * item.quantity).toFixed(2)}
        </span>
        <button
          onClick={onRemove}
          className="text-xs text-red-400 hover:text-red-600
                     transition-colors"
        >
          {t('cart.remove')}
        </button>
      </div>
    </div>
  );
}
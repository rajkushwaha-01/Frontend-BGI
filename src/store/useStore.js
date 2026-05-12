import { create } from 'zustand';
import en from '../i18n/en';
import hi from '../i18n/hi';

// ============================================================
// KrishiSetu Global State Store (Zustand)
// ============================================================
// Three slices:
// 1. Auth     — user session, token, role
// 2. Cart     — items, quantities, totals
// 3. Language — en/hi toggle + translation helper
// ============================================================

const useStore = create((set, get) => ({

  // ────────────────────────────────────────────────────────
  // SLICE 1: AUTH
  // ────────────────────────────────────────────────────────
  user: JSON.parse(localStorage.getItem('ks_user')) || null,
  token: localStorage.getItem('ks_token') || null,
  isAuthenticated: !!localStorage.getItem('ks_token'),

  setUser: (user, token) => {
    localStorage.setItem('ks_user', JSON.stringify(user));
    localStorage.setItem('ks_token', token);
    set({ user, token, isAuthenticated: true });
  },

  updateUser: (updatedUser) => {
    const merged = { ...get().user, ...updatedUser };
    localStorage.setItem('ks_user', JSON.stringify(merged));
    set({ user: merged });
  },

  logout: () => {
    localStorage.removeItem('ks_user');
    localStorage.removeItem('ks_token');
    localStorage.removeItem('ks_cart');
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      cart: []
    });
  },

  // Role helpers
  isFarmer: () => get().user?.role === 'farmer',
  isConsumer: () => get().user?.role === 'consumer',
  isAdmin: () => get().user?.role === 'admin',
  isDelivery: () => get().user?.role === 'delivery',
  isApproved: () => get().user?.isApproved !== false,

  // ────────────────────────────────────────────────────────
  // SLICE 2: CART
  // ────────────────────────────────────────────────────────
  // Cart item shape:
  // { productId, farmerId, farmerName, name, pricePerUnit,
  //   unit, quantity, image, maxQuantity }

  cart: JSON.parse(localStorage.getItem('ks_cart')) || [],

  // Save cart to localStorage helper
  _saveCart: (cart) => {
    localStorage.setItem('ks_cart', JSON.stringify(cart));
    set({ cart });
  },

  addToCart: (product, quantity = 1) => {
    const cart = get().cart;
    const existingIndex = cart.findIndex(
      item => item.productId === product._id
    );

    let newCart;

    if (existingIndex >= 0) {
      // Update quantity if already in cart
      newCart = cart.map((item, i) =>
        i === existingIndex
          ? {
              ...item,
              quantity: Math.min(
                item.quantity + quantity,
                product.quantityAvailable
              )
            }
          : item
      );
    } else {
      // Add new item
      newCart = [
        ...cart,
        {
          productId: product._id,
          farmerId: product.farmer?._id || product.farmer,
          farmerName: product.farmer?.name || product.farmerName || '',
          farmName: product.farmer?.farmName || product.farmName || '',
          name: product.name,
          nameHindi: product.nameHindi || '',
          pricePerUnit: product.pricePerUnit,
          unit: product.unit,
          quantity,
          image: product.images?.[0] || '',
          maxQuantity: product.quantityAvailable,
          minimumOrderQuantity: product.minimumOrderQuantity || 1
        }
      ];
    }

    get()._saveCart(newCart);
  },

  removeFromCart: (productId) => {
    const newCart = get().cart.filter(item => item.productId !== productId);
    get()._saveCart(newCart);
  },

  updateCartQuantity: (productId, quantity) => {
    const newCart = get().cart.map(item =>
      item.productId === productId
        ? { ...item, quantity: Math.max(1, Math.min(quantity, item.maxQuantity)) }
        : item
    );
    get()._saveCart(newCart);
  },

  clearCart: () => {
    localStorage.removeItem('ks_cart');
    set({ cart: [] });
  },

  // Group cart by farmer (for multi-farmer checkout)
  getCartByFarmer: () => {
    const cart = get().cart;
    const grouped = {};
    cart.forEach(item => {
      if (!grouped[item.farmerId]) {
        grouped[item.farmerId] = {
          farmerId: item.farmerId,
          farmerName: item.farmerName,
          farmName: item.farmName,
          items: []
        };
      }
      grouped[item.farmerId].items.push(item);
    });
    return Object.values(grouped);
  },

  // Cart totals
  getCartTotal: () => {
    return get().cart.reduce(
      (sum, item) => sum + item.pricePerUnit * item.quantity,
      0
    );
  },

  getCartCount: () => {
    return get().cart.reduce((sum, item) => sum + item.quantity, 0);
  },

  getCartItemCount: () => get().cart.length,

  isInCart: (productId) => {
    return get().cart.some(item => item.productId === productId);
  },

  getCartItem: (productId) => {
    return get().cart.find(item => item.productId === productId);
  },

  // ────────────────────────────────────────────────────────
  // SLICE 3: LANGUAGE
  // ────────────────────────────────────────────────────────
  language: localStorage.getItem('ks_lang') || 'en',
  translations: localStorage.getItem('ks_lang') === 'hi' ? hi : en,

  setLanguage: (lang) => {
    localStorage.setItem('ks_lang', lang);
    set({
      language: lang,
      translations: lang === 'hi' ? hi : en
    });
  },

  // Translation helper — supports nested keys like 'nav.home'
  // and template strings like 'products.distance' with {dist}
  t: (key, vars = {}) => {
    const translations = get().translations;
    const keys = key.split('.');
    let value = translations;

    for (const k of keys) {
      if (value === undefined || value === null) break;
      value = value[k];
    }

    if (value === undefined || value === null) {
      // Fallback to English
      let fallback = en;
      for (const k of keys) {
        if (fallback === undefined) break;
        fallback = fallback[k];
      }
      value = fallback || key;
    }

    // Replace template variables like {name}, {dist}
    if (typeof value === 'string' && Object.keys(vars).length > 0) {
      Object.entries(vars).forEach(([varKey, varVal]) => {
        value = value.replace(new RegExp(`{${varKey}}`, 'g'), varVal);
      });
    }

    return value || key;
  },

  // ────────────────────────────────────────────────────────
  // SLICE 4: UI STATE
  // ────────────────────────────────────────────────────────
  sidebarOpen: false,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  // Consumer's location (for product radius filtering)
  consumerLocation: JSON.parse(localStorage.getItem('ks_location')) || null,

  setConsumerLocation: (location) => {
    localStorage.setItem('ks_location', JSON.stringify(location));
    set({ consumerLocation: location });
  },

  // Notification badge
  unreadNotifications: 0,
  setUnreadNotifications: (count) => set({ unreadNotifications: count }),
}));

export default useStore;
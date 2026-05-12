import axios from 'axios';

// Create axios instance
const api = axios.create({
  baseURL: 'https://bgi-hackthon-backend-final.onrender.com',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor — attach JWT token to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('ks_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle 401 globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid — clear session
      localStorage.removeItem('ks_token');
      localStorage.removeItem('ks_user');
      // Redirect to login
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ── API helper functions ─────────────────────────────────

// Auth
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/update-profile', data),
  changePassword: (data) => api.put('/auth/change-password', data),
  getFarmers: (status) => api.get(`/auth/farmers?status=${status || 'all'}`),
  approveFarmer: (id, approved) =>
    api.put(`/auth/approve-farmer/${id}`, { approved }),
  getAllUsers: (role) => api.get(`/auth/all-users${role ? `?role=${role}` : ''}`),
  toggleUser: (id) => api.put(`/auth/toggle-user/${id}`)
};

// Products
export const productsAPI = {
  getAll: (params) => api.get('/products', { params }),
  getOne: (id) => api.get(`/products/${id}`),
  create: (formData) =>
    api.post('/products', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  update: (id, formData) =>
    api.put(`/products/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  delete: (id) => api.delete(`/products/${id}`),
  getMyProducts: () => api.get('/products/farmer/my-products'),
  removeImage: (id, imageUrl) =>
    api.delete(`/products/${id}/image`, { data: { imageUrl } })
};

// Orders
export const ordersAPI = {
  place: (data) => api.post('/orders', data),
  getMyOrders: (params) => api.get('/orders/my-orders', { params }),
  getFarmerOrders: (params) => api.get('/orders/farmer-orders', { params }),
  getDeliveryOrders: (params) => api.get('/orders/delivery-orders', { params }),
  getOne: (id) => api.get(`/orders/${id}`),
  updateStatus: (id, status, note) =>
    api.put(`/orders/${id}/status`, { status, note }),
  createBatches: (radiusKm) =>
    api.post('/orders/create-batches', { radiusKm }),
  assignDelivery: (orderId, deliveryPersonId) =>
    api.put(`/orders/${orderId}/assign-delivery`, { deliveryPersonId }),
  getAdminOrders: (params) => api.get('/orders/admin/all', { params })
};

// AI
export const aiAPI = {
  predictPrice: (cropName, unit) =>
    api.post('/ai/predict-price', { cropName, unit }),
  getPriceSummary: () => api.get('/ai/price-summary'),
  getPriceHistory: (cropName, scope) =>
    api.get(`/ai/price-history/${cropName}?scope=${scope || 'mine'}`),
  getMarketTrends: () => api.get('/ai/market-trends'),
  getSmartSuggestions: () => api.get('/ai/smart-suggestions'),
  getAdminAnalytics: () => api.get('/ai/admin-analytics')
};

// Delivery
export const deliveryAPI = {
  getMyBatches: () => api.get('/delivery/my-batches'),
  getBatchRoute: (clusterId) =>
    api.get(`/delivery/batch/${clusterId}/route`),
  markDelivered: (orderId, coords) =>
    api.put(`/delivery/order/${orderId}/deliver`, coords),
  startBatch: (clusterId) =>
    api.put(`/delivery/batch/${clusterId}/start`),
  getAvailablePersons: (params) =>
    api.get('/delivery/available-persons', { params }),
  getStats: () => api.get('/delivery/stats')
};

export default api;
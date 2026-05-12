import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import useStore from './store/useStore';

// Layout
import Navbar from './components/Navbar';

// Public Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import ProductList from './pages/ProductList';
import ProductDetail from './pages/ProductDetail';

// Consumer Pages
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import MyOrders from './pages/MyOrders';
import OrderDetail from './pages/OrderDetail';

// Farmer Pages
import FarmerDashboard from './pages/FarmerDashboard';
import AddProduct from './pages/AddProduct';
import EditProduct from './pages/EditProduct';
import FarmerOrders from './pages/FarmerOrders';
import AIInsights from './pages/AIInsights';

// Delivery Pages
import DeliveryDashboard from './pages/DeliveryDashboard';
import DeliveryRoute from './pages/DeliveryRoute';

// Admin Pages
import AdminDashboard from './pages/AdminDashboard';

// Profile
import Profile from './pages/Profile';

// ============================================================
// Protected Route Components
// ============================================================

// Must be logged in
const PrivateRoute = ({ children }) => {
  const { isAuthenticated } = useStore();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// Must be a specific role
const RoleRoute = ({ children, roles }) => {
  const { isAuthenticated, user } = useStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!roles.includes(user?.role)) return <Navigate to="/" replace />;
  return children;
};

// Must be approved farmer
const ApprovedFarmerRoute = ({ children }) => {
  const { isAuthenticated, user } = useStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role !== 'farmer') return <Navigate to="/" replace />;
  if (!user?.isApproved) return <PendingApproval />;
  return children;
};

// Redirect logged-in users away from auth pages
const GuestRoute = ({ children }) => {
  const { isAuthenticated, user } = useStore();
  if (!isAuthenticated) return children;
  // Redirect based on role
  if (user?.role === 'farmer') return <Navigate to="/farmer/dashboard" replace />;
  if (user?.role === 'admin') return <Navigate to="/admin" replace />;
  if (user?.role === 'delivery') return <Navigate to="/delivery" replace />;
  return <Navigate to="/" replace />;
};

// Pending approval screen
const PendingApproval = () => {
  const { t, user } = useStore();
  return (
    <div className="min-h-screen bg-soil-50 flex items-center justify-center p-4">
      <div className="card p-8 max-w-md w-full text-center">
        <div className="text-6xl mb-4">🌱</div>
        <h2 className="text-2xl font-bold text-gray-800 mb-3">
          Account Under Review
        </h2>
        <p className="text-gray-600 mb-2">
          Hello <strong>{user?.name}</strong>! Your farmer account is pending
          admin approval.
        </p>
        <p className="text-gray-500 text-sm">
          You will be able to list products once an admin approves your account.
          This usually takes 1–2 business days.
        </p>
        <div className="mt-6 p-4 bg-primary-50 rounded-xl">
          <p className="text-primary-700 text-sm font-medium">
            📞 Need help? Contact support at support@krishisetu.in
          </p>
        </div>
      </div>
    </div>
  );
};

// ============================================================
// Main App
// ============================================================
export default function App() {
  const { language } = useStore();

  return (
    <BrowserRouter>
      {/* Global toast notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#fff',
            color: '#1a1a1a',
            borderRadius: '12px',
            border: '1px solid #e5e7eb',
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
            fontFamily: language === 'hi'
              ? "'Noto Sans Devanagari', sans-serif"
              : 'system-ui, sans-serif',
            fontSize: '14px',
            padding: '12px 16px'
          },
          success: {
            iconTheme: { primary: '#16a34a', secondary: '#fff' }
          },
          error: {
            iconTheme: { primary: '#dc2626', secondary: '#fff' }
          }
        }}
      />

      <div className={`min-h-screen bg-soil-50 ${language === 'hi' ? 'font-hindi' : ''}`}>
        <Navbar />

        <main>
          <Routes>
            {/* ── Public Routes ──────────────────────────── */}
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<ProductList />} />
            <Route path="/products/:id" element={<ProductDetail />} />

            {/* ── Guest Only Routes ──────────────────────── */}
            <Route
              path="/login"
              element={
                <GuestRoute>
                  <Login />
                </GuestRoute>
              }
            />
            <Route
              path="/register"
              element={
                <GuestRoute>
                  <Register />
                </GuestRoute>
              }
            />

            {/* ── Consumer Routes ────────────────────────── */}
            <Route
              path="/cart"
              element={
                <RoleRoute roles={['consumer']}>
                  <Cart />
                </RoleRoute>
              }
            />
            <Route
              path="/checkout"
              element={
                <RoleRoute roles={['consumer']}>
                  <Checkout />
                </RoleRoute>
              }
            />
            <Route
              path="/orders"
              element={
                <RoleRoute roles={['consumer']}>
                  <MyOrders />
                </RoleRoute>
              }
            />
            <Route
              path="/orders/:id"
              element={
                <PrivateRoute>
                  <OrderDetail />
                </PrivateRoute>
              }
            />

            {/* ── Farmer Routes ───────────────────────────── */}
            <Route
              path="/farmer/dashboard"
              element={
                <ApprovedFarmerRoute>
                  <FarmerDashboard />
                </ApprovedFarmerRoute>
              }
            />
            <Route
              path="/farmer/products/add"
              element={
                <ApprovedFarmerRoute>
                  <AddProduct />
                </ApprovedFarmerRoute>
              }
            />
            <Route
              path="/farmer/products/edit/:id"
              element={
                <ApprovedFarmerRoute>
                  <EditProduct />
                </ApprovedFarmerRoute>
              }
            />
            <Route
              path="/farmer/orders"
              element={
                <ApprovedFarmerRoute>
                  <FarmerOrders />
                </ApprovedFarmerRoute>
              }
            />
            <Route
              path="/farmer/ai-insights"
              element={
                <ApprovedFarmerRoute>
                  <AIInsights />
                </ApprovedFarmerRoute>
              }
            />

            {/* ── Delivery Routes ─────────────────────────── */}
            <Route
              path="/delivery"
              element={
                <RoleRoute roles={['delivery']}>
                  <DeliveryDashboard />
                </RoleRoute>
              }
            />
            <Route
              path="/delivery/route/:clusterId"
              element={
                <RoleRoute roles={['delivery']}>
                  <DeliveryRoute />
                </RoleRoute>
              }
            />

            {/* ── Admin Routes ────────────────────────────── */}
            <Route
              path="/admin"
              element={
                <RoleRoute roles={['admin']}>
                  <AdminDashboard />
                </RoleRoute>
              }
            />

            {/* ── Profile (all logged in users) ───────────── */}
            <Route
              path="/profile"
              element={
                <PrivateRoute>
                  <Profile />
                </PrivateRoute>
              }
            />

            {/* ── 404 Fallback ────────────────────────────── */}
            <Route
              path="*"
              element={
                <div className="min-h-screen flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-8xl mb-4">🌾</div>
                    <h1 className="text-4xl font-bold text-gray-800 mb-2">
                      404
                    </h1>
                    <p className="text-gray-500 mb-6">
                      This page doesn't exist
                    </p>
                    <a href="/" className="btn-primary">
                      Go Home
                    </a>
                  </div>
                </div>
              }
            />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
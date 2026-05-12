import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import useStore from '../store/useStore';

export default function Navbar() {
  const { user, isAuthenticated, logout, cart, language, setLanguage, t } =
    useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleLogout = () => {
    logout();
    toast.success(t('auth.logoutSuccess'));
    navigate('/');
    setMobileOpen(false);
  };

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'hi' : 'en');
  };

  const isActive = (path) => location.pathname === path;

  // Role-based nav links
  const getNavLinks = () => {
    if (!isAuthenticated) {
      return [
        { to: '/', label: t('nav.home') },
        { to: '/shop', label: t('nav.shop') }
      ];
    }

    switch (user?.role) {
      case 'farmer':
        return [
          { to: '/farmer/dashboard', label: t('nav.dashboard') },
          { to: '/farmer/products/add', label: t('nav.addProduct') },
          { to: '/farmer/orders', label: t('nav.myOrders') },
          { to: '/farmer/ai-insights', label: '🤖 AI Insights' }
        ];
      case 'consumer':
        return [
          { to: '/', label: t('nav.home') },
          { to: '/shop', label: t('nav.shop') },
          { to: '/orders', label: t('nav.myOrders') }
        ];
      case 'admin':
        return [{ to: '/admin', label: t('nav.adminPanel') }];
      case 'delivery':
        return [{ to: '/delivery', label: t('nav.deliveries') }];
      default:
        return [];
    }
  };

  const navLinks = getNavLinks();

  return (
    <nav className="bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* ── Logo ─────────────────────────────────────── */}
          <Link
            to="/"
            className="flex items-center gap-2 flex-shrink-0"
            onClick={() => setMobileOpen(false)}
          >
            <span className="text-2xl">🌾</span>
            <span className="font-display font-bold text-xl text-primary-700">
              {t('appName')}
            </span>
          </Link>

          {/* ── Desktop Nav Links ─────────────────────────── */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map(link => (
              <Link
                key={link.to}
                to={link.to}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-150
                  ${isActive(link.to)
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* ── Right Section ─────────────────────────────── */}
          <div className="hidden md:flex items-center gap-2">

            {/* Language Toggle */}
            <button
              onClick={toggleLanguage}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg
                         text-sm font-medium text-gray-600 hover:bg-gray-50
                         border border-gray-200 transition-colors duration-150"
              title="Toggle Language"
            >
              <span>{language === 'en' ? '🇮🇳' : '🇬🇧'}</span>
              <span>{language === 'en' ? 'हिंदी' : 'English'}</span>
            </button>

            {/* Cart (consumer only) */}
            {isAuthenticated && user?.role === 'consumer' && (
              <Link
                to="/cart"
                className="relative flex items-center gap-1.5 px-3 py-1.5
                           rounded-lg text-sm font-medium text-gray-600
                           hover:bg-gray-50 border border-gray-200
                           transition-colors duration-150"
              >
                <span className="text-lg">🛒</span>
                <span>{t('nav.shop')}</span>
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-primary-600
                                   text-white text-xs font-bold rounded-full
                                   w-5 h-5 flex items-center justify-center">
                    {cartCount > 99 ? '99+' : cartCount}
                  </span>
                )}
              </Link>
            )}

            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                {/* Profile */}
                <Link
                  to="/profile"
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg
                             hover:bg-gray-50 transition-colors duration-150"
                >
                  <div className="w-7 h-7 rounded-full bg-primary-100
                                  flex items-center justify-center">
                    <span className="text-primary-700 font-bold text-sm">
                      {user?.name?.charAt(0)?.toUpperCase()}
                    </span>
                  </div>
                  <span className="text-sm font-medium text-gray-700">
                    {user?.name?.split(' ')[0]}
                  </span>
                </Link>

                {/* Logout */}
                <button
                  onClick={handleLogout}
                  className="px-3 py-1.5 rounded-lg text-sm font-medium
                             text-red-600 hover:bg-red-50
                             transition-colors duration-150"
                >
                  {t('nav.logout')}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="btn-secondary py-1.5 px-4 text-sm">
                  {t('nav.login')}
                </Link>
                <Link to="/register" className="btn-primary py-1.5 px-4 text-sm">
                  {t('nav.register')}
                </Link>
              </div>
            )}
          </div>

          {/* ── Mobile Right ──────────────────────────────── */}
          <div className="md:hidden flex items-center gap-2">

            {/* Language Toggle Mobile */}
            <button
              onClick={toggleLanguage}
              className="p-2 rounded-lg text-gray-600 hover:bg-gray-50"
            >
              {language === 'en' ? '🇮🇳' : '🇬🇧'}
            </button>

            {/* Cart Mobile */}
            {isAuthenticated && user?.role === 'consumer' && (
              <Link to="/cart" className="relative p-2">
                <span className="text-xl">🛒</span>
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-primary-600
                                   text-white text-xs font-bold rounded-full
                                   w-4 h-4 flex items-center justify-center
                                   text-[10px]">
                    {cartCount}
                  </span>
                )}
              </Link>
            )}

            {/* Hamburger */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="p-2 rounded-lg text-gray-600 hover:bg-gray-50"
              aria-label="Toggle menu"
            >
              {mobileOpen ? (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ── Mobile Menu ───────────────────────────────────── */}
      {mobileOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white animate-fadein">
          <div className="px-4 py-3 space-y-1">

            {/* Nav Links */}
            {navLinks.map(link => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className={`block px-4 py-2.5 rounded-xl text-sm font-medium
                  transition-colors duration-150
                  ${isActive(link.to)
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-gray-700 hover:bg-gray-50'
                  }`}
              >
                {link.label}
              </Link>
            ))}

            <div className="border-t border-gray-100 pt-2 mt-2">
              {isAuthenticated ? (
                <>
                  {/* User info */}
                  <div className="px-4 py-2 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-primary-100
                                    flex items-center justify-center">
                      <span className="text-primary-700 font-bold">
                        {user?.name?.charAt(0)?.toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-800">
                        {user?.name}
                      </p>
                      <p className="text-xs text-gray-500 capitalize">
                        {user?.role}
                      </p>
                    </div>
                  </div>

                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="block px-4 py-2.5 rounded-xl text-sm
                               font-medium text-gray-700 hover:bg-gray-50"
                  >
                    👤 {t('nav.profile')}
                  </Link>

                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2.5 rounded-xl
                               text-sm font-medium text-red-600
                               hover:bg-red-50 transition-colors"
                  >
                    🚪 {t('nav.logout')}
                  </button>
                </>
              ) : (
                <div className="flex flex-col gap-2 pt-1">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="btn-secondary text-center text-sm"
                  >
                    {t('nav.login')}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="btn-primary text-center text-sm"
                  >
                    {t('nav.register')}
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
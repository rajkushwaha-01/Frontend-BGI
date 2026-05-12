import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';
import { productsAPI } from '../api/axios';

const CATEGORIES = [
  { key: 'vegetables', emoji: '🥦', color: 'bg-green-50 text-green-700 border-green-100' },
  { key: 'fruits',     emoji: '🍎', color: 'bg-red-50 text-red-700 border-red-100' },
  { key: 'grains',     emoji: '🌾', color: 'bg-yellow-50 text-yellow-700 border-yellow-100' },
  { key: 'pulses',     emoji: '🫘', color: 'bg-orange-50 text-orange-700 border-orange-100' },
  { key: 'dairy',      emoji: '🥛', color: 'bg-blue-50 text-blue-700 border-blue-100' },
  { key: 'spices',     emoji: '🌶️', color: 'bg-rose-50 text-rose-700 border-rose-100' },
  { key: 'herbs',      emoji: '🌿', color: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
  { key: 'other',      emoji: '🧺', color: 'bg-purple-50 text-purple-700 border-purple-100' },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    emoji: '👨‍🌾',
    titleKey: 'home.step1Title',
    descKey: 'home.step1Desc',
    color: 'bg-primary-50 border-primary-100'
  },
  {
    step: '02',
    emoji: '🛒',
    titleKey: 'home.step2Title',
    descKey: 'home.step2Desc',
    color: 'bg-earth-50 border-earth-100'
  },
  {
    step: '03',
    emoji: '🚚',
    titleKey: 'home.step3Title',
    descKey: 'home.step3Desc',
    color: 'bg-blue-50 border-blue-100'
  }
];

const BENEFITS = [
  { emoji: '💰', key: 'home.benefit1', desc: 'No middlemen cutting profits' },
  { emoji: '🥬', key: 'home.benefit2', desc: 'Harvested and delivered fresh' },
  { emoji: '🤖', key: 'home.benefit3', desc: 'Smart ML-based pricing engine' },
  { emoji: '🗺️', key: 'home.benefit4', desc: 'Clustered batch deliveries' },
];

export default function Home() {
  const { t, language, consumerLocation, isAuthenticated, user } = useStore();
  const navigate = useNavigate();

  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [stats] = useState({ farmers: 120, products: 850, orders: 4200, cities: 18 });

  useEffect(() => {
    fetchFeatured();
  }, [consumerLocation]);

  const fetchFeatured = async () => {
    try {
      setLoadingProducts(true);
      const params = { limit: 6, sortBy: 'newest' };
      if (consumerLocation) {
        params.longitude = consumerLocation.longitude;
        params.latitude = consumerLocation.latitude;
      }
      const { data } = await productsAPI.getAll(params);
      setFeaturedProducts(data.products || []);
    } catch {
      setFeaturedProducts([]);
    } finally {
      setLoadingProducts(false);
    }
  };

  const handleCategoryClick = (cat) => {
    navigate(`/shop?category=${cat}`);
  };

  return (
    <div className="animate-fadein">

      {/* ── Hero Section ───────────────────────────────────── */}
      <section className="relative overflow-hidden bg-gradient-to-br
                          from-primary-700 via-primary-600 to-earth-600
                          text-white">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 text-9xl">🌾</div>
          <div className="absolute top-32 right-20 text-7xl">🍅</div>
          <div className="absolute bottom-10 left-1/3 text-8xl">🥦</div>
          <div className="absolute bottom-20 right-10 text-6xl">🌽</div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8
                        py-20 md:py-28">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-white/20
                            backdrop-blur-sm px-4 py-1.5 rounded-full
                            text-sm font-medium mb-6">
              <span>🌱</span>
              <span>{t('appTagline')}</span>
            </div>

            <h1 className="text-4xl md:text-6xl font-bold font-display
                           leading-tight mb-4">
              {t('home.heroTitle')}{' '}
              <span className="text-earth-200">
                {t('home.heroTitleHighlight')}
              </span>
            </h1>

            <p className="text-lg md:text-xl text-white/80 mb-8 leading-relaxed">
              {t('home.heroSubtitle')}
            </p>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/shop"
                className="bg-white text-primary-700 font-semibold
                           px-8 py-3 rounded-xl hover:bg-primary-50
                           transition-all duration-200 shadow-lg
                           hover:shadow-xl active:scale-95"
              >
                {t('home.shopNow')} →
              </Link>

              {(!isAuthenticated || user?.role === 'consumer') && (
                <Link
                  to="/register"
                  className="bg-white/20 backdrop-blur-sm text-white
                             font-semibold px-8 py-3 rounded-xl
                             border border-white/30 hover:bg-white/30
                             transition-all duration-200 active:scale-95"
                >
                  {t('home.becomeFarmer')}
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Wave bottom */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0 60L1440 60L1440 20C1200 60 720 0 0 40L0 60Z"
              fill="#faf7f2" />
          </svg>
        </div>
      </section>

      {/* ── Stats Bar ──────────────────────────────────────── */}
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { value: stats.farmers, label: t('home.stats.farmers'), emoji: '👨‍🌾' },
              { value: stats.products, label: t('home.stats.products'), emoji: '🥬' },
              { value: stats.orders, label: t('home.stats.orders'), emoji: '📦' },
              { value: stats.cities, label: t('home.stats.cities'), emoji: '🏙️' },
            ].map((stat, i) => (
              <div key={i} className="text-center">
                <div className="text-2xl mb-1">{stat.emoji}</div>
                <div className="text-3xl font-bold text-gray-800 font-display">
                  {stat.value.toLocaleString()}+
                </div>
                <div className="text-sm text-gray-500 mt-0.5">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Categories ─────────────────────────────────────── */}
      <section className="page-container">
        <h2 className="section-title mb-6">{t('home.categories')}</h2>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
          {CATEGORIES.map(cat => (
            <button
              key={cat.key}
              onClick={() => handleCategoryClick(cat.key)}
              className={`flex flex-col items-center gap-2 p-3 rounded-2xl
                         border-2 ${cat.color} hover:scale-105
                         transition-all duration-200 cursor-pointer`}
            >
              <span className="text-2xl">{cat.emoji}</span>
              <span className="text-xs font-medium text-center leading-tight capitalize">
                {t(`products.${cat.key}`)}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* ── Featured Products ──────────────────────────────── */}
      <section className="page-container pt-0">
        <div className="flex items-center justify-between mb-6">
          <h2 className="section-title">{t('home.featuredProducts')}</h2>
          <Link
            to="/shop"
            className="text-sm font-medium text-primary-600
                       hover:text-primary-700 hover:underline"
          >
            {t('home.viewAll')} →
          </Link>
        </div>

        {loadingProducts ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="card p-4 animate-pulse">
                <div className="bg-gray-200 rounded-xl h-44 mb-3" />
                <div className="bg-gray-200 h-4 rounded w-3/4 mb-2" />
                <div className="bg-gray-200 h-3 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : featuredProducts.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {featuredProducts.map(product => (
              <ProductCard key={product._id} product={product} t={t} language={language} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 card">
            <div className="text-5xl mb-3">🌱</div>
            <p className="text-gray-500 font-medium">{t('products.noProducts')}</p>
            <p className="text-gray-400 text-sm mt-1">{t('products.noProductsHint')}</p>
          </div>
        )}
      </section>

      {/* ── How It Works ───────────────────────────────────── */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="section-title text-center mb-10">
            {t('home.howItWorks')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {HOW_IT_WORKS.map((step, i) => (
              <div key={i}
                className={`relative p-6 rounded-2xl border-2 ${step.color}`}>
                <div className="text-5xl mb-4">{step.emoji}</div>
                <div className="absolute top-4 right-4 text-4xl font-bold
                                font-display text-gray-100">
                  {step.step}
                </div>
                <h3 className="font-bold text-gray-800 text-lg mb-2">
                  {t(step.titleKey)}
                </h3>
                <p className="text-gray-600 text-sm leading-relaxed">
                  {t(step.descKey)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Why KrishiSetu ─────────────────────────────────── */}
      <section className="page-container">
        <h2 className="section-title text-center mb-10">{t('home.whyUs')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {BENEFITS.map((benefit, i) => (
            <div key={i} className="card p-6 text-center hover:shadow-elevated
                                    transition-shadow duration-300">
              <div className="text-4xl mb-3">{benefit.emoji}</div>
              <h3 className="font-bold text-gray-800 mb-1">
                {t(benefit.key)}
              </h3>
              <p className="text-sm text-gray-500">{benefit.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA Banner ─────────────────────────────────────── */}
      {!isAuthenticated && (
        <section className="bg-gradient-to-r from-primary-600 to-earth-600
                            text-white py-16 px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl font-bold font-display mb-4">
              Are you a farmer? 👨‍🌾
            </h2>
            <p className="text-white/80 text-lg mb-8">
              Join KrishiSetu and sell your produce directly to consumers.
              Get AI-powered price suggestions and reach more buyers.
            </p>
            <Link
              to="/register"
              className="inline-block bg-white text-primary-700 font-bold
                         px-10 py-4 rounded-xl hover:bg-primary-50
                         transition-all duration-200 shadow-lg text-lg"
            >
              Join as Farmer 🌾
            </Link>
          </div>
        </section>
      )}

      {/* ── Footer ─────────────────────────────────────────── */}
      <footer className="bg-gray-900 text-gray-400 py-10 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center
                          justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🌾</span>
              <span className="text-white font-bold font-display text-lg">
                {t('appName')}
              </span>
            </div>
            <p className="text-sm text-center">
              {t('appTagline')} · Empowering farmers, feeding communities
            </p>
            <p className="text-xs">
              © {new Date().getFullYear()} KrishiSetu. Made with ❤️ for Indian farmers.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

// ── Mini Product Card for Home ──────────────────────────────
function ProductCard({ product, t, language }) {
  const navigate = useNavigate();
  const { addToCart, isInCart } = useStore();
  const inCart = isInCart(product._id);

  const name = language === 'hi' && product.nameHindi
    ? product.nameHindi
    : product.name;

  return (
    <div
      className="card overflow-hidden cursor-pointer group"
      onClick={() => navigate(`/products/${product._id}`)}
    >
      {/* Image */}
      <div className="relative h-44 bg-gray-100 overflow-hidden">
        {product.images?.[0] ? (
          <img
            src={product.images[0]}
            alt={name}
            className="w-full h-full object-cover group-hover:scale-105
                       transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center
                          text-5xl bg-primary-50">
            🌿
          </div>
        )}

        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {product.isOrganic && (
            <span className="badge badge-green text-xs">🌱 Organic</span>
          )}
          {product.quantityAvailable < 10 && product.quantityAvailable > 0 && (
            <span className="badge badge-yellow text-xs">
              {t('products.lowStock', { qty: product.quantityAvailable })}
            </span>
          )}
        </div>

        {/* Distance badge */}
        {product.distanceFromConsumer !== undefined && (
          <div className="absolute top-2 right-2">
            <span className="badge bg-white/90 text-gray-700 text-xs shadow-sm">
              📍 {product.distanceFromConsumer} km
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-800 truncate">{name}</h3>

        <p className="text-xs text-gray-500 mt-0.5 truncate">
          {product.farmerDetails?.farmName || product.farmerDetails?.name || ''}
        </p>

        <div className="flex items-center justify-between mt-3">
          <div>
            <span className="text-lg font-bold text-primary-700">
              ₹{product.pricePerUnit}
            </span>
            <span className="text-xs text-gray-400 ml-1">
              /{product.unit}
            </span>
          </div>

          {/* Rating */}
          {product.rating?.count > 0 && (
            <div className="flex items-center gap-1">
              <span className="text-yellow-400 text-xs">★</span>
              <span className="text-xs text-gray-600">
                {product.rating.average}
              </span>
            </div>
          )}
        </div>

        {/* Add to cart */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            addToCart(product, 1);
          }}
          className={`mt-3 w-full py-2 rounded-xl text-sm font-medium
            transition-all duration-150 active:scale-95
            ${inCart
              ? 'bg-primary-100 text-primary-700 border border-primary-200'
              : 'bg-primary-600 text-white hover:bg-primary-700'
            }`}
        >
          {inCart ? '✓ ' + 'In Cart' : t('products.addToCart')}
        </button>
      </div>
    </div>
  );
}
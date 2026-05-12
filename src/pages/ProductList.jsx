import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import useStore from '../store/useStore';
import { productsAPI } from '../api/axios';

const CATEGORIES = [
  { key: 'all',        label: 'All',        emoji: '🌿' },
  { key: 'vegetables', label: 'Vegetables',  emoji: '🥦' },
  { key: 'fruits',     label: 'Fruits',      emoji: '🍎' },
  { key: 'grains',     label: 'Grains',      emoji: '🌾' },
  { key: 'pulses',     label: 'Pulses',      emoji: '🫘' },
  { key: 'dairy',      label: 'Dairy',       emoji: '🥛' },
  { key: 'spices',     label: 'Spices',      emoji: '🌶️' },
  { key: 'herbs',      label: 'Herbs',       emoji: '🌿' },
  { key: 'other',      label: 'Other',       emoji: '🧺' },
];

const SORT_OPTIONS = [
  { value: 'newest',     label: 'Newest First' },
  { value: 'price_asc',  label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating',     label: 'Top Rated' },
  { value: 'distance',   label: 'Nearest First' },
];

export default function ProductList() {
  const { t, language, addToCart, isInCart, consumerLocation,
          setConsumerLocation } = useStore();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Filters state
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || 'all',
    sortBy: 'newest',
    minPrice: '',
    maxPrice: '',
    isOrganic: false,
  });

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(0);

  // Fetch products
  const fetchProducts = useCallback(async (reset = false) => {
    try {
      if (reset) {
        setLoading(true);
        setPage(1);
      } else {
        setLoadingMore(true);
      }

      const currentPage = reset ? 1 : page;
      const params = {
        page: currentPage,
        limit: 12,
        sortBy: filters.sortBy,
      };

      if (filters.search) params.search = filters.search;
      if (filters.category !== 'all') params.category = filters.category;
      if (filters.minPrice) params.minPrice = filters.minPrice;
      if (filters.maxPrice) params.maxPrice = filters.maxPrice;
      if (filters.isOrganic) params.isOrganic = true;

      // Add consumer location for radius filtering
      if (consumerLocation) {
        params.longitude = consumerLocation.longitude;
        params.latitude = consumerLocation.latitude;
      }

      const { data } = await productsAPI.getAll(params);
      const newProducts = data.products || [];

      if (reset) {
        setProducts(newProducts);
      } else {
        setProducts(prev => [...prev, ...newProducts]);
      }

      setHasMore(newProducts.length === 12);
      if (reset) setTotalCount(newProducts.length);

    } catch (err) {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [filters, page, consumerLocation]);

  useEffect(() => {
    fetchProducts(true);
  }, [filters, consumerLocation]);

  // Get location
  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation not supported');
      return;
    }
    setLocationLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setConsumerLocation({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude
        });
        toast.success('📍 Location set! Showing products near you.');
        setLocationLoading(false);
      },
      () => {
        toast.error('Could not get location');
        setLocationLoading(false);
      }
    );
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchProducts(true);
  };

  const handleLoadMore = () => {
    setPage(prev => prev + 1);
    fetchProducts(false);
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      category: 'all',
      sortBy: 'newest',
      minPrice: '',
      maxPrice: '',
      isOrganic: false
    });
  };

  const activeFilterCount = [
    filters.category !== 'all',
    filters.minPrice,
    filters.maxPrice,
    filters.isOrganic
  ].filter(Boolean).length;

  return (
    <div className="page-container animate-fadein">

      {/* ── Page Header ──────────────────────────────────── */}
      <div className="mb-6">
        <h1 className="section-title">{t('products.title')}</h1>
        {consumerLocation && (
          <p className="text-sm text-primary-600 mt-1">
            📍 Showing products available in your area
          </p>
        )}
      </div>

      {/* ── Search + Controls Bar ─────────────────────────── */}
      <div className="card p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-3">

          {/* Search */}
          <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2
                               text-gray-400">🔍</span>
              <input
                type="text"
                value={filters.search}
                onChange={e => handleFilterChange('search', e.target.value)}
                className="input-field pl-9"
                placeholder={t('products.search')}
              />
              {filters.search && (
                <button
                  type="button"
                  onClick={() => handleFilterChange('search', '')}
                  className="absolute right-3 top-1/2 -translate-y-1/2
                             text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              )}
            </div>
            <button type="submit" className="btn-primary px-5">
              {t('search')}
            </button>
          </form>

          {/* Sort */}
          <select
            value={filters.sortBy}
            onChange={e => handleFilterChange('sortBy', e.target.value)}
            className="input-field sm:w-48"
          >
            {SORT_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {/* Filter toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`btn-secondary flex items-center gap-2 relative
              ${showFilters ? 'border-primary-400 text-primary-600' : ''}`}
          >
            ⚙️ {t('filter')}
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-primary-600
                               text-white text-xs rounded-full w-4 h-4
                               flex items-center justify-center font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Location */}
          <button
            onClick={handleGetLocation}
            disabled={locationLoading}
            className={`btn-secondary flex items-center gap-2
              ${consumerLocation ? 'border-primary-400 text-primary-600' : ''}`}
          >
            {locationLoading ? (
              <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10"
                  stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor"
                  d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
            ) : '📍'}
            {consumerLocation ? 'Located' : 'My Area'}
          </button>
        </div>

        {/* Expanded Filters */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-100 animate-fadein">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

              {/* Price range */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">
                  {t('products.priceRange')}
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder={t('products.minPrice')}
                    value={filters.minPrice}
                    onChange={e => handleFilterChange('minPrice', e.target.value)}
                    className="input-field text-sm"
                    min="0"
                  />
                  <input
                    type="number"
                    placeholder={t('products.maxPrice')}
                    value={filters.maxPrice}
                    onChange={e => handleFilterChange('maxPrice', e.target.value)}
                    className="input-field text-sm"
                    min="0"
                  />
                </div>
              </div>

              {/* Organic */}
              <div className="flex items-end">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <div
                    onClick={() => handleFilterChange('isOrganic', !filters.isOrganic)}
                    className={`w-10 h-6 rounded-full transition-colors duration-200
                      flex items-center px-0.5
                      ${filters.isOrganic ? 'bg-primary-500' : 'bg-gray-200'}`}
                  >
                    <div className={`w-5 h-5 bg-white rounded-full shadow
                      transition-transform duration-200
                      ${filters.isOrganic ? 'translate-x-4' : 'translate-x-0'}`}
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-700">
                    🌱 {t('products.organic')}
                  </span>
                </label>
              </div>

              {/* Clear filters */}
              {activeFilterCount > 0 && (
                <div className="flex items-end">
                  <button
                    onClick={clearFilters}
                    className="text-sm text-red-500 hover:text-red-600
                               font-medium flex items-center gap-1"
                  >
                    ✕ {t('clear')} filters
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Category Pills ────────────────────────────────── */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-6 scrollbar-hide">
        {CATEGORIES.map(cat => (
          <button
            key={cat.key}
            onClick={() => handleFilterChange('category', cat.key)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full
              text-sm font-medium whitespace-nowrap transition-all duration-150
              flex-shrink-0
              ${filters.category === cat.key
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-white text-gray-600 border border-gray-200 hover:border-primary-300'
              }`}
          >
            <span>{cat.emoji}</span>
            <span>{language === 'hi' ? t(`products.${cat.key}`) : cat.label}</span>
          </button>
        ))}
      </div>

      {/* ── Location prompt (if no location) ──────────────── */}
      {!consumerLocation && (
        <div className="card p-5 mb-6 border-2 border-dashed border-primary-200
                        bg-primary-50/50 flex flex-col sm:flex-row items-center
                        justify-between gap-4">
          <div>
            <p className="font-semibold text-gray-800">
              📍 {t('products.enableLocation')}
            </p>
            <p className="text-sm text-gray-500 mt-0.5">
              We'll show only products available for delivery to your area
            </p>
          </div>
          <button
            onClick={handleGetLocation}
            disabled={locationLoading}
            className="btn-primary flex-shrink-0"
          >
            {locationLoading ? 'Getting location...' : t('products.shareLocation')}
          </button>
        </div>
      )}

      {/* ── Products Grid ─────────────────────────────────── */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="card p-4 animate-pulse">
              <div className="bg-gray-200 rounded-xl h-44 mb-3" />
              <div className="bg-gray-200 h-4 rounded w-3/4 mb-2" />
              <div className="bg-gray-200 h-3 rounded w-1/2 mb-3" />
              <div className="bg-gray-200 h-8 rounded-xl" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 card">
          <div className="text-6xl mb-4">🌾</div>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">
            {t('products.noProducts')}
          </h3>
          <p className="text-gray-400 text-sm mb-6">
            {t('products.noProductsHint')}
          </p>
          <button onClick={clearFilters} className="btn-secondary">
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map(product => (
              <ProductCard
                key={product._id}
                product={product}
                t={t}
                language={language}
                navigate={navigate}
                addToCart={addToCart}
                inCart={isInCart(product._id)}
              />
            ))}
          </div>

          {/* Load more */}
          {hasMore && (
            <div className="text-center mt-8">
              <button
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="btn-secondary px-10"
              >
                {loadingMore ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" fill="none"
                      viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10"
                        stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor"
                        d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Loading...
                  </span>
                ) : 'Load More Products'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ── Product Card ─────────────────────────────────────────────
function ProductCard({ product, t, language, navigate, addToCart, inCart }) {
  const name = language === 'hi' && product.nameHindi
    ? product.nameHindi
    : product.name;

  const farmerName = product.farmerDetails?.farmName
    || product.farmerDetails?.name
    || '';

  const stockStatus =
    product.quantityAvailable === 0 ? 'out'
    : product.quantityAvailable < 10 ? 'low'
    : 'ok';

  return (
    <div
      className="card overflow-hidden cursor-pointer group animate-fadein"
      onClick={() => navigate(`/products/${product._id}`)}
    >
      {/* Image */}
      <div className="relative h-44 bg-gray-50 overflow-hidden">
        {product.images?.[0] ? (
          <img
            src={product.images[0]}
            alt={name}
            className="w-full h-full object-cover group-hover:scale-105
                       transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center
                          text-5xl bg-gradient-to-br from-primary-50 to-earth-50">
            🌿
          </div>
        )}

        {/* Top badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {product.isOrganic && (
            <span className="badge badge-green text-[10px] px-2 py-0.5">
              🌱 Organic
            </span>
          )}
          {stockStatus === 'low' && (
            <span className="badge badge-yellow text-[10px] px-2 py-0.5">
              ⚠️ Only {product.quantityAvailable} left
            </span>
          )}
          {stockStatus === 'out' && (
            <span className="badge badge-red text-[10px] px-2 py-0.5">
              Out of Stock
            </span>
          )}
        </div>

        {/* Distance */}
        {product.distanceFromConsumer !== undefined && (
          <div className="absolute top-2 right-2">
            <span className="badge bg-white/90 text-gray-600
                             text-[10px] px-2 py-0.5 shadow-sm">
              📍 {product.distanceFromConsumer} km
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-3.5">
        <h3 className="font-semibold text-gray-800 truncate text-sm leading-5">
          {name}
        </h3>

        {farmerName && (
          <p className="text-xs text-gray-400 mt-0.5 truncate">
            👨‍🌾 {farmerName}
          </p>
        )}

        {/* Price + Rating */}
        <div className="flex items-center justify-between mt-2.5">
          <div>
            <span className="text-base font-bold text-primary-700">
              ₹{product.pricePerUnit}
            </span>
            <span className="text-[11px] text-gray-400 ml-0.5">
              /{product.unit}
            </span>
          </div>

          {product.rating?.count > 0 && (
            <div className="flex items-center gap-0.5">
              <span className="text-yellow-400 text-xs">★</span>
              <span className="text-xs text-gray-500 font-medium">
                {product.rating.average}
              </span>
            </div>
          )}
        </div>

        {/* Add to Cart */}
        <button
          disabled={stockStatus === 'out'}
          onClick={(e) => {
            e.stopPropagation();
            if (stockStatus !== 'out') {
              addToCart(product, 1);
              toast.success(`${name} added to cart!`, { duration: 1500 });
            }
          }}
          className={`mt-3 w-full py-2 rounded-xl text-xs font-semibold
            transition-all duration-150 active:scale-95
            ${stockStatus === 'out'
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
              : inCart
              ? 'bg-primary-100 text-primary-700 border border-primary-200'
              : 'bg-primary-600 text-white hover:bg-primary-700'
            }`}
        >
          {stockStatus === 'out'
            ? t('products.outOfStock')
            : inCart
            ? '✓ In Cart'
            : t('products.addToCart')
          }
        </button>
      </div>
    </div>
  );
}
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine, Legend
} from 'recharts';
import useStore from '../store/useStore';
import { aiAPI } from '../api/axios';

const CROPS = [
  'tomato', 'onion', 'potato', 'wheat', 'rice', 'mango',
  'spinach', 'carrot', 'garlic', 'ginger', 'cabbage', 'cauliflower',
  'brinjal', 'bitter gourd', 'okra', 'peas', 'corn', 'pumpkin'
];

export default function AIInsights() {
  const { t, language } = useStore();

  const [activeTab, setActiveTab]           = useState('predictor');
  const [cropInput, setCropInput]           = useState('');
  const [selectedUnit, setSelectedUnit]     = useState('kg');
  const [prediction, setPrediction]         = useState(null);
  const [predicting, setPredicting]         = useState(false);
  const [priceHistory, setPriceHistory]     = useState([]);
  const [trendLine, setTrendLine]           = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [marketTrends, setMarketTrends]     = useState([]);
  const [categoryDemand, setCategoryDemand] = useState([]);
  const [loadingTrends, setLoadingTrends]   = useState(false);
  const [priceSummary, setPriceSummary]     = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const filteredCrops = CROPS.filter(c =>
    c.toLowerCase().includes(cropInput.toLowerCase())
  );

  useEffect(() => {
    if (activeTab === 'trends') fetchMarketTrends();
    if (activeTab === 'summary') fetchPriceSummary();
  }, [activeTab]);

  const handlePredict = async () => {
    if (!cropInput.trim()) {
      toast.error('Please enter a crop name');
      return;
    }
    setPredicting(true);
    setPrediction(null);
    try {
      const { data } = await aiAPI.predictPrice(cropInput.trim(), selectedUnit);
      if (data.success) {
        setPrediction(data);
        fetchPriceHistory(cropInput.trim());
        toast.success('Price analysis complete!');
      } else {
        toast.error(data.message || 'Not enough data yet');
      }
    } catch (err) {
      toast.error('Prediction failed. Please try again.');
    } finally {
      setPredicting(false);
      setShowSuggestions(false);
    }
  };

  const fetchPriceHistory = async (crop) => {
    setLoadingHistory(true);
    try {
      const { data } = await aiAPI.getPriceHistory(crop, 'mine');
      setPriceHistory(data.history || []);
      setTrendLine(data.trendLine || []);
    } catch {
      setPriceHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const fetchMarketTrends = async () => {
    setLoadingTrends(true);
    try {
      const { data } = await aiAPI.getMarketTrends();
      setMarketTrends(data.trends || []);
      setCategoryDemand(data.categoryDemand || []);
    } catch {
      toast.error('Failed to load market trends');
    } finally {
      setLoadingTrends(false);
    }
  };

  const fetchPriceSummary = async () => {
    setLoadingTrends(true);
    try {
      const { data } = await aiAPI.getPriceSummary();
      setPriceSummary(data.summary || []);
    } catch {
      toast.error('Failed to load price summary');
    } finally {
      setLoadingTrends(false);
    }
  };

  const getTrendColor = (trend) => {
    if (trend === 'rising')  return 'text-green-600';
    if (trend === 'falling') return 'text-red-600';
    return 'text-gray-600';
  };

  const getTrendIcon = (trend) => {
    if (trend === 'rising')  return '📈';
    if (trend === 'falling') return '📉';
    return '📊';
  };

  const getConfidenceColor = (score) => {
    if (score >= 70) return 'bg-green-500';
    if (score >= 40) return 'bg-yellow-500';
    return 'bg-red-400';
  };

  const getConfidenceLabel = (score) => {
    if (score >= 70) return language === 'hi' ? 'उच्च' : 'High';
    if (score >= 40) return language === 'hi' ? 'मध्यम' : 'Medium';
    return language === 'hi' ? 'कम' : 'Low';
  };

  // Custom chart tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload?.length) {
      return (
        <div className="bg-white border border-gray-100 rounded-xl p-3
                        shadow-elevated text-xs">
          <p className="text-gray-500 mb-1">{label}</p>
          {payload.map((p, i) => (
            <p key={i} style={{ color: p.color }} className="font-semibold">
              {p.name}: ₹{p.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="page-container animate-fadein">

      {/* ── Header ───────────────────────────────────────── */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-purple-100 rounded-xl
                          flex items-center justify-center text-xl">
            🤖
          </div>
          <div>
            <h1 className="section-title">{t('ai.title')}</h1>
            <p className="text-gray-500 text-sm mt-0.5">{t('ai.subtitle')}</p>
          </div>
        </div>
      </div>

      {/* ── Tabs ──────────────────────────────────────────── */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-6 w-fit">
        {[
          { key: 'predictor', label: '🎯 Price Predictor' },
          { key: 'trends',    label: '📊 Market Trends' },
          { key: 'summary',   label: '📋 My Crops' }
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

      {/* ════════════════════════════════════════════════════
          TAB: PRICE PREDICTOR
      ════════════════════════════════════════════════════ */}
      {activeTab === 'predictor' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

          {/* ── Left: Input Panel ───────────────────────── */}
          <div className="lg:col-span-2 space-y-4">
            <div className="card p-6">
              <h3 className="font-bold text-gray-800 mb-4">
                {t('ai.getPrediction')}
              </h3>

              {/* Crop Name Input */}
              <div className="relative mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {t('ai.cropName')}
                </label>
                <input
                  type="text"
                  value={cropInput}
                  onChange={e => {
                    setCropInput(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() =>
                    setTimeout(() => setShowSuggestions(false), 200)
                  }
                  className="input-field"
                  placeholder={t('ai.enterCropName')}
                />

                {/* Autocomplete dropdown */}
                {showSuggestions && cropInput &&
                  filteredCrops.length > 0 && (
                  <div className="absolute z-10 w-full bg-white border
                                  border-gray-100 rounded-xl shadow-elevated
                                  mt-1 max-h-40 overflow-y-auto">
                    {filteredCrops.slice(0, 8).map(crop => (
                      <button
                        key={crop}
                        onClick={() => {
                          setCropInput(crop);
                          setShowSuggestions(false);
                        }}
                        className="w-full text-left px-4 py-2.5 text-sm
                                   text-gray-700 hover:bg-primary-50
                                   hover:text-primary-700 capitalize
                                   first:rounded-t-xl last:rounded-b-xl"
                      >
                        🌿 {crop}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Unit selector */}
              <div className="mb-5">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Unit
                </label>
                <div className="flex flex-wrap gap-2">
                  {['kg', 'gram', 'dozen', 'piece', 'litre', 'quintal'].map(u => (
                    <button
                      key={u}
                      onClick={() => setSelectedUnit(u)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium
                        transition-colors
                        ${selectedUnit === u
                          ? 'bg-primary-600 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>

              {/* Predict button */}
              <button
                onClick={handlePredict}
                disabled={predicting || !cropInput.trim()}
                className="btn-primary w-full flex items-center
                           justify-center gap-2"
              >
                {predicting ? (
                  <>
                    <svg className="animate-spin h-4 w-4" fill="none"
                      viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10"
                        stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor"
                        d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Analyzing...
                  </>
                ) : (
                  <>🤖 {t('ai.getPrediction')}</>
                )}
              </button>
            </div>

            {/* Quick crop buttons */}
            <div className="card p-4">
              <p className="text-xs font-semibold text-gray-500 uppercase
                            tracking-wider mb-3">
                Common Crops
              </p>
              <div className="flex flex-wrap gap-2">
                {CROPS.slice(0, 10).map(crop => (
                  <button
                    key={crop}
                    onClick={() => setCropInput(crop)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium
                      capitalize transition-colors
                      ${cropInput === crop
                        ? 'bg-primary-100 text-primary-700 border border-primary-300'
                        : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-100'
                      }`}
                  >
                    {crop}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ── Right: Results ──────────────────────────── */}
          <div className="lg:col-span-3 space-y-4">

            {/* Prediction result card */}
            {prediction ? (
              <>
                {/* Main price card */}
                <div className="card p-6 bg-gradient-to-br
                                from-primary-50 to-white
                                border-primary-100 border-2">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="text-sm text-gray-500 mb-1 capitalize">
                        Suggested price for{' '}
                        <strong>{prediction.cropName}</strong>
                      </p>
                      <div className="flex items-end gap-2">
                        <span className="text-5xl font-bold font-display
                                         text-primary-700">
                          ₹{prediction.suggestedPrice}
                        </span>
                        <span className="text-gray-500 mb-1">
                          /{prediction.unit}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mt-1">
                        Range: ₹{prediction.priceRange.low} –{' '}
                        ₹{prediction.priceRange.high}
                      </p>
                    </div>

                    {/* Confidence meter */}
                    <div className="text-center">
                      <div className="relative w-16 h-16">
                        <svg className="w-16 h-16 -rotate-90"
                          viewBox="0 0 36 36">
                          <circle cx="18" cy="18" r="15.9"
                            fill="none" stroke="#e5e7eb"
                            strokeWidth="3" />
                          <circle cx="18" cy="18" r="15.9"
                            fill="none"
                            stroke={prediction.confidence >= 70
                              ? '#16a34a'
                              : prediction.confidence >= 40
                              ? '#ca8a04' : '#dc2626'}
                            strokeWidth="3"
                            strokeDasharray={`${prediction.confidence} 100`}
                            strokeLinecap="round" />
                        </svg>
                        <span className="absolute inset-0 flex items-center
                                         justify-center text-sm font-bold
                                         text-gray-700">
                          {prediction.confidence}%
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {getConfidenceLabel(prediction.confidence)}
                      </p>
                    </div>
                  </div>

                  {/* Key metrics row */}
                  <div className="grid grid-cols-3 gap-3 mt-4">
                    <div className="text-center p-3 bg-white rounded-xl
                                    border border-gray-100">
                      <p className="text-xs text-gray-500 mb-1">
                        {t('ai.trend')}
                      </p>
                      <p className={`text-sm font-bold
                        ${getTrendColor(prediction.trend)}`}>
                        {getTrendIcon(prediction.trend)}{' '}
                        <span className="capitalize">{prediction.trend}</span>
                      </p>
                    </div>
                    <div className="text-center p-3 bg-white rounded-xl
                                    border border-gray-100">
                      <p className="text-xs text-gray-500 mb-1">
                        Seasonal
                      </p>
                      <p className="text-sm font-bold text-earth-700">
                        ×{prediction.seasonalMultiplier?.toFixed(2)}
                      </p>
                    </div>
                    <div className="text-center p-3 bg-white rounded-xl
                                    border border-gray-100">
                      <p className="text-xs text-gray-500 mb-1">
                        Data Points
                      </p>
                      <p className="text-sm font-bold text-blue-700">
                        {prediction.dataPoints}
                      </p>
                    </div>
                  </div>

                  {/* Personalized badge */}
                  {prediction.isPersonalized && (
                    <div className="mt-3 flex items-center gap-2
                                    text-xs text-primary-600">
                      <span>✅</span>
                      <span>{t('ai.personalized')}</span>
                    </div>
                  )}

                  {/* Accept suggestion button */}
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        prediction.suggestedPrice.toString()
                      );
                      toast.success(
                        `₹${prediction.suggestedPrice} copied! Paste it when listing your product.`
                      );
                    }}
                    className="btn-primary w-full mt-4"
                  >
                    📋 {t('ai.acceptSuggestion')} — ₹{prediction.suggestedPrice}
                  </button>
                </div>

                {/* Insights */}
                {prediction.insights?.length > 0 && (
                  <div className="card p-5">
                    <h4 className="font-bold text-gray-800 mb-3">
                      💡 {t('ai.insights')}
                    </h4>
                    <div className="space-y-3">
                      {prediction.insights.map((insight, i) => (
                        <div key={i}
                          className={`flex items-start gap-3 p-3 rounded-xl
                            ${insight.type === 'trend'
                              ? 'bg-blue-50'
                              : insight.type === 'seasonal'
                              ? 'bg-yellow-50'
                              : insight.type === 'demand'
                              ? 'bg-purple-50'
                              : insight.type === 'confidence'
                              ? 'bg-green-50'
                              : 'bg-gray-50'
                            }`}>
                          <span className="text-xl flex-shrink-0">
                            {insight.icon}
                          </span>
                          <p className="text-sm text-gray-700 leading-relaxed">
                            {language === 'hi' ? insight.hi : insight.en}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Price history chart */}
                {!loadingHistory && priceHistory.length > 1 && (
                  <div className="card p-5">
                    <h4 className="font-bold text-gray-800 mb-4">
                      📈 Your Price History
                    </h4>
                    <ResponsiveContainer width="100%" height={200}>
                      <LineChart data={priceHistory}>
                        <CartesianGrid strokeDasharray="3 3"
                          stroke="#f0f0f0" />
                        <XAxis
                          dataKey="date"
                          tickFormatter={d =>
                            new Date(d).toLocaleDateString('en-IN', {
                              month: 'short', day: 'numeric'
                            })
                          }
                          tick={{ fontSize: 10 }}
                        />
                        <YAxis
                          tick={{ fontSize: 10 }}
                          tickFormatter={v => `₹${v}`}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <ReferenceLine
                          y={prediction.suggestedPrice}
                          stroke="#16a34a"
                          strokeDasharray="5 5"
                          label={{
                            value: 'Suggested',
                            fontSize: 10,
                            fill: '#16a34a'
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="price"
                          stroke="#16a34a"
                          strokeWidth={2}
                          dot={{ r: 3, fill: '#16a34a' }}
                          name="Your Price"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                    <p className="text-xs text-gray-400 text-center mt-2">
                      Green dashed line = AI suggested price
                    </p>
                  </div>
                )}
              </>
            ) : (
              /* Empty state */
              <div className="card p-10 text-center">
                <div className="text-6xl mb-4">🤖</div>
                <h3 className="text-lg font-semibold text-gray-700 mb-2">
                  Enter a crop name to get started
                </h3>
                <p className="text-gray-400 text-sm">
                  The AI will analyze historical prices, seasonal patterns,
                  and demand trends to suggest the optimal price for
                  your produce.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════
          TAB: MARKET TRENDS
      ════════════════════════════════════════════════════ */}
      {activeTab === 'trends' && (
        <div className="space-y-6">
          {loadingTrends ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="card p-4 animate-pulse h-20">
                  <div className="h-4 bg-gray-200 rounded w-1/2 mb-2" />
                  <div className="h-3 bg-gray-200 rounded w-1/3" />
                </div>
              ))}
            </div>
          ) : (
            <>
              <div>
                <h3 className="font-bold text-gray-800 mb-4">
                  🌾 Crop Price Trends This Month
                </h3>
                {marketTrends.length === 0 ? (
                  <div className="card p-10 text-center text-gray-400">
                    No market data available yet
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2
                                  lg:grid-cols-3 gap-4">
                    {marketTrends.map((crop, i) => (
                      <div key={i} className="card p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-semibold text-gray-800 capitalize">
                            {crop.cropName}
                          </h4>
                          <span className={`text-lg font-bold
                            ${getTrendColor(crop.trend)}`}>
                            {getTrendIcon(crop.trend)}
                          </span>
                        </div>
                        <div className="flex items-end justify-between">
                          <div>
                            <p className="text-2xl font-bold text-primary-700">
                              ₹{crop.avgPrice}
                            </p>
                            <p className="text-xs text-gray-400">
                              avg. this month
                            </p>
                          </div>
                          <div className="text-right">
                            <p className={`text-sm font-bold
                              ${crop.percentChange > 0
                                ? 'text-green-600'
                                : crop.percentChange < 0
                                ? 'text-red-600'
                                : 'text-gray-500'
                              }`}>
                              {crop.percentChange > 0 ? '+' : ''}
                              {crop.percentChange}%
                            </p>
                            <p className="text-xs text-gray-400">
                              vs last month
                            </p>
                          </div>
                        </div>
                        <div className="mt-2 pt-2 border-t border-gray-50
                                        flex justify-between text-xs text-gray-400">
                          <span>Last: ₹{crop.lastMonthAvg}</span>
                          <span>{crop.totalSold} units sold</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Category demand */}
              {categoryDemand.length > 0 && (
                <div>
                  <h3 className="font-bold text-gray-800 mb-4">
                    📦 Demand by Category This Month
                  </h3>
                  <div className="card p-5">
                    <div className="space-y-3">
                      {categoryDemand.map((cat, i) => {
                        const maxOrders = Math.max(
                          ...categoryDemand.map(c => c.totalOrders)
                        );
                        const pct = Math.round(
                          (cat.totalOrders / maxOrders) * 100
                        );
                        return (
                          <div key={i}>
                            <div className="flex justify-between text-sm mb-1">
                              <span className="font-medium text-gray-700 capitalize">
                                {cat._id}
                              </span>
                              <span className="text-gray-500">
                                {cat.totalOrders} orders ·{' '}
                                ₹{cat.totalRevenue?.toFixed(0)}
                              </span>
                            </div>
                            <div className="w-full bg-gray-100 rounded-full h-2">
                              <div
                                className="bg-primary-500 h-2 rounded-full
                                           transition-all duration-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ════════════════════════════════════════════════════
          TAB: MY CROPS SUMMARY
      ════════════════════════════════════════════════════ */}
      {activeTab === 'summary' && (
        <div>
          {loadingTrends ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="card p-4 animate-pulse h-20" />
              ))}
            </div>
          ) : priceSummary.length === 0 ? (
            <div className="card p-10 text-center">
              <div className="text-5xl mb-3">📊</div>
              <p className="text-gray-500 font-medium">
                No price history yet
              </p>
              <p className="text-gray-400 text-sm mt-1">
                Start listing products and the AI will track your pricing
                patterns automatically.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {priceSummary.map((crop, i) => (
                <div key={i} className="card p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-bold text-gray-800 capitalize text-lg">
                      {crop.crop}
                    </h4>
                    <button
                      onClick={() => {
                        setCropInput(crop.crop);
                        setActiveTab('predictor');
                      }}
                      className="text-xs text-primary-600 font-medium
                                 hover:underline"
                    >
                      Get prediction →
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      {
                        label: 'Avg Price',
                        value: `₹${crop.avgPrice}`,
                        color: 'text-primary-700'
                      },
                      {
                        label: 'Last Price',
                        value: `₹${crop.lastPrice}`,
                        color: 'text-gray-800'
                      },
                      {
                        label: 'Total Revenue',
                        value: `₹${crop.totalRevenue?.toLocaleString('en-IN')}`,
                        color: 'text-earth-700'
                      },
                      {
                        label: 'Units Sold',
                        value: crop.totalSold,
                        color: 'text-blue-700'
                      }
                    ].map((item, j) => (
                      <div key={j}
                        className="bg-gray-50 rounded-xl p-3 text-center">
                        <p className={`text-base font-bold ${item.color}`}>
                          {item.value}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {item.label}
                        </p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-400 mt-3 text-center">
                    Based on {crop.dataPoints} price records
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
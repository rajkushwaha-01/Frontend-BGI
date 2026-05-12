import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import useStore from '../store/useStore';
import { productsAPI, aiAPI } from '../api/axios';

const CATEGORIES = [
  'vegetables', 'fruits', 'grains',
  'pulses', 'dairy', 'spices', 'herbs', 'other'
];
const UNITS = ['kg', 'gram', 'dozen', 'piece', 'litre', 'quintal'];

export default function AddProduct() {
  const { t, language } = useStore();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name:                 '',
    nameHindi:            '',
    category:             'vegetables',
    description:          '',
    descriptionHindi:     '',
    pricePerUnit:         '',
    unit:                 'kg',
    quantityAvailable:    '',
    minimumOrderQuantity: '1',
    isOrganic:            false,
    harvestDate:          '',
    tags:                 ''
  });

  const [images,       setImages]       = useState([]);
  const [previews,     setPreviews]     = useState([]);
  const [submitting,   setSubmitting]   = useState(false);
  const [aiLoading,    setAiLoading]    = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState(null);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files).slice(0, 4);
    setImages(files);
    const urls = files.map(f => URL.createObjectURL(f));
    setPreviews(urls);
  };

  const removeImage = (index) => {
    const newImages   = images.filter((_, i) => i !== index);
    const newPreviews = previews.filter((_, i) => i !== index);
    setImages(newImages);
    setPreviews(newPreviews);
  };

  const handleGetAISuggestion = async () => {
    if (!form.name.trim()) {
      toast.error('Enter product name first to get AI suggestion');
      return;
    }
    setAiLoading(true);
    try {
      const { data } = await aiAPI.predictPrice(form.name, form.unit);
      if (data.success) {
        setAiSuggestion(data);
        toast.success('AI price suggestion ready!');
      } else {
        toast(data.message || 'Not enough data yet', { icon: 'ℹ️' });
      }
    } catch {
      toast.error('AI suggestion failed');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAcceptAI = () => {
    if (aiSuggestion?.suggestedPrice) {
      setForm(prev => ({
        ...prev,
        pricePerUnit: aiSuggestion.suggestedPrice.toString()
      }));
      toast.success(`Price set to ₹${aiSuggestion.suggestedPrice}`);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name || !form.pricePerUnit || !form.quantityAvailable) {
      toast.error('Please fill all required fields');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();

      // Append all text fields
      Object.entries(form).forEach(([key, val]) => {
        formData.append(key, val);
      });

      // Append images
      images.forEach(img => formData.append('images', img));

      await productsAPI.create(formData);
      toast.success(t('farmer.productListed'));
      navigate('/farmer/dashboard');
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Failed to list product'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container animate-fadein">
      <div className="max-w-3xl mx-auto">

        {/* ── Header ─────────────────────────────────────── */}
        <div className="flex items-center gap-3 mb-6">
          <Link
            to="/farmer/dashboard"
            className="p-2 rounded-xl hover:bg-gray-100 text-gray-500"
          >
            ←
          </Link>
          <h1 className="section-title">{t('farmer.addProduct')}</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* ── Basic Info ───────────────────────────────── */}
          <div className="card p-6">
            <h3 className="font-bold text-gray-800 mb-4">
              📝 Basic Information
            </h3>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium
                                    text-gray-700 mb-1.5">
                    {t('farmer.productName')} *
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    className="input-field"
                    placeholder="e.g. Fresh Tomatoes"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium
                                    text-gray-700 mb-1.5">
                    {t('farmer.productNameHindi')}
                  </label>
                  <input
                    type="text"
                    name="nameHindi"
                    value={form.nameHindi}
                    onChange={handleChange}
                    className="input-field font-hindi"
                    placeholder="जैसे ताज़े टमाटर"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium
                                  text-gray-700 mb-1.5">
                  {t('farmer.category')} *
                </label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className="input-field"
                  required
                >
                  {CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium
                                  text-gray-700 mb-1.5">
                  {t('farmer.description')}
                </label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  className="input-field resize-none"
                  rows={3}
                  placeholder="Describe your product, quality, growing methods..."
                  maxLength={500}
                />
              </div>

              <div>
                <label className="block text-sm font-medium
                                  text-gray-700 mb-1.5">
                  {t('farmer.descriptionHindi')}
                </label>
                <textarea
                  name="descriptionHindi"
                  value={form.descriptionHindi}
                  onChange={handleChange}
                  className="input-field resize-none font-hindi"
                  rows={2}
                  placeholder="हिंदी में विवरण..."
                  maxLength={500}
                />
              </div>

              {/* Organic + Harvest Date */}
              <div className="flex flex-col sm:flex-row gap-4">
                <label className="flex items-center gap-3 cursor-pointer">
                  <div
                    onClick={() =>
                      setForm(prev => ({
                        ...prev,
                        isOrganic: !prev.isOrganic
                      }))
                    }
                    className={`w-11 h-6 rounded-full transition-colors
                      duration-200 flex items-center px-0.5 cursor-pointer
                      ${form.isOrganic ? 'bg-primary-500' : 'bg-gray-200'}`}
                  >
                    <div className={`w-5 h-5 bg-white rounded-full shadow
                      transition-transform duration-200
                      ${form.isOrganic ? 'translate-x-5' : 'translate-x-0'}`}
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-700">
                    🌱 {t('farmer.isOrganic')}
                  </span>
                </label>

                <div className="flex-1">
                  <label className="block text-sm font-medium
                                    text-gray-700 mb-1.5">
                    {t('farmer.harvestDate')}
                  </label>
                  <input
                    type="date"
                    name="harvestDate"
                    value={form.harvestDate}
                    onChange={handleChange}
                    className="input-field"
                    max={new Date().toISOString().split('T')[0]}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium
                                  text-gray-700 mb-1.5">
                  {t('farmer.tags')}
                </label>
                <input
                  type="text"
                  name="tags"
                  value={form.tags}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="fresh, local, seasonal, pesticide-free"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Separate tags with commas — helps buyers find your product
                </p>
              </div>
            </div>
          </div>

          {/* ── Pricing & Stock ──────────────────────────── */}
          <div className="card p-6">
            <h3 className="font-bold text-gray-800 mb-4">
              💰 Pricing & Stock
            </h3>

            {/* AI Suggestion Banner */}
            {aiSuggestion && (
              <div className="mb-4 p-4 bg-purple-50 rounded-xl
                              border border-purple-100 animate-fadein">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-semibold text-purple-800">
                    🤖 AI Suggested Price
                  </p>
                  <span className="badge bg-purple-100 text-purple-700">
                    {aiSuggestion.confidence}% confidence
                  </span>
                </div>
                <p className="text-2xl font-bold text-purple-700 mb-1">
                  ₹{aiSuggestion.suggestedPrice}/{form.unit}
                </p>
                <p className="text-xs text-purple-600 mb-3">
                  Range: ₹{aiSuggestion.priceRange?.low} –{' '}
                  ₹{aiSuggestion.priceRange?.high}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleAcceptAI}
                    className="btn-primary text-sm py-2 px-4"
                  >
                    ✓ Use This Price
                  </button>
                  <button
                    type="button"
                    onClick={() => setAiSuggestion(null)}
                    className="btn-secondary text-sm py-2 px-4"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium
                                    text-gray-700 mb-1.5">
                    {t('farmer.price')} (₹) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2
                                     text-gray-400 font-semibold">₹</span>
                    <input
                      type="number"
                      name="pricePerUnit"
                      value={form.pricePerUnit}
                      onChange={handleChange}
                      className="input-field pl-8"
                      placeholder="0.00"
                      min="0"
                      step="0.5"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium
                                    text-gray-700 mb-1.5">
                    {t('farmer.unit')} *
                  </label>
                  <select
                    name="unit"
                    value={form.unit}
                    onChange={handleChange}
                    className="input-field"
                  >
                    {UNITS.map(u => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* AI button */}
              <button
                type="button"
                onClick={handleGetAISuggestion}
                disabled={aiLoading || !form.name}
                className="flex items-center gap-2 text-sm font-medium
                           text-purple-600 hover:text-purple-700
                           disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {aiLoading ? (
                  <>
                    <svg className="animate-spin h-4 w-4" fill="none"
                      viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12"
                        r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor"
                        d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Analyzing market prices...
                  </>
                ) : (
                  <>🤖 Get AI Price Suggestion</>
                )}
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium
                                    text-gray-700 mb-1.5">
                    {t('farmer.quantity')} *
                  </label>
                  <input
                    type="number"
                    name="quantityAvailable"
                    value={form.quantityAvailable}
                    onChange={handleChange}
                    className="input-field"
                    placeholder="e.g. 100"
                    min="0"
                    step="0.5"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium
                                    text-gray-700 mb-1.5">
                    {t('farmer.minOrder')}
                  </label>
                  <input
                    type="number"
                    name="minimumOrderQuantity"
                    value={form.minimumOrderQuantity}
                    onChange={handleChange}
                    className="input-field"
                    placeholder="1"
                    min="0.5"
                    step="0.5"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ── Images ──────────────────────────────────── */}
          <div className="card p-6">
            <h3 className="font-bold text-gray-800 mb-4">
              📸 {t('farmer.images')}
            </h3>

            {/* Upload area */}
            <label className="block w-full border-2 border-dashed
                               border-gray-200 rounded-xl p-6 text-center
                               cursor-pointer hover:border-primary-300
                               hover:bg-primary-50/30 transition-all">
              <input
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={handleImageChange}
              />
              <div className="text-3xl mb-2">📷</div>
              <p className="text-sm font-medium text-gray-700">
                {t('farmer.uploadImages')}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                JPG, PNG, WebP · Max 5MB each
              </p>
            </label>

            {/* Previews */}
            {previews.length > 0 && (
              <div className="grid grid-cols-4 gap-3 mt-4">
                {previews.map((url, i) => (
                  <div key={i}
                    className="relative group aspect-square">
                    <img
                      src={url}
                      alt={`Preview ${i + 1}`}
                      className="w-full h-full object-cover rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(i)}
                      className="absolute top-1 right-1 w-6 h-6
                                 bg-red-500 text-white rounded-full
                                 text-xs opacity-0 group-hover:opacity-100
                                 transition-opacity flex items-center
                                 justify-center"
                    >
                      ✕
                    </button>
                    {i === 0 && (
                      <span className="absolute bottom-1 left-1 text-[10px]
                                       bg-black/50 text-white px-1.5 py-0.5
                                       rounded-full">
                        Main
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── Submit ──────────────────────────────────── */}
          <div className="flex gap-3">
            <Link
              to="/farmer/dashboard"
              className="btn-secondary flex-1 text-center"
            >
              {t('cancel')}
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary flex-1 flex items-center
                         justify-center gap-2"
            >
              {submitting ? (
                <>
                  <svg className="animate-spin h-4 w-4" fill="none"
                    viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12"
                      r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor"
                      d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  Listing Product...
                </>
              ) : (
                `✓ ${t('farmer.addProduct')}`
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
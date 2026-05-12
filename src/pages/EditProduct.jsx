import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import useStore from '../store/useStore';
import { productsAPI, aiAPI } from '../api/axios';

const CATEGORIES = [
  'vegetables', 'fruits', 'grains',
  'pulses', 'dairy', 'spices', 'herbs', 'other'
];
const UNITS = ['kg', 'gram', 'dozen', 'piece', 'litre', 'quintal'];

export default function EditProduct() {
  const { id } = useParams();
  const { t }  = useStore();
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
    tags:                 '',
    isAvailable:          true
  });

  const [existingImages, setExistingImages] = useState([]);
  const [newImages,      setNewImages]      = useState([]);
  const [previews,       setPreviews]       = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [submitting,     setSubmitting]     = useState(false);
  const [aiLoading,      setAiLoading]      = useState(false);
  const [aiSuggestion,   setAiSuggestion]   = useState(null);

  useEffect(() => {
    fetchProduct();
  }, [id]);

  const fetchProduct = async () => {
    try {
      const { data } = await productsAPI.getOne(id);
      const p = data.product;
      setForm({
        name:                 p.name || '',
        nameHindi:            p.nameHindi || '',
        category:             p.category || 'vegetables',
        description:          p.description || '',
        descriptionHindi:     p.descriptionHindi || '',
        pricePerUnit:         p.pricePerUnit?.toString() || '',
        unit:                 p.unit || 'kg',
        quantityAvailable:    p.quantityAvailable?.toString() || '',
        minimumOrderQuantity: p.minimumOrderQuantity?.toString() || '1',
        isOrganic:            p.isOrganic || false,
        harvestDate:          p.harvestDate
          ? new Date(p.harvestDate).toISOString().split('T')[0] : '',
        tags:       p.tags?.join(', ') || '',
        isAvailable: p.isAvailable !== false
      });
      setExistingImages(p.images || []);
    } catch {
      toast.error('Failed to load product');
      navigate('/farmer/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleNewImages = (e) => {
    const files = Array.from(e.target.files).slice(
      0, Math.max(0, 4 - existingImages.length)
    );
    setNewImages(files);
    setPreviews(files.map(f => URL.createObjectURL(f)));
  };

  const handleRemoveExisting = async (imageUrl) => {
    try {
      await productsAPI.removeImage(id, imageUrl);
      setExistingImages(prev => prev.filter(img => img !== imageUrl));
      toast.success('Image removed');
    } catch {
      toast.error('Failed to remove image');
    }
  };

  const handleGetAI = async () => {
    if (!form.name.trim()) return;
    setAiLoading(true);
    try {
      const { data } = await aiAPI.predictPrice(form.name, form.unit);
      if (data.success) {
        setAiSuggestion(data);
        toast.success('AI suggestion ready!');
      }
    } catch {
      toast.error('AI suggestion failed');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => formData.append(k, v));
      newImages.forEach(img => formData.append('images', img));
      await productsAPI.update(id, formData);
      toast.success(t('farmer.productUpdated'));
      navigate('/farmer/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container animate-pulse max-w-3xl mx-auto">
        <div className="h-8 bg-gray-200 rounded w-40 mb-6" />
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card h-48 bg-gray-100" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="page-container animate-fadein">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <Link
            to="/farmer/dashboard"
            className="p-2 rounded-xl hover:bg-gray-100 text-gray-500"
          >
            ←
          </Link>
          <h1 className="section-title">{t('farmer.editProduct')}</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Basic Info */}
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
                  <input type="text" name="name" value={form.name}
                    onChange={handleChange} className="input-field"
                    required />
                </div>
                <div>
                  <label className="block text-sm font-medium
                                    text-gray-700 mb-1.5">
                    {t('farmer.productNameHindi')}
                  </label>
                  <input type="text" name="nameHindi"
                    value={form.nameHindi} onChange={handleChange}
                    className="input-field font-hindi" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium
                                  text-gray-700 mb-1.5">
                  {t('farmer.category')}
                </label>
                <select name="category" value={form.category}
                  onChange={handleChange} className="input-field">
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
                <textarea name="description" value={form.description}
                  onChange={handleChange} className="input-field resize-none"
                  rows={3} maxLength={500} />
              </div>

              <div>
                <label className="block text-sm font-medium
                                  text-gray-700 mb-1.5">
                  {t('farmer.descriptionHindi')}
                </label>
                <textarea name="descriptionHindi"
                  value={form.descriptionHindi} onChange={handleChange}
                  className="input-field resize-none font-hindi"
                  rows={2} maxLength={500} />
              </div>

              <div className="flex items-center gap-4 flex-wrap">
                <label className="flex items-center gap-3 cursor-pointer">
                  <div
                    onClick={() =>
                      setForm(p => ({ ...p, isOrganic: !p.isOrganic }))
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
                    🌱 Organic
                  </span>
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                  <div
                    onClick={() =>
                      setForm(p => ({ ...p, isAvailable: !p.isAvailable }))
                    }
                    className={`w-11 h-6 rounded-full transition-colors
                      duration-200 flex items-center px-0.5 cursor-pointer
                      ${form.isAvailable ? 'bg-primary-500' : 'bg-gray-200'}`}
                  >
                    <div className={`w-5 h-5 bg-white rounded-full shadow
                      transition-transform duration-200
                      ${form.isAvailable ? 'translate-x-5' : 'translate-x-0'}`}
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-700">
                    Listed (visible to buyers)
                  </span>
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium
                                  text-gray-700 mb-1.5">
                  {t('farmer.tags')}
                </label>
                <input type="text" name="tags" value={form.tags}
                  onChange={handleChange} className="input-field"
                  placeholder="fresh, local, seasonal" />
              </div>
            </div>
          </div>

          {/* Pricing & Stock */}
          <div className="card p-6">
            <h3 className="font-bold text-gray-800 mb-4">
              💰 Pricing & Stock
            </h3>

            {aiSuggestion && (
              <div className="mb-4 p-4 bg-purple-50 rounded-xl
                              border border-purple-100 animate-fadein">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-semibold text-purple-800">
                    🤖 AI Suggested: ₹{aiSuggestion.suggestedPrice}
                  </p>
                  <span className="badge bg-purple-100 text-purple-700">
                    {aiSuggestion.confidence}% confidence
                  </span>
                </div>
                <div className="flex gap-2">
                  <button type="button"
                    onClick={() => setForm(p => ({
                      ...p,
                      pricePerUnit: aiSuggestion.suggestedPrice.toString()
                    }))}
                    className="btn-primary text-sm py-2 px-4">
                    ✓ Use ₹{aiSuggestion.suggestedPrice}
                  </button>
                  <button type="button"
                    onClick={() => setAiSuggestion(null)}
                    className="btn-secondary text-sm py-2 px-4">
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
                    <input type="number" name="pricePerUnit"
                      value={form.pricePerUnit} onChange={handleChange}
                      className="input-field pl-8" min="0" step="0.5"
                      required />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium
                                    text-gray-700 mb-1.5">
                    {t('farmer.unit')}
                  </label>
                  <select name="unit" value={form.unit}
                    onChange={handleChange} className="input-field">
                    {UNITS.map(u => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
              </div>

              <button type="button" onClick={handleGetAI}
                disabled={aiLoading}
                className="flex items-center gap-2 text-sm font-medium
                           text-purple-600 hover:text-purple-700
                           disabled:opacity-50">
                {aiLoading ? 'Analyzing...' : '🤖 Get AI Price Update'}
              </button>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium
                                    text-gray-700 mb-1.5">
                    {t('farmer.quantity')} *
                  </label>
                  <input type="number" name="quantityAvailable"
                    value={form.quantityAvailable} onChange={handleChange}
                    className="input-field" min="0" step="0.5" required />
                </div>
                <div>
                  <label className="block text-sm font-medium
                                    text-gray-700 mb-1.5">
                    {t('farmer.minOrder')}
                  </label>
                  <input type="number" name="minimumOrderQuantity"
                    value={form.minimumOrderQuantity}
                    onChange={handleChange} className="input-field"
                    min="0.5" step="0.5" />
                </div>
              </div>
            </div>
          </div>

          {/* Images */}
          <div className="card p-6">
            <h3 className="font-bold text-gray-800 mb-4">
              📸 Product Images
            </h3>

            {/* Existing images */}
            {existingImages.length > 0 && (
              <div className="mb-4">
                <p className="text-sm text-gray-500 mb-2">Current Images</p>
                <div className="grid grid-cols-4 gap-3">
                  {existingImages.map((url, i) => (
                    <div key={i} className="relative group aspect-square">
                      <img src={url} alt={`Product ${i + 1}`}
                        className="w-full h-full object-cover rounded-xl" />
                      <button type="button"
                        onClick={() => handleRemoveExisting(url)}
                        className="absolute top-1 right-1 w-6 h-6
                                   bg-red-500 text-white rounded-full
                                   text-xs opacity-0 group-hover:opacity-100
                                   transition-opacity flex items-center
                                   justify-center">
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Add new images */}
            {existingImages.length < 4 && (
              <>
                <label className="block w-full border-2 border-dashed
                                   border-gray-200 rounded-xl p-4
                                   text-center cursor-pointer
                                   hover:border-primary-300 transition-all">
                  <input type="file" accept="image/*" multiple
                    className="hidden" onChange={handleNewImages} />
                  <p className="text-sm font-medium text-gray-700">
                    + Add more images ({4 - existingImages.length} slots left)
                  </p>
                </label>
                {previews.length > 0 && (
                  <div className="grid grid-cols-4 gap-3 mt-3">
                    {previews.map((url, i) => (
                      <img key={i} src={url} alt={`New ${i + 1}`}
                        className="aspect-square object-cover rounded-xl
                                   border-2 border-primary-200" />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Submit */}
          <div className="flex gap-3">
            <Link to="/farmer/dashboard" className="btn-secondary flex-1
                                                    text-center">
              {t('cancel')}
            </Link>
            <button type="submit" disabled={submitting}
              className="btn-primary flex-1 flex items-center
                         justify-center gap-2">
              {submitting ? (
                <>
                  <svg className="animate-spin h-4 w-4" fill="none"
                    viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12"
                      r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor"
                      d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  Saving...
                </>
              ) : `✓ ${t('farmer.editProduct')}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
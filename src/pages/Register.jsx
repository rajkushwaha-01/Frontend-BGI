import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useStore from '../store/useStore';
import { authAPI } from '../api/axios';

const ROLES = [
  {
    value: 'consumer',
    emoji: '🛒',
    labelKey: 'auth.consumer',
    desc: 'Buy fresh produce from local farmers'
  },
  {
    value: 'farmer',
    emoji: '👨‍🌾',
    labelKey: 'auth.farmer',
    desc: 'List and sell your farm produce'
  },
  {
    value: 'delivery',
    emoji: '🚚',
    labelKey: 'auth.delivery',
    desc: 'Deliver orders to consumers'
  }
];

export default function Register() {
  const { setUser, t, language } = useStore();
  const navigate = useNavigate();

  const [step, setStep] = useState(1); // 1: Role, 2: Details
  const [selectedRole, setSelectedRole] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    farmName: '',
    farmSizeAcres: '',
    deliveryRadiusKm: '20',
    address: '',
    city: '',
    state: '',
    longitude: '',
    latitude: '',
    language: language || 'en'
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation not supported by your browser');
      return;
    }
    setLocationLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm({
          ...form,
          latitude: pos.coords.latitude.toString(),
          longitude: pos.coords.longitude.toString()
        });
        toast.success('Location captured!');
        setLocationLoading(false);
      },
      () => {
        toast.error('Could not get location. Please enter manually.');
        setLocationLoading(false);
      }
    );
  };

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    setStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.password !== form.confirmPassword) {
      toast.error(t('auth.passwordMismatch'));
      return;
    }

    if (!form.name || !form.email || !form.phone || !form.password) {
      toast.error(t('required'));
      return;
    }

    setLoading(true);
    try {
      const payload = { ...form, role: selectedRole };
      delete payload.confirmPassword;

      const { data } = await authAPI.register(payload);
      setUser(data.user, data.token);
      toast.success(t('auth.registerSuccess'));

      // Role-based redirect
      switch (data.user.role) {
        case 'farmer':
          navigate('/farmer/dashboard');
          break;
        case 'admin':
          navigate('/admin');
          break;
        case 'delivery':
          navigate('/delivery');
          break;
        default:
          navigate('/');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || t('error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white
                    to-earth-50 flex items-center justify-center p-4 py-10">
      <div className="w-full max-w-lg animate-fadein">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🌱</div>
          <h1 className="text-3xl font-bold font-display text-gray-800">
            {t('auth.registerTitle')}
          </h1>
          <p className="text-gray-500 mt-1">{t('auth.registerSubtitle')}</p>
        </div>

        {/* Step 1: Role Selection */}
        {step === 1 && (
          <div className="card p-8">
            <h2 className="text-lg font-semibold text-gray-700 mb-5 text-center">
              {t('auth.selectRole')}
            </h2>
            <div className="space-y-3">
              {ROLES.map((role) => (
                <button
                  key={role.value}
                  onClick={() => handleRoleSelect(role.value)}
                  className="w-full flex items-center gap-4 p-4 rounded-xl
                             border-2 border-gray-100 hover:border-primary-300
                             hover:bg-primary-50 transition-all duration-150
                             text-left group"
                >
                  <span className="text-3xl">{role.emoji}</span>
                  <div>
                    <p className="font-semibold text-gray-800 group-hover:text-primary-700">
                      {t(role.labelKey)}
                    </p>
                    <p className="text-sm text-gray-500">{role.desc}</p>
                  </div>
                  <svg className="w-5 h-5 text-gray-300 group-hover:text-primary-500
                                  ml-auto flex-shrink-0"
                    fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round"
                      strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              ))}
            </div>

            <p className="text-center text-sm text-gray-600 mt-6">
              {t('auth.alreadyHaveAccount')}{' '}
              <Link to="/login"
                className="text-primary-600 font-semibold hover:underline">
                {t('auth.loginHere')}
              </Link>
            </p>
          </div>
        )}

        {/* Step 2: Registration Form */}
        {step === 2 && (
          <div className="card p-8">

            {/* Back + Role badge */}
            <div className="flex items-center gap-3 mb-6">
              <button
                onClick={() => setStep(1)}
                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
              >
                ←
              </button>
              <span className="badge badge-green capitalize">
                {ROLES.find(r => r.value === selectedRole)?.emoji}{' '}
                {t(`auth.${selectedRole}`)}
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">

              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {t('auth.name')} *
                </label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="Ramesh Kumar"
                  required
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {t('auth.email')} *
                </label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="you@example.com"
                  required
                />
              </div>

              {/* Phone */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {t('auth.phone')} *
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="9876543210"
                  maxLength={10}
                  required
                />
              </div>

              {/* Farmer-specific fields */}
              {selectedRole === 'farmer' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      {t('auth.farmName')}
                    </label>
                    <input
                      type="text"
                      name="farmName"
                      value={form.farmName}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="Green Valley Farm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        {t('auth.farmSize')}
                      </label>
                      <input
                        type="number"
                        name="farmSizeAcres"
                        value={form.farmSizeAcres}
                        onChange={handleChange}
                        className="input-field"
                        placeholder="5"
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        {t('auth.deliveryRadius')}
                      </label>
                      <input
                        type="number"
                        name="deliveryRadiusKm"
                        value={form.deliveryRadiusKm}
                        onChange={handleChange}
                        className="input-field"
                        placeholder="20"
                        min="1"
                        max="200"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Location */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {t('auth.address')}
                </label>
                <div className="space-y-2">
                  <input
                    type="text"
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    className="input-field"
                    placeholder="Street / Village"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      name="city"
                      value={form.city}
                      onChange={handleChange}
                      className="input-field"
                      placeholder={t('auth.city')}
                    />
                    <input
                      type="text"
                      name="state"
                      value={form.state}
                      onChange={handleChange}
                      className="input-field"
                      placeholder={t('auth.state')}
                    />
                  </div>

                  {/* Get Location Button */}
                  <button
                    type="button"
                    onClick={handleGetLocation}
                    disabled={locationLoading}
                    className="w-full flex items-center justify-center gap-2
                               py-2 px-4 rounded-xl border border-dashed
                               border-primary-300 text-primary-600 text-sm
                               font-medium hover:bg-primary-50
                               transition-colors duration-150"
                  >
                    {locationLoading ? (
                      <>
                        <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10"
                            stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor"
                            d="M4 12a8 8 0 018-8v8H4z" />
                        </svg>
                        Getting location...
                      </>
                    ) : (
                      <>
                        📍 {t('auth.locationPermission')}
                      </>
                    )}
                  </button>

                  {form.latitude && form.longitude && (
                    <p className="text-xs text-primary-600 text-center">
                      ✅ Location captured ({parseFloat(form.latitude).toFixed(4)},
                      {parseFloat(form.longitude).toFixed(4)})
                    </p>
                  )}
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {t('auth.password')} *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    className="input-field pr-11"
                    placeholder="Min. 6 characters"
                    minLength={6}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2
                               text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {t('auth.confirmPassword')} *
                </label>
                <input
                  type="password"
                  name="confirmPassword"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="Repeat password"
                  required
                />
                {form.confirmPassword && form.password !== form.confirmPassword && (
                  <p className="text-xs text-red-500 mt-1">
                    {t('auth.passwordMismatch')}
                  </p>
                )}
              </div>

              {/* Language preference */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Preferred Language
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['en', 'hi'].map(lang => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setForm({ ...form, language: lang })}
                      className={`py-2 px-4 rounded-xl border-2 text-sm font-medium
                        transition-all duration-150
                        ${form.language === lang
                          ? 'border-primary-500 bg-primary-50 text-primary-700'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300'
                        }`}
                    >
                      {lang === 'en' ? '🇬🇧 English' : '🇮🇳 हिंदी'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Farmer approval notice */}
              {selectedRole === 'farmer' && (
                <div className="p-3 bg-yellow-50 rounded-xl border border-yellow-100">
                  <p className="text-xs text-yellow-700">
                    ⚠️ {t('auth.pendingApproval')}
                  </p>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full flex items-center justify-center gap-2 mt-2"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10"
                        stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor"
                        d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    {t('loading')}
                  </>
                ) : (
                  t('auth.register')
                )}
              </button>
            </form>

            <p className="text-center text-sm text-gray-600 mt-5">
              {t('auth.alreadyHaveAccount')}{' '}
              <Link to="/login"
                className="text-primary-600 font-semibold hover:underline">
                {t('auth.loginHere')}
              </Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
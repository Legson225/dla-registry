// ─── DLA REGISTRY v2.2.9 — api.js (migré GDL) ───────────────────────────────
// Migration : retrait des références Stripe/KkiaPay, ajout helpers GDL

import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Inject JWT token ──────────────────────────────────────────────────────────
api.interceptors.request.use(config => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Handle 401 — expiration de session ───────────────────────────────────────
api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ── Helpers GDL ───────────────────────────────────────────────────────────────

/**
 * Initier un paiement GDL
 * Retourne : { reference, amount, walletAddress, instructions, ... }
 */
export const initiateGDLPayment = (plan, billingPeriod = 'monthly') =>
  api.post('/payments/initiate', { plan, billingPeriod });

/**
 * Confirmer un paiement après envoi des GDL
 * @param {string} txHash   - Hash TX BSC (0x...)
 * @param {string} reference - Référence DLA (DLA-xxx-xxx)
 */
export const confirmGDLPayment = (txHash, reference) =>
  api.post('/payments/confirm', { txHash, reference });

/**
 * Récupérer les plans et prix GDL (endpoint public)
 */
export const getGDLPlans = () =>
  api.get('/payments/plans');

/**
 * Récupérer les infos du wallet GDL DLA Registry (endpoint public)
 */
export const getGDLWalletInfo = () =>
  api.get('/payments/wallet');

/**
 * Historique des paiements GDL de l'utilisateur
 */
export const getPaymentHistory = (params = {}) =>
  api.get('/payments/history', { params });

/**
 * Abonnement GDL actif
 */
export const getSubscription = () =>
  api.get('/payments/subscription');

/**
 * Valider une licence (endpoint public DLA)
 */
export const validateLicense = (licenseKey, appId = null, domain = null) =>
  api.post('/licenses/validate', { licenseKey, appId, domain });

export default api;

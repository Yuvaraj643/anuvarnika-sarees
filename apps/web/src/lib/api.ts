import {
  ThemeTokens,
  UserDTO,
  ProductDTO,
  CategoryDTO,
  OrderDTO,
  AnalyticsSummaryDTO,
  FilterGroupDTO,
  AdminUserSummaryDTO,
  HamperDTO,
  CustomHamperRequestDTO,
} from '@anuvarnika/shared';

const BASE_URL = ((import.meta as any).env?.VITE_API_URL || '').replace(/\/+$/, '');
const R2_PUBLIC_URL = ((import.meta as any).env?.VITE_R2_PUBLIC_URL || '').replace(/\/+$/, '');

/**
 * Resolves relative `/api/...` asset URLs (e.g., `/api/upload/uploads/...` stored in D1):
 * - When `VITE_R2_PUBLIC_URL` is configured, maps `/api/upload/<key>` directly to the R2 CDN.
 * - Otherwise resolves against `VITE_API_URL` (`BASE_URL`) so cross-origin Pages builds load assets cleanly.
 */
export function resolveAssetUrl(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith('/api/upload/') && R2_PUBLIC_URL) {
    const key = url.slice('/api/upload/'.length);
    return `${R2_PUBLIC_URL}/${key}`;
  }
  if (url.startsWith('/api/')) {
    return `${BASE_URL}${url}`;
  }
  return url;
}

function normalizeProductAssets<T extends { images?: any[]; variants?: any[] }>(product: T): T {
  if (!product) return product;
  return {
    ...product,
    images: Array.isArray(product.images)
      ? product.images.map((img) => ({
          ...img,
          imageUrl: resolveAssetUrl(img.imageUrl),
        }))
      : product.images,
    variants: Array.isArray(product.variants)
      ? product.variants.map((v) => ({
          ...v,
          imageUrl: v.imageUrl ? resolveAssetUrl(v.imageUrl) : v.imageUrl,
        }))
      : product.variants,
  };
}

function normalizeHamperAssets(hamper: HamperDTO): HamperDTO {
  if (!hamper) return hamper;
  return {
    ...hamper,
    images: Array.isArray(hamper.images)
      ? hamper.images.map((img) => ({
          ...img,
          imageUrl: resolveAssetUrl(img.imageUrl),
        }))
      : hamper.images,
  };
}

const SESSION_STORAGE_KEY = 'av_session_token';

export function getSessionToken(): string | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(SESSION_STORAGE_KEY) : null;
  } catch {
    return null;
  }
}

export function setSessionToken(token: string | null): void {
  try {
    if (typeof window === 'undefined') return;
    if (token) {
      window.localStorage.setItem(SESSION_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const token = getSessionToken();
  const res = await fetch(`${BASE_URL}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as any).error || (data as any).message || `Request failed with status ${res.status}`);
  }
  return data as T;
}

// --- Frontend API Read Cache (In-Memory + sessionStorage + In-Flight Deduplication) ---
interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const MEMORY_CACHE = new Map<string, CacheEntry<any>>();
const IN_FLIGHT_GET = new Map<string, Promise<any>>();
const CACHE_STORAGE_PREFIX = 'av_api_cache:';

function readCachedEntry<T>(key: string): CacheEntry<T> | null {
  const mem = MEMORY_CACHE.get(key);
  if (mem) return mem;
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.sessionStorage.getItem(`${CACHE_STORAGE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry<T>;
    MEMORY_CACHE.set(key, parsed);
    return parsed;
  } catch {
    return null;
  }
}

function writeCachedEntry<T>(key: string, data: T, ttlMs: number): void {
  const entry: CacheEntry<T> = { data, expiresAt: Date.now() + ttlMs };
  MEMORY_CACHE.set(key, entry);
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(`${CACHE_STORAGE_PREFIX}${key}`, JSON.stringify(entry));
    }
  } catch {
    // Ignore quota errors in restricted/incognito contexts
  }
}

export function invalidateApiCache(prefix?: string): void {
  for (const key of Array.from(MEMORY_CACHE.keys())) {
    if (!prefix || key.startsWith(prefix)) {
      MEMORY_CACHE.delete(key);
    }
  }
  try {
    if (typeof window === 'undefined') return;
    for (let i = window.sessionStorage.length - 1; i >= 0; i--) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(CACHE_STORAGE_PREFIX)) {
        const cacheKey = k.slice(CACHE_STORAGE_PREFIX.length);
        if (!prefix || cacheKey.startsWith(prefix)) {
          window.sessionStorage.removeItem(k);
        }
      }
    }
  } catch {
    // Ignore storage errors
  }
}

async function cachedFetchJson<T>(url: string, ttlMs: number): Promise<T> {
  const now = Date.now();
  const cached = readCachedEntry<T>(url);

  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const existingInFlight = IN_FLIGHT_GET.get(url);
  if (existingInFlight) {
    return existingInFlight as Promise<T>;
  }

  const promise = fetchJson<T>(url)
    .then((data) => {
      writeCachedEntry(url, data, ttlMs);
      return data;
    })
    .catch((err) => {
      // Stale-while-error fallback if network blips
      if (cached) return cached.data;
      throw err;
    })
    .finally(() => {
      IN_FLIGHT_GET.delete(url);
    });

  IN_FLIGHT_GET.set(url, promise);
  return promise;
}

export const api = {
  // Theme
  getTheme: () =>
    cachedFetchJson<{ theme: ThemeTokens; presets: Record<string, ThemeTokens> }>('/api/theme', 120_000),
  updateTheme: async (theme: ThemeTokens) => {
    const res = await fetchJson<{ success: boolean; theme: ThemeTokens }>('/api/theme', {
      method: 'PUT',
      body: JSON.stringify(theme),
    });
    invalidateApiCache('/api/theme');
    return res;
  },

  // Auth
  sendOtp: (email: string, name?: string) =>
    fetchJson<{ success: boolean; message: string; devOtp?: string }>('/api/auth/send-otp', {
      method: 'POST',
      body: JSON.stringify({ email, name }),
    }),
  verifyOtp: (email: string, otp: string, name?: string) =>
    fetchJson<{ success: boolean; user: UserDTO; sessionToken?: string }>('/api/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp, name }),
    }),
  logout: () => fetchJson<{ success: boolean }>('/api/auth/logout', { method: 'POST' }),
  getMe: () => fetchJson<{ user: UserDTO | null }>('/api/auth/me'),

  // Catalog
  getCategories: () => cachedFetchJson<{ categories: CategoryDTO[] }>('/api/categories', 120_000),
  getFilters: () => cachedFetchJson<{ filters: FilterGroupDTO[] }>('/api/filters', 120_000),
  getProducts: async (params?: Record<string, string>) => {
    const query = new URLSearchParams(params).toString();
    const res = await cachedFetchJson<{ products: ProductDTO[]; count: number }>(
      `/api/products${query ? `?${query}` : ''}`,
      45_000
    );
    return {
      ...res,
      products: res.products.map(normalizeProductAssets),
    };
  },
  getProductBySlug: async (slug: string) => {
    const res = await cachedFetchJson<{ product: ProductDTO }>(`/api/products/${slug}`, 45_000);
    return {
      ...res,
      product: normalizeProductAssets(res.product),
    };
  },
  recordProductView: (productId: string) =>
    fetchJson<{ success: boolean }>(`/api/products/${productId}/view`, { method: 'POST' }),

  // Checkout & Shipping
  validateCoupon: (code: string, subtotalPaise: number) =>
    fetchJson<{
      valid: boolean;
      coupon: { id: string; code: string; discountType: string; discountValue: number };
      discountPaise: number;
      finalTotalPaise: number;
      message: string;
    }>(`/api/coupons/validate?code=${encodeURIComponent(code)}&subtotalPaise=${subtotalPaise}`),

  checkPincode: (pincode: string) =>
    fetchJson<{
      serviceable: boolean;
      state?: string;
      shippingChargePaise?: number;
      freeShippingThresholdPaise?: number;
      estimatedDays?: string;
      message: string;
    }>(`/api/shipping/check-pin?pincode=${encodeURIComponent(pincode)}`),

  // Orders
  createOrder: (payload: any) =>
    fetchJson<{
      success: boolean;
      orderId: string;
      orderNumber: string;
      totalPaise: number;
      reservationExpiresAt: number;
      upiId: string;
    }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getOrder: (orderNumber: string) => fetchJson<{ order: OrderDTO & { upiId?: string } }>(`/api/orders/${orderNumber}`),
  getMyOrders: () => fetchJson<{ orders: OrderDTO[] }>('/api/orders/my'),

  submitUpiPayment: (orderId: string, utrReference: string, proofR2Key?: string) =>
    fetchJson<{ success: boolean; message: string; orderStatus: string }>(`/api/orders/${orderId}/payment-proof`, {
      method: 'POST',
      body: JSON.stringify({ utrReference, proofR2Key }),
    }),

  submitReview: (orderId: string, payload: { productId: string; rating: number; reviewTitle: string; reviewText: string }) =>
    fetchJson<{ success: boolean; message: string; reviewId: string }>(`/api/orders/${orderId}/review`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Admin
  getAdminOrders: (status?: string) =>
    fetchJson<{ orders: OrderDTO[]; delhiveryPersonal?: boolean }>(`/api/admin/orders${status ? `?status=${status}` : ''}`),
  verifyPayment: (paymentId: string, action: 'approve' | 'reject', rejectionReason?: string) =>
    fetchJson<{ success: boolean; message: string; status: string }>(`/api/admin/payments/${paymentId}/verify`, {
      method: 'POST',
      body: JSON.stringify({ action, rejectionReason }),
    }),
  updateShipment: (orderId: string, payload: any) =>
    fetchJson<{ success: boolean; message: string; shipment: any; orderStatus: string }>(
      `/api/admin/orders/${orderId}/shipment`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
  getAdminProducts: async () => {
    const res = await fetchJson<{ products: any[] }>('/api/admin/products');
    return {
      ...res,
      products: res.products.map(normalizeProductAssets),
    };
  },
  createAdminProduct: async (payload: any) => {
    const res = await fetchJson<{ success: boolean; productId: string; message: string }>('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    invalidateApiCache('/api/products');
    return res;
  },
  updateAdminProduct: async (id: string, payload: any) => {
    const res = await fetchJson<{ success: boolean; message: string }>(`/api/admin/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    invalidateApiCache('/api/products');
    return res;
  },
  deleteAdminProduct: async (id: string) => {
    const res = await fetchJson<{ success: boolean; message: string }>(`/api/admin/products/${id}`, {
      method: 'DELETE',
    });
    invalidateApiCache('/api/products');
    return res;
  },
  syncDelhiveryTracking: (orderId: string) =>
    fetchJson<{ synced: boolean; status: string; message: string }>(`/api/admin/orders/${orderId}/sync-delhivery`, {
      method: 'POST',
    }),
  getAdminCoupons: () => fetchJson<{ coupons: any[] }>('/api/admin/coupons'),
  createAdminCoupon: (payload: any) =>
    fetchJson<{ success: boolean; couponId: string; message: string }>('/api/admin/coupons', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateAdminCoupon: (id: string, payload: any) =>
    fetchJson<{ success: boolean; message: string }>(`/api/admin/coupons/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteAdminCoupon: (id: string) =>
    fetchJson<{ success: boolean; message: string }>(`/api/admin/coupons/${id}`, {
      method: 'DELETE',
    }),
  getPublicSettings: () =>
    cachedFetchJson<{
      giftHampersEnabled?: boolean;
      shippingFeeEnabled: boolean;
      defaultShippingChargePaise: number;
      freeShippingThresholdPaise: number;
      announcementText?: string;
    }>('/api/settings/public', 60_000),
  getAdminSettings: () => fetchJson<{ settings: any }>('/api/admin/settings'),
  updateAdminSettings: async (payload: any) => {
    const res = await fetchJson<{ success: boolean; settings: any }>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    invalidateApiCache('/api/settings/public');
    return res;
  },
  getAdminReviews: () => fetchJson<{ reviews: any[] }>('/api/admin/reviews'),
  moderateReview: (id: string, isApproved: boolean) =>
    fetchJson<{ success: boolean }>(`/api/admin/reviews/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ isApproved }),
    }),
  getAdminAnalytics: () => fetchJson<{ analytics: AnalyticsSummaryDTO }>('/api/admin/analytics'),
  getAdminTrafficAnalytics: () =>
    fetchJson<{
      totalVisitors: number;
      todayDate: string;
      todayUnique: number;
      todayPageViews: number;
      last30Days: Array<{ visitDate: string; uniqueVisitors: number; pageViews: number }>;
    }>('/api/admin/analytics/traffic'),
  getAdminNotifications: () =>
    fetchJson<{ pendingApprovalsCount: number; pendingPayments: any[]; notifications?: any[] }>('/api/admin/notifications'),

  // Admin Filters CMS
  getAdminFilters: () => fetchJson<{ filters: FilterGroupDTO[] }>('/api/admin/filters'),
  createAdminFilterGroup: async (name: string) => {
    const res = await fetchJson<{ success: boolean; filterGroup: FilterGroupDTO }>('/api/admin/filters', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
    invalidateApiCache('/api/filters');
    return res;
  },
  updateAdminFilterGroup: async (id: string, payload: Partial<FilterGroupDTO>) => {
    const res = await fetchJson<{ success: boolean }>(`/api/admin/filters/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    invalidateApiCache('/api/filters');
    return res;
  },
  deleteAdminFilterGroup: async (id: string) => {
    const res = await fetchJson<{ success: boolean }>(`/api/admin/filters/${id}`, {
      method: 'DELETE',
    });
    invalidateApiCache('/api/filters');
    return res;
  },
  createAdminFilterOption: async (groupId: string, label: string) => {
    const res = await fetchJson<{ success: boolean; option: any }>(`/api/admin/filters/${groupId}/options`, {
      method: 'POST',
      body: JSON.stringify({ label }),
    });
    invalidateApiCache('/api/filters');
    return res;
  },
  deleteAdminFilterOption: async (groupId: string, optionId: string) => {
    const res = await fetchJson<{ success: boolean }>(`/api/admin/filters/${groupId}/options/${optionId}`, {
      method: 'DELETE',
    });
    invalidateApiCache('/api/filters');
    return res;
  },

  // Admin Registered Users & Orders
  getAdminUsers: () => fetchJson<{ users: AdminUserSummaryDTO[] }>('/api/admin/users'),

  // Gift Hampers (Public & Admin)
  getHampers: async (params?: { collection?: string; occasion?: string }) => {
    const qs = new URLSearchParams();
    if (params?.collection) qs.set('collection', params.collection);
    if (params?.occasion) qs.set('occasion', params.occasion);
    const q = qs.toString();
    const res = await cachedFetchJson<{ hampers: HamperDTO[] }>(
      `/api/hampers${q ? `?${q}` : ''}`,
      60_000
    );
    return { hampers: res.hampers.map(normalizeHamperAssets) };
  },
  getHamperByIdOrSlug: async (idOrSlug: string) => {
    const res = await cachedFetchJson<{ hamper: HamperDTO }>(`/api/hampers/${encodeURIComponent(idOrSlug)}`, 60_000);
    return { hamper: normalizeHamperAssets(res.hamper) };
  },
  submitCustomHamperRequest: (payload: any) =>
    fetchJson<{ success: boolean; requestId: string; requestNumber: string; message: string }>(
      '/api/hampers/custom-requests',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
  getAdminHampers: async () => {
    const res = await fetchJson<{ hampers: HamperDTO[] }>('/api/admin/hampers');
    return { hampers: res.hampers.map(normalizeHamperAssets) };
  },
  createAdminHamper: async (payload: any) => {
    const res = await fetchJson<{ success: boolean; hamperId: string }>('/api/admin/hampers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    invalidateApiCache('/api/hampers');
    return res;
  },
  updateAdminHamper: async (id: string, payload: any) => {
    const res = await fetchJson<{ success: boolean }>(`/api/admin/hampers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    invalidateApiCache('/api/hampers');
    return res;
  },
  deleteAdminHamper: async (id: string) => {
    const res = await fetchJson<{ success: boolean }>(`/api/admin/hampers/${id}`, {
      method: 'DELETE',
    });
    invalidateApiCache('/api/hampers');
    return res;
  },
  getAdminCustomRequests: () =>
    fetchJson<{ requests: CustomHamperRequestDTO[] }>('/api/admin/custom-requests'),
  updateAdminCustomRequest: (id: string, payload: any) =>
    fetchJson<{ success: boolean }>(`/api/admin/custom-requests/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Visitor Counter
  recordVisit: (isUniqueToday: boolean) =>
    fetchJson<{ counted: boolean; totalVisitors: number; visitDate?: string }>('/api/metrics/visit', {
      method: 'POST',
      body: JSON.stringify({ isUniqueToday }),
    }),
  getVisitorCount: () => fetchJson<{ totalVisitors: number }>('/api/metrics/visitors'),

  uploadFile: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const token = getSessionToken();
    const res = await fetch(`${BASE_URL}/api/upload`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed');
    return {
      ...data,
      url: resolveAssetUrl(data.url),
    } as { success: boolean; key: string; url: string };
  },
};

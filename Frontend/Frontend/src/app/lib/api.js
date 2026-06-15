

// Real Backend API calls - connects to PHP backend
const isLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
const API_BASE = isLocal 
  ? "http://127.0.0.1/backend/index.php" 
  : "https://www.underpure.com/backend/index.php";

// Helper function for API calls
async function apiCall(endpoint, options = {}) {
  let method = options.method || "GET";
  let url = `${API_BASE}${endpoint}`;

  // Add cache buster query parameter to all GET requests to prevent browser/CDN caching
  if (method === "GET") {
    const separator = url.includes("?") ? "&" : "?";
    url = `${url}${separator}_t=${Date.now()}`;
  }

  const headers = { 
    "Content-Type": "application/json", 
    "Cache-Control": "no-cache, no-store, must-revalidate",
    "Pragma": "no-cache",
    "Expires": "0",
    ...options.headers 
  };

  // Support method override for servers that restrict PUT/DELETE HTTP methods
  let finalMethod = method;
  if (method === "PUT" || method === "DELETE") {
    headers["X-HTTP-Method-Override"] = method;
    finalMethod = "POST";
  }

  const config = {
    ...options,
    method: finalMethod,
    headers,
  };

  const res = await fetch(url, config);
  let data;
  const text = await res.text();
  try {
    data = text ? JSON.parse(text) : {};
  } catch (err) {
    if (!res.ok) {
      data = {};
    } else {
      console.error("Backend returned invalid JSON. Raw response:", text);
      throw new Error(`Invalid response from server (Parse Error). Check console for raw backend output.`);
    }
  }

  if (!res.ok || (data && data.error)) {
    // Auto-logout if token is invalid or expired
    if (res.status === 401) {
      import("../store/authStore").then(({ useAuthStore }) => {
        useAuthStore.getState().logout();
        if (
          window.location.pathname !== "/auth" &&
          window.location.pathname !== "/"
        ) {
          window.location.href = "/auth";
        }
      });
    }
    const errMsg = data?.details ? `${data.error}: ${data.details}` : (data?.error || `Request failed with status ${res.status}`);
    throw new Error(errMsg);
  }
  return data;
}

// Auth header helper
function authHeaders(token) {
  return { Authorization: `Bearer ${token}` };
}

export async function fetchMe(token) {
  const data = await apiCall("/auth/me", {
    headers: authHeaders(token),
  });
  return data.user;
}

// ===== PRODUCTS =====
export async function fetchProducts(params) {
  const queryParts = [];
  if (params?.category && params.category !== "all")
    queryParts.push(`category=${params.category}`);
  if (params?.featured) queryParts.push("featured=true");
  if (params?.search)
    queryParts.push(`search=${encodeURIComponent(params.search)}`);
  const query = queryParts.length ? `?${queryParts.join("&")}` : "";

  const data = await apiCall(`/products${query}`);
  if (data && data.products) return Array.isArray(data.products) ? data.products : [];
  return Array.isArray(data) ? data : [];
}

export async function fetchProduct(idOrSlug) {
  const data = await apiCall(`/products/${idOrSlug}`);
  return data.product;
}

export async function createProduct(token, productData) {
  const data = await apiCall("/products", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(productData),
  });
  return data.product;
}

export async function updateProduct(token, id, productData) {
  const data = await apiCall(`/products/${id}`, {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify(productData),
  });
  return data;
}

export async function deleteProduct(token, id) {
  await apiCall(`/products/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
  return true;
}

// ===== AUTH =====
export async function register(email, password, name) {
  const data = await apiCall("/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
  });
  return { user: data.user, token: data.token };
}

export async function login(email, password) {
  const data = await apiCall("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return { user: data.user, token: data.token };
}

export async function googleLogin(credential) {
  const data = await apiCall("/auth/google", {
    method: "POST",
    body: JSON.stringify({ credential }),
  });
  return { user: data.user, token: data.token };
}

export async function getMe(token) {
  const data = await apiCall("/profile", {
    headers: authHeaders(token),
  });
  return data.user;
}

// ===== ORDERS =====
export async function fetchOrders(token) {
  const data = await apiCall("/orders", {
    headers: authHeaders(token),
  });
  return data.orders || [];
}

export async function createOrder(token, orderData) {
  // Frontend sends: { items, subtotal, shipping, total, shippingAddress, paymentMethod, promoCode }
  // Backend expects: { cart_items, shipping_name, shipping_phone, shipping_address, shipping_city, shipping_zip, promo_code }
  const addr = orderData.shippingAddress;
  const cartItems = orderData.items.map((i) => ({
    product_id: i.productId,
    product_name: i.productName,
    color: i.color,
    size: i.size,
    quantity: i.quantity,
    price: i.price,
  }));

  const data = await apiCall("/checkout", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({
      cart_items: cartItems,
      shipping_name: `${addr.firstName} ${addr.lastName}`.trim(),
      shipping_email: addr.email || "",
      shipping_phone: addr.phone || "",
      shipping_address: addr.street,
      shipping_city: addr.city,
      shipping_zip: addr.zip,
      promo_code: orderData.promoCode || null,
    }),
  });

  // Return in frontend format
  return {
    id: String(data.order?.order_id || Date.now()),
    ...orderData,
    status: data.order?.status || "pending",
    createdAt: new Date().toISOString(),
  };
}

export async function updateOrderStatus(token, id, status) {
  const data = await apiCall(`/orders/${id}`, {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify({ status }),
  });
  return data.order;
}

export async function acceptOrder(token, id) {
  const data = await apiCall(`/orders/${id}/accept`, {
    method: "POST",
    headers: authHeaders(token),
  });
  return data;
}

export async function cancelOrder(token, orderId) {
  return apiCall(`/orders/${orderId}/cancel`, {
    method: "POST",
    headers: authHeaders(token),
  });
}

export async function syncPostExOrders(token) {
  return apiCall("/orders/sync-postex", {
    method: "POST",
    headers: authHeaders(token),
  });
}

export async function fetchOrderTracking(token, orderId) {
  const data = await apiCall(`/orders/${orderId}/track`, {
    headers: authHeaders(token),
  });
  return data;
}

// ===== ADMIN STATS & CUSTOMERS =====
export async function fetchAdminStats(token) {
  const data = await apiCall("/admin/stats", {
    headers: authHeaders(token),
  });
  return data;
}

export async function fetchCustomers(token) {
  return await apiCall("/admin/customers", {
    headers: authHeaders(token),
  });
}

export async function promoteToVip(token, customerId) {
  return await apiCall("/admin/customers/promote", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({ customer_id: customerId }),
  });
}

export async function updateCustomerVip(token, customerId, isVip, vipPrivileges) {
  return await apiCall("/admin/customers/update-vip", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({ customer_id: customerId, is_vip: isVip, vip_privileges: vipPrivileges }),
  });
}

// ===== PROMOTIONS =====
export async function fetchPromotions(token) {
  return await apiCall("/admin/promotions", {
    headers: authHeaders(token),
  });
}

export async function createPromotion(token, promoData) {
  return await apiCall("/admin/promotions", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(promoData),
  });
}

export async function updatePromotion(token, id, promoData) {
  return await apiCall(`/admin/promotions/${id}`, {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify(promoData),
  });
}

export async function deletePromotion(token, id) {
  return await apiCall(`/admin/promotions/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
}

export async function validatePromoCode(code, subtotal, cartItems) {
  return await apiCall("/checkout/validate-promo", {
    method: "POST",
    body: JSON.stringify({
      code,
      subtotal,
      cart_items: cartItems
    }),
  });
}

// ===== WISHLIST =====
export async function fetchWishlist(token) {
  // Currently using localStorage mock as backend endpoint is not available
  return JSON.parse(localStorage.getItem('mock_wishlist') || '[]');
}

export async function addToWishlist(token, productId) {
  let list = JSON.parse(localStorage.getItem('mock_wishlist') || '[]');
  if (!list.includes(productId)) list.push(productId);
  localStorage.setItem('mock_wishlist', JSON.stringify(list));
  return list;
}

export async function removeFromWishlist(token, productId) {
  let list = JSON.parse(localStorage.getItem('mock_wishlist') || '[]');
  list = list.filter(id => id !== productId);
  localStorage.setItem('mock_wishlist', JSON.stringify(list));
  return list;
}

// ===== CATEGORIES API =====

export async function fetchCategories() {
  try {
    const data = await apiCall('/categories');
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.warn("Failed to fetch categories:", error);
    return [];
  }
}

export const createCategory = async (token, categoryData) => {
  const data = await apiCall("/categories", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(categoryData),
  });
  return data;
};

export const updateCategory = async (token, id, categoryData) => {
  const data = await apiCall(`/categories/${id}`, {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify(categoryData),
  });
  return data;
};

export const deleteCategory = async (token, id) => {
  await apiCall(`/categories/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
  return true;
};

// ===== SIZE CLASSES API =====
export async function fetchSizeClasses() {
  try {
    const data = await apiCall('/size-classes');
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.warn("Failed to fetch size classes:", error);
    return [];
  }
}

export const createSizeClass = async (token, sizeClassData) => {
  return await apiCall("/size-classes", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(sizeClassData),
  });
};

export const updateSizeClass = async (token, id, sizeClassData) => {
  return await apiCall(`/size-classes/${id}`, {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify(sizeClassData),
  });
};

export const deleteSizeClass = async (token, id) => {
  return await apiCall(`/size-classes/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
};

// ===== REVIEWS API =====
export async function fetchTopReviews() {
  try {
    const data = await apiCall("/reviews");
    return data.reviews || [];
  } catch (error) {
    console.warn("Failed to fetch top reviews:", error);
    return [];
  }
}

export async function fetchProductReviews(productId) {
  try {
    const data = await apiCall(`/reviews/${productId}`);
    return data;
  } catch (error) {
    console.warn("Failed to fetch product reviews:", error);
    return { success: false, avg_rating: 0, total_reviews: 0, rating_distribution: [], reviews: [] };
  }
}

export async function fetchOverallReviews() {
  try {
    const data = await apiCall("/reviews?type=overall");
    return data.reviews || [];
  } catch (error) {
    console.warn("Failed to fetch overall reviews:", error);
    return [];
  }
}

export async function postReview(token, reviewData) {
  const data = await apiCall("/reviews", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(reviewData),
  });
  return data;
}

export async function deleteReview(token, productId) {
  const url = productId === "overall" ? "/reviews?type=overall" : `/reviews/${productId}`;
  const data = await apiCall(url, {
    method: "DELETE",
    headers: authHeaders(token),
  });
  return data;
}

// ===== ADMIN REVIEWS MANAGEMENT =====
export async function fetchAdminReviews(token) {
  const data = await apiCall("/admin/reviews", {
    headers: authHeaders(token),
  });
  return data.reviews || [];
}

export async function toggleReviewStatus(token, reviewId) {
  const data = await apiCall(`/admin/reviews/${reviewId}/toggle`, {
    method: "POST",
    headers: authHeaders(token),
  });
  return data;
}

export async function deleteAdminReview(token, reviewId) {
  const data = await apiCall(`/admin/reviews/${reviewId}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
  return data;
}

// ===== IN-APP NOTIFICATIONS =====
export async function fetchNotifications(token) {
  return await apiCall("/notifications", {
    headers: authHeaders(token),
  });
}

export async function markNotificationAsRead(token, notificationId) {
  return await apiCall("/notifications", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({ notification_id: notificationId }),
  });
}

export async function markAllNotificationsAsRead(token) {
  return await apiCall("/notifications", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({ mark_all: true }),
  });
}

// ===== BADGES API =====
export async function fetchBadges() {
  try {
    const data = await apiCall('/badges');
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.warn("Failed to fetch badges:", error);
    return [];
  }
}

export const createBadge = async (token, badgeData) => {
  return await apiCall("/admin/badges", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(badgeData),
  });
};

export const updateBadge = async (token, id, badgeData) => {
  return await apiCall(`/admin/badges/${id}`, {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify(badgeData),
  });
};

export const deleteBadge = async (token, id) => {
  return await apiCall(`/admin/badges/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
};


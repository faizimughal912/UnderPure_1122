// Updated routes for inventory support
import { createBrowserRouter, Navigate, useRouteError } from "react-router";
import { lazy, Suspense, useEffect, useState } from "react";
import { Root } from "./components/layout/Root";
import { useAuthStore } from "./store/authStore";

// Standard Resilient Loader (Timestamp-based to prevent infinite loops & session locking)
const load = (factory) => lazy(() => 
  factory()
    .then(module => {
      return { default: module.default || Object.values(module)[0] };
    })
    .catch(error => {
      const errMsg = String(error?.message || error || "");
      const isChunkLoadFailed = 
        errMsg.includes("Failed to fetch") ||
        errMsg.includes("Failed to load") ||
        errMsg.includes("dynamically imported module") ||
        errMsg.includes("MIME type") ||
        error?.name === "TypeError";
        
      if (isChunkLoadFailed) {
        try {
          const lastReload = sessionStorage.getItem("last-chunk-reload-time");
          const now = Date.now();
          
          // Only reload if we haven't auto-reloaded in the last 15 seconds to prevent infinite loops
          if (!lastReload || (now - parseInt(lastReload, 10) > 15000)) {
            sessionStorage.setItem("last-chunk-reload-time", now.toString());
            
            // Force a cache-busting reload to pull the latest index.html from the server
            const url = new URL(window.location.href);
            url.searchParams.set("cb", now.toString());
            window.location.replace(url.toString());
            
            return new Promise(() => {}); // Return a pending promise to halt rendering while reloading
          }
        } catch (e) {}
      }
      throw error;
    })
);

function RootErrorBoundary() {
  const error = useRouteError();
  console.error("Router error boundary caught error:", error);
  const [throttled, setThrottled] = useState(false);

  useEffect(() => {
    try {
      const lastReload = sessionStorage.getItem("last-chunk-reload-time");
      const now = Date.now();
      
      if (!lastReload || (now - parseInt(lastReload, 10) > 10000)) {
        sessionStorage.setItem("last-chunk-reload-time", now.toString());
        const url = new URL(window.location.href);
        url.searchParams.set("cb", now.toString());
        window.location.replace(url.toString());
      } else {
        setThrottled(true);
      }
    } catch (e) {
      setThrottled(true);
    }
  }, []);

  const handleManualReload = () => {
    try {
      sessionStorage.removeItem("last-chunk-reload-time");
      const url = new URL(window.location.href);
      url.searchParams.delete("cb");
      window.location.replace(url.toString());
    } catch (e) {
      window.location.reload();
    }
  };

  if (throttled) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-ivory p-6 text-center">
        <h1 className="font-['Cormorant_Garamond'] text-3xl font-medium text-red-400 mb-4">Application Error</h1>
 <p className="text-warm-gray text-sm font-['Montserrat'] max-w-md mb-6 leading-relaxed">
 {error?.message || String(error || "An unexpected error occurred while loading this page.")}
 </p>
 <button
 onClick={handleManualReload}
 className="bg-brand text-surface-base px-6 py-3 text-xs tracking-widest uppercase font-['Montserrat'] font-bold hover:bg-brand-hover transition-colors rounded-sm"
 >
 Reload Page
 </button>
 </div>
 );
 }

 return (
 <div className="flex flex-col items-center justify-center min-h-screen text-ivory p-6 text-center">
      <h1 className="font-['Cormorant_Garamond'] text-3xl font-medium text-brand mb-4">Updating Store Assets...</h1>
 <p className="text-warm-gray text-sm font-['Montserrat']">Please wait while we refresh the application to the latest version.</p>
 </div>
 );
}

const HomePage = load(() => import("./pages/HomePage"));
const ShopPage = load(() => import("./pages/ShopPage"));
const ProductDetailPage = load(() => import("./pages/ProductDetailPage"));
const AuthPage = load(() => import("./pages/AuthPage"));
const AccountPage = load(() => import("./pages/AccountPage"));
const CheckoutPage = load(() => import("./pages/CheckoutPage"));
const NotFoundPage = load(() => import("./pages/NotFoundPage"));

// Support
const SizeGuide = load(() => import("./pages/support/SizeGuide"));
const ShippingReturns = load(() => import("./pages/support/ShippingReturns"));
const CareInstructions = load(() => import("./pages/support/CareInstructions"));
const FAQ = load(() => import("./pages/support/FAQ"));
const ContactUs = load(() => import("./pages/support/ContactUs"));
const PrivacyPolicy = load(() => import("./pages/support/PolicyPages").then(m => ({ default: m.PrivacyPolicy })));
const TermsOfService = load(() => import("./pages/support/PolicyPages").then(m => ({ default: m.TermsOfService })));
const CookiePolicy = load(() => import("./pages/support/PolicyPages").then(m => ({ default: m.CookiePolicy })));

// Admin
const AdminLogin = load(() => import("./pages/admin/AdminLogin"));
const AdminLayout = load(() => import("./pages/admin/AdminLayout"));
const AdminDashboard = load(() => import("./pages/admin/AdminDashboard"));
const AdminProducts = load(() => import("./pages/admin/AdminProducts"));
const AdminCategories = load(() => import("./pages/admin/AdminCategories")); 
const AdminInventory = load(() => import("./pages/admin/AdminInventory"));
const AdminOrders = load(() => import("./pages/admin/AdminOrders"));
const AdminCustomers = load(() => import("./pages/admin/AdminCustomers"));
const AdminAnalytics = load(() => import("./pages/admin/AdminAnalytics"));
const AdminContent = load(() => import("./pages/admin/AdminContent"));
const AdminSettings = load(() => import("./pages/admin/AdminSettings"));
const AdminPromotions = load(() => import("./pages/admin/AdminPromotions"));
const AdminReviews = load(() => import("./pages/admin/AdminReviews"));
const AdminBadges = load(() => import("./pages/admin/AdminBadges"));
const AdminSupport = load(() => import("./pages/admin/AdminSupport"));
const OrderTrackingPage = load(() => import("./pages/OrderTrackingPage"));

const withSuspense = (Component) => (
 <Suspense fallback={<div className="flex items-center justify-center min-h-screen text-brand">Loading...</div>}>
    <Component />
  </Suspense>
);

function AdminPrivateRoute({ children }) {
  const { isAuthenticated, user } = useAuthStore();
  const isAdmin = isAuthenticated && (user?.isAdmin || user?.role === 'admin' || user?.is_admin);

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Root,
    errorElement: <RootErrorBoundary />,
    children: [
      { index: true, element: withSuspense(HomePage) },
      { path: "shop", element: withSuspense(ShopPage) },
      { path: "product/:slug", element: withSuspense(ProductDetailPage) },
      { path: "auth", element: withSuspense(AuthPage) },
      { path: "account", element: withSuspense(AccountPage) },
      { path: "account/:tab", element: withSuspense(AccountPage) },
      { path: "checkout", element: withSuspense(CheckoutPage) },
      { path: "account/orders/:orderId/track", element: withSuspense(OrderTrackingPage) },

      // Support Routes
      { path: "size-guide", element: withSuspense(SizeGuide) },
      { path: "shipping-returns", element: withSuspense(ShippingReturns) },
      { path: "care-instructions", element: withSuspense(CareInstructions) },
      { path: "faq", element: withSuspense(FAQ) },
      { path: "contact-us", element: withSuspense(ContactUs) },
      { path: "privacy-policy", element: withSuspense(PrivacyPolicy) },
      { path: "terms-service", element: withSuspense(TermsOfService) },
      { path: "cookie-policy", element: withSuspense(CookiePolicy) },
      { path: "admin/login", element: <AdminPrivateRoute>{withSuspense(AdminLogin)}</AdminPrivateRoute> },
      {
        path: "admin",
        element: <AdminPrivateRoute>{withSuspense(AdminLayout)}</AdminPrivateRoute>,
        children: [
          { path: "inventory", element: withSuspense(AdminInventory) },
          { index: true, element: withSuspense(AdminDashboard) },
          { path: "products", element: withSuspense(AdminProducts) },
          { path: "categories", element: withSuspense(AdminCategories) },
          { path: "orders", element: withSuspense(AdminOrders) },
          { path: "customers", element: withSuspense(AdminCustomers) },
          { path: "analytics", element: withSuspense(AdminAnalytics) },
          { path: "content", element: withSuspense(AdminContent) },
          { path: "settings", element: withSuspense(AdminSettings) },
          { path: "promotions", element: withSuspense(AdminPromotions) },
          { path: "reviews", element: withSuspense(AdminReviews) },
          { path: "badges", element: withSuspense(AdminBadges) },
          { path: "support", element: withSuspense(AdminSupport) },
        ],
      },
      { path: "*", element: withSuspense(NotFoundPage) },
    ],
  },
]);
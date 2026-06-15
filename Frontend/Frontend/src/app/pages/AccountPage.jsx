import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import {
  Package,
  Heart,
  User,
  LogOut,
  ChevronRight,
  ShoppingBag,
  Clock,
  CheckCircle,
  Truck,
  XCircle,
  AlertTriangle,
  Navigation,
  Bell
} from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { fetchOrders, fetchWishlist, fetchProducts, fetchMe, fetchNotifications, markNotificationAsRead, markAllNotificationsAsRead } from "../lib/api";
import { ProductCard } from "../components/shop/ProductCard";
import { toast } from "sonner";
import { MOCK_PRODUCTS } from "../lib/mockData";

const TABS = [
  { id: "orders", label: "Orders", icon: Package },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "wishlist", label: "Wishlist", icon: Heart },
  { id: "profile", label: "Profile", icon: User },
];

const STATUS_META = {
  pending: { label: "Pending", color: "text-yellow-400", icon: Clock },
  processing: { label: "Processing", color: "text-blue-400", icon: Clock },
  shipped: { label: "Shipped", color: "text-brand", icon: Truck },
  delivered: { label: "Delivered", color: "text-green-400", icon: CheckCircle },
  cancelled: { label: "Cancelled", color: "text-red-400", icon: XCircle },
};

export function AccountPage() {
  const { tab } = useParams();
  const navigate = useNavigate();
  const { user, token, isAuthenticated, logout, updateUser } = useAuthStore();
  const [activeTab, setActiveTab] = useState(tab || "orders");
  const [orders, setOrders] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [wishlistProducts, setWishlistProducts] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  // Custom Logout Confirm Modal State
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/auth", { state: { from: "/account" } });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (tab) setActiveTab(tab);
  }, [tab]);

  useEffect(() => {
    if (!isAuthenticated || !token) return;
    setLoading(true);
    Promise.all([
      fetchOrders(token).catch(() => []),
      fetchWishlist(token).catch(() => []),
      fetchProducts().catch(() => MOCK_PRODUCTS),
      fetchMe(token).catch(() => null),
      fetchNotifications(token).catch(() => ({ unread_count: 0, notifications: [] })),
    ])
      .then(([o, w, p, freshUser, notifs]) => {
        setOrders(o);
        setWishlistIds(w);
        setAllProducts(p);
        setWishlistProducts(p.filter((prod) => w.includes(prod.id)));
        if (freshUser) {
          updateUser(freshUser);
        }
        if (notifs) {
          setNotifications(notifs.notifications || []);
          setUnreadCount(notifs.unread_count || 0);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isAuthenticated, token]);

  const handleNotificationClick = async (notif) => {
    if (Number(notif.is_read) === 0) {
      try {
        await markNotificationAsRead(token, notif.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, is_read: 1, read_at: new Date().toISOString() } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch (err) {
        console.error("Failed to mark notification as read:", err);
      }
    }
    if (notif.link) {
      navigate(notif.link);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllNotificationsAsRead(token);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1, read_at: new Date().toISOString() })));
      setUnreadCount(0);
      toast.success("All notifications marked as read");
    } catch (err) {
      console.error("Failed to mark all as read:", err);
      toast.error("Failed to mark notifications as read");
    }
  };

  const confirmLogout = () => {
    logout();
    toast.success("Signed out successfully");
    setLogoutConfirmOpen(false);
    navigate("/");
  };

  const handleTabChange = (id) => {
    setActiveTab(id);
    navigate(`/account/${id}`);
  };

  if (!isAuthenticated || !user) return null;

  return (
    <div className="min-h-screen w-full overflow-x-hidden relative">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 md:py-16 w-full">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-5 sm:gap-0 mb-8 sm:mb-12">
          <div className="w-full">
            <p className="text-brand text-[10px] sm:text-xs md:text-[11px] tracking-[0.3em] uppercase font-['Montserrat'] mb-1.5 sm:mb-2 font-bold">
              My Account
            </p>
            <h1 className="font-['Cormorant_Garamond'] text-3xl sm:text-4xl md:text-5xl font-medium text-ivory truncate w-full pr-2">
              Welcome, {user.name.split(" ")[0]}
            </h1>
          </div>
          <div className="flex items-center gap-3 sm:gap-4 w-full sm:w-auto shrink-0">
            {(user.isAdmin || user.role === 'admin' || user.is_admin) && (
              <Link
                to="/admin"
                className="text-[10px] sm:text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-brand border border-brand/40 px-3 py-2.5 sm:px-4 sm:py-3 hover:bg-brand/10 transition-colors text-center flex-1 sm:flex-none rounded-sm"
              >
                Admin Panel
              </Link>
            )}
            <button
              onClick={() => setLogoutConfirmOpen(true)}
              className="flex items-center justify-center gap-2 text-[10px] sm:text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-warm-gray border border-warm-gray/30 sm:border-transparent px-3 py-2.5 sm:px-2 sm:py-2 hover:text-red-400 hover:border-red-400/30 sm:hover:border-transparent transition-colors flex-1 sm:flex-none rounded-sm"
            >
              <LogOut size={14} className="sm:w-[16px] sm:h-[16px]" strokeWidth={2} />
              Sign Out
            </button>
          </div>
        </div>

        <div className="flex flex-col md:grid md:grid-cols-[220px_1fr] lg:grid-cols-[250px_1fr] gap-6 md:gap-10 lg:gap-12 w-full">
          {/* Sidebar / Top Tabs (Swipeable on mobile) */}
          <div className="overflow-x-auto overscroll-x-contain pb-1 md:pb-0 scrollbar-hide md:overflow-visible border-b border-brand/20 md:border-b-0 mb-2 md:mb-0 -mx-4 px-4 md:mx-0 md:px-0 w-screen md:w-auto">
            <nav className="flex md:flex-col gap-2 md:gap-1.5 min-w-max md:min-w-0">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => handleTabChange(t.id)}
                  className={`flex items-center justify-center md:justify-start gap-2 sm:gap-3 px-4 py-3 md:px-5 md:py-3.5 text-[10px] sm:text-xs md:text-[13px] tracking-[0.15em] uppercase font-['Montserrat'] font-bold md:font-semibold transition-colors md:text-left rounded-sm md:rounded-r-none ${activeTab === t.id
                      ? "bg-brand/10 text-brand border-b-2 md:border-b-0 md:border-l-[3px] border-brand"
                      : "text-warm-gray hover:text-ivory border-b-2 md:border-b-0 md:border-l-[3px] border-transparent hover:bg-surface-2"
                    }`}
                >
                  <t.icon size={14} className="sm:w-[16px] sm:h-[16px] md:w-[18px] md:h-[18px]" strokeWidth={1.5} />
                  {t.label}
                  {t.id === "orders" && orders.length > 0 && (
                    <span className="ml-1.5 md:ml-auto text-[9px] sm:text-[10px] bg-brand/20 text-brand px-2 py-0.5 md:py-0.5 font-bold rounded-sm">
                      {orders.length}
                    </span>
                  )}
                  {t.id === "notifications" && unreadCount > 0 && (
                    <span className="ml-1.5 md:ml-auto text-[9px] sm:text-[10px] bg-red-500/20 text-red-400 px-2 py-0.5 md:py-0.5 font-bold rounded-sm">
                      {unreadCount}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          </div>

          {/* Content */}
          <div className="min-h-[400px] w-full">
            {/* ===== ORDERS ===== */}
            {activeTab === "orders" && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="w-full">
                <h2 className="font-['Cormorant_Garamond'] text-2xl sm:text-3xl md:text-4xl font-medium text-ivory mb-5 sm:mb-8">Order History</h2>
                {loading ? (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, i) => <div key={i} className="h-28 sm:h-32 md:h-36 bg-surface-3 animate-pulse rounded-sm" />)}
                  </div>
                ) : orders.length === 0 ? (
                  <div className="text-center py-16 sm:py-24 border border-brand/15 bg-surface-1 px-4 rounded-sm shadow-sm">
                    <ShoppingBag size={32} strokeWidth={1.5} className="text-brand/30 mx-auto mb-4 sm:w-[42px] sm:h-[42px]" />
                    <p className="font-['Cormorant_Garamond'] text-xl sm:text-2xl md:text-3xl font-medium text-ivory/80 mb-2">No orders yet</p>
                    <p className="text-[10px] sm:text-xs md:text-sm text-warm-gray font-['Montserrat'] mb-6 sm:mb-8">Your order history will appear here</p>
                    <Link to="/shop" className="text-[10px] sm:text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-brand border border-brand/40 px-6 sm:px-8 py-3.5 hover:bg-brand/10 transition-colors inline-block rounded-sm shadow-sm">Start Shopping</Link>
                  </div>
                ) : (
                  <div className="space-y-4 md:space-y-5">
                    {orders.map((order) => {
                      const meta = STATUS_META[order.status] || STATUS_META.pending;
                      const StatusIcon = meta.icon;
                      return (
                        <div key={order.id} className="border border-brand/15 bg-surface-1 p-4 sm:p-5 md:p-6 hover:border-brand/30 transition-colors rounded-sm shadow-sm w-full">
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 mb-4 border-b border-brand/15 pb-4">
                            <div>
                              <p className="text-[9px] sm:text-[10px] md:text-[11px] tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-warm-gray mb-1 sm:mb-1.5">Order #{String(order.id).toUpperCase()}</p>
                              <p className="text-[11px] sm:text-xs md:text-sm font-['Montserrat'] text-ivory font-medium">
                                {new Date(order.createdAt || order.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 self-start bg-surface-4 sm:bg-surface-2 px-2.5 py-1.5 rounded-sm border border-brand/10 shadow-sm">
                              <StatusIcon size={12} className={`${meta.color} sm:w-[14px] sm:h-[14px]`} />
                              <span className={`text-[9px] sm:text-[10px] tracking-[0.15em] uppercase font-['Montserrat'] font-bold ${meta.color}`}>{meta.label}</span>
                            </div>
                          </div>
                          <div className="space-y-2 sm:space-y-3 mb-4 sm:mb-5 w-full">
                            {order.items.map((item, i) => (
                              <div key={i} className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] sm:text-xs md:text-sm font-['Montserrat'] gap-1 sm:gap-0 w-full">
                                <span className="text-warm-gray font-medium truncate pr-2 w-full sm:w-auto flex-1">{item.productName} <span className="inline sm:inline">· {item.size} · {item.color}</span> × {item.quantity}</span>
                                <span className="text-ivory font-semibold shrink-0">Rs. {(Number(item.price || 0) * Number(item.quantity || 1)).toFixed(2)}</span>
                              </div>
                            ))}
                          </div>
                          <div className="flex items-center justify-between pt-3 sm:pt-4 border-t border-brand/15 w-full">
                            <Link
                              to={`/account/orders/${order.id}/track`}
                              className="flex items-center gap-1.5 text-[10px] sm:text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold text-brand hover:text-brand-hover transition-colors"
                            >
                              <Navigation size={13} className="sm:w-[15px] sm:h-[15px]" />
                              Track Order
                            </Link>
                            <span className="text-xs sm:text-sm md:text-base font-['Montserrat'] font-bold text-ivory">Rs. {Number(order.total || 0).toFixed(2)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            )}

            {/* ===== WISHLIST ===== */}
            {activeTab === "wishlist" && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="w-full">
                <h2 className="font-['Cormorant_Garamond'] text-2xl sm:text-3xl md:text-4xl font-medium text-ivory mb-5 sm:mb-8">My Wishlist</h2>
                {loading ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 md:gap-5 w-full">
                    {[...Array(4)].map((_, i) => <div key={i} className="aspect-[3/4] bg-surface-3 animate-pulse rounded-sm" />)}
                  </div>
                ) : wishlistProducts.length === 0 ? (
                  <div className="text-center py-16 sm:py-24 border border-brand/15 bg-surface-1 px-4 rounded-sm shadow-sm w-full">
                    <Heart size={32} strokeWidth={1.5} className="text-brand/30 mx-auto mb-4 sm:w-[42px] sm:h-[42px]" />
                    <p className="font-['Cormorant_Garamond'] text-xl sm:text-2xl md:text-3xl font-medium text-ivory/80 mb-2">No saved pieces</p>
                    <p className="text-[10px] sm:text-xs md:text-sm text-warm-gray font-['Montserrat'] mb-6 sm:mb-8">Save pieces you love by tapping the heart</p>
                    <Link to="/shop" className="text-[10px] sm:text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-brand border border-brand/40 px-6 sm:px-8 py-3.5 hover:bg-brand/10 transition-colors inline-block rounded-sm shadow-sm">Explore Collections</Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 md:gap-5 w-full">
                    {wishlistProducts.map((p) => (
                      <ProductCard
                        key={p.id} product={p} wishlistedIds={wishlistIds}
                        onWishlistChange={(ids) => { setWishlistIds(ids); setWishlistProducts(allProducts.filter((prod) => ids.includes(prod.id))); }}
                      />
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* ===== NOTIFICATIONS ===== */}
            {activeTab === "notifications" && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="w-full">
                <div className="flex items-center justify-between mb-5 sm:mb-8">
                  <h2 className="font-['Cormorant_Garamond'] text-2xl sm:text-3xl md:text-4xl font-medium text-ivory">Notifications</h2>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllAsRead}
                      className="text-[10px] sm:text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold text-brand hover:text-brand-hover transition-colors"
                    >
                      Mark all as read
                    </button>
                  )}
                </div>
                {loading ? (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, i) => <div key={i} className="h-20 bg-surface-3 animate-pulse rounded-sm" />)}
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="text-center py-16 sm:py-24 border border-brand/15 bg-surface-1 px-4 rounded-sm shadow-sm w-full">
                    <Bell size={32} strokeWidth={1.5} className="text-brand/30 mx-auto mb-4 sm:w-[42px] sm:h-[42px]" />
                    <p className="font-['Cormorant_Garamond'] text-xl sm:text-2xl md:text-3xl font-medium text-ivory/80 mb-2">All caught up!</p>
                    <p className="text-[10px] sm:text-xs md:text-sm text-warm-gray font-['Montserrat']">You don't have any notifications right now</p>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {notifications.map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() => handleNotificationClick(notif)}
                        className={`border p-4.5 sm:p-5 transition-all rounded-sm shadow-sm relative overflow-hidden flex items-start gap-4 cursor-pointer group ${
                          Number(notif.is_read) === 1
                            ? "border-brand/10 bg-[#0c0c0c]/40 hover:border-brand/25" 
                            : "border-brand/25 bg-[#12100f] hover:border-brand/40"
                        }`}
                      >
                        {/* Status Dot */}
                        {Number(notif.is_read) === 0 && (
                          <span className="absolute top-4 right-4 w-2 h-2 bg-brand rounded-full animate-pulse shadow-[0_0_8px_#d4a59a]" />
                        )}
                        
                        {/* Icon Wrapper */}
                        <div className={`p-2.5 rounded-sm shrink-0 ${Number(notif.is_read) === 0 ? "bg-brand/15 text-brand" : "bg-[#1f1f1f]/50 text-warm-gray"}`}>
                          <Bell size={18} strokeWidth={1.5} />
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0 pr-4">
                          <p className={`font-['Montserrat'] text-xs sm:text-[13px] tracking-wide mb-1 font-bold ${Number(notif.is_read) === 0 ? "text-ivory" : "text-[#b8adab]"}`}>
                            {notif.title}
                          </p>
                          <p className="font-['Montserrat'] text-[10px] sm:text-xs text-warm-gray leading-relaxed mb-2 font-medium">
                            {notif.message}
                          </p>
                          <span className="font-['Montserrat'] text-[9px] tracking-wider text-brand/60 uppercase font-bold">
                            {new Date(notif.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>

                        <ChevronRight size={16} className="text-warm-gray/40 group-hover:text-brand group-hover:translate-x-0.5 transition-all self-center shrink-0" />
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* ===== PROFILE ===== */}
            {activeTab === "profile" && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="w-full">
                <h2 className="font-['Cormorant_Garamond'] text-2xl sm:text-3xl md:text-4xl font-medium text-ivory mb-5 sm:mb-8">My Profile</h2>
                <div className="border border-brand/15 bg-surface-1 p-5 sm:p-6 md:p-8 space-y-4 sm:space-y-5 max-w-xl rounded-sm shadow-sm w-full">
                  {[
                    { label: "Full Name", value: user.name },
                    { label: "Email Address", value: user.email },
                    { label: "Member Since", value: (user.createdAt || user.created_at) ? new Date(user.createdAt || user.created_at).toLocaleDateString("en-GB", { month: "long", year: "numeric" }) : new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" }) },
                    { label: "Account Type", value: (user.isAdmin || user.role === 'admin' || user.is_admin) ? "Administrator" : "Member" },
                  ].map((row) => (
                    <div key={row.label} className="flex flex-col gap-1 pb-4 sm:pb-5 border-b border-brand/10 last:border-0 last:pb-0 w-full">
                      <p className="text-[9px] sm:text-[10px] tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-warm-gray">{row.label}</p>
                      <p className="text-xs sm:text-sm font-['Montserrat'] font-medium text-ivory break-words w-full">{row.value}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* CUSTOM LOGOUT CONFIRMATION MODAL */}
      <AnimatePresence>
        {logoutConfirmOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 w-full">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-surface-base/80 backdrop-blur-sm w-full" onClick={() => setLogoutConfirmOpen(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-[90%] sm:w-full md:max-w-md bg-surface-2 border border-brand/20 z-[60] p-6 sm:p-8 md:p-10 text-center rounded-sm shadow-2xl"
            >
              <LogOut size={48} className="mx-auto text-red-400 mb-4 sm:mb-5" strokeWidth={1.5} />
              <p className="font-['Cormorant_Garamond'] text-2xl sm:text-3xl md:text-4xl font-medium text-ivory mb-2 sm:mb-3">Sign Out?</p>
              <p className="text-xs sm:text-sm text-warm-gray font-['Montserrat'] mb-6 sm:mb-8 font-medium px-2">Are you sure you want to sign out of your account?</p>
              <div className="flex gap-2 sm:gap-3 md:gap-4 w-full">
                <button onClick={() => setLogoutConfirmOpen(false)} className="flex-1 bg-surface-4 border border-brand/20 text-ivory py-3 sm:py-3.5 md:py-4 text-[10px] sm:text-xs md:text-sm tracking-[0.15em] uppercase font-['Montserrat'] font-semibold md:font-bold hover:bg-surface-4 transition-colors rounded-sm">Cancel</button>
                <button onClick={confirmLogout} className="flex-1 bg-red-500/90 text-white py-3 sm:py-3.5 md:py-4 text-[10px] sm:text-xs md:text-sm tracking-[0.15em] uppercase font-['Montserrat'] font-bold md:font-bold hover:bg-red-500 transition-colors rounded-sm shadow-md">Yes, Sign Out</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
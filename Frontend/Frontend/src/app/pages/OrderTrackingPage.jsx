import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router";
import { motion } from "motion/react";
import {
  ArrowLeft,
  MapPin,
  Phone,
  Package,
  Truck,
  CheckCircle,
  Clock,
  XCircle,
  Loader2,
  RefreshCw,
  AlertTriangle,
  CircleDot,
} from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { fetchOrderTracking } from "../lib/api";
import { toast } from "sonner";

const STAGES = [
  { key: "pending", label: "Pending", icon: Clock, desc: "Order placed" },
  { key: "processing", label: "Processing", icon: Package, desc: "Preparing shipment" },
  { key: "shipped", label: "Shipped", icon: Truck, desc: "Out for delivery" },
  { key: "delivered", label: "Delivered", icon: CheckCircle, desc: "Order delivered" },
];

function getStageIndex(status) {
  const idx = STAGES.findIndex((s) => s.key === status);
  return idx === -1 ? 0 : idx;
}

function StageTimeline({ status, trackingError }) {
  const cancelled = status === "cancelled";
  const activeIndex = cancelled ? -1 : getStageIndex(status);

  return (
    <div className="w-full">
 <div className="relative flex items-start justify-between">
 {/* Connector line background */}
 <div className="absolute left-0 right-0 top-[11px] sm:top-[13px] h-[2px] bg-brand/15 -z-0 mx-4 sm:mx-6" />
 {/* Connector line active */}
 {!cancelled && activeIndex >= 0 && (
 <motion.div
 className="absolute left-0 top-[11px] sm:top-[13px] h-[2px] bg-brand -z-0 mx-4 sm:mx-6"
 initial={{ width: "0%" }}
 animate={{ width: `${(activeIndex / (STAGES.length - 1)) * 100}%` }}
 transition={{ duration: 0.6 }}
 />
 )}

 {STAGES.map((stage, i) => {
 const isActive = cancelled ? false : i <= activeIndex;
 const isCurrent = !cancelled && i === activeIndex;
 const Icon = stage.icon;
 return (
 <div key={stage.key} className="flex flex-col items-center gap-2 sm:gap-2.5 z-10 flex-1 min-w-0">
 <div
 className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center border transition-all duration-300 ${
 isActive
 ? "bg-brand border-brand text-surface-base"
 : "bg-surface-2 border-brand/20 text-warm-gray"
 } ${isCurrent ? "ring-2 ring-brand/30" : ""}`}
 >
 <Icon size={12} className="sm:w-[14px] sm:h-[14px]" strokeWidth={2.5} />
 </div>
 <div className="text-center">
 <p
 className={`text-[9px] sm:text-[10px] md:text-xs tracking-[0.1em] uppercase font-['Montserrat'] font-bold ${
 isActive ? "text-ivory" : "text-warm-gray"
 }`}
 >
 {stage.label}
 </p>
 <p
 className={`hidden sm:block text-[9px] font-['Montserrat'] mt-0.5 ${
 isActive ? "text-warm-gray/70" : "text-warm-gray/40"
 }`}
 >
 {stage.desc}
 </p>
 </div>
 </div>
 );
 })}
 </div>

 {cancelled && (
 <div className="mt-6 sm:mt-8 flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-sm p-3 sm:p-4">
 <XCircle size={18} className="text-red-400 shrink-0 sm:w-[22px] sm:h-[22px]" />
 <div>
 <p className="text-xs sm:text-sm font-['Montserrat'] font-bold text-red-400">Order Cancelled</p>
 <p className="text-[10px] sm:text-xs font-['Montserrat'] text-warm-gray">This order has been cancelled and will not be shipped.</p>
 </div>
 </div>
 )}

 {trackingError && !cancelled && (
 <div className="mt-4 sm:mt-6 flex items-center gap-2 text-warm-gray">
 <AlertTriangle size={14} className="text-yellow-500/70 shrink-0" />
 <p className="text-[10px] sm:text-xs font-['Montserrat']">{trackingError}</p>
 </div>
 )}
 </div>
 );
}

export default function OrderTrackingPage() {
 const { orderId } = useParams();
 const navigate = useNavigate();
 const { token, isAuthenticated } = useAuthStore();

 const [data, setData] = useState(null);
 const [loading, setLoading] = useState(true);
 const [refreshing, setRefreshing] = useState(false);
 const [error, setError] = useState(null);

 const load = async (showSpinner = true) => {
 if (showSpinner) setLoading(true);
 else setRefreshing(true);
 setError(null);
 try {
 const res = await fetchOrderTracking(token, orderId);
 setData(res);
 } catch (err) {
 setError(err.message || "Failed to load tracking");
 toast.error(err.message || "Failed to load tracking");
 } finally {
 setLoading(false);
 setRefreshing(false);
 }
 };

 useEffect(() => {
 if (!isAuthenticated || !token) {
 navigate("/auth", { state: { from: `/account/orders/${orderId}/track` } });
 return;
 }
 load();
 }, [orderId, token, isAuthenticated, navigate]);

 // Auto-refresh every 30 seconds
 useEffect(() => {
 if (!data) return;
 const interval = setInterval(() => {
 load(false);
 }, 30000);
 return () => clearInterval(interval);
 }, [data, orderId, token]);

 const handleRefresh = () => load(false);

 const order = data?.order;
 const tracking = data?.tracking;

 return (
 <div className=" min-h-screen w-full overflow-x-hidden">
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-8 sm:py-10 md:py-16 w-full">
        {/* Header */}
        <div className="flex items-center gap-3 sm:gap-4 mb-8 sm:mb-10">
          <button
            onClick={() => navigate("/account/orders")}
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center border border-brand/20 text-warm-gray hover:text-ivory hover:border-brand/40 transition-colors rounded-sm shrink-0"
          >
            <ArrowLeft size={16} className="sm:w-[18px] sm:h-[18px]" />
          </button>
          <div className="min-w-0">
            <p className="text-brand text-[10px] sm:text-xs tracking-[0.3em] uppercase font-['Montserrat'] font-bold mb-1">
              Order Tracking
            </p>
            <h1 className="font-['Cormorant_Garamond'] text-2xl sm:text-3xl md:text-4xl font-medium text-ivory truncate">
              #{String(order?.id || orderId).toUpperCase()}
            </h1>
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="ml-auto flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold text-warm-gray border border-brand/20 px-3 py-2 sm:px-4 sm:py-2.5 hover:text-ivory hover:border-brand/40 transition-colors rounded-sm disabled:opacity-50"
          >
            {refreshing ? (
              <Loader2 size={14} className="animate-spin sm:w-[16px] sm:h-[16px]" />
            ) : (
              <RefreshCw size={14} className="sm:w-[16px] sm:h-[16px]" />
            )}
            Refresh
          </button>
        </div>

        {loading && !data ? (
          <div className="space-y-4 sm:space-y-5">
            <div className="h-24 sm:h-28 bg-surface-3 animate-pulse rounded-sm" />
            <div className="h-48 sm:h-56 bg-surface-3 animate-pulse rounded-sm" />
            <div className="h-32 sm:h-40 bg-surface-3 animate-pulse rounded-sm" />
          </div>
        ) : error && !data ? (
          <div className="border border-brand/15 bg-surface-1 p-8 sm:p-12 text-center rounded-sm">
            <AlertTriangle size={32} strokeWidth={1.5} className="text-brand/30 mx-auto mb-4 sm:w-[42px] sm:h-[42px]" />
            <p className="font-['Cormorant_Garamond'] text-xl sm:text-2xl font-medium text-ivory/80 mb-2">Unable to load tracking</p>
            <p className="text-[10px] sm:text-xs text-warm-gray font-['Montserrat'] mb-6 sm:mb-8">{error}</p>
            <button
              onClick={() => load()}
              className="text-[10px] sm:text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-brand border border-brand/40 px-6 py-3 hover:bg-brand/10 transition-colors inline-block rounded-sm"
            >
              Try Again
            </button>
          </div>
        ) : order ? (
          <div className="space-y-6 sm:space-y-8">
            {/* Timeline */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="border border-brand/15 bg-surface-1 p-5 sm:p-7 md:p-8 rounded-sm"
            >
              <StageTimeline status={order.status} trackingError={tracking?.error} />
            </motion.div>

            {/* Order Summary */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.1 }}
              className="border border-brand/15 bg-surface-1 p-5 sm:p-6 md:p-8 rounded-sm"
            >
              <p className="text-[10px] sm:text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-warm-gray mb-4 sm:mb-5">
                Order Summary
              </p>
              <div className="space-y-3 sm:space-y-4">
                {(order.items || []).map((item, i) => (
                  <div key={i} className="flex items-center gap-3 sm:gap-4 bg-surface-2 p-2.5 sm:p-3 rounded-sm border border-brand/10">
                    <img
                      src={item.image_url || "https://images.unsplash.com/photo-1616422285623-14c1ebbd5b5b?q=80&w=2000"}
                      alt={item.product_name || "Product"}
                      loading="lazy"
                      width={48}
                      height={56}
                      className="w-10 h-12 sm:w-12 sm:h-14 object-cover bg-surface-4 shrink-0 rounded-sm border border-brand/10"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-['Montserrat'] font-semibold text-ivory truncate">
                        {item.product_name || "Unknown Product"}
                      </p>
                      <p className="text-[9px] sm:text-[10px] text-warm-gray font-['Montserrat']">
                        {item.color && `${item.color} · `}{item.size || "Standard"} × {item.quantity || 1}
                      </p>
                    </div>
                    <p className="text-xs sm:text-sm font-['Montserrat'] font-bold text-ivory shrink-0">
                      Rs. {(Number(item.price || 0) * Number(item.quantity || 1)).toFixed(0)}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-4 sm:mt-5 pt-3 sm:pt-4 border-t border-brand/10 flex items-center justify-between">
                <span className="text-[10px] sm:text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold text-warm-gray">Total</span>
                <span className="text-sm sm:text-base md:text-lg font-['Montserrat'] font-bold text-brand">Rs. {Number(order.total || 0).toFixed(0)}</span>
              </div>
            </motion.div>

            {/* Shipping & Live Tracking */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 md:gap-8">
              {/* Shipping Details */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.2 }}
                className="border border-brand/15 bg-surface-1 p-5 sm:p-6 md:p-7 rounded-sm"
              >
                <p className="text-[10px] sm:text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-warm-gray mb-4 sm:mb-5">
                  Shipping Details
                </p>
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex items-start gap-2.5 sm:gap-3">
                    <Package size={15} className="text-brand mt-0.5 shrink-0 sm:w-[18px] sm:h-[18px]" />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-['Montserrat'] font-bold text-ivory">
                        {order.shipping_name || "Customer"}
                      </p>
                      <p className="text-[10px] sm:text-xs text-warm-gray font-['Montserrat'] mt-0.5 truncate">
                        {order.shipping_email || "No email"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 sm:gap-3">
                    <MapPin size={15} className="text-brand mt-0.5 shrink-0 sm:w-[18px] sm:h-[18px]" />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-['Montserrat'] text-ivory">
                        {order.shipping_address || "No address"}
                      </p>
                      <p className="text-[10px] sm:text-xs text-warm-gray font-['Montserrat'] mt-0.5">
                        {order.shipping_city || ""}{order.shipping_zip ? `, ${order.shipping_zip}` : ""}
                      </p>
                    </div>
                  </div>
                  {order.shipping_phone && (
                    <div className="flex items-start gap-2.5 sm:gap-3">
                      <Phone size={15} className="text-brand mt-0.5 shrink-0 sm:w-[18px] sm:h-[18px]" />
                      <p className="text-xs sm:text-sm font-['Montserrat'] text-ivory">{order.shipping_phone}</p>
                    </div>
                  )}
                </div>
              </motion.div>

              {/* Live Courier Tracking */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.25 }}
                className="border border-brand/15 bg-surface-1 p-5 sm:p-6 md:p-7 rounded-sm"
              >
                <p className="text-[10px] sm:text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-warm-gray mb-4 sm:mb-5">
                  Live Courier Status
                </p>
                {tracking ? (
                  <div className="space-y-3 sm:space-y-4">
                    {tracking.tracking_number && (
                      <div className="flex items-center gap-2 bg-surface-2 border border-brand/10 rounded-sm p-2.5 sm:p-3">
                        <CircleDot size={14} className="text-brand shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[9px] sm:text-[10px] tracking-[0.15em] uppercase font-['Montserrat'] font-bold text-warm-gray">Tracking Number</p>
                          <p className="text-xs sm:text-sm font-['Montserrat'] font-bold text-ivory truncate">{tracking.tracking_number}</p>
                        </div>
                      </div>
                    )}
                    {tracking.current_status && (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] sm:text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold text-warm-gray">Current Status:</span>
                        <span className="text-xs sm:text-sm font-['Montserrat'] font-bold text-brand">{tracking.current_status}</span>
                      </div>
                    )}
                    {tracking.status_message && (
                      <p className="text-[10px] sm:text-xs text-warm-gray font-['Montserrat'] leading-relaxed">{tracking.status_message}</p>
                    )}
                    {tracking.destination_city && (
                      <div className="flex items-center gap-2 text-warm-gray">
                        <MapPin size={12} />
                        <span className="text-[10px] sm:text-xs font-['Montserrat']">{tracking.destination_city}</span>
                      </div>
                    )}
                    {tracking.riderName && (
                      <div className="flex items-center gap-2 text-warm-gray">
                        <Truck size={12} />
                        <span className="text-[10px] sm:text-xs font-['Montserrat']">Rider: {tracking.riderName} {tracking.riderPhone ? `(${tracking.riderPhone})` : ""}</span>
                      </div>
                    )}
                    {tracking.error && (
                      <div className="flex items-start gap-2 text-yellow-500/80">
                        <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                        <p className="text-[10px] sm:text-xs font-['Montserrat']">{tracking.error}</p>
                      </div>
                    )}

                    {/* History */}
                    {tracking.history && tracking.history.length > 0 && (
                      <div className="mt-2 pt-3 border-t border-brand/10">
                        <p className="text-[9px] sm:text-[10px] tracking-[0.15em] uppercase font-['Montserrat'] font-bold text-warm-gray mb-2 sm:mb-3">Status History</p>
                        <div className="space-y-2.5 sm:space-y-3 max-h-64 overflow-y-auto pr-1">
                          {tracking.history.map((h, idx) => (
                            <div key={idx} className="flex gap-2.5 sm:gap-3">
                              <div className="flex flex-col items-center gap-1 pt-1">
                                <div className="w-2 h-2 rounded-full bg-brand/40" />
                                {idx !== tracking.history.length - 1 && <div className="w-[1px] flex-1 bg-brand/10" />}
                              </div>
                              <div className="pb-1 min-w-0">
                                <p className="text-[10px] sm:text-xs font-['Montserrat'] font-semibold text-ivory">{h.message || h.status}</p>
                                {h.date && (
                                  <p className="text-[9px] sm:text-[10px] text-warm-gray/60 font-['Montserrat'] mt-0.5">
                                    {new Date(h.date).toLocaleString("en-GB", {
                                      day: "numeric", month: "short", year: "numeric",
                                      hour: "2-digit", minute: "2-digit",
                                    })}
                                  </p>
                                )}
                                {h.city && <p className="text-[9px] sm:text-[10px] text-warm-gray/60 font-['Montserrat']">{h.city}</p>}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-6 sm:py-8">
                    <Package size={28} strokeWidth={1.5} className="text-brand/20 mx-auto mb-3 sm:w-[34px] sm:h-[34px]" />
                    <p className="text-xs sm:text-sm font-['Montserrat'] text-warm-gray font-medium">No tracking available yet</p>
                    <p className="text-[10px] sm:text-xs text-warm-gray/50 font-['Montserrat'] mt-1">Tracking info will appear once your order is shipped.</p>
                  </div>
                )}
              </motion.div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

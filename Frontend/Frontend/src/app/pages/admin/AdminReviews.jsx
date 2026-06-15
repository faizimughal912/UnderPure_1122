import { useState, useEffect } from "react";
import { useAuthStore } from "../../store/authStore";
import { fetchAdminReviews, toggleReviewStatus, deleteAdminReview } from "../../lib/api";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import { VideoPlayer } from "../../components/ui/VideoPlayer";
import {
  Star,
  Trash2,
  Eye,
  EyeOff,
  Search,
  Filter,
  Loader2,
  Award,
  ShoppingBag,
  Image as ImageIcon,
  Film,
  ExternalLink,
  MessageSquare
} from "lucide-react";

export default function AdminReviews() {
  const { token } = useAuthStore();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all"); // 'all', 'service', 'product', 'disabled'
  const [togglingId, setTogglingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [reviewToDelete, setReviewToDelete] = useState(null);

  useEffect(() => {
    loadReviews();
  }, [token]);

  const loadReviews = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminReviews(token);
      setReviews(data || []);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load reviews.");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (review) => {
    setTogglingId(review.id);
    try {
      const res = await toggleReviewStatus(token, review.id);
      toast.success(res.message || "Review status updated.");
      setReviews((prev) =>
        prev.map((r) => (r.id === review.id ? { ...r, is_disabled: res.is_disabled } : r))
      );
    } catch (error) {
      toast.error(error.message || "Failed to update review status.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteReview = (reviewId) => {
    setReviewToDelete(reviewId);
    setShowDeleteConfirm(true);
  };

  const executeDeleteReview = async () => {
    if (!reviewToDelete) return;
    const reviewId = reviewToDelete;
    setReviewToDelete(null);
    setShowDeleteConfirm(false);
    setDeletingId(reviewId);
    try {
      await deleteAdminReview(token, reviewId);
      toast.success("Review deleted successfully.");
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    } catch (error) {
      toast.error(error.message || "Failed to delete review.");
    } finally {
      setDeletingId(null);
    }
  };

  // Stats computation
  const totalCount = reviews.length;
  const disabledCount = reviews.filter((r) => Number(r.is_disabled) === 1).length;
  const activeCount = totalCount - disabledCount;
  const serviceCount = reviews.filter((r) => !r.product_id).length;
  const productCount = totalCount - serviceCount;

  // Filter & Search logic
  const filteredReviews = reviews.filter((r) => {
    // Tab Filter
    if (activeTab === "service" && r.product_id) return false;
    if (activeTab === "product" && !r.product_id) return false;
    if (activeTab === "disabled" && Number(r.is_disabled) !== 1) return false;

    // Search Filter
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    const nameMatch = (r.user_name || "").toLowerCase().includes(query);
    const emailMatch = (r.user_email || "").toLowerCase().includes(query);
    const commentMatch = (r.comment || "").toLowerCase().includes(query);
    const productMatch = (r.product_name || "").toLowerCase().includes(query);
    
    return nameMatch || emailMatch || commentMatch || productMatch;
  });

  return (
    <div className="space-y-6 sm:space-y-8 w-full max-w-7xl mx-auto px-1 sm:px-0">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-brand/15 pb-5">
        <div>
          <h1 className="font-['Cormorant_Garamond'] text-3xl sm:text-4xl font-medium text-ivory">Manage Reviews</h1>
          <p className="text-xs text-warm-gray font-['Montserrat'] mt-1">Approve, disable, and moderate user reviews and ratings.</p>
        </div>
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 w-full">
        {[
          { label: "Total Reviews", value: totalCount, subtitle: "All feedback received" },
          { label: "Active Reviews", value: activeCount, subtitle: "Visible to customers", color: "text-brand" },
          { label: "Disabled Reviews", value: disabledCount, subtitle: "Hidden from site", color: "text-red-400" },
          { label: "Product / Service", value: `${productCount} / ${serviceCount}`, subtitle: "PDP vs Store reviews" },
        ].map((stat, i) => (
          <div key={i} className="bg-surface-1 border border-brand/10 p-5 rounded-sm flex flex-col justify-between h-28 shadow-sm">
            <span className="text-[10px] tracking-widest uppercase font-bold text-warm-gray/60">{stat.label}</span>
            <span className={`text-2xl sm:text-3xl font-light leading-none my-1 font-['Cormorant_Garamond'] ${stat.color || 'text-ivory'}`}>
              {stat.value}
            </span>
            <span className="text-[9px] text-warm-gray font-medium font-['Montserrat']">{stat.subtitle}</span>
          </div>
        ))}
      </div>

      {/* Controls & Filters Bar */}
      <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4 bg-surface-1 border border-brand/10 p-4 rounded-sm">
        {/* Filters Tabs */}
        <div className="flex flex-wrap gap-1">
          {[
            { id: "all", label: "All Reviews", count: totalCount },
            { id: "service", label: "Overall Service", count: serviceCount },
            { id: "product", label: "Product PDP", count: productCount },
            { id: "disabled", label: "Disabled", count: disabledCount },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-[10px] uppercase font-bold tracking-wider rounded-sm transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === tab.id
                  ? "bg-brand text-surface-base"
                  : "bg-transparent text-warm-gray hover:text-surface-base hover:bg-brand/5"
              }`}
            >
              {tab.label}
              <span className={`px-1.5 py-0.5 rounded-full text-[9px] ${activeTab === tab.id ? 'bg-surface-base/15 text-surface-base' : 'bg-brand/10 text-brand'}`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative max-w-md w-full">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-warm-gray" />
          <input
            type="text"
            placeholder="Search by ID, Product, or Customer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-surface-base border border-brand/20 focus:border-brand/50 text-xs text-ivory font-['Montserrat'] p-3.5 pl-10 outline-none rounded-sm transition-colors"
          />
        </div>
      </div>

      {/* Reviews Table / Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 bg-surface-1 border border-brand/10 rounded-sm">
          <Loader2 size={32} className="animate-spin text-brand mb-4" />
          <p className="text-xs uppercase tracking-widest text-warm-gray font-bold">Loading reviews list...</p>
        </div>
      ) : filteredReviews.length === 0 ? (
        <div className="py-20 text-center bg-surface-1 border border-brand/10 rounded-sm">
          <MessageSquare size={48} className="mx-auto text-warm-gray/40 mb-4" />
          <p className="text-ivory font-medium text-sm font-['Cormorant_Garamond']">No reviews found</p>
          <p className="text-xs text-warm-gray mt-1 font-['Montserrat']">Try clearing search parameters or selected filters.</p>
        </div>
      ) : (
        <div className="bg-surface-1 border border-brand/10 rounded-sm overflow-hidden shadow-md">
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead className="w-full">
                <tr className="border-b border-brand/15 bg-surface-1 text-warm-gray text-[10px] sm:text-xs tracking-wider uppercase font-bold">
                  <th className="py-4.5 px-6 w-1/4">Customer</th>
                  <th className="py-4.5 px-6 w-[12%]">Target</th>
                  <th className="py-4.5 px-6 w-[12%]">Rating</th>
                  <th className="py-4.5 px-6 w-1/3">Comment & Media</th>
                  <th className="py-4.5 px-6 w-[12%]">Status</th>
                  <th className="py-4.5 px-6 w-[10%] text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand/10 text-xs sm:text-sm font-['Montserrat']">
                {filteredReviews.map((review) => (
                  <tr
                    key={review.id}
                    className={`hover:bg-brand/2 transition-colors ${
                      Number(review.is_disabled) === 1 ? "bg-red-950/5 opacity-80" : ""
                    }`}
                  >
                    {/* Customer */}
                    <td className="py-4.5 px-6">
                      <div className="flex flex-col">
                        <span className="font-semibold text-ivory">{review.user_name || "Guest User"}</span>
                        <span className="text-[10px] text-warm-gray mt-0.5">{review.user_email}</span>
                        <span className="text-[9px] text-warm-gray/70 mt-1">
                          {new Date(review.created_at).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric"
                          })}
                        </span>
                      </div>
                    </td>

                    {/* Target (Overall / Product) */}
                    <td className="py-4.5 px-6">
                      {review.product_id ? (
                        <div className="flex flex-col items-start gap-1">
                          <span className="inline-flex items-center gap-1 bg-brand/10 border border-brand/25 text-brand px-2 py-0.5 rounded-sm text-[9px] font-bold uppercase tracking-wider shrink-0">
                            <ShoppingBag size={10} /> Product
                          </span>
                          <a
                            href={`/product/${review.product_slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[10px] text-warm-gray hover:underline hover:text-brand truncate max-w-[140px] inline-flex items-center gap-0.5 mt-1 font-medium"
                          >
                            {review.product_name} <ExternalLink size={8} />
                          </a>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-surface-2 border border-brand/20 text-ivory px-2 py-0.5 rounded-sm text-[9px] font-bold uppercase tracking-wider shrink-0">
                          <Award size={10} /> Store
                        </span>
                      )}
                    </td>

                    {/* Rating */}
                    <td className="py-4.5 px-6">
                      <div className="flex gap-0.5 text-brand">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            size={12}
                            className={i < review.rating ? "fill-brand text-brand" : "text-warm-gray/30"}
                            strokeWidth={1}
                          />
                        ))}
                      </div>
                    </td>

                    {/* Comment & Media */}
                    <td className="py-4.5 px-6">
                      <div className="space-y-3">
                        <p className="text-warm-gray italic leading-relaxed break-words whitespace-pre-line pr-4">
                          "{review.comment || "No comment left."}"
                        </p>
                        
                        {/* Media attachment representation */}
                        {review.media_url && (
                          <div className="relative rounded-sm overflow-hidden border border-brand/15 max-w-[200px] bg-black shadow-inner">
                            {review.media_type === "video" ? (
                              <VideoPlayer
                                src={review.media_url}
                                className="w-full max-h-[110px]"
                              />
                            ) : (
                              <img
                                src={review.media_url}
                                alt="Attachment"
                                loading="lazy"
                                className="w-full max-h-[110px] object-cover cursor-pointer hover:opacity-90 transition-opacity"
                                onClick={() => window.open(review.media_url, "_blank")}
                              />
                            )}
                            <div className="absolute top-1 right-1 bg-black/75 px-1.5 py-0.5 rounded-sm text-[8px] uppercase tracking-wider font-bold text-ivory flex items-center gap-1 backdrop-blur-sm">
                              {review.media_type === "video" ? <Film size={10} /> : <ImageIcon size={10} />}
                              {review.media_type}
                            </div>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-4.5 px-6">
                      {Number(review.is_disabled) === 1 ? (
                        <span className="inline-flex items-center gap-1 bg-red-500/10 border border-red-500/35 text-red-400 px-2.5 py-1 rounded-sm text-[9px] font-bold uppercase tracking-wider shrink-0">
                          <EyeOff size={10} /> Disabled
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-green-500/10 border border-green-500/35 text-green-400 px-2.5 py-1 rounded-sm text-[9px] font-bold uppercase tracking-wider shrink-0">
                          <Eye size={10} /> Approved
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-4.5 px-6 text-right">
                      <div className="flex gap-2 justify-end">
                        {/* Toggle Status Button */}
                        <button
                          onClick={() => handleToggleStatus(review)}
                          disabled={togglingId === review.id}
                          title={Number(review.is_disabled) === 1 ? "Approve Review" : "Disable Review"}
                          className={`p-2 rounded-sm border hover:scale-105 active:scale-95 transition-all cursor-pointer ${
                            Number(review.is_disabled) === 1
                              ? "bg-green-500/10 border-green-500/30 text-green-400 hover:bg-green-500 hover:text-black"
                              : "bg-surface-2 border-brand/30 text-brand hover:bg-brand hover:text-surface-base"
                          }`}
                        >
                          {togglingId === review.id ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : Number(review.is_disabled) === 1 ? (
                            <Eye size={13} />
                          ) : (
                            <EyeOff size={13} />
                          )}
                        </button>

                        {/* Delete Button */}
                        <button
                          onClick={() => handleDeleteReview(review.id)}
                          disabled={deletingId === review.id}
                          title="Delete Review"
                          className="p-2 rounded-sm border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white hover:scale-105 active:scale-95 transition-all cursor-pointer"
                        >
                          {deletingId === review.id ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <Trash2 size={13} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Custom Deletion Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-surface-2 border border-brand/15 max-w-[380px] w-full p-8 rounded-sm shadow-2xl text-center font-['Montserrat']">
            <h3 className="font-['Cormorant_Garamond'] text-2xl font-medium text-ivory mb-2">
              Delete Review?
            </h3>
            <p className="text-warm-gray text-xs leading-relaxed mb-6 font-medium">
              This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setReviewToDelete(null);
                }}
                className="flex-1 py-3 text-[10px] tracking-widest font-bold uppercase text-ivory bg-transparent border border-brand/20 hover:border-brand/50 rounded-sm transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={executeDeleteReview}
                className="flex-1 py-3 text-[10px] tracking-widest font-bold uppercase text-white bg-red-500 hover:bg-red-600 rounded-sm transition-all shadow-md active:scale-[0.98] cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

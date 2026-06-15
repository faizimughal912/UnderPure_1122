import { useState, useEffect, useRef } from "react";
import { Star, ThumbsUp, Upload, Image as ImageIcon, Film, X, Loader2, Award } from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { fetchOverallReviews, postReview, deleteReview } from "../../lib/api";
import { VideoPlayer } from "../ui/VideoPlayer";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";

function StarRow({ rating, max = 5 }) {
  return (
    <div className="flex gap-0.5 sm:gap-1 justify-center sm:justify-start">
      {Array.from({ length: max }).map((_, i) => (
        <Star
          key={i}
          size={14}
          className={`sm:w-4 sm:h-4 w-3.5 h-3.5 ${i < rating ? "text-brand fill-brand" : "text-[#3a3a3a]"}`}
          strokeWidth={1}
        />
      ))}
    </div>
  );
}

export function OverallReviewsSection() {
  const { isAuthenticated, token, user } = useAuthStore();
  const [reviewsList, setReviewsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [avgRating, setAvgRating] = useState(0);

  // Review Form States
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [mediaBase64, setMediaBase64] = useState("");
  const [mediaType, setMediaType] = useState(""); // 'image' or 'video'
  const [mediaPreview, setMediaPreview] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showUserReview, setShowUserReview] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const fileInputRef = useRef(null);

  useEffect(() => {
    loadReviews();
  }, []);

  const loadReviews = async () => {
    setLoading(true);
    try {
      const data = await fetchOverallReviews();
      setReviewsList(data || []);
      
      if (data && data.length > 0) {
        const sum = data.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
        setAvgRating(sum / data.length);
      } else {
        setAvgRating(5); // Default fallback
      }
    } catch (error) {
      console.error("Failed to load overall reviews:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleMediaChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const isVideo = file.type.startsWith("video/");
    const limit = isVideo ? 4 * 1024 * 1024 : 2 * 1024 * 1024;
    const limitName = isVideo ? "4MB" : "2MB";

    if (file.size > limit) {
      toast.error(`File is too large. Select a ${isVideo ? 'video' : 'image'} under ${limitName} for faster uploading.`);
      return;
    }

    const type = isVideo ? "video" : "image";
    setMediaType(type);

    // Use Object URL for rendering preview to prevent DOM bloat and extension crashes
    const objectUrl = URL.createObjectURL(file);
    setMediaPreview(objectUrl);

    const reader = new FileReader();
    reader.onload = () => {
      setMediaBase64(reader.result);
    };
    reader.onerror = () => {
      toast.error("Failed to read file.");
    };
    reader.readAsDataURL(file);
  };

  const clearMedia = () => {
    if (mediaPreview && mediaPreview.startsWith("blob:")) {
      URL.revokeObjectURL(mediaPreview);
    }
    setMediaBase64("");
    setMediaType("");
    setMediaPreview("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };


  const userReview = isAuthenticated && user?.id
    ? reviewsList.find(r => Number(r.user_id) === Number(user.id))
    : null;

  const handleDeleteReview = () => {
    setShowDeleteConfirm(true);
  };

  const executeDeleteReview = async () => {
    setShowDeleteConfirm(false);
    setSubmitting(true);
    try {
      await deleteReview(token, "overall");
      toast.success("Review deleted successfully.");
      setComment("");
      setRating(5);
      clearMedia();
      loadReviews();
    } catch (error) {
      toast.error(error.message || "Failed to delete review.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditReviewClick = () => {
    if (!userReview) return;
    setComment(userReview.comment || "");
    setRating(userReview.rating || 5);
    if (userReview.media_url) {
      setMediaPreview(userReview.media_url);
      setMediaType(userReview.media_type || "image");
    } else {
      clearMedia();
    }
    setShowForm(true);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!isAuthenticated || !token) {
      toast.error("Please sign in to write a review.");
      return;
    }

    setSubmitting(true);
    try {
      const reviewPayload = {
        product_id: "overall",
        rating,
        comment: comment.trim(),
        media: mediaBase64 || null,
        media_type: mediaType || null
      };

      const res = await postReview(token, reviewPayload);
      toast.success(res.message || "Thank you! Overall service review posted.");
      
      // Reset Form
      setComment("");
      setRating(5);
      clearMedia();
      setShowForm(false);
      
      // Reload Reviews
      loadReviews();
    } catch (error) {
      toast.error(error.message || "Failed to submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="border-t border-brand/10 bg-surface-1 shadow-inner py-16 sm:py-20 md:py-24 px-4 sm:px-6 w-full overflow-hidden">
      <div className="max-w-7xl mx-auto w-full">
        
        {/* Header Block */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 sm:mb-12 border-b border-brand/15 pb-6 sm:pb-8 gap-6 sm:gap-0">
          <div className="text-center sm:text-left flex flex-col items-center sm:items-start w-full">
            <div className="flex items-center gap-2 mb-3 sm:mb-2">
              <Award size={18} className="text-brand sm:w-4 sm:h-4" />
              <p className="text-brand text-[10px] sm:text-[10px] tracking-[0.3em] uppercase font-['Montserrat'] font-bold">Store Ratings</p>
            </div>
            <h2 className="font-['Cormorant_Garamond'] text-4xl sm:text-4xl md:text-5xl font-medium text-ivory mb-1 sm:mb-0">Our Service Reviews</h2>
            <p className="text-warm-gray text-xs sm:text-sm font-['Montserrat'] mt-2 sm:mt-3">
              Overall score: <span className="text-ivory font-bold">{avgRating.toFixed(1)}/5.0</span> based on {reviewsList.length} store reviews
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full sm:w-auto mt-2 sm:mt-0">
            {isAuthenticated && userReview && (
              <button
                onClick={() => setShowUserReview(!showUserReview)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-transparent border border-brand/35 text-brand hover:bg-brand/10 px-6 py-3.5 sm:py-3 text-[11px] sm:text-xs tracking-widest uppercase font-['Montserrat'] font-bold transition-colors rounded-sm shadow-md shrink-0 active:scale-95 cursor-pointer"
              >
                {showUserReview ? "Hide Your Review" : "View Your Review"}
              </button>
            )}
            <button
              onClick={() => {
                if (!showForm && userReview) {
                  handleEditReviewClick();
                } else {
                  setShowForm(!showForm);
                }
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-brand text-surface-base px-6 py-3.5 sm:py-3 text-[11px] sm:text-xs tracking-widest uppercase font-['Montserrat'] font-bold hover:bg-brand-hover transition-colors rounded-sm shadow-md shrink-0 active:scale-95 cursor-pointer"
            >
              {showForm ? "Close Form" : (userReview ? "Edit Your Review" : "Review Our Service")}
            </button>
          </div>
        </div>

        {/* Submit Review Form Toggleable */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-surface-2 border border-brand/20 p-5 sm:p-6 md:p-8 rounded-sm shadow-xl mb-12 w-full max-w-4xl mx-auto"
            >
              <h3 className="font-['Cormorant_Garamond'] text-2xl font-medium text-ivory mb-4 border-b border-brand/10 pb-3">
                Rate Our Overall Store Service
              </h3>
              
              {isAuthenticated ? (
                <form onSubmit={handleSubmitReview} className="space-y-5">
                  <div>
                    <label className="block text-[10px] sm:text-xs tracking-wider uppercase font-['Montserrat'] font-bold text-warm-gray mb-2">
                      Rate Our Service:
                    </label>
                    <div className="flex gap-2 sm:gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(0)}
                          className="text-[#3a3a3a] hover:scale-110 transition-transform p-1 sm:p-0"
                        >
                          <Star
                            size={28}
                            className={
                              star <= (hoverRating || rating)
                                ? "text-brand fill-brand"
                                : "text-[#3a3a3a]"
                            }
                            strokeWidth={1}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] sm:text-xs tracking-wider uppercase font-['Montserrat'] font-bold text-warm-gray mb-2">
                      Review Comments:
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Help us improve. Tell us about your shopping, order placement, delivery, packaging, or customer service experience..."
                      className="w-full bg-surface-base border border-brand/20 focus:border-brand/50 text-xs sm:text-sm text-ivory font-['Montserrat'] p-3.5 sm:p-4 outline-none rounded-sm transition-colors resize-y placeholder-warm-gray/40"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] sm:text-xs tracking-wider uppercase font-['Montserrat'] font-bold text-warm-gray mb-2">
                      Attach Photo or Video (Optional):
                    </label>
                    
                    <div className="flex flex-wrap gap-4 items-center">
                      {!mediaPreview ? (
                        <label className="cursor-pointer flex flex-col items-center justify-center border border-dashed border-brand/30 bg-surface-base hover:border-brand/50 p-6 rounded-sm w-full max-w-[280px] group transition-all text-center">
                          <Upload size={22} className="text-warm-gray group-hover:text-brand mb-2 transition-colors" />
                          <span className="text-[10px] uppercase font-bold tracking-widest text-ivory mb-1">Upload Media</span>
                          <span className="text-[9px] text-warm-gray font-medium leading-relaxed">Image &lt; 2MB / Video &lt; 4MB</span>
                          <span className="text-[8px] text-brand/70 font-medium mt-1 leading-relaxed max-w-[200px]">Note: Video uploads can take 1-3 minutes depending on connection.</span>
                          <input
                            type="file"
                            ref={fileInputRef}
                            accept="image/*,video/*"
                            onChange={handleMediaChange}
                            className="hidden"
                          />
                        </label>
                      ) : (
                        <div className="relative group/preview rounded-sm border border-brand/30 overflow-hidden bg-black max-w-[280px] w-full aspect-[4/3] flex items-center justify-center shadow-lg">
                          {mediaType === "video" ? (
                            <video src={mediaPreview} className="w-full h-full object-cover" />
                          ) : (
                            <img src={mediaPreview} className="w-full h-full object-cover" alt="Review preview attachment" />
                          )}
                          
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/preview:opacity-100 transition-opacity flex items-center justify-center gap-2">
                            <span className="text-[10px] font-bold text-ivory uppercase tracking-widest bg-brand/20 border border-brand/40 px-2.5 py-1 rounded-sm backdrop-blur-sm flex items-center gap-1">
                              {mediaType === "video" ? <Film size={12} /> : <ImageIcon size={12} />}
                              {mediaType.toUpperCase()}
                            </span>
                            <button
                              type="button"
                              onClick={clearMedia}
                              className="bg-red-500 hover:bg-red-600 text-white rounded-full p-2 shadow-md transition-colors"
                            >
                              <X size={14} strokeWidth={3} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-brand/10 mt-6">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-brand text-surface-base px-8 py-4 sm:py-3.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider font-['Montserrat'] hover:bg-brand-hover transition-colors rounded-sm disabled:opacity-60 shadow-md active:scale-95"
                    >
                      {submitting ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          Uploading review... Please do not refresh
                        </>
                      ) : (
                        "Submit Store Review"
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="p-6 border border-dashed border-brand/20 bg-surface-base text-center rounded-sm">
                  <p className="text-xs sm:text-sm text-warm-gray font-['Montserrat'] italic mb-4">
                    Please sign in to your customer account to review our services.
                  </p>
                  <a
                    href="/auth"
                    className="inline-block bg-brand/10 border border-brand/30 text-brand hover:bg-brand hover:text-surface-base px-5 py-2.5 text-[10px] font-bold uppercase tracking-widest font-['Montserrat'] rounded-sm transition-colors"
                  >
                    Sign In Now
                  </a>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* User's Own Review Card (Allows Edit/Delete) */}
        {loading ? (
          <div className="max-w-md mx-auto mt-8 h-44 bg-surface-3 border border-brand/5 animate-pulse rounded-sm w-full" />
        ) : (
          showUserReview && isAuthenticated && userReview && (
            <div className="max-w-md mx-auto mt-8">
              <h4 className="text-[10px] tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-brand mb-4 text-center">Your Submitted Review</h4>
              <div className="bg-surface-2 border border-brand/20 p-5 sm:p-6 rounded-sm shadow-xl flex flex-col justify-between group/card transition-all duration-300">
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4 border-b border-brand/10 pb-3">
                    <span className="text-[11px] font-semibold text-ivory">
                      {userReview.user_name || "You"}
                    </span>
                    <StarRow rating={userReview.rating} />
                  </div>
                  
                  <p className="text-xs sm:text-sm text-warm-gray font-['Montserrat'] leading-relaxed mb-4">
                    "{userReview.comment}"
                  </p>
                </div>

                <div>
                  {/* Media Attachment preview */}
                  {userReview.media_url && (
                    <div className="mb-4 rounded-sm border border-brand/10 overflow-hidden bg-black w-full aspect-video flex items-center justify-center shrink-0 shadow-inner">
                      {userReview.media_type === "video" ? (
                        <VideoPlayer
                          src={userReview.media_url}
                          className="w-full h-full max-h-[160px]"
                        />
                      ) : (
                        <img
                          src={userReview.media_url}
                          alt="Your review attachment"
                          loading="lazy"
                          className="w-full h-full object-cover max-h-[160px] cursor-zoom-in"
                          onClick={() => window.open(userReview.media_url, "_blank")}
                        />
                      )}
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-3 sm:gap-2 border-t border-brand/10 pt-4 mt-4">
                    <div className="flex flex-col sm:flex-row w-full sm:w-auto gap-3 sm:gap-2">
                      <button
                        onClick={handleEditReviewClick}
                        className="w-full sm:w-auto bg-brand/10 border border-brand/30 text-brand hover:bg-brand hover:text-surface-base px-4 py-2.5 sm:py-1.5 text-[11px] sm:text-[10px] font-bold uppercase tracking-wider font-['Montserrat'] rounded-sm transition-colors cursor-pointer text-center"
                      >
                        Edit
                      </button>
                      <button
                        onClick={handleDeleteReview}
                        className="w-full sm:w-auto bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500 hover:text-white px-4 py-2.5 sm:py-1.5 text-[11px] sm:text-[10px] font-bold uppercase tracking-wider font-['Montserrat'] rounded-sm transition-colors cursor-pointer text-center"
                      >
                        Delete
                      </button>
                    </div>
                    <span className="text-[10px] sm:text-[9px] tracking-widest text-warm-gray uppercase font-bold text-center sm:text-right mt-2 sm:mt-0 flex items-center sm:justify-end flex-1">
                      {new Date(userReview.created_at).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric"
                      })}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )
        )}

      </div>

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
                onClick={() => setShowDeleteConfirm(false)}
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
    </section>
  );
}

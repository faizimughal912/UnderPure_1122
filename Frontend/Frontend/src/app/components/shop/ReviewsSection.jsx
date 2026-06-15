import { useState, useEffect, useRef } from "react";
import { Star, ThumbsUp, Upload, Image as ImageIcon, Film, X, Loader2 } from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { fetchProductReviews, postReview, deleteReview } from "../../lib/api";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import { VideoPlayer } from "../ui/VideoPlayer";

function StarRow({ rating, max = 5 }) {
  return (
    <div className="flex gap-0.5 sm:gap-1">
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

function RatingBar({ label, percent }) {
  return (
    <div className="flex items-center gap-3 sm:gap-4 w-full">
      <span className="text-[10px] sm:text-xs font-['Montserrat'] text-warm-gray w-6 shrink-0">{label}</span>
      <div className="flex-1 h-1.5 bg-surface-4 overflow-hidden rounded-full">
        <div className="h-full bg-brand rounded-full transition-all duration-500" style={{ width: `${percent}%` }} />
      </div>
      <span className="text-[10px] sm:text-xs font-['Montserrat'] text-warm-gray w-8 text-right shrink-0">{percent}%</span>
    </div>
  );
}

export function ReviewsSection({ product }) {
  const { isAuthenticated, token, user } = useAuthStore();
  const [reviewsList, setReviewsList] = useState([]);
  const [avgRating, setAvgRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [distribution, setDistribution] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRatingFilter, setSelectedRatingFilter] = useState("all");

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
    if (product && product.id) {
      loadReviews();
    }
  }, [product]);

  const loadReviews = async () => {
    setLoading(true);
    try {
      const data = await fetchProductReviews(product.id);
      setReviewsList(data.reviews || []);
      setAvgRating(Number(data.avg_rating) || 0);
      setTotalReviews(Number(data.total_reviews) || 0);
      
      // Calculate rating distribution
      const distData = data.rating_distribution || [];
      const distMap = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
      distData.forEach(d => {
        distMap[d.rating] = Number(d.count);
      });
      const totalCount = Number(data.total_reviews) || 1;
      const computedDist = [5, 4, 3, 2, 1].map(r => ({
        rating: r,
        count: distMap[r],
        percent: Math.round((distMap[r] / totalCount) * 100)
      }));
      setDistribution(computedDist);
    } catch (error) {
      console.error("Failed to load reviews:", error);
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


  const filteredReviews = reviewsList.filter(r => {
    if (selectedRatingFilter === 'all') return true;
    return Number(r.rating) === Number(selectedRatingFilter);
  });

  const userReview = isAuthenticated && user?.id
    ? filteredReviews.find(r => Number(r.user_id) === Number(user.id))
    : null;

  const otherReviews = filteredReviews.filter(r => !user?.id || Number(r.user_id) !== Number(user.id));

  const handleDeleteReview = () => {
    setShowDeleteConfirm(true);
  };

  const executeDeleteReview = async () => {
    setShowDeleteConfirm(false);
    setSubmitting(true);
    try {
      await deleteReview(token, product.id);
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
        product_id: product.id,
        rating,
        comment: comment.trim(),
        media: mediaBase64 || null,
        media_type: mediaType || null
      };

      const res = await postReview(token, reviewPayload);
      toast.success(res.message || "Thank you! Review submitted successfully.");
      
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
    <section className="border-t border-brand/15 pt-10 sm:pt-14 md:pt-16 mt-10 sm:mt-12 bg-surface-1 md:bg-transparent -mx-4 px-4 md:mx-0 md:px-0 w-full overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-8 sm:gap-10 md:gap-14 w-full">

        {/* Rating Summary Card */}
        <div className="bg-surface-2 md:bg-surface-1 p-5 sm:p-6 md:p-8 border border-brand/10 md:border-brand/5 rounded-sm shadow-sm md:shadow-none w-full flex flex-col justify-between">
          <div>
            <h2 className="font-['Cormorant_Garamond'] text-2xl sm:text-3xl font-medium text-ivory mb-4 sm:mb-6 border-b border-brand/10 pb-3 sm:pb-4">
              Reviews
            </h2>
            <div className="mb-6 sm:mb-8">
              <p className="font-['Cormorant_Garamond'] text-5xl sm:text-6xl font-light text-ivory leading-none mb-2 sm:mb-3">
                {avgRating > 0 ? avgRating.toFixed(1) : "0.0"}
              </p>
              <StarRow rating={Math.round(avgRating)} />
              <p className="text-[9px] sm:text-[10px] text-warm-gray font-['Montserrat'] font-bold mt-3 sm:mt-4 uppercase tracking-[0.15em] sm:tracking-widest">
                Based on {totalReviews} reviews
              </p>
            </div>
            
            <div className="space-y-2.5 sm:space-y-3 w-full">
              {distribution.map((d) => (
                <RatingBar key={d.rating} label={`${d.rating}★`} percent={d.percent} />
              ))}
              {distribution.length === 0 && [5, 4, 3, 2, 1].map((s) => (
                <RatingBar key={s} label={`${s}★`} percent={0} />
              ))}
            </div>
          </div>

          <div className="mt-8 space-y-3">
            {isAuthenticated && userReview && (
              <button
                onClick={() => setShowUserReview(!showUserReview)}
                className="w-full text-center py-3 bg-transparent border border-brand/20 text-brand hover:bg-brand/10 transition-all duration-300 text-xs uppercase tracking-widest font-bold font-['Montserrat'] rounded-sm shadow-sm cursor-pointer"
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
              className="w-full text-center py-3 bg-brand/10 border border-brand/30 text-brand hover:bg-brand hover:text-surface-base transition-all duration-300 text-xs uppercase tracking-widest font-bold font-['Montserrat'] rounded-sm shadow-sm cursor-pointer"
            >
              {showForm ? "Cancel Review" : (userReview ? "Edit Your Review" : "Write a Review")}
            </button>
          </div>
        </div>

        {/* Reviews List & Submission Form */}
        <div className="space-y-6 sm:space-y-8 w-full">
          
          <AnimatePresence>
            {showForm && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-surface-2 border border-brand/20 p-5 sm:p-6 md:p-8 rounded-sm shadow-xl w-full"
              >
                <h3 className="font-['Cormorant_Garamond'] text-2xl font-medium text-ivory mb-4 border-b border-brand/10 pb-3">
                  Write Your Review
                </h3>
                
                {isAuthenticated ? (
                  <form onSubmit={handleSubmitReview} className="space-y-5">
                    {/* Star Rating Selector */}
                    <div>
                      <label className="block text-[10px] sm:text-xs tracking-wider uppercase font-['Montserrat'] font-bold text-warm-gray mb-2">
                        Your Rating:
                      </label>
                      <div className="flex gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            onMouseEnter={() => setHoverRating(star)}
                            onMouseLeave={() => setHoverRating(0)}
                            className="text-[#3a3a3a] hover:scale-110 transition-transform"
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

                    {/* Review Comments */}
                    <div>
                      <label className="block text-[10px] sm:text-xs tracking-wider uppercase font-['Montserrat'] font-bold text-warm-gray mb-2">
                        Review Details:
                      </label>
                      <textarea
                        rows={4}
                        required
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Tell us what you liked or disliked about this product..."
                        className="w-full bg-surface-base border border-brand/20 focus:border-brand/50 text-xs sm:text-sm text-ivory font-['Montserrat'] p-3.5 sm:p-4 outline-none rounded-sm transition-colors resize-y placeholder-warm-gray/40"
                      />
                    </div>

                    {/* File Attachment Uploader */}
                    <div>
                      <label className="block text-[10px] sm:text-xs tracking-wider uppercase font-['Montserrat'] font-bold text-warm-gray mb-2">
                        Add Photo or Video (Optional):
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
                            <img src={mediaPreview} className="w-full h-full object-cover" alt="Review media upload preview" />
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

                  {/* Submit Button */}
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
                        "Submit Review"
                      )}
                    </button>
                  </div>
                  </form>
                ) : (
                  <div className="p-6 border border-dashed border-brand/20 bg-surface-base text-center rounded-sm">
                    <p className="text-xs sm:text-sm text-warm-gray font-['Montserrat'] italic mb-4">
                      Please sign in to your account to review this product.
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

          {/* Reviews List Area */}
          <div className="space-y-6 sm:space-y-8 w-full">
            {loading ? (
              <div className="space-y-4 w-full">
                {[...Array(2)].map((_, i) => (
                  <div key={i} className="h-32 bg-surface-3 animate-pulse rounded-sm w-full" />
                ))}
              </div>
            ) : reviewsList.length === 0 ? (
              <div className="border border-brand/10 bg-surface-2 p-10 sm:p-12 text-center rounded-sm w-full">
                <p className="text-warm-gray text-xs sm:text-sm font-['Montserrat'] italic leading-relaxed">
                  No reviews yet for this product. Be the first to share your experience!
                </p>
              </div>
            ) : (
              <div className="space-y-6 sm:space-y-8 w-full">
                {/* Rating Filter Pills */}
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pb-4 border-b border-brand/10 mb-4 sm:mb-6">
                  <span className="text-[10px] sm:text-xs font-['Montserrat'] font-bold text-warm-gray mr-2">Filter Reviews:</span>
                  {[
                    { value: "all", label: `All (${reviewsList.length})` },
                    { value: "5", label: "5★" },
                    { value: "4", label: "4★" },
                    { value: "3", label: "3★" },
                    { value: "2", label: "2★" },
                    { value: "1", label: "1★" }
                  ].map(opt => {
                    const count = opt.value === 'all'
                      ? reviewsList.length
                      : reviewsList.filter(r => Number(r.rating) === Number(opt.value)).length;
                    
                    if (opt.value !== 'all' && count === 0) return null; // Don't render empty filters
                    
                    const isSelected = selectedRatingFilter === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setSelectedRatingFilter(opt.value)}
                        className={`px-4 py-2 sm:px-3 sm:py-1.5 text-[10px] sm:text-xs font-['Montserrat'] font-bold rounded-sm border transition-all cursor-pointer select-none ${
                          isSelected
                            ? "bg-brand text-surface-base border-brand shadow-md"
                            : "bg-surface-2 text-warm-gray border-brand/10 hover:border-brand/30 hover:text-ivory"
                        }`}
                      >
                        {opt.value === 'all' ? opt.label : `${opt.value} ★ (${count})`}
                      </button>
                    );
                  })}
                </div>

                {filteredReviews.length === 0 ? (
                  <div className="border border-dashed border-brand/15 bg-surface-base p-8 text-center rounded-sm w-full">
                    <p className="text-warm-gray text-xs sm:text-sm font-['Montserrat'] italic leading-relaxed">
                      No reviews found with a {selectedRatingFilter}-star rating.
                    </p>
                  </div>
                ) : (
                  <>
                
                {/* User's Own Review (Write, Edit, Delete Mechanism) */}
                {showUserReview && isAuthenticated && userReview && (
                  <div className="bg-surface-2 border border-brand/20 p-5 sm:p-6 rounded-sm shadow-xl w-full">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 mb-3 sm:mb-4 w-full">
                      <div className="w-full sm:w-auto">
                        <div className="flex items-center gap-2 sm:gap-3 mb-1.5 sm:mb-2">
                          <StarRow rating={userReview.rating} />
                          <span className="text-[8px] sm:text-[9px] tracking-[0.15em] uppercase font-['Montserrat'] font-bold text-brand border border-brand/35 px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-sm bg-brand/5 shrink-0">
                            Your Review
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm font-['Montserrat'] text-ivory font-semibold mt-2">
                          Reviewed by {userReview.user_name || "You"}
                        </p>
                      </div>
                      <div className="sm:text-right flex flex-row sm:flex-col items-center sm:items-end gap-1.5 sm:gap-1 w-full sm:w-auto shrink-0">
                        <p className="text-[9px] sm:text-[10px] font-['Montserrat'] text-warm-gray">
                          {new Date(userReview.created_at).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric"
                          })}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-warm-gray font-['Montserrat'] leading-relaxed sm:leading-loose mb-4 w-full">
                      {userReview.comment}
                    </p>

                    {/* Media preview */}
                    {userReview.media_url && (
                      <div className="mt-4 mb-4 rounded-sm overflow-hidden border border-brand/15 max-w-[320px] w-full shadow-md bg-black">
                        {userReview.media_type === "video" ? (
                          <VideoPlayer
                            src={userReview.media_url}
                            className="w-full h-auto max-h-[220px]"
                          />
                        ) : (
                          <img
                            src={userReview.media_url}
                            alt="Review attachment"
                            loading="lazy"
                            className="w-full h-auto object-cover max-h-[220px] cursor-zoom-in hover:opacity-95 transition-opacity"
                            onClick={() => window.open(userReview.media_url, "_blank")}
                          />
                        )}
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row gap-3 sm:gap-2 border-t border-brand/10 pt-4 mt-4 w-full">
                      <button
                        onClick={handleEditReviewClick}
                        className="w-full sm:w-auto text-center bg-brand/10 border border-brand/30 text-brand hover:bg-brand hover:text-surface-base px-4 py-3 sm:py-1.5 text-[11px] sm:text-[10px] font-bold uppercase tracking-wider font-['Montserrat'] rounded-sm transition-colors cursor-pointer"
                      >
                        Edit Review
                      </button>
                      <button
                        onClick={handleDeleteReview}
                        className="w-full sm:w-auto text-center bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500 hover:text-white px-4 py-3 sm:py-1.5 text-[11px] sm:text-[10px] font-bold uppercase tracking-wider font-['Montserrat'] rounded-sm transition-colors cursor-pointer"
                      >
                        Delete Review
                      </button>
                    </div>
                  </div>
                )}

                {/* Other customer reviews list */}
                {otherReviews.length > 0 && (
                  <div className="space-y-6 sm:space-y-8 w-full pt-4">
                    {userReview && <h4 className="text-[10px] tracking-[0.15em] uppercase font-['Montserrat'] font-bold text-warm-gray border-b border-brand/10 pb-2">Other Customer Reviews</h4>}
                    {otherReviews.map((review) => (
                      <div key={review.id} className="border-b border-brand/10 pb-6 sm:pb-8 last:border-0 w-full">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 mb-3 sm:mb-4 w-full">
                          <div className="w-full sm:w-auto">
                            <div className="flex items-center gap-2 sm:gap-3 mb-1.5 sm:mb-2">
                              <StarRow rating={review.rating} />
                              <span className="text-[8px] sm:text-[9px] tracking-[0.15em] uppercase font-['Montserrat'] font-bold text-green-400/80 border border-green-400/20 px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-sm bg-green-400/5 shrink-0">
                                Verified Purchase
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm font-['Montserrat'] text-ivory font-semibold mt-2">
                              Reviewed by {review.user_name || "Guest Customer"}
                            </p>
                          </div>
                          <div className="sm:text-right flex flex-row sm:flex-col items-center sm:items-end gap-1.5 sm:gap-1 w-full sm:w-auto shrink-0">
                            <p className="text-[9px] sm:text-[10px] font-['Montserrat'] text-warm-gray">
                              {new Date(review.created_at).toLocaleDateString("en-GB", {
                                day: "numeric",
                                month: "short",
                                year: "numeric"
                              })}
                            </p>
                          </div>
                        </div>

                        <p className="text-xs sm:text-sm text-warm-gray font-['Montserrat'] leading-relaxed sm:leading-loose mb-4 w-full">
                          {review.comment}
                        </p>

                        {/* Media Attachment */}
                        {review.media_url && (
                          <div className="mt-4 mb-4 rounded-sm overflow-hidden border border-brand/15 max-w-[320px] w-full shadow-md bg-black">
                            {review.media_type === "video" ? (
                              <VideoPlayer
                                src={review.media_url}
                                className="w-full h-auto max-h-[220px]"
                              />
                            ) : (
                              <img
                                src={review.media_url}
                                alt="Review attachment"
                                loading="lazy"
                                className="w-full h-auto object-cover max-h-[220px] cursor-zoom-in hover:opacity-95 transition-opacity"
                                onClick={() => window.open(review.media_url, "_blank")}
                              />
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                  </>
                )}
              </div>
            )}
          </div>

        </div>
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
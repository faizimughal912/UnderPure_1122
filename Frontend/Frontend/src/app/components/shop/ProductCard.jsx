import { useState } from "react";
import { Link } from "react-router";
import { Heart } from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { toast } from "sonner";
import { addToWishlist, removeFromWishlist } from "../../lib/api";
import { getProductCardImage, getCloudinarySrcSet } from "../../lib/imageUtils";

export function ProductCard({ product, wishlistedIds = [], onWishlistChange = () => { }, activeBadge }) {
  const { isAuthenticated, token } = useAuthStore();
  const isWishlisted = wishlistedIds.includes(product.id);
  const [hovered, setHovered] = useState(false);

  // Optimized images
  const primaryImageRaw = product.images && product.images.length > 0 ? product.images[0] : product.image;
  const secondaryImageRaw = product.images && product.images.length > 1 ? product.images[1] : primaryImageRaw;
  const primaryImage = getProductCardImage(primaryImageRaw);
  const secondaryImage = getProductCardImage(secondaryImageRaw);

  const origPrice = product.originalPrice ? Number(product.originalPrice) : null;
  const currPrice = Number(product.price);
  const discount = origPrice && origPrice > currPrice
    ? Math.round(((origPrice - currPrice) / origPrice) * 100)
    : null;

  const handleWishlist = async (e) => {
    e.preventDefault();
    if (!isAuthenticated || !token) {
      toast.error("Please sign in to save items");
      return;
    }

    try {
      if (isWishlisted) {
        await removeFromWishlist(token, product.id);
        onWishlistChange(wishlistedIds.filter(id => id !== product.id));
        toast.success("Removed from wishlist");
      } else {
        await addToWishlist(token, product.id);
        onWishlistChange([...wishlistedIds, product.id]);
        if (window.fbq) {
          window.fbq('track', 'AddToWishlist', {
            content_ids: [product.slug || String(product.id)],
            content_type: 'product',
            content_name: product.name,
            content_category: product.category || 'Clothing',
            value: Number(product.price),
            currency: 'PKR'
          });
        }
        toast.success("Saved to wishlist ✦");
      }
    } catch (err) {
      toast.error("Failed to update wishlist");
    }
  };

  return (
    <div 
      className="group/card flex flex-col relative w-full h-full bg-white border border-brand/20 hover:border-brand/50 rounded-xl overflow-hidden transition-all duration-300 shadow-xl"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <Link
        to={`/product/${product.slug}${activeBadge ? `?badge=${encodeURIComponent(activeBadge)}` : ''}`}
        className="relative block overflow-hidden aspect-square bg-surface-3 transition-colors w-full border-b border-brand/10"
      >
        {/* SECONDARY IMAGE — only loads when hovered */}
        {hovered && (
          <img
            src={secondaryImage}
            srcSet={getCloudinarySrcSet(secondaryImageRaw, [200, 300, 400, 600])}
            sizes="(max-width: 640px) 180px, 400px"
            alt={`${product.name} alternate view`}
            loading="lazy"
            width={400}
            height={500}
            onError={(e) => { e.target.onerror = null; e.target.src = "https://placehold.co/400x500/141414/d4a59a?text=UnderPure"; }}
            className={`absolute inset-0 w-full h-full object-cover transition-transform duration-[800ms] ease-out group-hover/card:scale-110 ${
              product.stock_count !== null && product.stock_count <= 0 ? "grayscale opacity-50" : ""
            }`}
          />
        )}

        {/* PRIMARY IMAGE */}
        <img
          src={primaryImage}
          srcSet={getCloudinarySrcSet(primaryImageRaw, [200, 300, 400, 600])}
          sizes="(max-width: 640px) 180px, 400px"
          alt={product.name}
          loading="lazy"
          width={400}
          height={500}
          onError={(e) => { e.target.onerror = null; e.target.src = "https://placehold.co/400x500/141414/d4a59a?text=UnderPure"; }}
          className={`absolute inset-0 w-full h-full object-cover transition-all duration-[800ms] ease-out group-hover/card:opacity-0 group-hover/card:scale-110 ${
            product.stock_count !== null && product.stock_count <= 0 ? "grayscale opacity-50" : ""
          }`}
        />

        {/* Wishlist Heart Button */}
        <button
          onClick={handleWishlist}
          className="absolute top-2 right-2 sm:top-4 sm:right-4 z-20 w-9 h-9 sm:w-10 sm:h-10 bg-surface-base/60 backdrop-blur-md rounded-full flex items-center justify-center text-ivory hover:bg-brand hover:text-surface-base transition-all opacity-100 md:opacity-0 group-hover/card:opacity-100 active:scale-95"
          aria-label="Wishlist"
        >
          <Heart size={18} className="sm:w-5 sm:h-5" strokeWidth={1.5} fill={isWishlisted ? "currentColor" : "none"} />
        </button>

        {/* ===== BADGE (top-left on image) — Priority: SOLD OUT > DISCOUNT + single badge ===== */}
        {product.stock_count !== null && product.stock_count <= 0 ? (
          /* SOLD OUT */
          <span className="absolute top-2 left-2 sm:top-3 sm:left-3 z-10 text-[9px] sm:text-[10px] tracking-[0.2em] uppercase px-2.5 py-1.5 font-['Montserrat'] font-bold bg-brand-deep text-white rounded-sm shadow-sm">
            SOLD OUT
          </span>
        ) : (
          <div className="absolute top-2 left-2 sm:top-3 sm:left-3 z-10 flex flex-wrap gap-1.5 max-w-[70%] sm:max-w-[75%] items-start">
            {discount && discount > 0 && (
              /* DISCOUNT BADGE — split pill design */
              <span className="flex items-stretch overflow-hidden rounded-sm shadow-lg font-['Montserrat'] font-extrabold text-[9px] sm:text-[10px] tracking-[0.1em] uppercase">
                <span className="bg-brand-deep text-white px-2 sm:px-2.5 py-1 sm:py-1.5 flex items-center">
                  {discount}%
                </span>
                <span className="bg-brand-deeper text-white/90 px-2 sm:px-2.5 py-1 sm:py-1.5 flex items-center">
                  OFF
                </span>
              </span>
            )}
            
            {(() => {
              const badges = product.badge ? product.badge.split(',').map(b => b.trim()).filter(Boolean) : [];
              if (badges.length === 0) return null;

              // Find the relevant badge: activeBadge if it matches one of the product's badges, otherwise the first one
              const relevantBadge = activeBadge && badges.some(b => b.toUpperCase() === activeBadge.toUpperCase())
                ? badges.find(b => b.toUpperCase() === activeBadge.toUpperCase())
                : badges[0];

              if (!relevantBadge) return null;

              const upperBadge = relevantBadge.toUpperCase();
              return (
                <span
                  key={relevantBadge}
                  className={`text-[9px] sm:text-[10px] tracking-[0.2em] uppercase px-2.5 py-1.5 font-['Montserrat'] font-bold rounded-sm shadow-sm ${
                    upperBadge === "SALE"
                      ? "bg-brand-deep text-white"
                      : upperBadge === "NEW"
                      ? "bg-brand text-surface-base"
                      : upperBadge === "EXCLUSIVE"
                      ? "bg-surface-base text-brand border border-brand/30"
                      : upperBadge === "BESTSELLER"
                      ? "bg-brand-hover text-surface-base"
                      : "bg-ivory/95 text-surface-base"
                  }`}
                >
                  {relevantBadge}
                </span>
              );
            })()}
          </div>
        )}
      </Link>

      {/* Product Details */}
      <div className="flex flex-col flex-1 p-4 sm:p-5 min-w-0 bg-white">
        <p className="text-[9px] sm:text-[10px] md:text-xs tracking-[0.15em] sm:tracking-[0.2em] uppercase font-['Montserrat'] text-brand font-extrabold mb-1.5 truncate">
          {product.category}
        </p>

        <Link to={`/product/${product.slug}`}>
          <h3 className="font-['Cormorant_Garamond'] text-lg sm:text-xl md:text-2xl font-bold text-black group-hover/card:text-brand transition-colors line-clamp-2 mb-2 sm:mb-3 min-h-[3.5rem] md:min-h-[4rem]">
            {product.name}
          </h3>
        </Link>

        {/* Price Row */}
        <div className="flex items-center flex-wrap gap-1.5 sm:gap-2 mt-auto pt-1">
          <span className="text-sm sm:text-base md:text-lg font-['Montserrat'] font-extrabold text-black">
            Rs. {currPrice.toLocaleString()}
          </span>
          {origPrice && origPrice > currPrice && (
            <span className="text-xs sm:text-sm font-['Montserrat'] text-gray-500 line-through font-medium">
              Rs. {origPrice.toLocaleString()}
            </span>
          )}
          {discount && discount > 0 && (
            <span className="text-[9px] sm:text-[10px] font-['Montserrat'] text-white font-bold bg-brand px-2.5 py-1 rounded-sm whitespace-nowrap shadow-sm ml-auto">
              Save Rs. {(origPrice - currPrice).toLocaleString()}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
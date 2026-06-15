import { useEffect, useState, useCallback, useRef } from "react";
import { useSearchParams, Link } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import { SlidersHorizontal, X, ChevronDown, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { fetchProducts, fetchWishlist, fetchCategories } from "../lib/api";
import { ProductCard } from "../components/shop/ProductCard";
import { useAuthStore } from "../store/authStore";
import { MOCK_PRODUCTS } from "../lib/mockData";
import { filterVisibleProducts } from "../lib/productUtils";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest First" },
  { value: "price_asc", label: "Low to High" },
  { value: "price_desc", label: "High to Low" },
  { value: "rating", label: "Best Rated" },
];

function sortProducts(products, sort) {
  const sorted = [...products];
  switch (sort) {
    case "price_asc":
      return sorted.sort((a, b) => a.price - b.price);
    case "price_desc":
      return sorted.sort((a, b) => b.price - a.price);
    case "rating":
      return sorted.sort((a, b) => b.rating - a.rating);
    default:
      return sorted.sort((a, b) => {
        const idA = parseInt(a.id, 10);
        const idB = parseInt(b.id, 10);
        if (!isNaN(idA) && !isNaN(idB)) {
          if (idA !== idB) return idB - idA;
        }
        const dateA = new Date((a.created_at || a.createdAt || "").replace(" ", "T")).getTime() || 0;
        const dateB = new Date((b.created_at || b.createdAt || "").replace(" ", "T")).getTime() || 0;
        return dateB - dateA;
      });
  }
}

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [allProducts, setAllProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [wishlistedIds, setWishlistedIds] = useState([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);

  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const { isAuthenticated, token } = useAuthStore();

  const category = searchParams.get("category") || "all";
  const search = searchParams.get("search") || "";
  const sort = searchParams.get("sort") || "newest";

  const currentCategoryLabel = category === "all"
    ? "All Pieces"
    : categories.find((c) => String(c.id) === String(category) || c.slug === category)?.name || "Category";

  useEffect(() => {
    let metaTag = document.querySelector('meta[name="viewport"]');
    if (!metaTag) {
      metaTag = document.createElement('meta');
      metaTag.name = "viewport";
      document.head.appendChild(metaTag);
    }
    metaTag.content = "width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=0";
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchProducts(), fetchCategories()])
      .then(([products, cats]) => {
        setAllProducts(products);
        setCategories(cats);
      })
      .catch(() => setAllProducts(MOCK_PRODUCTS))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (isAuthenticated && token) {
      fetchWishlist(token).then(setWishlistedIds).catch(console.error);
    }
  }, [isAuthenticated, token]);

  useEffect(() => {
    if (search.trim() && window.fbq) {
      window.fbq('track', 'Search', {
        search_string: search.trim()
      });
    }
  }, [search]);

  const checkScroll = useCallback(() => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setCanScrollLeft(scrollLeft > 20);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 20);
    }
  }, []);

  useEffect(() => {
    checkScroll();
    window.addEventListener("resize", checkScroll);
    return () => window.removeEventListener("resize", checkScroll);
  }, [checkScroll, categories]);

  const scrollCategories = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = scrollRef.current.clientWidth * 0.7; // scroll by 70% of visible width
      scrollRef.current.scrollBy({ left: direction === "left" ? -scrollAmount : scrollAmount, behavior: "smooth" });
      setTimeout(checkScroll, 400);
    }
  };

  const setCategory = useCallback(
    (cat) => {
      const params = new URLSearchParams(searchParams);
      if (cat === "all") params.delete("category");
      else params.set("category", cat);
      setSearchParams(params);
    },
    [searchParams, setSearchParams]
  );

  const setSort = useCallback(
    (s) => {
      const params = new URLSearchParams(searchParams);
      params.set("sort", s);
      setSearchParams(params);
      setSortOpen(false);
    },
    [searchParams, setSearchParams]
  );

  const displayed = sortProducts(
    filterVisibleProducts(allProducts).filter((p) => {
      let matchCat = false;
      if (category === "all") {
        matchCat = true;
      } else {
        const selectedCat = categories.find((c) => String(c.id) === String(category) || c.slug === category);
        if (selectedCat) {
          const matchingCatIds = [Number(selectedCat.id)];
          categories.forEach(c => {
            if (Number(c.parentId) === Number(selectedCat.id)) {
              matchingCatIds.push(Number(c.id));
            }
          });

          const productCatIds = Array.isArray(p.category_ids) ? p.category_ids.map(Number) : [];
          matchCat = productCatIds.some(id => matchingCatIds.includes(id));

          if (!matchCat) {
            const catObj = categories.find((c) => c.slug === p.category);
            const isSubcategoryMatch = catObj && catObj.parentId && Number(catObj.parentId) === Number(selectedCat.id);
            matchCat = p.category === selectedCat.slug || isSubcategoryMatch;
          }

          // Also match if product's badge field contains the category name
          // (e.g. badge "NEW, SALE" matches category "Sale" or "New Arrivals")
          if (!matchCat && p.badge) {
            const badges = p.badge.split(',').map(b => b.trim().toUpperCase());
            const catNameUpper = (selectedCat.name || '').toUpperCase().trim();
            const catSlugUpper = (selectedCat.slug || '').toUpperCase().replace(/-/g, ' ').trim();
            matchCat = badges.some(b =>
              b === catNameUpper ||
              b === catSlugUpper ||
              catNameUpper.includes(b) ||
              b.includes(catNameUpper)
            );
          }
        }
      }

      const matchSearch =
        !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.description.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchSearch;
    }),
    sort
  );

  const currentSortLabel = SORT_OPTIONS.find((s) => s.value === sort)?.label || "Sort";

  return (
    <div className="min-h-screen overflow-x-hidden w-full">
      {/* Header */}
      <div className="border-b border-brand/10 bg-surface-1 w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 md:py-16 text-center sm:text-left w-full">
          {search ? (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 w-full text-left">
              <div>
                <p className="text-brand text-[10px] sm:text-xs tracking-[0.3em] uppercase font-['Montserrat'] mb-2 sm:mb-3 font-bold">
                  Search results for
                </p>
                <h1 className="font-['Cormorant_Garamond'] text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-medium text-ivory break-words">
                  "{search}"
                </h1>
              </div>
              <div className="w-full md:max-w-xs relative flex items-center bg-surface-2 border border-brand/20 focus-within:border-brand px-4 py-2.5 transition-colors rounded-sm shadow-md">
                <Search size={16} className="text-brand/60 mr-3 shrink-0" />
                <input
                  type="text"
                  key={search}
                  defaultValue={search}
                  placeholder="Modify search..."
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      const params = new URLSearchParams(searchParams);
                      if (e.target.value.trim()) {
                        params.set("search", e.target.value.trim());
                      } else {
                        params.delete("search");
                      }
                      setSearchParams(params);
                    }
                  }}
                  className="w-full bg-transparent text-ivory text-xs sm:text-sm font-['Montserrat'] outline-none py-1"
                />
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-center sm:justify-start gap-1.5 md:gap-2 text-brand text-[9px] sm:text-[10px] md:text-xs tracking-[0.2em] md:tracking-[0.3em] uppercase font-['Montserrat'] mb-2 sm:mb-3 font-bold">
                <Link to="/" className="hover:text-ivory transition-colors">Home</Link>
                <span className="text-brand/40">/</span>
                {category === "all" ? (
                  <span className="text-ivory">Collection</span>
                ) : (
                  <>
                    <Link to="/shop" className="hover:text-ivory transition-colors">Collection</Link>
                    <span className="text-brand/40">/</span>
                    <span className="text-ivory truncate max-w-[150px] sm:max-w-none">{currentCategoryLabel}</span>
                  </>
                )}
              </div>

              <h1 className="font-['Cormorant_Garamond'] text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-medium text-ivory leading-tight">
                {currentCategoryLabel}
              </h1>
            </>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 w-full">
        {/* Filter bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6 sm:mb-10 border-b border-brand/10 pb-5 sm:pb-6 relative group">
          {/* Category filters (desktop) */}
          <div className="hidden md:flex items-center w-full max-w-3xl">
            <div className="w-8 shrink-0 flex justify-center">
              <AnimatePresence>
                {canScrollLeft && (
                  <motion.button
                    initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                    onClick={() => scrollCategories("left")}
                    className="w-7 h-7 flex items-center justify-center rounded-full bg-surface-4 border border-brand/25 text-brand hover:bg-brand hover:text-surface-base hover:border-brand transition-all duration-200 shadow-sm"
                    aria-label="Scroll categories left"
                  >
                    <ChevronLeft size={14} strokeWidth={2.5} />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            <div 
              ref={scrollRef} 
              onScroll={checkScroll}
              className="flex items-center gap-8 overflow-x-auto scrollbar-hide flex-1 px-2 snap-x snap-mandatory"
              style={{ 
                scrollbarWidth: 'none', 
                msOverflowStyle: 'none'
              }}
            >
              <button
                onClick={() => setCategory("all")}
                className={`snap-start text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold transition-colors pb-1.5 whitespace-nowrap shrink-0 ${category === "all" ? "text-brand border-b-2 border-brand" : "text-warm-gray hover:text-ivory border-b-2 border-transparent"}`}
              >
                All Pieces
              </button>
              {[...categories]
                .filter(c => !c.parentId)
                .sort((a, b) => {
                  const pa = a.priority > 0 ? a.priority : Infinity;
                  const pb = b.priority > 0 ? b.priority : Infinity;
                  return pa - pb;
                })
                .map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setCategory(cat.slug)}
                  className={`snap-start text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold transition-colors pb-1.5 whitespace-nowrap shrink-0 ${category === cat.slug ? "text-brand border-b-2 border-brand" : "text-warm-gray hover:text-ivory border-b-2 border-transparent"}`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="w-8 shrink-0 flex justify-center">
              <AnimatePresence>
                {canScrollRight && (
                  <motion.button
                    initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                    onClick={() => scrollCategories("right")}
                    className="w-7 h-7 flex items-center justify-center rounded-full bg-surface-4 border border-brand/25 text-brand hover:bg-brand hover:text-surface-base hover:border-brand transition-all duration-200 shadow-sm"
                    aria-label="Scroll categories right"
                  >
                    <ChevronRight size={14} strokeWidth={2.5} />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="flex items-center justify-between w-full md:w-auto gap-3 sm:gap-4">
            {/* Mobile filter button */}
            <button
              onClick={() => setFiltersOpen(true)}
              className="md:hidden flex-1 flex items-center justify-center gap-2 px-3 sm:px-4 py-3 border border-brand/30 rounded-sm text-[10px] sm:text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold text-ivory hover:text-brand transition-colors bg-surface-2"
            >
              <SlidersHorizontal size={14} strokeWidth={1.5} className="sm:w-4 sm:h-4" />
              Filters
            </button>

            {/* Results count + Sort */}
            <div className="flex items-center gap-3 sm:gap-6 flex-1 md:flex-none justify-end">
              <span className="text-[10px] sm:text-xs md:text-sm text-warm-gray font-['Montserrat'] hidden sm:block font-medium">
                {displayed.length} {displayed.length === 1 ? "piece" : "pieces"}
              </span>
              {/* Sort dropdown */}
              <div className="relative w-full sm:w-auto">
                <button
                  onClick={() => setSortOpen(!sortOpen)}
                  className="flex w-full sm:w-auto items-center justify-center gap-2 px-3 sm:px-0 py-3 sm:py-0 border border-brand/30 sm:border-0 bg-surface-2 sm:bg-transparent rounded-sm sm:rounded-none text-[10px] sm:text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold text-ivory sm:text-warm-gray sm:hover:text-ivory transition-colors"
                >
                  <span className="truncate">{currentSortLabel}</span>
                  <ChevronDown size={14} className={`sm:w-4 sm:h-4 transition-transform shrink-0 ${sortOpen ? "rotate-180" : ""}`} />
                </button>
                <AnimatePresence>
                  {sortOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full mt-2 w-full min-w-[160px] sm:w-56 bg-surface-4 sm:bg-surface-2 border border-brand/20 z-30 shadow-xl rounded-sm"
                    >
                      {SORT_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => setSort(opt.value)}
                          className={`w-full text-left px-4 py-3 sm:px-5 sm:py-3.5 text-[10px] sm:text-xs font-['Montserrat'] tracking-wide transition-colors uppercase ${sort === opt.value ? "text-brand bg-brand/10 font-bold" : "text-warm-gray hover:text-ivory hover:bg-[#2a2a2a] sm:hover:bg-surface-4"}`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6 lg:gap-8">
            {[...Array(8)].map((_, i) => <div key={i} className="aspect-[3/4] bg-surface-3 animate-pulse rounded-sm" />)}
          </div>
        ) : displayed.length === 0 ? (
          <div className="text-center py-16 sm:py-28 md:py-32 px-4 border border-brand/10 bg-surface-1 rounded-sm shadow-inner mx-auto w-full">
            <p className="font-['Cormorant_Garamond'] text-3xl sm:text-4xl md:text-5xl font-medium text-ivory/50 mb-3 sm:mb-4">
              No pieces found
            </p>
            <p className="text-xs sm:text-sm md:text-base text-warm-gray font-['Montserrat'] mb-6 sm:mb-10 font-medium">
              Try adjusting your filters or search
            </p>
            <button
              onClick={() => setCategory("all")}
              className="text-[10px] sm:text-xs tracking-[0.2em] uppercase font-['Montserrat'] text-brand border border-brand/30 px-6 sm:px-10 py-3.5 sm:py-4 hover:bg-brand/10 transition-colors font-bold rounded-sm"
            >
              View All Pieces
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6 lg:gap-8">
            {displayed.map((product, i) => (
              <ProductCard key={product.id} product={product} wishlistedIds={wishlistedIds} onWishlistChange={setWishlistedIds} index={i} />
            ))}
          </div>
        )}
      </div>

      {/* Mobile filters drawer */}
      <AnimatePresence>
        {filtersOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-surface-base/80 backdrop-blur-sm md:hidden" onClick={() => setFiltersOpen(false)} />
            <motion.div
              initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "tween", duration: 0.3 }}
              className="fixed top-0 left-0 h-[100dvh] w-[62%] max-w-[240px] bg-surface-2 border-r border-brand/15 z-50 flex flex-col shadow-2xl md:hidden overflow-hidden"
            >
              <div className="flex justify-between items-center p-4 border-b border-brand/15 bg-surface-base shrink-0">
                <p className="text-[10px] sm:text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-ivory">
                  Filters
                </p>
                <button onClick={() => setFiltersOpen(false)} className="text-warm-gray hover:text-ivory p-1.5 bg-surface-4 rounded-sm border border-brand/20 transition-all hover:rotate-90 duration-300">
                  <X size={16} className="sm:w-5 sm:h-5" />
                </button>
              </div>
              <div className="p-4 flex-1 overflow-y-auto overscroll-contain no-scrollbar">
                <p className="text-[9px] sm:text-[10px] tracking-[0.2em] uppercase text-brand font-['Montserrat'] font-bold mb-3 sm:mb-4">
                  Category
                </p>
                <div className="flex flex-col gap-1.5">
                  <button
                    onClick={() => { setCategory("all"); setFiltersOpen(false); }}
                    className={`text-left py-2.5 px-3.5 rounded-sm text-[9px] sm:text-[10px] tracking-[0.15em] uppercase font-['Montserrat'] font-semibold transition-colors ${category === "all" ? "text-brand bg-brand/10 border border-brand/20" : "text-warm-gray hover:text-ivory border border-transparent"}`}
                  >
                    All Pieces
                  </button>
                  {[...categories]
                    .filter(c => !c.parentId)
                    .sort((a, b) => {
                      const pa = a.priority > 0 ? a.priority : Infinity;
                      const pb = b.priority > 0 ? b.priority : Infinity;
                      return pa - pb;
                    })
                    .map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => { setCategory(cat.slug); setFiltersOpen(false); }}
                      className={`text-left py-2.5 px-3.5 rounded-sm text-[9px] sm:text-[10px] tracking-[0.15em] uppercase font-['Montserrat'] font-semibold transition-colors ${category === cat.slug ? "text-brand bg-brand/10 border border-brand/20" : "text-warm-gray hover:text-ivory border border-transparent"}`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
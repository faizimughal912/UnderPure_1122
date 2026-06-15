import { useState, useRef, useEffect } from "react";
import { Link } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, ChevronDown, Star } from "lucide-react";
import { fetchProducts, fetchCategories, fetchTopReviews, fetchBadges } from "../lib/api";
import { ProductSlider } from "../components/shop/ProductSlider";
import { TestimonialsSection } from "../components/shop/TestimonialsSection";
import { OverallReviewsSection } from "../components/shop/OverallReviewsSection";
import { useSiteSettingsStore } from "../store/siteSettingsStore";
import { MOCK_PRODUCTS } from "../lib/mockData";
import { filterVisibleProducts } from "../lib/productUtils";
import { optimizeCloudinaryUrl } from "../lib/imageUtils";
import { PremiumSection } from "../components/shop/PremiumSection";

export default function HomePage() {
  const [allProducts, setAllProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [dbBadges, setDbBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const featuredRef = useRef(null);

  const {
    heroHeadline,
    heroHeadlineItalic,
    heroSubheadline,
    heroBadgeText,
    heroCtaText,
    heroImages,
    heroImagesMobile,
    heroImg,
    storePhone,
    storeAddress,
    storeEmail,
    instagramUrl,
    facebookUrl,
    twitterUrl,
    newsletterTitle,
    newsletterSub,
    testimonialsTitle,
    testimonialsSubtitle,
    testimonials: draftTestimonials,
    announcementText,
    announcementVisible,
  } = useSiteSettingsStore();

  let parsedTestimonials = [];
  try {
    parsedTestimonials = typeof draftTestimonials === "string" ? JSON.parse(draftTestimonials) : (draftTestimonials || []);
    if (!Array.isArray(parsedTestimonials)) parsedTestimonials = [];
  } catch (e) {
    parsedTestimonials = [];
  }

  const [currentSlide, setCurrentSlide] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const carouselImages = isMobile
    ? (heroImagesMobile && heroImagesMobile.length > 0 ? heroImagesMobile : (heroImages && heroImages.length > 0 ? heroImages : [heroImg || "https://images.unsplash.com/photo-1599839770015-53df36f312a8?w=800&q=80"]))
    : (heroImages && heroImages.length > 0 ? heroImages : [heroImg || "https://images.unsplash.com/photo-1599839770015-53df36f312a8?w=1600&q=80"]);

  useEffect(() => {
    if (carouselImages.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % carouselImages.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [carouselImages]);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetchProducts().catch(() => MOCK_PRODUCTS),
      fetchCategories().catch(() => []),
      fetchTopReviews().catch(() => []),
      fetchBadges().catch(() => [])
    ])
      .then(([productsData, categoriesData, reviewsData, badgesData]) => {
        setAllProducts(productsData);
        setCategories(categoriesData);
        setReviews(reviewsData);
        setDbBadges(badgesData || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const safeAllProducts = filterVisibleProducts(Array.isArray(allProducts) ? allProducts : []);
  const safeCategories = Array.isArray(categories) ? categories : [];

  const hasBadge = (product, badgeName) => {
    if (!product || !product.badge) return false;
    if (typeof product.badge !== 'string') return false;
    const badges = product.badge.split(',').map(b => b.trim().toUpperCase());
    return badges.includes(badgeName.toUpperCase().trim());
  };

  const isBadgeActive = (badgeName) => {
    if (loading) return true;
    if (dbBadges.length === 0) return true;
    return dbBadges.some(b => b.name.toUpperCase() === badgeName.toUpperCase());
  };

  const newArrivals = [...safeAllProducts]
    .filter((p) => isBadgeActive("NEW") && hasBadge(p, "NEW"))
    .sort((a, b) => {
      const idA = parseInt(a.id, 10);
      const idB = parseInt(b.id, 10);
      if (!isNaN(idA) && !isNaN(idB)) {
        if (idA !== idB) return idB - idA;
      }
      const dateA = new Date((a.created_at || a.createdAt || "").replace(" ", "T")).getTime() || 0;
      const dateB = new Date((b.created_at || b.createdAt || "").replace(" ", "T")).getTime() || 0;
      return dateB - dateA;
    })
    .slice(0, 8);

  const bestSellers = [...safeAllProducts]
    .filter((p) => isBadgeActive("BESTSELLER") && hasBadge(p, "BESTSELLER"))
    .sort((a, b) => b.reviewCount - a.reviewCount)
    .slice(0, 8);

  const topPicks = [...safeAllProducts]
    .filter((p) => isBadgeActive("EXCLUSIVE") && hasBadge(p, "EXCLUSIVE"))
    .slice(0, 8);

  const saleItems = [...safeAllProducts]
    .filter((p) => isBadgeActive("SALE") && hasBadge(p, "SALE"))
    .slice(0, 8);

  const trendingItems = [...safeAllProducts]
    .filter((p) => isBadgeActive("TRENDING") && hasBadge(p, "TRENDING"))
    .slice(0, 8);

  const exclusiveItems = [...safeAllProducts]
    .filter((p) => (isBadgeActive("EXCLUSIVE") && hasBadge(p, "EXCLUSIVE")) || (isBadgeActive("LIMITED EDITION") && hasBadge(p, "LIMITED EDITION")))
    .slice(0, 8);

  const clearanceItems = [...safeAllProducts]
    .filter((p) => isBadgeActive("CLEARANCE") && hasBadge(p, "CLEARANCE"))
    .slice(0, 8);

  const standardBadges = ["NEW", "SALE", "BESTSELLER", "EXCLUSIVE", "TRENDING", "CLEARANCE", "LIMITED EDITION"];
  
  const customBadges = [...new Set([
    ...dbBadges.map(b => b.name.toUpperCase().trim()),
    ...safeAllProducts.flatMap(p => {
      if (!p.badge || typeof p.badge !== 'string') return [];
      return p.badge.split(',').map(b => b.trim().toUpperCase());
    })
  ])]
  .filter(b => b && !standardBadges.includes(b) && (dbBadges.length === 0 || dbBadges.some(dbB => dbB.name.toUpperCase() === b)))
  .map(bName => {
    const dbB = dbBadges.find(b => b.name.toUpperCase() === bName);
    return dbB ? dbB.name : bName;
  });

  const scrollToFeatured = () => {
    featuredRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const { homeSectionPriority } = useSiteSettingsStore();
  let sectionsOrder = [];
  try {
    sectionsOrder = typeof homeSectionPriority === 'string' ? JSON.parse(homeSectionPriority) : (homeSectionPriority || []);
  } catch (e) {
    sectionsOrder = [];
  }

  const renderSection = (sectionId) => {
    switch (sectionId) {
      case "hero":
        return (
          <section key="hero" className="relative min-h-[100svh] pt-24 pb-12 lg:pt-32 lg:pb-20 flex items-center justify-center overflow-hidden w-full max-w-[2000px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            
            <div className="w-full h-full flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-8 relative z-10">
              
              {/* LEFT SIDE: Typography & CTA */}
              <div className="w-full lg:w-[55%] flex flex-col items-start text-left order-2 lg:order-1 pt-4 lg:pt-0">
                <motion.div 
                  initial={{ opacity: 0, x: -30 }} 
                  animate={{ opacity: 1, x: 0 }} 
                  transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
                  className="inline-flex items-center gap-3 mb-6 lg:mb-8"
                >
                  <span className="w-8 lg:w-12 h-[1px] bg-brand"></span>
                  <span className="text-brand text-[9px] md:text-[10px] tracking-[0.3em] uppercase font-['Montserrat'] font-bold">
                    {heroBadgeText}
                  </span>
                </motion.div>

                <motion.h1 
                  initial={{ opacity: 0, y: 20 }} 
                  animate={{ opacity: 1, y: 0 }} 
                  transition={{ duration: 0.9, delay: 0.4, ease: "easeOut" }} 
                  className="font-['Cormorant_Garamond'] text-6xl sm:text-7xl lg:text-8xl xl:text-[7.5rem] font-medium text-ivory leading-[1.05] tracking-tight mb-6"
                >
                  {heroHeadline}
                  <span className="block italic text-brand/90 mt-2 pr-4">{heroHeadlineItalic}</span>
                </motion.h1>

                <motion.p 
                  initial={{ opacity: 0, y: 20 }} 
                  animate={{ opacity: 1, y: 0 }} 
                  transition={{ duration: 0.8, delay: 0.6, ease: "easeOut" }} 
                  className="text-ivory/70 text-sm sm:text-base lg:text-lg font-['Montserrat'] max-w-xl mb-10 leading-relaxed"
                >
                  {heroSubheadline}
                </motion.p>

                <motion.div 
                  initial={{ opacity: 0, y: 20 }} 
                  animate={{ opacity: 1, y: 0 }} 
                  transition={{ duration: 0.7, delay: 0.8, ease: "easeOut" }} 
                  className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto"
                >
                  <Link 
                    to="/shop" 
                    className="group relative inline-flex items-center justify-center gap-3 bg-brand text-surface-base px-8 py-4 text-[10px] sm:text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-bold hover:bg-brand-hover transition-all duration-500 shadow-[0_0_40px_rgba(212,175,55,0.2)] hover:shadow-[0_0_60px_rgba(212,175,55,0.4)] w-full sm:w-auto overflow-hidden"
                  >
                    <span className="relative z-10 flex items-center gap-3">
                      {heroCtaText}
                      <ArrowRight size={16} strokeWidth={2} className="group-hover:translate-x-1 transition-transform duration-300" />
                    </span>
                    <div className="absolute inset-0 h-full w-0 bg-white/20 group-hover:w-full transition-all duration-500 ease-out z-0"></div>
                  </Link>

                  <Link 
                    to="/shop?category=sets" 
                    className="group inline-flex items-center justify-center gap-3 border border-ivory/30 text-ivory px-8 py-4 text-[10px] sm:text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-bold hover:border-brand hover:text-brand hover:bg-brand/5 transition-colors duration-500 w-full sm:w-auto"
                  >
                    View Sets
                  </Link>
                </motion.div>
              </div>

              {/* RIGHT SIDE: Framed Image Carousel (The Editorial Look) */}
              <div className="w-full lg:w-[45%] flex justify-center lg:justify-end order-1 lg:order-2">
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9, rotate: 2 }} 
                  animate={{ opacity: 1, scale: 1, rotate: 0 }} 
                  transition={{ duration: 1.2, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="relative w-full max-w-[400px] lg:max-w-[480px] xl:max-w-[550px] aspect-[4/5] sm:aspect-[3/4] p-3 sm:p-4 bg-white/5 backdrop-blur-sm border border-white/10 rounded-sm shadow-[0_30px_60px_rgba(0,0,0,0.4)]"
                >
                  {/* Decorative corner accents */}
                  <div className="absolute -top-1 -left-1 w-6 h-6 border-t border-l border-brand/60"></div>
                  <div className="absolute -top-1 -right-1 w-6 h-6 border-t border-r border-brand/60"></div>
                  <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b border-l border-brand/60"></div>
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b border-r border-brand/60"></div>
                  
                  <div className="w-full h-full relative overflow-hidden rounded-sm bg-surface-2 group">
                    {carouselImages.map((img, idx) => (
                      <img
                        key={`hero-img-${idx}`}
                        src={img}
                        alt={`Hero Collection ${idx + 1}`}
                        className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-[2000ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] ${
                          idx === currentSlide 
                            ? "opacity-100 scale-100" 
                            : "opacity-0 scale-110"
                        }`}
                      />
                    ))}
                    {/* Subtle internal gradient to make the image pop */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/10"></div>
                  </div>
                  
                  {/* Floating aesthetic text block */}
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.2, duration: 0.8 }}
                    className="absolute -bottom-6 -left-4 lg:-left-12 bg-surface-base/90 backdrop-blur-md border border-brand/20 p-4 shadow-xl z-20 hidden sm:block"
                  >
                    <p className="font-['Cormorant_Garamond'] text-ivory text-xl italic leading-none mb-1">SS / 2026</p>
                    <p className="font-['Montserrat'] text-[8px] uppercase tracking-[0.2em] text-brand">Exclusive Collection</p>
                  </motion.div>

                  {/* Carousel Indicators */}
                  <div className="absolute -right-6 top-1/2 -translate-y-1/2 flex flex-col gap-3 z-20 hidden lg:flex">
                    {carouselImages.map((_, idx) => (
                      <div 
                        key={`dot-${idx}`} 
                        className={`w-1 transition-all duration-500 ease-out ${
                          idx === currentSlide ? "h-8 bg-brand" : "h-2 bg-ivory/20"
                        }`}
                      />
                    ))}
                  </div>
                </motion.div>
              </div>

            </div>

            <motion.button 
              onClick={scrollToFeatured} 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              transition={{ delay: 1.8, duration: 1 }} 
              className="absolute bottom-4 left-1/2 -translate-x-1/2 text-ivory/40 hover:text-brand transition-colors flex flex-col items-center gap-2 z-20"
            >
              <span className="text-[8px] tracking-[0.2em] uppercase font-['Montserrat'] font-medium">Scroll</span>
              <motion.div animate={{ y: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}>
                <ChevronDown size={16} strokeWidth={1.5} />
              </motion.div>
            </motion.button>
          </section>
        );

 case "marquee":
 return (
 <div key="marquee" className="overflow-hidden border-y border-brand/10 py-3 sm:py-4 bg-surface-1 w-full flex">
 <div className="flex w-max animate-marquee flex-nowrap items-center">
 {[...Array(4)].map((_, i) =>
 ["Handcrafted Luxury", "Premium Quality", "Exclusive Designs", "Free Returns", "Secure Checkout", "New Collection"].map(
 (text) => (
 <span key={`${i}-${text}`} className="shrink-0 text-[10px] sm:text-xs tracking-[0.15em] sm:tracking-[0.2em] uppercase text-warm-gray font-['Montserrat'] font-semibold flex items-center px-4 sm:px-6">
 {text}
 <span className="text-brand/40 ml-8 sm:ml-12">✦</span>
 </span>
 )
 )
 )}
 </div>
 </div>
 );

 case "categories":
 const parentCategories = safeCategories.filter(c => !c.parentId);

 return (
 <section key="categories" className="py-16 sm:py-24 md:py-32 px-4 sm:px-6 max-w-[1200px] mx-auto w-full relative">
 {/* Subtle Background Glow */}
 <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3/4 h-3/4 bg-brand/5 blur-[120px] rounded-full pointer-events-none" />

 <div className="text-center mb-12 sm:mb-20 relative z-10">
 <div className="flex items-center justify-center gap-4 mb-4">
 <div className="h-[1px] w-12 bg-gradient-to-r from-transparent to-brand"></div>
 <p className="text-brand text-[10px] md:text-xs tracking-[0.4em] uppercase font-['Montserrat'] font-bold">Discover</p>
 <div className="h-[1px] w-12 bg-gradient-to-l from-transparent to-brand"></div>
 </div>
 <h2 className="font-['Cormorant_Garamond'] text-5xl sm:text-6xl lg:text-7xl font-medium text-ivory drop-shadow-md">Our Collections</h2>
 </div>

 {/* High-End Editorial Grid with massive breathing room */}
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 sm:gap-12 md:gap-16 w-full items-start relative z-10">
 {parentCategories.map((cat, i) => {
 // Maintain the mixed layout but give it room to breathe
 const isFullWidth = i % 6 === 0 || i % 6 === 1;
 
 return (
 <motion.div 
 key={cat.id} 
 initial={{ opacity: 0, y: 40 }} 
 whileInView={{ opacity: 1, y: 0 }} 
 viewport={{ once: true, margin: "-100px" }} 
 transition={{ duration: 0.8, delay: (i % 2) * 0.2, ease: "easeOut" }} 
 className={`w-full flex ${isFullWidth ? "col-span-1 sm:col-span-2" : "col-span-1"} justify-center`}
 >
 <Link 
 to={`/shop?category=${cat.slug}`} 
 className={`group relative flex items-center justify-center overflow-hidden rounded-sm w-full bg-surface-2 shadow-[0_20px_50px_rgba(0,0,0,0.4)] hover:shadow-[0_30px_60px_rgba(212,175,55,0.15)] transition-all duration-700 hover:-translate-y-2 ${
 isFullWidth ? "aspect-[16/7] sm:aspect-[21/9]" : "aspect-[4/3] sm:aspect-[16/10]"
 }`}
 >
 {/* Premium Inner Frame (Editorial Style) */}
 <div className="absolute inset-3 sm:inset-5 border border-white/10 group-hover:border-brand/40 transition-colors duration-700 z-20 pointer-events-none rounded-sm"></div>
 
 {/* Image */}
 <img 
 src={optimizeCloudinaryUrl(cat.image || "https://images.unsplash.com/photo-1598719830738-32b91fa649be?w=800&q=80", isMobile ? { width: 600 } : { width: 1200 })} 
 alt={cat.name} 
 loading="lazy" 
 className="w-full h-full object-cover transition-transform duration-[2000ms] ease-out group-hover:scale-105" 
 />
 
 {/* Very Subtle Dark Overlay to give it an elegant sheen without hiding the pre-made banner text */}
 <div className="absolute inset-0 bg-black/5 group-hover:bg-transparent transition-colors duration-500 z-10" />
 </Link>
 </motion.div>
 );
 })}
 </div>
 </section>
 );

  case "newArrivals":
  if (newArrivals.length === 0) return null;
  return (
  <section key="newArrivals" className="relative py-12 sm:py-16 md:py-20 px-4 sm:px-6 max-w-[1800px] lg:px-8 xl:px-12 mx-auto w-full overflow-hidden">
    {/* Floating Gradient Blob Background (No Container) */}
    <div className="absolute -top-[20%] -left-[10%] w-[60%] h-[150%] bg-gradient-to-br from-brand/40 to-transparent blur-[120px] rounded-[100%] pointer-events-none z-0" />
    <div className="absolute bottom-[0%] right-[0%] w-[40%] h-[80%] bg-gradient-to-tl from-white/10 to-transparent blur-[100px] rounded-full pointer-events-none z-0" />
    
    <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-50px" }} transition={{ duration: 0.8, ease: "easeOut" }} className="relative z-10">
      <div className="flex flex-row items-end justify-between mb-8 sm:mb-10 border-b border-brand/10 pb-4">
        <div className="text-left">
          <p className="text-brand text-[9px] sm:text-[10px] tracking-[0.3em] uppercase font-['Montserrat'] font-bold mb-2">Just In</p>
          <h2 className="font-['Cormorant_Garamond'] text-3xl sm:text-4xl md:text-5xl font-medium text-ivory">New Arrivals</h2>
        </div>
        <Link to="/shop?sort=newest" className="flex items-center gap-2 text-[9px] sm:text-[10px] tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-warm-gray hover:text-brand transition-colors whitespace-nowrap">
          <span className="hidden sm:inline">View All</span> <ArrowRight size={16} strokeWidth={2} />
        </Link>
      </div>
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="aspect-[3/4] bg-surface-3 animate-pulse rounded-sm" />)}
        </div>
      ) : <ProductSlider products={newArrivals} activeBadge="NEW" />}
    </motion.div>
  </section>
  );

  case "bestSellers":
  if (bestSellers.length === 0) return null;
  return (
  <section key="bestSellers" className="relative py-12 sm:py-16 md:py-20 px-4 sm:px-6 max-w-[1800px] lg:px-8 xl:px-12 mx-auto w-full overflow-hidden">
    {/* Subtle Glow Background */}
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[80%] bg-brand/20 blur-[120px] rounded-full pointer-events-none" />
    <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-50px" }} transition={{ duration: 0.8, ease: "easeOut" }} className="relative z-10 bg-surface-2/40 backdrop-blur-2xl border border-brand/20 rounded-[2rem] p-6 sm:p-10 lg:p-14 shadow-2xl">
      <div className="flex flex-row items-end justify-between mb-8 sm:mb-10 border-b border-brand/10 pb-4">
        <div className="text-left">
          <p className="text-brand text-[9px] sm:text-[10px] tracking-[0.3em] uppercase font-['Montserrat'] font-bold mb-2 flex items-center gap-2"><Star size={12} className="text-brand fill-brand" /> Favorites</p>
          <h2 className="font-['Cormorant_Garamond'] text-4xl sm:text-5xl md:text-6xl font-medium text-ivory">Best Sellers</h2>
        </div>
        <Link to="/shop?sort=rating" className="flex items-center gap-2 text-[9px] sm:text-[10px] tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-warm-gray hover:text-brand transition-colors whitespace-nowrap">
          <span className="hidden sm:inline">View All</span> <ArrowRight size={16} strokeWidth={2} />
        </Link>
      </div>
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="aspect-[3/4] bg-surface-3 animate-pulse rounded-sm" />)}
        </div>
      ) : <ProductSlider products={bestSellers} activeBadge="BESTSELLER" />}
    </motion.div>
  </section>
  );

  case "topPicks":
  if (topPicks.length === 0) return null;
  return (
    <PremiumSection key="topPicks" title="Top Picks" subtitle="Editor's Choice" linkTo="/shop?featured=true">
      <ProductSlider products={topPicks} activeBadge="EXCLUSIVE" />
    </PremiumSection>
  );

  case "sale":
  if (saleItems.length === 0) return null;
  return (
  <section key="sale" className="relative py-12 sm:py-16 md:py-20 px-4 sm:px-6 max-w-[1800px] lg:px-8 xl:px-12 mx-auto w-full overflow-hidden">
    {/* Red/Crimson Flash Sale Glow */}
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[60%] bg-red-900/10 blur-[150px] rounded-full pointer-events-none" />
    <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-50px" }} transition={{ duration: 0.8, ease: "easeOut" }} className="relative z-10 bg-surface-2/40 backdrop-blur-2xl border border-red-500/20 rounded-[2rem] p-6 sm:p-10 lg:p-14 shadow-2xl shadow-red-900/10">
      <div className="flex flex-row items-end justify-between mb-8 sm:mb-10 border-b border-red-500/20 pb-4">
        <div className="text-left">
          <p className="text-red-400 text-[9px] sm:text-[10px] tracking-[0.3em] uppercase font-['Montserrat'] font-bold mb-2 flex items-center gap-2">
            <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span></span>
            Limited Time
          </p>
          <h2 className="font-['Cormorant_Garamond'] text-4xl sm:text-5xl md:text-6xl font-medium text-ivory drop-shadow-md">On Sale</h2>
        </div>
        <Link to="/shop" className="flex items-center gap-2 text-[9px] sm:text-[10px] tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-warm-gray hover:text-red-400 transition-colors whitespace-nowrap">
          <span className="hidden sm:inline">View All</span> <ArrowRight size={16} strokeWidth={2} />
        </Link>
      </div>
      <ProductSlider products={saleItems} activeBadge="SALE" />
    </motion.div>
  </section>
  );

  case "trending":
  if (trendingItems.length === 0) return null;
  return (
  <section key="trending" className="py-12 sm:py-16 md:py-20 px-4 sm:px-6 max-w-[1800px] lg:px-8 xl:px-12 mx-auto w-full">
    <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-50px" }} transition={{ duration: 0.8, ease: "easeOut" }} className="relative z-10 bg-surface-2/40 backdrop-blur-2xl border border-brand/20 rounded-[2rem] p-6 sm:p-10 lg:p-14 shadow-2xl">
      <div className="flex flex-row items-end justify-between mb-8 sm:mb-10 border-b border-brand/10 pb-4">
        <div className="text-left">
          <p className="text-brand text-[9px] sm:text-[10px] tracking-[0.3em] uppercase font-['Montserrat'] font-bold mb-2">Popular</p>
          <h2 className="font-['Cormorant_Garamond'] text-3xl sm:text-4xl md:text-5xl font-medium text-ivory">Trending Collections</h2>
        </div>
        <Link to="/shop" className="flex items-center gap-2 text-[9px] sm:text-[10px] tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-warm-gray hover:text-brand transition-colors whitespace-nowrap">
          <span className="hidden sm:inline">View All</span> <ArrowRight size={16} strokeWidth={2} />
        </Link>
      </div>
      <ProductSlider products={trendingItems} activeBadge="TRENDING" />
    </motion.div>
  </section>
  );

  case "exclusive":
  if (exclusiveItems.length === 0) return null;
  return (
    <PremiumSection key="exclusive" title="Limited Editions" subtitle="Collector's Choice" linkTo="/shop">
      <ProductSlider products={exclusiveItems} activeBadge="LIMITED EDITION" />
    </PremiumSection>
  );

  case "clearance":
  if (clearanceItems.length === 0) return null;
  return (
  <section key="clearance" className="relative py-12 sm:py-16 md:py-20 px-4 sm:px-6 max-w-[1800px] lg:px-8 xl:px-12 mx-auto w-full overflow-hidden">
    {/* Subtle Diagonal Striped Pattern for Clearance */}
    <div className="absolute inset-0 opacity-[0.03] pointer-events-none z-0" style={{ backgroundImage: 'repeating-linear-gradient(45deg, #ffffff 0, #ffffff 1px, transparent 0, transparent 50%)', backgroundSize: '16px 16px' }} />
    <div className="absolute bottom-0 left-0 w-full h-[50%] bg-gradient-to-t from-orange-500/5 to-transparent pointer-events-none z-0" />
    
    <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-50px" }} transition={{ duration: 0.8, ease: "easeOut" }} className="relative z-10">
      <div className="flex flex-row items-end justify-between mb-8 sm:mb-10 border-b border-brand/10 pb-4">
        <div className="text-left">
          <p className="text-orange-300/80 text-[9px] sm:text-[10px] tracking-[0.3em] uppercase font-['Montserrat'] font-bold mb-2">Last Chance</p>
          <h2 className="font-['Cormorant_Garamond'] text-3xl sm:text-4xl md:text-5xl font-medium text-ivory">Clearance Outlet</h2>
        </div>
        <Link to="/shop" className="flex items-center gap-2 text-[9px] sm:text-[10px] tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-warm-gray hover:text-brand transition-colors whitespace-nowrap">
          <span className="hidden sm:inline">View All</span> <ArrowRight size={16} strokeWidth={2} />
        </Link>
      </div>
      <ProductSlider products={clearanceItems} activeBadge="CLEARANCE" />
    </motion.div>
  </section>
  );

  case "customBadges":
  if (customBadges.length === 0) return null;
  return (
  <div key="customBadges" className="w-full">
  {customBadges.map((badgeName, idx) => {
  const badgeProducts = safeAllProducts.filter(p => hasBadge(p, badgeName)).slice(0, 12);
  if (badgeProducts.length === 0) return null;
  
  return (
  <section key={`custom-badge-${badgeName}`} className={`py-6 sm:py-8 md:py-10 px-4 sm:px-6 max-w-[1800px] lg:px-8 xl:px-12 mx-auto w-full`}>
  <div className="flex flex-row items-end justify-between mb-8 sm:mb-10 border-b border-brand/10 pb-4">
  <div className="text-left">
  <p className="text-brand text-[9px] sm:text-[10px] tracking-[0.3em] uppercase font-['Montserrat'] font-bold mb-2">Special Collection</p>
  <h2 className="font-['Cormorant_Garamond'] text-3xl sm:text-4xl md:text-5xl font-medium text-ivory capitalize">{badgeName}</h2>
  </div>
  <Link to={`/shop`} className="flex items-center gap-2 text-[9px] sm:text-[10px] tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-warm-gray hover:text-brand transition-colors whitespace-nowrap">
  <span className="hidden sm:inline">View All</span> <ArrowRight size={16} strokeWidth={2} />
  </Link>
  </div>
  <ProductSlider products={badgeProducts} activeBadge={badgeName} />
  </section>
  );
  })}
  </div>
  );

  case "dynamicCollections":
  return (
  <div key="dynamicCollections" className="w-full">
  {safeCategories.map((cat, idx) => {
  const catProducts = safeAllProducts.filter(p => {
  const productCatIds = Array.isArray(p.category_ids) ? p.category_ids.map(Number) : [];
  const hasIdMatch = productCatIds.some(id => Number(id) === Number(cat.id));
  const hasSlugMatch = p.category === cat.slug || p.category === String(cat.id);
  return hasIdMatch || hasSlugMatch;
  }).slice(0, 12);

  if (catProducts.length === 0) return null;
  return (
  <section key={cat.id} className={`py-6 sm:py-8 md:py-10 px-4 sm:px-6 max-w-[1800px] lg:px-8 xl:px-12 mx-auto w-full`}>
  <div className="flex flex-row items-end justify-between mb-8 sm:mb-10 border-b border-brand/10 pb-4">
  <div className="text-left">
  <p className="text-brand text-[9px] sm:text-[10px] tracking-[0.3em] uppercase font-['Montserrat'] font-bold mb-2">{cat.subTitle || "Collection"}</p>
  <h2 className="font-['Cormorant_Garamond'] text-3xl sm:text-4xl md:text-5xl font-medium text-ivory">{cat.name}</h2>
  </div>
  <Link to={`/shop?category=${cat.slug}`} className="flex items-center gap-2 text-[9px] sm:text-[10px] tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-warm-gray hover:text-brand transition-colors whitespace-nowrap">
  <span className="hidden sm:inline">View All</span> <ArrowRight size={16} strokeWidth={2} />
  </Link>
  </div>
  <ProductSlider products={catProducts} />
  </section>
  );
  })}
  </div>
  );

 // ===== NEW COLLECTION BANNER (PICTURE SIDE, TEXT SIDE, BUTTONS BOTTOM) =====
 case "latestProduct":
 {
 const sortedByNewest = [...safeAllProducts].sort((a, b) => {
 const idA = parseInt(a.id, 10);
 const idB = parseInt(b.id, 10);
 if (!isNaN(idA) && !isNaN(idB)) {
 if (idA !== idB) return idB - idA;
 }
 const dateA = new Date((a.created_at || a.createdAt || "").replace(" ", "T")).getTime() || 0;
 const dateB = new Date((b.created_at || b.createdAt || "").replace(" ", "T")).getTime() || 0;
 return dateB - dateA;
 });
 const latestProductObj = sortedByNewest.length > 0 ? sortedByNewest[0] : null;
 if (!latestProductObj) return null;

 return (
 <section key="latestProduct" className="relative border-y border-brand/10 py-10 sm:py-16 px-4 sm:px-6 md:py-24 w-full flex items-center justify-center overflow-hidden min-h-[400px]">
 {/* Background Image with Blur Overlay */}
 <div className="absolute inset-0 w-full h-full">
 <img src={latestProductObj.image || "https://images.unsplash.com/photo-1616422285623-14c1ebbd5b5b?q=80&w=2000"} alt={latestProductObj.name} className="w-full h-full object-cover object-center scale-105" />
 <div className="absolute inset-0 /85 md:/85 backdrop-blur-md" />
 </div>

 {/* Content */}
 <div className="relative z-10 max-w-[1800px] lg:px-8 xl:px-12 mx-auto w-full">

 {/* ====== MOBILE LAYOUT (Image Left, Text Right, Buttons Bottom) ====== */}
 <div className="md:hidden flex flex-col w-full gap-5">
 <div className="flex flex-row items-center gap-4 sm:gap-5 w-full">

 {/* Left: Image */}
 <div className="w-[45%] shrink-0">
 <div className="aspect-[4/5] rounded-sm overflow-hidden border border-brand/30 shadow-2xl relative">
 <img src={latestProductObj.image || "https://images.unsplash.com/photo-1616422285623-14c1ebbd5b5b?q=80&w=800"} alt={latestProductObj.name} className="w-full h-full object-cover" />
 </div>
 </div>

 {/* Right: Details */}
 <div className="w-[55%] flex flex-col items-start text-left space-y-2.5">
 <span className="inline-block bg-brand/20 border border-brand/40 text-brand px-2 py-1 text-[8px] uppercase tracking-[0.2em] font-['Montserrat'] font-bold rounded-sm backdrop-blur-sm">
 New Collection
 </span>
 <h2 className="font-['Cormorant_Garamond'] text-2xl sm:text-3xl font-medium text-ivory leading-tight drop-shadow-md">
 {latestProductObj.name}
 </h2>
 <p className="text-[#e6dfdc]/80 text-[10px] sm:text-xs font-['Montserrat'] leading-snug drop-shadow-sm line-clamp-3">
 {latestProductObj.description || "A soft and elegant luxury apparel handcrafted for ladies."}
 </p>
 <div className="font-['Cormorant_Garamond'] text-xl text-brand font-medium drop-shadow-md">
 Rs. {Number(latestProductObj.price).toLocaleString('en-PK', { minimumFractionDigits: 0 })}
 </div>
 </div>
 </div>

 {/* Bottom: Buttons */}
 <div className="flex flex-col sm:flex-row gap-3 w-full mt-1">
 <Link to={`/product/${latestProductObj.slug}`} className="flex-1 inline-flex items-center justify-center gap-2 bg-brand text-surface-base px-4 py-3.5 text-[10px] tracking-[0.15em] uppercase font-['Montserrat'] font-bold hover:bg-brand-hover transition-colors rounded-sm shadow-xl">
 Shop Now <ArrowRight size={14} strokeWidth={2} />
 </Link>
 <Link to="/shop" className="flex-1 inline-flex items-center justify-center gap-2 border border-brand/40 text-ivory px-4 py-3.5 text-[10px] tracking-[0.15em] uppercase font-['Montserrat'] font-bold hover:text-brand transition-colors rounded-sm backdrop-blur-sm bg-black/20">
 View Collection
 </Link>
 </div>
 </div>

 {/* ====== DESKTOP LAYOUT (Text Left, Image Right) ====== */}
 <div className="hidden md:flex flex-row items-center gap-10 lg:gap-16 w-full text-left">
 <div className="flex-1 space-y-6">
 <span className="inline-block bg-brand/20 border border-brand/40 text-brand px-4 py-1.5 text-[10px] uppercase tracking-[0.2em] font-['Montserrat'] font-bold rounded-sm backdrop-blur-sm">
 New Collection
 </span>
 <h2 className="font-['Cormorant_Garamond'] text-5xl lg:text-6xl font-medium text-ivory leading-tight drop-shadow-md">
 {latestProductObj.name}
 </h2>
 <p className="text-[#e6dfdc]/80 text-base font-['Montserrat'] leading-relaxed drop-shadow-sm max-w-lg">
 {latestProductObj.description || "A soft and elegant luxury apparel handcrafted for ladies."}
 </p>
 <div className="font-['Cormorant_Garamond'] text-3xl text-brand font-medium drop-shadow-md">
 Rs. {Number(latestProductObj.price).toLocaleString('en-PK', { minimumFractionDigits: 0 })}
 </div>
 <div className="flex flex-wrap gap-4 pt-4">
 <Link to={`/product/${latestProductObj.slug}`} className="inline-flex items-center justify-center gap-2 bg-brand text-surface-base px-6 py-3.5 text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold hover:bg-brand-hover transition-colors rounded-sm shadow-xl">
 Shop Now <ArrowRight size={14} strokeWidth={2} />
 </Link>
 <Link to="/shop" className="inline-flex items-center justify-center gap-2 border border-brand/40 text-ivory px-6 py-3.5 text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold hover:border-brand hover:text-brand hover:bg-brand/10 transition-colors rounded-sm backdrop-blur-sm bg-black/20">
 View Collection
 </Link>
 </div>
 </div>
 <div className="flex-1 w-full max-w-md lg:max-w-lg">
 <div className="aspect-[4/5] rounded-sm overflow-hidden border border-brand/30 shadow-2xl relative group">
 <img src={latestProductObj.image || "https://images.unsplash.com/photo-1616422285623-14c1ebbd5b5b?q=80&w=800"} alt={latestProductObj.name} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
 <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
 </div>
 </div>
 </div>

 </div>
 </section>
 );
 }

 case "testimonials":
 const sortedReviews = [...reviews].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
 const displayedReviews = sortedReviews.length > 0
 ? sortedReviews
 .filter(r => !r.product_id) // Only show overall store reviews on homepage
 .map(r => ({
 author: r.user_name || "Verified Customer",
 text: r.comment,
 rating: r.rating,
 image: r.media_url || r.product_image || "",
 media_type: r.media_type || (r.media_url && r.media_url.match(/\.(mp4|webm|ogg|mov)($|\?)/i) ? 'video' : 'image'),
 location: r.product_name ? `Reviewed: ${r.product_name}` : "Overall Service Review",
 verified: true
 }))
 : parsedTestimonials;
 return (
 <div className="w-full overflow-hidden" key="testimonials">
 <TestimonialsSection
 testimonials={displayedReviews}
 title={reviews.length > 0 ? "Customer Reviews" : testimonialsTitle}
 subtitle={reviews.length > 0 ? "Real experiences shared by our verified buyers" : testimonialsSubtitle}
 />
 </div>
 );

 default:
 return null;
 }
 };

 return (
 <div className=" relative overflow-x-hidden w-full min-h-screen">
      {sectionsOrder
        .filter(s => s.enabled !== false)
        .map(section => renderSection(section.id))
      }

      {/* Overall service reviews (Write/Edit/Delete form & User Review Card) */}
      <OverallReviewsSection />

      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          animation: marquee 25s linear infinite;
        }
      `}</style>
    </div>
  );
}
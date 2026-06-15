import { useState, useEffect, useRef, useCallback } from "react";
import { Link, useNavigate, useLocation } from "react-router";
import { ShoppingBag, Search, User, Navigation, Menu, X, ChevronDown, ChevronLeft, ChevronRight, Bell } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useCartStore } from "../../store/cartStore";
import { useAuthStore } from "../../store/authStore";
import { useSiteSettingsStore } from "../../store/siteSettingsStore";
import { fetchProducts, fetchCategories, fetchNotifications } from "../../lib/api";
import { MOCK_PRODUCTS } from "../../lib/mockData";
import { filterVisibleProducts } from "../../lib/productUtils";
import logoImg from "../../../assets/logo-removebg-preview.png";

function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function Navbar() {
  const navigate = useNavigate();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [dbCategories, setDbCategories] = useState([]);

  const [expandedCategory, setExpandedCategory] = useState(null);

  const { totalItems, toggleCart } = useCartStore();
  const { isAuthenticated, user, token } = useAuthStore();
  const { announcementText, announcementVisible, storeName, headerCategories } = useSiteSettingsStore();
  const location = useLocation();
  const searchInputRef = useRef(null);
  const debouncedQuery = useDebounce(searchQuery, 280);

  const cartCount = totalItems();

  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setUnreadNotificationsCount(0);
      return;
    }
    
    const loadUnreadCount = async () => {
      try {
        const res = await fetchNotifications(token);
        if (res && res.success) {
          setUnreadNotificationsCount(res.unread_count || 0);
        }
      } catch (err) {
        console.warn("Failed to fetch unread notification count in Navbar:", err);
      }
    };
    
    loadUnreadCount();
    
    const interval = setInterval(loadUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [isAuthenticated, token, location.pathname]);

  // ===== CATEGORIES SCROLL LOGIC =====

  useEffect(() => {
    fetchProducts().then((p) => setAllProducts(filterVisibleProducts(p))).catch(() => setAllProducts(filterVisibleProducts(MOCK_PRODUCTS)));
    fetchCategories().then(setDbCategories).catch(console.error);
  }, []);

  const [navLinks, setNavLinks] = useState([{ href: "/shop", label: "Shop All" }]);

  useEffect(() => {
    if (!dbCategories.length) return;

    let selectedHeaderIds = headerCategories;
    if (typeof selectedHeaderIds === "string") {
      try { selectedHeaderIds = JSON.parse(selectedHeaderIds); } catch (e) { selectedHeaderIds = []; }
    }
    if (!Array.isArray(selectedHeaderIds)) selectedHeaderIds = [];
    const pinnedIds = selectedHeaderIds.map(String);

    let displayCats = [];
    if (pinnedIds.length > 0) {
      displayCats = dbCategories.filter((c) => pinnedIds.includes(String(c.id)) && !c.parentId);
    } else {
      displayCats = dbCategories.filter((c) => !c.parentId);
    }

    const sortByPriority = (arr) =>
      [...arr].sort((a, b) => {
        const pa = a.priority > 0 ? a.priority : Infinity;
        const pb = b.priority > 0 ? b.priority : Infinity;
        return pa - pb;
      });

    const builtLinks = sortByPriority(displayCats).map((cat) => {
      const subCats = dbCategories.filter((c) => String(c.parentId) === String(cat.id));
      return {
        label: cat.name,
        href: `/shop?category=${cat.slug}`,
        subLinks: subCats.length > 0
          ? sortByPriority(subCats).map((sub) => ({
              href: `/shop?category=${sub.slug}`,
              label: sub.name,
            }))
          : null,
      };
    });

    setNavLinks([{ href: "/shop", label: "Shop All" }, ...builtLinks]);
  }, [dbCategories, headerCategories]);



  useEffect(() => {
    if (debouncedQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const q = debouncedQuery.toLowerCase();
    const results = allProducts
      .filter((p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
      .slice(0, 5);
    setSearchResults(results);
  }, [debouncedQuery, allProducts]);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setExpandedCategory(null);
  }, [location.pathname]);

  useEffect(() => {
    if (mobileMenuOpen || searchOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [mobileMenuOpen, searchOpen]);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setSearchQuery("");
    setSearchResults([]);
  }, []);

  const toggleAccordion = (label) => {
    setExpandedCategory(expandedCategory === label ? null : label);
  };

  return (
    <>
      <style>{`
        @keyframes marquee-announcement {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee-announcement {
          animation: marquee-announcement 25s linear infinite;
        }
        @keyframes marquee-categories {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee-categories {
          animation: marquee-categories 120s linear infinite;
        }
        .pause-on-hover:hover {
          animation-play-state: paused;
        }
        /* Global CSS trick to hide scrollbars on sliders but keep them scrollable */
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      <div className="fixed top-0 left-0 right-0 w-full z-50 flex flex-col">
        {/* ====== AUTO SCROLLING ANNOUNCEMENT BAR ====== */}
        {announcementVisible && (
          <div className="bg-brand-deep text-ivory py-2 sm:py-2.5 px-0 text-[9px] sm:text-[10px] tracking-[0.15em] sm:tracking-[0.2em] uppercase font-['Montserrat'] w-full shadow-md font-semibold sm:font-normal overflow-hidden flex whitespace-nowrap">
            <div className="flex w-max animate-marquee-announcement items-center">
              {[...Array(6)].map((_, i) => (
                <span key={i} className="flex items-center px-4 sm:px-8">
                  {announcementText}
                  <span className="inline-block px-4 sm:px-8 opacity-50">✦</span>
                </span>
              ))}
            </div>
          </div>
        )}

        <header
          className={`w-full transition-all duration-500 flex flex-col ${isScrolled ? "bg-[#0a0a0a]/95 backdrop-blur-lg shadow-lg border-b border-brand/15" : "bg-transparent border-b border-brand/5"
            }`}
        >
          <div className="w-full max-w-[2000px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">

            {/* ====== HEADER CONTENT (Single Row) ====== */}
            <div className="flex items-center justify-between h-16 lg:h-20 w-full gap-4">

              {/* LEFT SIDE: Hamburger & Logo */}
              <div className="flex items-center justify-start lg:w-[15%] xl:w-[20%] gap-3 sm:gap-4 shrink-0">
                <button
                  onClick={() => setMobileMenuOpen(true)}
                  className="lg:hidden text-ivory/80 hover:text-brand py-2 pr-2 -ml-1 transition-all active:scale-95"
                  aria-label="Open menu"
                >
                  <Menu size={24} strokeWidth={1.5} />
                </button>

                <Link
                  to="/"
                  className="font-['Cormorant_Garamond'] text-xl md:text-2xl lg:text-3xl font-semibold tracking-[0.1em] sm:tracking-[0.15em] uppercase text-ivory hover:text-brand transition-colors duration-500 whitespace-nowrap flex items-center gap-2 sm:gap-3"
                >
                  <img src={logoImg} alt="Logo" className="w-7 h-7 md:w-9 md:h-9 object-contain" />
                  <span className="hidden sm:block">{storeName}</span>
                </Link>
              </div>

              {/* CENTER SIDE: Sliding Nav Links (Desktop Only) */}
              <nav className="hidden lg:flex flex-1 items-center relative h-full mx-4 lg:mx-8 min-w-0" style={{ clipPath: 'inset(-2000px 0px -2000px 0px)' }}>
                <div className="flex items-center h-full animate-marquee-categories pause-on-hover w-max">
                  {[...Array(4)].map((_, i) => (
                    <div key={`cat-set-${i}`} className="flex items-center h-full gap-5 xl:gap-8 pr-5 xl:pr-8">
                      {navLinks.map((link, idx) => (
                        <div key={`link-${i}-${idx}`} className="h-full flex items-center relative group shrink-0 whitespace-nowrap">
                          <Link
                            to={link.href}
                            className="whitespace-nowrap text-[11px] xl:text-xs tracking-[0.15em] uppercase text-ivory/80 group-hover:text-brand transition-colors duration-300 font-['Montserrat'] flex items-center gap-1.5 h-full relative after:content-[''] after:absolute after:bottom-[calc(50%-14px)] after:left-0 after:w-0 after:h-[1px] after:bg-brand group-hover:after:w-full after:transition-all after:duration-300"
                          >
                            {link.label}
                            {link.subLinks && <ChevronDown size={14} className="group-hover:rotate-180 transition-transform duration-300 text-warm-gray group-hover:text-brand" />}
                          </Link>

                          {link.subLinks && (
                            <div className="absolute top-[80%] left-1/2 -translate-x-1/2 pt-2 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all duration-300 transform translate-y-2 group-hover:translate-y-0 z-[100]">
                              <div className="bg-surface-base/95 backdrop-blur-xl border border-brand/20 shadow-2xl p-5 min-w-[200px] flex flex-col gap-4 rounded-sm relative overflow-hidden text-center">
                                <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-brand/50 to-transparent"></div>
                                {link.subLinks.map((sub) => (
                                  <Link
                                    key={sub.label}
                                    to={sub.href}
                                    className="whitespace-nowrap text-[10px] tracking-[0.15em] uppercase text-warm-gray hover:text-brand hover:translate-x-1 transition-all duration-300 font-['Montserrat'] block"
                                  >
                                    {sub.label}
                                  </Link>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </nav>

              {/* RIGHT SIDE: Icons */}
              <div className="flex items-center justify-end lg:w-[15%] xl:w-[20%] gap-3 sm:gap-4 h-full shrink-0">
                <button onClick={() => setSearchOpen(true)} className="text-ivory/80 hover:text-brand transition-all duration-300">
                  <Search size={20} className="sm:w-5 sm:h-5 lg:w-[22px] lg:h-[22px]" strokeWidth={1.5} />
                </button>

                {isAuthenticated && (
                  <Link to="/account/notifications" className="text-ivory/80 hover:text-brand relative transition-all duration-300" title="Notifications">
                    <Bell size={20} className="sm:w-5 sm:h-5 lg:w-[22px] lg:h-[22px]" strokeWidth={1.5} />
                    {unreadNotificationsCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center font-['Montserrat'] shadow-sm animate-pulse">
                        {unreadNotificationsCount}
                      </span>
                    )}
                  </Link>
                )}

                <Link to={isAuthenticated ? "/account" : "/auth"} className="hidden sm:block text-ivory/80 hover:text-brand transition-all duration-300">
                  <User size={20} className="lg:w-[22px] lg:h-[22px]" strokeWidth={1.5} />
                </Link>

                <Link to={isAuthenticated ? "/account/orders" : "/auth"} className="hidden sm:block text-ivory/80 hover:text-brand transition-all duration-300" title="Track Order">
                  <Navigation size={20} className="lg:w-[22px] lg:h-[22px]" strokeWidth={1.5} />
                </Link>

                <button onClick={toggleCart} className="text-ivory/80 hover:text-brand relative transition-all duration-300">
                  <ShoppingBag size={20} className="sm:w-5 sm:h-5 lg:w-[22px] lg:h-[22px]" strokeWidth={1.5} />
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1.5 w-4 h-4 rounded-full bg-brand text-surface-base text-[9px] font-bold flex items-center justify-center font-['Montserrat'] shadow-sm">
                      {cartCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

          </div>
        </header>
      </div>

      {/* Spacer div to push content below the fixed header */}
      <div className={`w-full ${announcementVisible ? "h-[96px] lg:h-[114px]" : "h-16 lg:h-20"}`}></div>

      {/* ===== MOBILE SIDEBAR MENU ===== */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}
              className="fixed inset-0 z-[60] bg-surface-base/80 backdrop-blur-md lg:hidden"
              onClick={() => setMobileMenuOpen(false)}
            />

            <motion.div
              initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "tween", duration: 0.3, ease: "easeInOut" }}
              className="fixed top-0 left-0 h-[100dvh] w-[62%] max-w-[240px] bg-surface-base border-r border-brand/15 z-[70] lg:hidden flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-4 border-b border-brand/10 bg-gradient-to-b from-surface-2 to-transparent shrink-0">
                <div className="flex items-center gap-2">
                  <img src={logoImg} alt="Logo" className="w-6 h-6 object-contain" />
                  <span className="font-['Cormorant_Garamond'] text-xl tracking-[0.1em] font-semibold uppercase text-brand">
                    {storeName}
                  </span>
                </div>
                <button onClick={() => setMobileMenuOpen(false)} className="text-warm-gray hover:text-ivory transition-all p-1.5 -mr-1 bg-surface-2 rounded-sm border border-brand/10">
                  <X size={17} strokeWidth={1.5} />
                </button>
              </div>

              <nav className="flex flex-col px-4 py-3 gap-2.5 overflow-y-auto overscroll-contain flex-1 no-scrollbar">
                {navLinks.map((link) => (
                  <div key={link.label} className="w-full">
                    <div className="flex items-center justify-between w-full border-b border-brand/5 pb-1.5">
                      <Link
                        to={link.href}
                        onClick={() => !link.subLinks && setMobileMenuOpen(false)}
                        className={`text-lg font-['Cormorant_Garamond'] font-medium py-1.5 transition-all duration-300 flex-1 ${expandedCategory === link.label ? "text-brand italic" : "text-ivory"}`}
                      >
                        {link.label}
                      </Link>

                      {link.subLinks && (
                        <button onClick={() => toggleAccordion(link.label)} className="p-2 -mr-2 text-warm-gray transition-colors">
                          <ChevronDown size={20} strokeWidth={1} className={`transition-transform duration-300 ${expandedCategory === link.label ? "rotate-180 text-brand" : ""}`} />
                        </button>
                      )}
                    </div>

                    <AnimatePresence>
                      {link.subLinks && expandedCategory === link.label && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          <div className="flex flex-col gap-3 pl-3 pt-3 pb-1.5 border-l border-brand/20 ml-2 mt-1 relative">
                            {link.subLinks.map((sub) => (
                              <Link
                                key={sub.label} to={sub.href} onClick={() => setMobileMenuOpen(false)}
                                className="text-base font-['Cormorant_Garamond'] font-medium text-warm-gray py-0.5 flex items-center gap-2.5 transition-all"
                              >
                                <span className="w-2 h-[1px] bg-brand/40 block"></span>
                                {sub.label}
                              </Link>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </nav>

              <div className="px-4 pb-6 pt-3 bg-gradient-to-t from-surface-2 to-transparent shrink-0">
                <Link
                  to={isAuthenticated ? "/account" : "/auth"} onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between border-t border-brand/20 pt-4 pb-1.5"
                >
                  <span className="text-[10px] tracking-[0.2em] uppercase text-warm-gray font-['Montserrat'] font-semibold">
                    {isAuthenticated ? "My Account" : "Sign In"}
                  </span>
                  <User size={16} strokeWidth={1.5} className="text-warm-gray" />
                </Link>

                {isAuthenticated && (
                  <Link
                    to="/account/notifications" onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between border-t border-brand/10 pt-3 pb-1.5"
                  >
                    <span className="text-[10px] tracking-[0.2em] uppercase text-warm-gray font-['Montserrat'] font-semibold flex items-center gap-1.5">
                      Notifications
                      {unreadNotificationsCount > 0 && (
                        <span className="bg-red-500 text-white text-[8px] px-1.5 py-0.5 rounded-full font-bold ml-1">
                          {unreadNotificationsCount}
                        </span>
                      )}
                    </span>
                    <Bell size={16} strokeWidth={1.5} className="text-warm-gray" />
                  </Link>
                )}

                {isAuthenticated && (
                  <Link
                    to="/account/orders" onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between border-t border-brand/10 pt-3 pb-1.5"
                  >
                    <span className="text-[10px] tracking-[0.2em] uppercase text-warm-gray font-['Montserrat'] font-semibold">
                      Track Order
                    </span>
                    <Navigation size={16} strokeWidth={1.5} className="text-warm-gray" />
                  </Link>
                )}

                {(user?.isAdmin || user?.role === 'admin' || user?.is_admin) && (
                  <Link
                    to="/admin" onClick={() => setMobileMenuOpen(false)}
                    className="text-[9px] tracking-[0.2em] uppercase text-surface-base bg-brand mt-3 px-4 py-3 text-center font-bold block rounded-sm shadow-md"
                  >
                    Admin Panel
                  </Link>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ===== SEARCH OVERLAY ===== */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[80] bg-surface-base/95 backdrop-blur-xl flex items-start justify-center pt-20 md:pt-32 px-4 sm:px-6 overflow-y-auto no-scrollbar"
            onClick={(e) => e.target === e.currentTarget && closeSearch()}
          >
            <div className="w-full max-w-3xl mb-10">
              <div className="relative flex items-center border-b border-brand/40 focus-within:border-brand transition-colors">
                <Search size={28} className="text-brand/60 mr-4 sm:mr-6 shrink-0" />
                <input
                  ref={searchInputRef} autoFocus
                  type="text" value={searchQuery} 
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && searchQuery.trim()) {
                      closeSearch();
                      navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
                    }
                  }}
                  placeholder="Search collections..."
                  className="w-full bg-transparent text-ivory text-3xl sm:text-5xl font-['Cormorant_Garamond'] py-3 sm:py-4 outline-none pr-12"
                />
                <button onClick={closeSearch} className="absolute right-0 top-1/2 -translate-y-1/2 text-warm-gray hover:text-ivory p-2 transition-transform active:rotate-90">
                  <X size={24} className="sm:w-7 sm:h-7" strokeWidth={1.5} />
                </button>
              </div>
              <p className="text-[10px] sm:text-xs font-['Montserrat'] text-warm-gray/60 mt-3 tracking-widest uppercase">
                Press Enter to view all results
              </p>

              {searchResults.length > 0 && (
                <div className="mt-8 md:mt-12 pb-16">
                  <h3 className="text-[10px] sm:text-xs font-['Montserrat'] text-brand tracking-[0.25em] uppercase font-bold mb-6">Suggested Pieces</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {searchResults.map((p) => (
                      <Link 
                        key={p.id} 
                        to={`/product/${p.slug}`} 
                        onClick={closeSearch} 
                        className="flex items-center gap-4 bg-surface-2/80 hover:bg-surface-4 p-3 rounded-sm border border-brand/10 hover:border-brand/40 transition-all duration-300 group shadow-md"
                      >
                        <div className="w-16 h-20 bg-surface-4 shrink-0 rounded-sm border border-brand/10 group-hover:border-brand/30 overflow-hidden transition-colors">
                          <img src={p.image} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt={p.name} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-ivory group-hover:text-brand font-['Cormorant_Garamond'] text-lg sm:text-xl font-medium truncate transition-colors">{p.name}</p>
                          <p className="text-[9px] sm:text-[10px] text-warm-gray uppercase tracking-[0.2em] mt-1.5 truncate">{p.category}</p>
                          <p className="text-xs text-brand font-['Montserrat'] font-bold mt-1">
                            Rs. {Number(p.price).toLocaleString()}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {searchQuery.trim().length >= 2 && searchResults.length === 0 && (
                <div className="mt-12 text-center py-10 border border-brand/10 bg-surface-2/40 rounded-sm">
                  <p className="font-['Cormorant_Garamond'] text-2xl text-ivory mb-2">No matching pieces found</p>
                  <p className="text-xs text-warm-gray font-['Montserrat'] mb-6">Try searching for popular categories like lace, silk, or satin.</p>
                  <div className="flex flex-wrap justify-center gap-2 max-w-md mx-auto">
                    {["Lace", "Silk", "Satin", "Bras", "Panties", "New Arrivals"].map((tag) => (
                      <button
                        key={tag}
                        onClick={() => {
                          setSearchQuery(tag);
                          searchInputRef.current?.focus();
                        }}
                        className="px-3.5 py-1.5 bg-surface-4 border border-brand/20 hover:border-brand hover:text-ivory text-[10px] text-warm-gray font-['Montserrat'] uppercase tracking-widest rounded-full transition-colors"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
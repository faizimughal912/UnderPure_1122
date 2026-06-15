import { create } from "zustand";

const isLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
const API_URL = isLocal 
  ? "http://127.0.0.1/backend/index.php/settings" 
  : "https://www.underpure.com/backend/index.php/settings";

export const DEFAULTS = {
  announcementText: "Complimentary Shipping on Orders Over $150 • New Collection Now Available",
  announcementVisible: true,
  heroHeadline: "Dressed in",
  heroHeadlineItalic: "Nothing But Luxury",
  heroSubheadline: "Handcrafted lingerie for the woman who understands that true luxury begins with what lies beneath.",
  heroBadgeText: "New Collection • Spring 2026",
  heroCtaText: "Shop The Collection",
  freeShippingThreshold: 5000,
  deliveryFee: 200,
  storeName: "Underpure",
  storeEmail: "hello@underpure.com",
  storePhone: "+44 20 7123 4567",
  onesignalAppId: "",
  storeAddress: "Lahore, Pakistan",
  instagramUrl: "#",
  facebookUrl: "#",
  twitterUrl: "#",
  newsletterTitle: "Join Our Inner Circle",
  newsletterSub: "Be the first to discover new collections, exclusive offers, and intimate styling notes.",
  footerTagline: "Luxury lingerie and intimate apparel, crafted for the discerning woman. Beauty in every thread.",
  maintenanceMode: false,
  headerCategories: "[]",
  heroImages: [],
  heroImagesMobile: [],
  testimonials: [
    {
      id: 1,
      author: "Isabelle M.",
      location: "Lahore, Pakistan",
      text: "I've never owned anything quite like this. The fabric feels like a second skin. Worth every penny.",
      image: "https://images.unsplash.com/photo-1599839770015-53df36f312a8?w=400&q=80",
      rating: 5,
      verified: true,
    },
    {
      id: 2,
      author: "Camille D.",
      location: "Paris, France",
      text: "The quality is absolutely amazing. I bought this as a gift for myself and I have zero regrets.",
      image: "https://images.unsplash.com/photo-1599839770015-53df36f312a8?w=400&q=80",
      rating: 5,
      verified: true,
    },
    {
      id: 3,
      author: "Sophie K.",
      location: "New York, US",
      text: "Gorgeous piece — the construction feels very premium. Highly recommended!",
      image: "https://images.unsplash.com/photo-1599839770015-53df36f312a8?w=400&q=80",
      rating: 5,
      verified: true,
    },
  ],
  testimonialsTitle: "What Our Clients Say",
  testimonialsSubtitle: "Join thousands of customers who have discovered the perfect blend of luxury, comfort, and safety",
  homeSectionPriority: JSON.stringify([
    { id: "hero", label: "Hero Banner", enabled: true },
    { id: "marquee", label: "Ticker Bar", enabled: true },
    { id: "latestProduct", label: "Latest Featured Product", enabled: true },
    { id: "categories", label: "Category Grid", enabled: true },
    { id: "newArrivals", label: "New Arrivals", enabled: true },
    { id: "bestSellers", label: "Best Sellers", enabled: true },
    { id: "trending", label: "Trending Collections", enabled: true },
    { id: "exclusive", label: "Limited Editions", enabled: true },
    { id: "topPicks", label: "Top Picks", enabled: true },
    { id: "sale", label: "Sale Items", enabled: true },
    { id: "clearance", label: "Clearance Outlet", enabled: true },
    { id: "customBadges", label: "Custom Badge Collections", enabled: true },
    { id: "dynamicCollections", label: "Category Sliders", enabled: true },
    { id: "testimonials", label: "Testimonials", enabled: true },
  ]),
  premiumPrivileges: ["Free Shipping", "10% VIP Discount", "Priority Support"],
  privacyPolicy: "",
  termsOfService: "",
  cookiePolicy: "",
  supportFaq: JSON.stringify([
    {
      category: 'Orders & Payment',
      questions: [
        { q: 'What payment methods do you accept?', a: 'We accept all major credit/debit cards, bank transfers, and Cash on Delivery (COD) for domestic orders.' },
        { q: 'Can I change or cancel my order?', a: 'Orders can be cancelled or modified within 2 hours of placement. After this window, processing begins and changes may not be possible.' }
      ]
    },
    {
      category: 'Sizing & Fit',
      questions: [
        { q: 'How do I know my size?', a: 'Please refer to our detailed Size Guide. If you are still unsure, our experts can help you via WhatsApp or Email.' },
        { q: 'Do you offer custom sizing?', a: 'Currently, we offer a range of standard sizes from XS to XL. Custom sizing is not available at this time.' }
      ]
    },
    {
      category: 'Returns',
      questions: [
        { q: 'What is your return policy?', a: 'We offer a 7-day return policy for unused items with original tags. Hygiene stickers must remain intact.' },
        { q: 'How long do refunds take?', a: 'Once the returned item passes quality check, refunds are processed within 5-7 business days.' }
      ]
    }
  ]),
  supportShipping: JSON.stringify([
    {
      title: 'Shipping Policy',
      content: [
        'Standard Shipping (3-5 business days): Rs. 200',
        'Express Shipping (1-2 business days): Rs. 500',
        'Complimentary shipping on orders above Rs. 5,000',
        'All orders are processed within 24-48 hours.'
      ]
    },
    {
      title: 'Returns & Exchanges',
      content: [
        'Hassle-free returns within 7 days of delivery.',
        'Items must be unworn, with original tags and hygiene stickers intact.',
        'Exchanges are subject to stock availability.',
        'Refunds are processed within 5-7 business days after quality check.'
      ]
    },
    {
      title: 'International Shipping',
      content: [
        'We currently ship to select international destinations.',
        'Shipping rates and delivery times vary by country.',
        'Customs duties and taxes are to be borne by the customer.'
      ]
    },
    {
      title: 'Quality Guarantee',
      content: [
        'Every piece is inspected for quality before dispatch.',
        'In the rare case of a manufacturing defect, we offer a full replacement.',
        'Please contact us within 48 hours of delivery for defect claims.'
      ]
    }
  ]),
  supportSizeGuide: JSON.stringify({
    sizes: [
      { size: 'XS', bust: '30-32', waist: '24-25', hips: '33-34' },
      { size: 'S', bust: '32-34', waist: '26-27', hips: '35-36' },
      { size: 'M', bust: '34-36', waist: '28-29', hips: '37-38' },
      { size: 'L', bust: '36-38', waist: '30-31', hips: '39-40' },
      { size: 'XL', bust: '38-40', waist: '32-33', hips: '41-42' },
    ],
    howToMeasure: "<li><span className=\"text-brand font-bold mr-2\">Bust:</span> Measure around the fullest part of your chest.</li>\n<li><span className=\"text-brand font-bold mr-2\">Waist:</span> Measure around the narrowest part of your waistline.</li>\n<li><span className=\"text-brand font-bold mr-2\">Hips:</span> Measure around the fullest part of your hips.</li>",
    fitTips: "If you're between sizes, we recommend sizing up for a more comfortable fit, or sizing down for a more snug, sculpted feel. Most of our pieces have high stretch content."
  }),
  supportCare: JSON.stringify([
    {
      title: 'Gentle Hand Wash',
      description: 'Lingerie is delicate. We recommend hand washing in cool water using a mild, alcohol-free detergent. Soak for 5-10 minutes and gently squeeze.'
    },
    {
      title: 'Air Dry Only',
      description: 'Never use a tumble dryer. Dry your pieces flat on a clean towel or hang them over a plastic hanger. Heat from dryers can damage elastic and lace.'
    },
    {
      title: 'Avoid Direct Sun',
      description: 'Direct sunlight can fade the vibrant colors of your lingerie. Dry in a shaded, well-ventilated area to preserve the fabric integrity.'
    },
    {
      title: 'Storage & Handling',
      description: 'Store your bras by nesting them inside each other to maintain cup shape. Avoid folding lace pieces to prevent snagging.'
    }
  ]),
};

export const useSiteSettingsStore = create((set, get) => ({
  ...DEFAULTS,
  loading: false,

  fetchSettings: async () => {
    set({ loading: true });
    try {
      const response = await fetch(`${API_URL}?_t=${Date.now()}`, {
        headers: {
          "Cache-Control": "no-cache, no-store, must-revalidate",
          "Pragma": "no-cache",
          "Expires": "0"
        }
      });
      
      // Try to parse as JSON
      const text = await response.text();
      
      let data;
      try {
        data = JSON.parse(text);
      } catch (parseError) {
        console.error("Settings API returned non-JSON response:", text.substring(0, 200));
        console.error("Parse error:", parseError);
        throw new Error("Invalid JSON from settings API");
      }

      if (response.ok && data && typeof data === 'object') {
        // Ensure array fields are parsed if they come as strings, and merge defaults
        const arrayFields = ['heroImages', 'heroImagesMobile', 'testimonials', 'homeSectionPriority', 'headerCategories', 'premiumPrivileges', 'supportFaq', 'supportShipping', 'supportCare'];
        arrayFields.forEach(field => {
          if (data[field]) {
            let parsedArr;
            try {
              parsedArr = typeof data[field] === 'string' ? JSON.parse(data[field]) : data[field];
              if (!Array.isArray(parsedArr)) parsedArr = [];
              
              // Smart merge to never lose newly introduced sections (like latestProduct, trending, exclusive)
              if (field === 'homeSectionPriority') {
                const defaultSections = JSON.parse(DEFAULTS.homeSectionPriority);
                const existingIds = new Set(parsedArr.map(s => s.id));
                defaultSections.forEach(ds => {
                  if (!existingIds.has(ds.id)) {
                    if (ds.id === 'latestProduct') {
                      // Insert right after marquee (usually index 1 or 2)
                      const marqueeIdx = parsedArr.findIndex(x => x.id === 'marquee');
                      if (marqueeIdx >= 0) {
                        parsedArr.splice(marqueeIdx + 1, 0, ds);
                      } else {
                        parsedArr.splice(2, 0, ds);
                      }
                    } else {
                      parsedArr.push(ds);
                    }
                  }
                });
              }
              
              data[field] = parsedArr;
            } catch (e) {
              console.warn(`Failed to parse ${field}:`, e);
              data[field] = typeof DEFAULTS[field] === 'string' ? JSON.parse(DEFAULTS[field]) : (DEFAULTS[field] || []);
            }
          }
        });
        
        // Parse object fields
        if (data.supportSizeGuide) {
          try {
            data.supportSizeGuide = typeof data.supportSizeGuide === 'string' ? JSON.parse(data.supportSizeGuide) : data.supportSizeGuide;
          } catch(e) {
            data.supportSizeGuide = JSON.parse(DEFAULTS.supportSizeGuide);
          }
        }

        set((state) => ({ ...state, ...data }));
        console.log("Store settings fetched and synced successfully");
      }
    } catch (error) {
      console.error("Failed to fetch store settings from backend:", error);
      // Silently fail and use defaults - don't break the app
    } finally {
      set({ loading: false });
    }
  },

  updateSettings: async (newSettings, token) => {
    // Optimistic Update: UI ko foran update kar dein taake user ko fast feel ho
    set((state) => ({ ...state, ...newSettings }));

    // Backend me save karein
    if (token) {
      try {
        const method = "PUT";
        const headers = {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        };
        let finalMethod = method;
        
        // Support method override for servers that restrict PUT/DELETE HTTP methods
        if (method === "PUT" || method === "DELETE") {
          headers["X-HTTP-Method-Override"] = method;
          finalMethod = "POST";
        }

        const response = await fetch(API_URL, {
          method: finalMethod,
          headers,
          body: JSON.stringify(newSettings)
        });

        if (!response.ok) {
          const errText = await response.text();
          console.error("Backend failed to save settings:", response.status, errText);
          throw new Error("Failed to save settings to database");
        }
        
        console.log("Settings successfully synced to database");
      } catch (error) {
        console.error("Critical error syncing settings:", error);
        // Re-fetch to sync UI back with DB reality since update failed
        get().fetchSettings();
        throw error;
      }
    }
  },

  resetToDefaults: () => set((state) => ({ ...state, ...DEFAULTS })),
}));
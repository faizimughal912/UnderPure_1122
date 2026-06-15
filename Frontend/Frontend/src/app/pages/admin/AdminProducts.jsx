import { useEffect, useState } from "react";
import { Plus, Edit2, Trash2, X, Search, Star, Layers, UploadCloud, Upload, Image as ImageIcon, Eye, EyeOff } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { fetchProducts, fetchCategories, createProduct, updateProduct, deleteProduct, fetchSizeClasses, fetchBadges, createBadge } from "../../lib/api";
import { useAuthStore } from "../../store/authStore";
import { isSizeDisabled } from "../../lib/productUtils";
import { toast } from "sonner";
import { HexColorPicker } from "react-colorful";
import * as Popover from "@radix-ui/react-popover";

const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : { r: 0, g: 0, b: 0 };
};

const rgbToHex = (r, g, b) => {
  const toHex = (n) => {
    const h = Math.max(0, Math.min(255, n)).toString(16);
    return h.length === 1 ? "0" + h : h;
  };
  return "#" + toHex(r) + toHex(g) + toHex(b);
};

const PremiumColorPicker = ({ value, onChange }) => {
  const rgb = hexToRgb(value || "var(--surface-base)");

  const handleRgbChange = (channel, val) => {
    const num = val === "" ? 0 : Number(val);
    const newRgb = { ...rgb, [channel]: Math.max(0, Math.min(255, num)) };
    onChange(rgbToHex(newRgb.r, newRgb.g, newRgb.b));
  };

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          className="w-10 h-10 sm:w-12 sm:h-12 rounded-sm border border-brand/30 cursor-pointer shadow-inner relative overflow-hidden shrink-0"
          style={{ backgroundColor: value || "var(--surface-base)" }}
        >
          <div className="absolute inset-0 bg-white/5 opacity-0 hover:opacity-100 transition-opacity" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="z-[100] bg-surface-4 border border-brand/30 p-4 rounded-sm shadow-2xl animate-in fade-in zoom-in duration-200"
          sideOffset={8}
          align="start"
        >
          <div className="flex flex-col gap-4">
            <style>
              {`
                .react-colorful { width: 200px !important; height: 200px !important; }
                .react-colorful__saturation { border-radius: 2px 2px 0 0 !important; }
                .react-colorful__hue { border-radius: 0 0 2px 2px !important; height: 12px !important; }
                .react-colorful__pointer { width: 16px !important; height: 16px !important; }
              `}
            </style>
            <HexColorPicker color={value || "var(--surface-base)"} onChange={onChange} />
            
            <div className="flex flex-col gap-3 pt-3 border-t border-brand/10">
              <div className="flex items-center gap-2">
                 <div className="w-8 h-8 rounded-full border border-white/10 shrink-0 shadow-sm" style={{ backgroundColor: value }} />
                 <input
                   type="text"
                   value={value || "var(--surface-base)"}
                   onChange={(e) => {
                     const val = e.target.value;
                     if (val.startsWith("#") || val.length <= 7) {
                       onChange(val);
                     }
                   }}
                   className="flex-1 bg-surface-1 border border-brand/20 px-2 py-1.5 text-[10px] text-ivory rounded-sm focus:border-brand outline-none font-mono uppercase tracking-widest"
                 />
              </div>
              
              <div className="grid grid-cols-3 gap-2">
                {['r', 'g', 'b'].map((channel) => (
                  <div key={channel} className="flex flex-col gap-1">
                    <span className="text-[8px] uppercase tracking-[0.2em] text-warm-gray font-bold text-center">{channel}</span>
                    <input
                      type="number"
                      value={rgb[channel]}
                      min={0}
                      max={255}
                      onChange={(e) => handleRgbChange(channel, e.target.value)}
                      className="w-full bg-surface-1 border border-brand/20 px-1 py-1.5 text-[10px] text-ivory rounded-sm text-center focus:border-brand outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
          <Popover.Arrow className="fill-brand/30" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};

const EMPTY_FORM = {
  name: "",
  slug: "",
  category: "",
  subCategory: "",
  category_ids: [],
  price: 0,
  originalPrice: "",
  description: "",
  longDescription: "",
  image: "",
  variants: [],
  inStock: true,
  badge: "",
  featured: false,
  stockCount: 0,
  lowStockThreshold: 5,
  inventory: [] // Array of { color, images: [], sizes: [{ size, stock }] }
};

const compressImage = (file, maxWidth = 1200, maxHeight = 1200, quality = 0.75) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        const compressedBase64 = canvas.toDataURL("image/jpeg", quality);
        resolve(compressedBase64);
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export function AdminProducts() {
  const { token } = useAuthStore();
  const [products, setProducts] = useState([]);
  const [categoriesList, setCategoriesList] = useState([]);
  const [dbBadges, setDbBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [sizeClasses, setSizeClasses] = useState([]);

  const [builderVariants, setBuilderVariants] = useState([]);
  const [tempSize, setTempSize] = useState("");
  const [tempColor, setTempColor] = useState({});
  const [newCustomBadge, setNewCustomBadge] = useState("");
  const [discountType, setDiscountType] = useState("none");
  const [discountValue, setDiscountValue] = useState("");

  const getSelectedBadges = (badgeStr) => {
    if (!badgeStr || typeof badgeStr !== 'string') return [];
    return badgeStr.split(',').map(b => b.trim()).filter(Boolean);
  };

  const toggleBadge = (badgeName) => {
    const current = getSelectedBadges(form.badge).filter(b => 
      dbBadges.some(dbB => dbB.name.toUpperCase() === b.toUpperCase())
    );
    let updated;
    if (current.includes(badgeName)) {
      updated = current.filter(b => b !== badgeName);
    } else {
      updated = [...current, badgeName];
    }
    setField("badge", updated.join(', '));
  };

  const handleAddCustomBadge = async () => {
    if (!newCustomBadge.trim()) return;
    const badgeToAdd = newCustomBadge.trim().toUpperCase();
    
    try {
      if (!dbBadges.some(b => b.name === badgeToAdd)) {
        await createBadge(token, { name: badgeToAdd });
        toast.success(`New badge "${badgeToAdd}" created in database!`);
        await loadBadgesData();
      }
      
      const current = getSelectedBadges(form.badge);
      if (!current.includes(badgeToAdd)) {
        const updated = [...current, badgeToAdd];
        setField("badge", updated.join(', '));
        toast.success(`Badge "${badgeToAdd}" assigned to product!`);
      } else {
        toast.info(`Badge "${badgeToAdd}" is already assigned to this product.`);
      }
    } catch (err) {
      toast.error(err.message || "Failed to create badge in database");
    }
    setNewCustomBadge("");
  };

  useEffect(() => {
    loadProducts();
    loadCategoriesData();
    loadSizeClassesData();
    loadBadgesData();
  }, []);

  const loadBadgesData = async () => {
    try {
      const data = await fetchBadges();
      setDbBadges(data || []);
    } catch (error) {
      console.error(error);
    }
  };

  const loadSizeClassesData = async () => {
    try {
      const data = await fetchSizeClasses();
      setSizeClasses(data || []);
    } catch (error) {
      console.error(error);
    }
  };

  const loadCategoriesData = async () => {
    try {
      const cats = await fetchCategories();
      setCategoriesList(cats || []);
    } catch (error) {
      console.error(error);
      toast.error("Categories couldn't be loaded.");
    }
  };

  const loadProducts = async () => {
    setLoading(true);
    try {
      const data = await fetchProducts();
      setProducts(data.products || data || []);
    } catch (error) {
      console.error(error);
      toast.error("Database se products load nahi ho sakay.");
    } finally {
      setLoading(false);
    }
  };

  const initBuilderVariants = (sizes = [], colors = []) => {
    const bv = sizes.map(s => {
      const sizeName = typeof s === 'string' ? s : s.name;
      const sizePrice = typeof s === 'string' ? "" : s.price;
      const existingSizeColors = typeof s === 'string' ? null : s.colors;

      let sizeColors;
      if (existingSizeColors && Array.isArray(existingSizeColors)) {
        sizeColors = existingSizeColors.map(cName => {
          const colorObj = colors.find(c => (typeof c === 'string' ? c : c.name) === cName);
          const colorImages = colorObj ? (typeof colorObj === 'string' ? [] : (colorObj.images || [])) : [];
          return { name: cName, images: colorImages };
        });
      } else {
        sizeColors = colors.map(c => {
          const colorName = typeof c === 'string' ? c : c.name;
          const colorImages = typeof c === 'string' ? [] : (c.images || []);
          return { name: colorName, images: colorImages };
        });
      }

      return {
        size: sizeName,
        price: sizePrice,
        colors: sizeColors
      };
    });
    return bv;
  };

  const flattenBuilderVariants = (bv) => {
    const flat = [];
    bv.forEach(sObj => {
      sObj.colors.forEach(cObj => {
        flat.push({
          id: Math.random().toString(),
          size: sObj.size,
          color: cObj.name,
          images: cObj.images
        });
      });
    });
    return flat;
  };

  const openCreate = () => {
    setEditProduct(null);
    setForm({ ...EMPTY_FORM });
    setDiscountType("none");
    setDiscountValue("");
    setModalOpen(true);
  };

  const openEdit = (p) => {
    // Determine parent and sub category from the product's category slug
    let parentCategorySlug = p.category || "";
    let subCategorySlug = "";
    
    if (p.category && categoriesList.length > 0) {
      // Find the category object for the product's category
      const catObj = categoriesList.find(c => 
        String(c.slug).toLowerCase() === String(p.category).toLowerCase()
      );
      
      if (catObj) {
        if (catObj.parentId) {
          // It's a sub-category, find its parent
          const parentObj = categoriesList.find(c => 
            String(c.id) === String(catObj.parentId)
          );
          if (parentObj) {
            parentCategorySlug = parentObj.slug;
            subCategorySlug = catObj.slug;
          }
        } else {
          // It's already a parent category
          parentCategorySlug = catObj.slug;
          subCategorySlug = "";
        }
      }
    }

    setEditProduct(p);
    setForm({
      ...p,
      category: parentCategorySlug,
      subCategory: subCategorySlug,
      category_ids: p.category_ids || (p.category_id ? [p.category_id] : []),
      price: p.price || 0,
      originalPrice: p.originalPrice || "",
      inventory: p.inventory || []
    });
    if (p.originalPrice && p.originalPrice > p.price) {
      setDiscountType("fixed");
      setDiscountValue(p.originalPrice - p.price);
    } else {
      setDiscountType("none");
      setDiscountValue("");
    }
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditProduct(null);
    setForm(EMPTY_FORM);
  };

  const setField = (key, value) =>
    setForm((f) => ({ ...f, [key]: value }));


  const handleMainImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    toast.promise(
      compressImage(file),
      {
        loading: 'Compressing and optimizing main image...',
        success: (base64) => {
          setField("image", base64);
          return 'Main image optimized and ready!';
        },
        error: 'Failed to compress main image.',
      }
    );
    e.target.value = null;
  };

  const handleInventoryImageUpload = (e, invIdx) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    const compressPromises = files.map(file => compressImage(file));

    toast.promise(
      Promise.all(compressPromises),
      {
        loading: `Compressing and optimizing ${files.length} image(s)...`,
        success: (base64Images) => {
          const newInventory = [...form.inventory];
          newInventory[invIdx].images = [...(newInventory[invIdx].images || []), ...base64Images];
          setField("inventory", newInventory);
          return `${files.length} image(s) compressed and uploaded successfully!`;
        },
        error: 'Failed to optimize images.',
      }
    );

    e.target.value = null;
  };

  const removeInventoryImage = (invIdx, imgIdx) => {
    const newInventory = [...form.inventory];
    newInventory[invIdx].images.splice(imgIdx, 1);
    setField("inventory", newInventory);
  };

  const addInventoryColor = () => {
    const newInventory = [...form.inventory, { color: "", colorHex: "var(--surface-base)", images: [], sizes: [] }];
    setField("inventory", newInventory);
  };

  const removeInventoryColor = (idx) => {
    const newInventory = [...form.inventory];
    newInventory.splice(idx, 1);
    setField("inventory", newInventory);
  };

  const updateInventoryColorName = (idx, name) => {
    const newInventory = [...form.inventory];
    newInventory[idx].color = name;
    setField("inventory", newInventory);
  };

  const updateInventoryColorHex = (idx, hex) => {
    const newInventory = [...form.inventory];
    newInventory[idx].colorHex = hex;
    setField("inventory", newInventory);
  };

  const toggleInventorySize = (invIdx, sizeName) => {
    const newInventory = [...form.inventory];
    const sizeIdx = newInventory[invIdx].sizes.findIndex(s => s.size === sizeName);

    if (sizeIdx > -1) {
      newInventory[invIdx].sizes.splice(sizeIdx, 1);
    } else {
      newInventory[invIdx].sizes.push({ size: sizeName, stock: 0 });
    }
    setField("inventory", newInventory);
  };

  const updateInventorySizeStock = (invIdx, sizeName, value) => {
    const newInventory = [...form.inventory];
    let sizes = newInventory[invIdx].sizes || [];
    const sizeIdx = sizes.findIndex(s => s.size === sizeName);
    const numVal = value === "" ? 0 : Number(value);

    if (sizeIdx > -1) {
      sizes[sizeIdx].stock = numVal;
    } else {
      sizes.push({ size: sizeName, stock: numVal });
    }

    newInventory[invIdx].sizes = sizes;
    setField("inventory", newInventory);
  };

  const toggleFormCategory = (id) => {
    const current = (form.category_ids || []).map(Number);
    const numId = Number(id);
    let updated;
    if (current.includes(numId)) {
      updated = current.filter(x => x !== numId);
    } else {
      updated = [...current, numId];
    }
    setField("category_ids", updated);
  };

  const getAvailableSizesForCategory = () => {
    const ids = (form.category_ids || []).map(Number);
    if (ids.length === 0) return [];
    const allSizes = new Set();
    ids.forEach(id => {
      const category = categoriesList.find(c => Number(c.id) === id);
      if (category && category.sizeClassId) {
        const sizeClass = sizeClasses.find(sc => Number(sc.id) === Number(category.sizeClassId));
        if (sizeClass && sizeClass.sizes) {
          sizeClass.sizes.forEach(s => allSizes.add(s));
        }
      }
    });
    return Array.from(allSizes);
  };

  const handleSave = async () => {
    if (!token) return;

    if (!form.name?.trim() || form.price === "" || form.price === null) {
      toast.error("Name and price are required");
      return;
    }

    if (!form.category_ids || form.category_ids.length === 0) {
      toast.error("At least one category must be selected");
      return;
    }

    setSaving(true);

    const slug =
      form.slug?.trim() ||
      form.name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");

    const firstCatId = Number(form.category_ids[0]);
    let finalCategorySlug = "";
    const catObj = categoriesList.find(c => Number(c.id) === firstCatId);
    if (catObj) finalCategorySlug = catObj.slug;

    const calculatedStockCount = form.inventory && form.inventory.length > 0 ? form.inventory.reduce((acc, item) => {
      return acc + (item.sizes || []).reduce((sum, s) => sum + (Number(s.stock) || 0), 0);
    }, 0) : (form.stockCount || 0);

    const finalOriginalPrice = form.originalPrice ? Number(form.originalPrice) : null;
    const finalPrice = Number(form.price);

    const finalBadges = getSelectedBadges(form.badge)
      .filter(b => dbBadges.some(dbB => dbB.name.toUpperCase() === b.toUpperCase()))
      .join(', ');

    const payload = {
      ...form,
      badge: finalBadges || null,
      category: finalCategorySlug,
      category_ids: form.category_ids,
      slug,
      price: finalPrice,
      originalPrice: finalOriginalPrice && finalOriginalPrice > finalPrice ? finalOriginalPrice : null,
      featured: form.featured ? 1 : 0,
      inStock: calculatedStockCount > 0 ? 1 : 0,
      stockCount: calculatedStockCount,
      inventory: form.inventory || [],
      sizes: [...new Set((form.inventory || []).flatMap(item => (item.sizes || []).map(s => s.size)))],
      colors: (form.inventory || []).map(item => ({ name: item.color, hex: item.colorHex || '#0a0a0a', images: item.images || [] }))
    };

    try {
      if (editProduct) {
        await updateProduct(token, editProduct.id, payload);
        toast.success("Product successfully database me update ho gaya!");
      } else {
        await createProduct(token, payload);
        toast.success("Naya product database me create ho gaya!");
      }
      closeModal();
      loadProducts();
    } catch (err) {
      console.error("Backend Save Error:", err);
      toast.error(err.message || "Backend Error: Data save nahi ho saka.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!token) return;
    try {
      await deleteProduct(token, id);
      setProducts((p) => p.filter((prod) => prod.id !== id));
      toast.success("Product successfully database se delete ho gaya.");
    } catch (err) {
      toast.error(err.message || "Backend Error: Delete fail ho gaya.");
    } finally {
      setDeleteConfirm(null);
    }
  };

  const allBadgesList = dbBadges.map(b => b.name);

  const currentBadges = getSelectedBadges(form.badge).filter(b => 
    dbBadges.some(dbB => dbB.name.toUpperCase() === b.toUpperCase())
  );

  const filtered = products.filter((p) =>
    !search || p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 md:p-8 lg:p-10 max-w-[1400px] mx-auto w-full overflow-x-hidden">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 md:mb-10 gap-4 md:gap-0 w-full">
        <div>
          <h1 className="font-['Cormorant_Garamond'] text-4xl md:text-5xl font-medium text-ivory">
            Products
          </h1>
          <p className="text-warm-gray text-xs sm:text-sm md:text-sm font-['Montserrat'] mt-1 sm:mt-2">
            {products.length} pieces in the database
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center justify-center gap-2 bg-brand text-surface-base px-5 py-3.5 sm:px-6 sm:py-4 md:px-8 md:py-4 text-[10px] sm:text-xs md:text-sm tracking-[0.15em] sm:tracking-[0.2em] md:tracking-[0.15em] uppercase font-['Montserrat'] font-bold hover:bg-brand-hover transition-colors rounded-sm w-full md:w-auto shadow-md shrink-0"
        >
          <Plus size={16} className="sm:w-[18px] sm:h-[18px]" strokeWidth={2} />
          Add Product
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6 md:mb-8 max-w-md w-full">
        <Search
          size={16} className="absolute left-3.5 sm:left-4 md:left-5 top-1/2 -translate-y-1/2 text-warm-gray sm:w-[18px] sm:h-[18px] md:w-[20px] md:h-[20px]"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products…"
          className="w-full bg-surface-2 border border-brand/20 focus:border-brand/50 text-ivory text-xs sm:text-sm md:text-sm font-['Montserrat'] pl-10 sm:pl-12 md:pl-14 pr-4 py-3 sm:py-3.5 md:py-4 outline-none placeholder-warm-gray/50 transition-colors rounded-sm"
        />
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="space-y-3 sm:space-y-4 w-full">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-24 md:h-20 bg-surface-3 animate-pulse rounded-sm w-full" />
          ))}
        </div>
      ) : (
        <div className="w-full">
          {/* ====== DESKTOP VIEW (Table View) ====== */}
          <div className="hidden md:block border border-brand/20 overflow-hidden bg-surface-1 rounded-sm w-full">
            <div className="overflow-x-auto w-full">
              <table className="w-full min-w-[800px]">
                <thead>
                  <tr className="border-b border-brand/20 bg-surface-base">
                    {["Product", "Category", "Price", "Stock", "Featured", ""].map((h) => (
                      <th
                        key={h}
                        className="px-6 py-5 text-left text-[10px] lg:text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-warm-gray"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand/10">
                  {filtered.map((p) => (
                    <tr
                      key={p.id}
                      className="hover:bg-brand/10 transition-colors group"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-4">
                          {p.image ? (
                            <img
                              src={p.image}
                              alt={p.name}
                              loading="lazy"
                              width={48}
                              height={64}
                              className="w-12 h-16 object-cover bg-surface-4 flex-shrink-0 border border-brand/20 rounded-sm"
                            />
                          ) : (
                            <div className="w-12 h-16 bg-surface-4 flex-shrink-0 border border-brand/20 rounded-sm flex items-center justify-center">
                              <ImageIcon size={20} className="text-warm-gray opacity-50" />
                            </div>
                          )}
                          <div className="min-w-0 pr-2">
                            <p className="text-sm font-['Montserrat'] text-ivory font-medium truncate">
                              {p.name}
                            </p>
                            {p.badge && (() => {
                              const activeBadges = getSelectedBadges(p.badge).filter(b => 
                                dbBadges.some(dbB => dbB.name.toUpperCase() === b.toUpperCase())
                              );
                              if (activeBadges.length === 0) return null;
                              return (
                                <span className="text-[10px] tracking-[0.15em] uppercase text-brand font-['Montserrat'] font-bold inline-block mt-1">
                                  {activeBadges.join(', ')}
                                </span>
                              );
                            })()}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs lg:text-sm font-['Montserrat'] text-warm-gray">
                        {(() => {
                          const ids = p.category_ids || [];
                          if (ids.length === 0) return p.category || "—";
                          return ids
                            .map(id => categoriesList.find(c => Number(c.id) === Number(id))?.name)
                            .filter(Boolean)
                            .join(", ");
                        })()}
                      </td>
                      <td className="px-6 py-4 text-xs lg:text-sm font-['Montserrat'] text-ivory whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          <span>Rs. {Number(p.price).toLocaleString()}</span>
                          {p.originalPrice && Number(p.originalPrice) > Number(p.price) && (
                            <div className="flex items-center gap-2">
                              <span className="text-warm-gray line-through text-[10px]">
                                Rs. {Number(p.originalPrice).toLocaleString()}
                              </span>
                              <span className="text-[9px] font-bold text-brand-deep bg-brand-deep/10 border border-brand-deep/20 px-1.5 py-0.5 rounded-sm">
                                -{Math.round(((Number(p.originalPrice) - Number(p.price)) / Number(p.originalPrice)) * 100)}% OFF
                              </span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`text-[9px] lg:text-[10px] tracking-[0.1em] uppercase font-['Montserrat'] font-bold px-2 py-1 lg:px-3 lg:py-1.5 rounded-sm whitespace-nowrap ${p.inStock
                            ? "text-green-400 bg-green-400/10 border border-green-400/20"
                            : "text-red-400 bg-red-400/10 border border-red-400/20"
                            }`}
                        >
                          {p.inStock ? "In Stock" : "Out of Stock"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-['Montserrat'] text-brand">
                        {p.featured ? "✦" : "—"}
                      </td>
                      <td className="px-6 py-4 w-28">
                        <div className="flex items-center gap-2 lg:gap-3 justify-end opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => openEdit(p)}
                            className="text-warm-gray hover:text-brand transition-colors p-1.5 lg:p-2 bg-surface-2 hover:bg-brand/10 rounded-sm border border-brand/20"
                          >
                            <Edit2 size={14} className="lg:w-[16px] lg:h-[16px]" strokeWidth={1.5} />
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(p.id)}
                            className="text-warm-gray hover:text-red-400 transition-colors p-1.5 lg:p-2 bg-surface-2 hover:bg-red-400/10 rounded-sm border border-brand/20"
                          >
                            <Trash2 size={14} className="lg:w-[16px] lg:h-[16px]" strokeWidth={1.5} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-6 py-12 text-center text-warm-gray text-sm font-['Montserrat']"
                      >
                        No products found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* ====== MOBILE VIEW ====== */}
          <div className="md:hidden space-y-3 sm:space-y-4 w-full">
            {filtered.map((p) => (
              <div key={p.id} className="bg-surface-1 border border-brand/15 p-3.5 sm:p-4 rounded-sm relative shadow-sm w-full">
                <div className="flex gap-3 sm:gap-4 w-full">
                  {p.image ? (
                    <img src={p.image} alt={p.name} loading="lazy" width={80} height={96} className="w-16 h-20 sm:w-20 sm:h-24 object-cover bg-surface-4 rounded-sm shrink-0" />
                  ) : (
                    <div className="w-16 h-20 sm:w-20 sm:h-24 bg-surface-4 rounded-sm flex items-center justify-center border border-brand/20 shrink-0">
                      <ImageIcon size={20} className="sm:w-[24px] sm:h-[24px] text-warm-gray opacity-50" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0 pr-1">
                    <p className="text-sm sm:text-base font-['Montserrat'] text-ivory font-semibold mb-1 truncate">{p.name}</p>
                    <p className="text-[9px] sm:text-[10px] tracking-[0.1em] uppercase font-['Montserrat'] text-brand font-bold mb-1.5 sm:mb-2 truncate">
                      {(() => {
                        const ids = p.category_ids || [];
                        if (ids.length === 0) return p.category || "—";
                        return ids
                          .map(id => categoriesList.find(c => Number(c.id) === Number(id))?.name)
                          .filter(Boolean)
                          .join(", ");
                      })()}
                    </p>
                    <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
                      <span className="text-xs sm:text-sm font-['Montserrat'] font-semibold text-ivory">Rs. {p.price}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 mt-3 pt-3 border-t border-brand/10 w-full">
                  <button onClick={() => openEdit(p)} className="flex items-center justify-center gap-1.5 text-[10px] sm:text-xs text-warm-gray font-['Montserrat'] font-semibold hover:text-brand border border-brand/20 px-3 py-1.5 sm:px-4 sm:py-2 rounded-sm bg-surface-2 flex-1">
                    <Edit2 size={12} strokeWidth={2} /> Edit
                  </button>
                  <button onClick={() => setDeleteConfirm(p.id)} className="flex items-center justify-center gap-1.5 text-[10px] sm:text-xs text-red-400 font-['Montserrat'] font-semibold hover:bg-red-400/10 border border-red-400/20 px-3 py-1.5 sm:px-4 sm:py-2 rounded-sm bg-surface-2 flex-1">
                    <Trash2 size={12} strokeWidth={2} /> Delete
                  </button>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="text-center py-10 border border-brand/10 rounded-sm bg-surface-2">
                <p className="text-xs text-warm-gray italic">No products found</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====== Create/Edit Modal ====== */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center w-full">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-surface-base/80 backdrop-blur-sm w-full"
              onClick={closeModal}
            />
            <motion.div
              initial={{ opacity: 0, y: 50, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.95 }}
              transition={{ duration: 0.25 }}
              className="fixed inset-y-0 inset-x-0 md:inset-y-4 md:right-auto md:left-1/2 md:-translate-x-1/2 md:w-[750px] w-full bg-surface-2 border-l md:border border-brand/20 z-50 flex flex-col shadow-2xl md:rounded-sm max-h-screen"
            >
              <div className="flex items-center justify-between px-4 sm:px-5 py-4 sm:py-5 md:px-8 md:py-6 border-b border-brand/15 bg-surface-2 shrink-0">
                <p className="text-[10px] sm:text-sm md:text-sm tracking-[0.15em] sm:tracking-[0.2em] uppercase font-['Montserrat'] font-bold md:font-bold text-ivory truncate">
                  {editProduct ? "Edit Product" : "New Product"}
                </p>
                <button
                  onClick={closeModal}
                  className="text-warm-gray hover:text-ivory hover:rotate-90 transition-all p-1.5 sm:p-2 -mr-1.5 sm:-mr-2 bg-surface-4 rounded-sm border border-brand/10 shrink-0"
                >
                  <X size={16} className="sm:w-[20px] md:w-[24px] sm:h-[20px] md:h-[24px]" strokeWidth={1.5} />
                </button>
              </div>

              <div className="px-4 sm:px-5 py-5 md:px-8 md:py-8 space-y-5 sm:space-y-6 md:space-y-6 pb-24 md:pb-8 flex-1 overflow-y-auto custom-scrollbar w-full">

                {/* ===== MAIN IMAGE UPLOAD (Device) ===== */}
                <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-5 bg-surface-4 border border-brand/20 p-4 sm:p-5 rounded-sm w-full">
                  {form.image ? (
                    <div className="relative group w-20 h-20 sm:w-24 sm:h-24 mx-auto sm:mx-0 shrink-0">
                      <img src={form.image} alt="Main" className="w-full h-full object-cover rounded-sm border border-brand/30" />
                      <button onClick={() => setField("image", "")} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shadow-md">
                        <X size={12} strokeWidth={3} />
                      </button>
                    </div>
                  ) : (
                    <div className="w-20 h-20 sm:w-24 sm:h-24 bg-surface-base rounded-sm border border-brand/20 flex flex-col items-center justify-center text-warm-gray shrink-0 mx-auto sm:mx-0">
                      <ImageIcon size={20} className="sm:w-[24px] sm:h-[24px] mb-1 opacity-50" />
                      <span className="text-[8px] sm:text-[9px] uppercase tracking-widest font-bold">Main Img</span>
                    </div>
                  )}
                  <div className="flex-1 text-center sm:text-left min-w-0">
                    <label className="block text-[10px] sm:text-[11px] md:text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-semibold md:font-bold text-ivory mb-1.5 sm:mb-2">
                      Upload Main Image
                    </label>
                    <p className="text-[9px] sm:text-[10px] text-warm-gray mb-3 truncate px-2 sm:px-0">This image represents the product in the shop catalog.</p>

                    <label className="cursor-pointer inline-flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 bg-brand/10 border border-brand/30 text-brand px-4 py-2 sm:px-5 sm:py-2.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider rounded-sm hover:bg-brand hover:text-surface-base transition-colors w-full sm:w-auto">
                      <UploadCloud size={14} className="sm:w-[16px] sm:h-[16px]" /> Select File
                      <input type="file" accept="image/*" className="hidden" onChange={handleMainImageUpload} />
                    </label>
                  </div>
                </div>

                <Field label="Product Name *">
                  <input
                    type="text"
                    value={form.name || ""}
                    onChange={(e) => setField("name", e.target.value)}
                    className={INPUT_CLS}
                    placeholder="e.g. Silk Noir Chemise"
                  />
                </Field>

                  <div className="bg-surface-4 p-4 sm:p-5 rounded-sm border border-brand/20 w-full mb-4">
                    <label className="block text-[10px] sm:text-[11px] md:text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-semibold md:font-bold text-ivory mb-3">
                      Categories & Sub-Categories *
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                      {categoriesList.filter(c => !c.parentId).map((parent) => {
                        const children = categoriesList.filter(c => c.parentId === parent.id);
                        return (
                          <div key={parent.id} className="space-y-2.5 p-3 rounded-sm bg-surface-1 border border-brand/5">
                            <label className="flex items-center gap-2 cursor-pointer group">
                              <input
                                type="checkbox"
                                checked={form.category_ids?.map(Number).includes(Number(parent.id))}
                                onChange={() => toggleFormCategory(parent.id)}
                                className="rounded border-brand/30 text-brand focus:ring-brand focus:ring-offset-surface-1 w-4 h-4"
                              />
                              <span className="text-xs font-semibold text-ivory group-hover:text-brand transition-colors uppercase tracking-wider">
                                {parent.name}
                              </span>
                            </label>
                            {children.length > 0 && (
                              <div className="pl-5 space-y-2 border-l border-brand/10 ml-1.5">
                                {children.map((child) => (
                                  <label key={child.id} className="flex items-center gap-2 cursor-pointer group">
                                    <input
                                      type="checkbox"
                                      checked={form.category_ids?.map(Number).includes(Number(child.id))}
                                      onChange={() => toggleFormCategory(child.id)}
                                      className="rounded border-brand/30 text-brand focus:ring-brand focus:ring-offset-surface-1 w-4 h-4"
                                    />
                                    <span className="text-xs text-warm-gray group-hover:text-brand transition-colors">
                                      {child.name}
                                    </span>
                                  </label>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 md:gap-6 w-full bg-surface-4 p-4 sm:p-5 rounded-sm border border-brand/20">
                    <Field label="Base Price (Rs.) *">
                      <input
                        type="number"
                        value={form.originalPrice || form.price || ""}
                        onChange={(e) => {
                        const val = e.target.value.replace(/^0+(?=\d)/, '');
                        setField("originalPrice", val);
                        if (discountType === "none") setField("price", val);
                        else if (discountType === "percentage") setField("price", Math.max(0, Math.round(Number(val) - (Number(val) * Number(discountValue) / 100))));
                        else if (discountType === "fixed") setField("price", Math.max(0, Number(val) - Number(discountValue)));
                      }}
                      className={INPUT_CLS}
                      placeholder="e.g. 5000"
                    />
                  </Field>
                  <Field label="Final Selling Price (Rs.) *">
                    <input
                      type="number"
                      value={form.price === 0 ? "" : form.price}
                      onChange={(e) => {
                        setField("price", e.target.value.replace(/^0+(?=\d)/, ''));
                        setDiscountType("none");
                        setDiscountValue("");
                      }}
                      className={INPUT_CLS}
                      placeholder="e.g. 4500"
                    />
                  </Field>
                  
                  <Field label="Discount Type">
                    <select
                      value={discountType}
                      onChange={(e) => {
                        const type = e.target.value;
                        setDiscountType(type);
                        const orig = Number(form.originalPrice || form.price);
                        if (!orig) return;
                        setField("originalPrice", orig);
                        if (type === "none") {
                          setDiscountValue("");
                          setField("price", orig);
                        } else if (type === "percentage") {
                          const val = Number(discountValue);
                          if (val >= 0) setField("price", Math.max(0, Math.round(orig - (orig * val / 100))));
                        } else if (type === "fixed") {
                          const val = Number(discountValue);
                          if (val >= 0) setField("price", Math.max(0, orig - val));
                        }
                      }}
                      className={INPUT_CLS}
                    >
                      <option value="none">No Discount</option>
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed Amount (Rs.)</option>
                    </select>
                  </Field>

                  {discountType !== "none" && (
                    <Field label={`Discount Value ${discountType === "percentage" ? "(%)" : "(Rs.)"}`}>
                      <input
                        type="number"
                        value={discountValue}
                        onChange={(e) => {
                          const val = e.target.value.replace(/^0+(?=\d)/, '');
                          setDiscountValue(val);
                          const orig = Number(form.originalPrice || form.price);
                          if (!orig) return;
                          
                          if (discountType === "percentage") {
                            setField("price", Math.max(0, Math.round(orig - (orig * Number(val) / 100))));
                          } else if (discountType === "fixed") {
                            setField("price", Math.max(0, orig - Number(val)));
                          }
                        }}
                        className={INPUT_CLS}
                        placeholder={discountType === "percentage" ? "e.g. 20" : "e.g. 500"}
                      />
                    </Field>
                  )}
                </div>

                {/* ===== LIVE DISCOUNT PREVIEW ===== */}
                {discountType !== "none" && Number(discountValue) > 0 && Number(form.originalPrice) > 0 && (
                  <div className="bg-surface-4 border border-brand/20 rounded-sm p-4 sm:p-5 w-full">
                    <p className="text-[10px] sm:text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-brand mb-3">
                      ✦ Discount Preview
                    </p>
                    <div className="flex items-center gap-4 sm:gap-6">
                      {/* Mini product image mock */}
                      <div className="relative w-20 h-24 sm:w-24 sm:h-28 bg-surface-1 rounded-sm border border-brand/20 shrink-0 overflow-hidden flex items-center justify-center">
                        {form.image ? (
                          <img src={form.image} className="w-full h-full object-cover" alt="Preview" />
                        ) : (
                          <span className="text-warm-gray/30 text-[8px] font-['Montserrat'] uppercase tracking-widest text-center px-1">No Image</span>
                        )}
                        {/* Discount badge on mock image */}
                        {(() => {
                          const orig = Number(form.originalPrice);
                          const curr = Number(form.price);
                          const disc = orig > curr ? Math.round(((orig - curr) / orig) * 100) : 0;
                          return disc > 0 ? (
                            <span className="absolute top-1.5 left-1.5 flex items-stretch overflow-hidden rounded-sm font-['Montserrat'] font-extrabold text-[7px] tracking-wide uppercase shadow-md">
                              <span className="bg-brand-deep text-white px-1.5 py-0.5">{disc}%</span>
                              <span className="bg-brand-deeper text-white/90 px-1.5 py-0.5">OFF</span>
                            </span>
                          ) : null;
                        })()}
                      </div>
                      {/* Price breakdown */}
                      <div className="flex flex-col gap-1.5 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-base sm:text-lg font-['Montserrat'] font-bold text-ivory">
                            Rs. {Number(form.price).toLocaleString()}
                          </span>
                          <span className="text-xs sm:text-sm font-['Montserrat'] text-warm-gray line-through">
                            Rs. {Number(form.originalPrice).toLocaleString()}
                          </span>
                        </div>
                        {(() => {
                          const orig = Number(form.originalPrice);
                          const curr = Number(form.price);
                          const disc = orig > curr ? Math.round(((orig - curr) / orig) * 100) : 0;
                          const saved = orig - curr;
                          return disc > 0 ? (
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[10px] sm:text-xs font-['Montserrat'] font-bold text-brand-deep bg-brand-deep/10 border border-brand-deep/20 px-2 py-1 rounded-sm">
                                {disc}% OFF
                              </span>
                              <span className="text-[10px] sm:text-xs font-['Montserrat'] text-green-400 font-semibold">
                                Customer saves Rs. {saved.toLocaleString()}
                              </span>
                            </div>
                          ) : null;
                        })()}
                        <p className="text-[9px] sm:text-[10px] font-['Montserrat'] text-warm-gray italic mt-1">
                          This badge will appear on the product image in shop & product page.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <Field label="Short Description">
                  <textarea
                    value={form.description || ""}
                    onChange={(e) => setField("description", e.target.value)}
                    rows={3}
                    className={INPUT_CLS}
                  />
                </Field>

                {/* ===== NEW INVENTORY BUILDER ===== */}
                <div className="bg-surface-4 p-4 sm:p-5 md:p-6 rounded-sm border border-brand/15 w-full">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 sm:mb-6 w-full border-b border-brand/10 sm:border-0 pb-3 sm:pb-0">
                    <div className="flex items-center gap-2">
                      <Layers size={16} className="text-brand sm:w-[20px] sm:h-[20px]" />
                      <label className="text-[10px] sm:text-sm tracking-[0.15em] sm:tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-brand">
                        Inventory & Variants
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={addInventoryColor}
                      className="text-[9px] sm:text-[10px] bg-brand/10 border border-brand/30 sm:border-0 sm:bg-transparent px-3 py-1.5 sm:p-0 font-bold uppercase tracking-widest text-brand hover:text-brand-hover transition-colors flex items-center justify-center gap-1.5 rounded-sm sm:rounded-none w-full sm:w-auto"
                    >
                      <Plus size={12} className="sm:w-[14px] sm:h-[14px]" /> Add Color Variant
                    </button>
                  </div>

                  {form.inventory.length === 0 ? (
                    <div className="text-center py-8 sm:py-10 border border-dashed border-brand/20 rounded-sm w-full">
                      <p className="text-[10px] sm:text-xs text-warm-gray italic">No color variants added. Start by adding one above.</p>
                    </div>
                  ) : (
                    <div className="space-y-4 sm:space-y-6 w-full">
                      {form.inventory.map((item, invIdx) => (
                        <div key={invIdx} className="bg-surface-1 border border-brand/20 p-4 sm:p-5 rounded-sm relative group w-full">
                          <button
                            type="button"
                            onClick={() => removeInventoryColor(invIdx)}
                            className="absolute -top-2 -right-2 bg-red-500 text-white p-1 sm:p-1.5 rounded-full shadow-lg opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                          >
                            <X size={12} className="sm:w-[14px] sm:h-[14px]" strokeWidth={3} />
                          </button>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 w-full">
                            {/* Color Info */}
                            <div className="space-y-3 sm:space-y-4 w-full">
                              <div>
                                <label className="block text-[9px] sm:text-[10px] uppercase tracking-widest text-warm-gray font-bold mb-1.5 sm:mb-2">Color & Hex Code</label>
                                <div className="flex items-center gap-2">
                                  <PremiumColorPicker
                                    value={item.colorHex || "var(--surface-base)"}
                                    onChange={(val) => updateInventoryColorHex(invIdx, val)}
                                  />
                                  <input
                                    type="text"
                                    value={item.color}
                                    onChange={(e) => updateInventoryColorName(invIdx, e.target.value)}
                                    className="w-full bg-surface-2 border border-brand/20 px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm text-ivory rounded-sm focus:border-brand outline-none"
                                    placeholder="e.g. Midnight Black"
                                  />
                                </div>
                              </div>
                              <div>
                                <label className="block text-[9px] sm:text-[10px] uppercase tracking-widest text-warm-gray font-bold mb-1.5 sm:mb-2">Color Images</label>
                                <div className="space-y-3 sm:space-y-4 w-full">
                                  {/* Images Grid */}
                                  {item.images && item.images.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 sm:gap-2 w-full">
                                      {item.images.map((img, imgIdx) => (
                                        <div key={imgIdx} className="relative group/img w-12 h-16 sm:w-16 sm:h-20 bg-surface-base border border-brand/20 rounded-sm shrink-0">
                                          <img src={img} className="w-full h-full object-cover rounded-sm" />
                                          <button
                                            type="button"
                                            onClick={() => removeInventoryImage(invIdx, imgIdx)}
                                            className="absolute -top-1.5 -right-1.5 bg-red-500 text-white p-0.5 rounded-full shadow-lg opacity-100 sm:opacity-0 sm:group-hover/img:opacity-100 transition-opacity"
                                          >
                                            <X size={10} strokeWidth={3} />
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  <label className="block cursor-pointer bg-brand/5 border border-brand/20 text-brand px-3 py-2 sm:px-4 sm:py-2.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-center rounded-sm hover:bg-brand/20 transition-colors w-full">
                                    <Upload size={12} className="inline sm:w-[14px] sm:h-[14px] mr-1 mb-0.5 sm:mr-1.5" /> Upload Images
                                    <input type="file" className="hidden" multiple accept="image/*" onChange={(e) => handleInventoryImageUpload(e, invIdx)} />
                                  </label>
                                </div>
                              </div>
                            </div>

                            {/* Sizes for this color */}
                            <div className="space-y-3 sm:space-y-4 w-full">
                              <label className="block text-[9px] sm:text-[10px] uppercase tracking-widest text-warm-gray font-bold mb-1.5 sm:mb-2">Available Sizes & Stock</label>
                              <div className="space-y-1.5 sm:space-y-2 max-h-[140px] sm:max-h-[180px] overflow-y-auto pr-1 sm:pr-2 custom-scrollbar w-full">
                                {getAvailableSizesForCategory().length === 0 ? (
                                  <p className="text-[9px] sm:text-[10px] text-yellow-500/70 italic p-2 border border-dashed border-yellow-500/20 rounded-sm">Please select a category first to see available sizes.</p>
                                ) : (
                                  getAvailableSizesForCategory().map(size => {
                                    const sizeData = item.sizes.find(s => s.size === size);
                                    const isSelected = !!sizeData;
                                    const stockValue = sizeData ? sizeData.stock : 0;
                                    const isDisabled = isSizeDisabled(sizeData);

                                    return (
                                      <div key={size} className={`flex items-center justify-between p-1.5 sm:p-2 rounded-sm border w-full ${isSelected ? 'border-brand/40 bg-brand/5' : 'border-brand/10 bg-transparent'}`}>
                                        <label className="flex items-center gap-1.5 sm:gap-2 cursor-pointer flex-1 min-w-0 pr-1">
                                          <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={() => toggleInventorySize(invIdx, size)}
                                            className="accent-brand shrink-0"
                                          />
                                          <span className="text-[10px] sm:text-xs font-bold text-ivory truncate">{size}</span>
                                        </label>
                                        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                                          {isSelected && (
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const newInventory = form.inventory.map((inv, i) => {
                                                  if (i === invIdx) {
                                                    return {
                                                      ...inv,
                                                      sizes: inv.sizes.map(s => {
                                                        if (s.size === size) {
                                                          return { ...s, disabled: !s.disabled };
                                                        }
                                                        return s;
                                                      })
                                                    };
                                                  }
                                                  return inv;
                                                });
                                                setField("inventory", newInventory);
                                              }}
                                              className={`p-1.5 border rounded-sm transition-all flex items-center justify-center ${
                                                isDisabled
                                                  ? "bg-red-500/10 border-red-500/30 text-red-400"
                                                  : "bg-brand/10 border-brand/30 text-brand"
                                              }`}
                                              title={isDisabled ? "Enable Size" : "Disable Size"}
                                            >
                                              {isDisabled ? <EyeOff size={12} /> : <Eye size={12} />}
                                            </button>
                                          )}
                                          <span className="text-[8px] sm:text-[9px] text-warm-gray uppercase font-bold hidden sm:inline">Stock:</span>
                                          <input
                                            type="number"
                                            value={stockValue === 0 && !isSelected ? "" : stockValue}
                                            onChange={(e) => updateInventorySizeStock(invIdx, size, e.target.value.replace(/^0+(?=\d)/, ''))}
                                            onClick={(e) => e.stopPropagation()}
                                            className="w-10 sm:w-16 bg-surface-base border border-brand/20 px-1 py-1 sm:px-2 sm:py-1 text-[10px] sm:text-xs text-ivory rounded-sm text-center focus:border-brand outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                            placeholder="0"
                                          />
                                        </div>
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* ===== PREMIUM MULTIPLE BADGES SELECTION ===== */}
                <div className="w-full">
                  <label className="block text-[10px] sm:text-[11px] md:text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-semibold md:font-bold text-warm-gray mb-2 sm:mb-3">
                    Product Badges
                  </label>
                  <div className="bg-surface-1 border border-brand/15 rounded-sm p-4 sm:p-5 w-full">
                    <p className="text-[10px] sm:text-[11px] text-warm-gray font-['Montserrat'] mb-4 leading-relaxed">
                      Select one or more badges. Only the badge corresponding to the active view will be displayed on the product, or the first selected badge as a default, preventing image clutter.
                    </p>
                    
                    {/* Badges Grid Chips */}
                    <div className="flex flex-wrap gap-2 mb-5 w-full">
                      {allBadgesList.map((bName) => {
                        const isSelected = currentBadges.includes(bName);
                        return (
                          <button
                            key={bName}
                            type="button"
                            onClick={() => toggleBadge(bName)}
                            className={`flex items-center gap-2 px-3 py-2 text-[10px] tracking-wider uppercase font-['Montserrat'] font-bold rounded-sm border transition-all ${
                              isSelected
                                ? "bg-brand text-surface-base border-brand shadow-md"
                                : "bg-surface-2 text-warm-gray border-brand/15 hover:border-brand/40 hover:text-ivory"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              readOnly
                              className="accent-brand w-3.5 h-3.5 cursor-pointer shrink-0"
                            />
                            {bName}
                          </button>
                        );
                      })}
                    </div>

                    {/* Add Custom Badge Field */}
                    <div className="flex gap-2 w-full max-w-md">
                      <input
                        type="text"
                        value={newCustomBadge}
                        onChange={(e) => setNewCustomBadge(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomBadge();
                          }
                        }}
                        className={`${INPUT_CLS} py-2.5 px-3.5 text-xs sm:text-xs md:text-xs`}
                        placeholder="e.g. SPECIAL, 50% OFF..."
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomBadge}
                        className="px-4 sm:px-6 bg-brand/10 text-brand hover:bg-brand hover:text-surface-base text-[10px] tracking-widest uppercase font-['Montserrat'] font-bold rounded-sm border border-brand/20 transition-all shrink-0"
                      >
                        + Add
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 md:gap-6 w-full">
                  <Field label="Low Stock Threshold">
                    <input
                      type="number"
                      min={0}
                      value={form.lowStockThreshold ?? 5}
                      onChange={(e) => setField("lowStockThreshold", Number(e.target.value))}
                      className={INPUT_CLS}
                      placeholder="Alert when stock below..."
                    />
                  </Field>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 md:gap-8 bg-surface-4 p-4 sm:p-5 md:p-6 rounded-sm border border-brand/20 w-full">
                  <Toggle
                    label="In Stock"
                    value={form.inStock !== false}
                    onChange={(v) => setField("inStock", v)}
                  />
                  <Toggle
                    label="Featured"
                    value={form.featured === true}
                    onChange={(v) => setField("featured", v)}
                  />
                </div>

                {/* Buttons for Desktop */}
                <div className="hidden md:flex gap-4 pt-6 border-t border-brand/15 w-full">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="flex-1 bg-surface-4 border border-brand/30 text-ivory py-4 text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold rounded-sm hover:bg-surface-4"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="flex-1 bg-brand text-surface-base py-4 text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold hover:bg-brand-hover disabled:opacity-60 rounded-sm shadow-md"
                  >
                    {saving ? "Saving…" : editProduct ? "Save Changes" : "Create Product"}
                  </button>
                </div>
              </div>

              {/* Fixed Footer for Mobile */}
              <div className="fixed bottom-0 left-0 right-0 md:hidden bg-surface-2 border-t border-brand/15 p-3 sm:p-4 flex gap-2 sm:gap-3 z-20 w-full">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 bg-surface-4 border border-brand/20 text-ivory py-3.5 sm:py-4 text-[10px] sm:text-sm tracking-[0.15em] uppercase font-['Montserrat'] font-semibold rounded-sm"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 bg-brand text-surface-base py-3.5 sm:py-4 text-[10px] sm:text-sm tracking-[0.15em] uppercase font-['Montserrat'] font-bold hover:bg-brand-hover disabled:opacity-60 rounded-sm shadow-md"
                >
                  {saving ? "Saving…" : editProduct ? "Save" : "Create"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete confirm */}
      <AnimatePresence>
        {deleteConfirm && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 w-full">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-surface-base/80 backdrop-blur-sm w-full"
              onClick={() => setDeleteConfirm(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-[90%] md:w-full max-w-md bg-surface-2 border border-brand/20 p-6 sm:p-8 md:p-10 text-center rounded-sm shadow-2xl z-10"
            >
              <p className="font-['Cormorant_Garamond'] text-2xl sm:text-3xl md:text-4xl font-medium md:font-medium text-ivory mb-2 sm:mb-3 md:mb-4">
                Delete Product?
              </p>
              <p className="text-xs sm:text-sm md:text-sm text-warm-gray font-['Montserrat'] mb-6 sm:mb-8 md:mb-10">
                This action cannot be undone.
              </p>
              <div className="flex gap-2 sm:gap-3 md:gap-4 w-full">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 bg-surface-4 border border-brand/20 text-ivory py-3 sm:py-4 md:py-4 text-[10px] sm:text-xs md:text-sm tracking-[0.15em] uppercase font-['Montserrat'] font-semibold md:font-bold rounded-sm hover:bg-surface-4"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirm)}
                  className="flex-1 bg-red-500/90 text-white py-3 sm:py-4 md:py-4 text-[10px] sm:text-xs md:text-sm tracking-[0.15em] uppercase font-['Montserrat'] font-bold md:font-bold hover:bg-red-500 rounded-sm shadow-md"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; sm:width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #111; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #d4a59a60; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #d4a59a; }
      `}</style>
    </div>
  );
}

const INPUT_CLS =
  "w-full bg-surface-4 border border-brand/20 focus:border-brand/50 text-ivory text-xs sm:text-sm md:text-sm font-['Montserrat'] px-3 py-3 sm:px-4 sm:py-3.5 md:px-5 md:py-4 outline-none transition-colors rounded-sm";

function Field({ label, children }) {
  return (
    <div className="w-full">
      <label className="block text-[10px] sm:text-[11px] md:text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-semibold md:font-bold text-warm-gray mb-1.5 sm:mb-2 md:mb-3">
        {label}
      </label>
      {children}
    </div>
  );
}

function Toggle({ label, value, onChange }) {
  return (
    <label className="flex items-center gap-2.5 sm:gap-3 md:gap-4 cursor-pointer">
      <button
        type="button"
        className={`w-9 h-5 sm:w-11 sm:h-6 md:w-12 md:h-7 rounded-full relative transition-colors shrink-0 ${value ? "bg-brand" : "bg-surface-3"}`}
        onClick={() => onChange(!value)}
      >
        <div
          className={`absolute top-0.5 md:top-1 w-4 h-4 sm:w-5 sm:h-5 md:w-5 md:h-5 rounded-full bg-white transition-all shadow-sm ${value ? "left-4 sm:left-5.5 md:left-6" : "left-0.5 sm:left-0.5 md:left-1"
            }`}
        />
      </button>
      <span className="text-[10px] sm:text-xs md:text-sm tracking-[0.15em] uppercase font-['Montserrat'] font-bold sm:font-semibold md:font-bold text-ivory md:text-warm-gray truncate pr-1">
        {label}
      </span>
    </label>
  );
}
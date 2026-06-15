import { useState } from "react";
import { Eye, EyeOff, RotateCcw, Save, CheckCircle, UploadCloud, X, Layers } from "lucide-react";
import { useSiteSettingsStore } from "../../store/siteSettingsStore";
import { useAuthStore } from "../../store/authStore";
import { toast } from "sonner";

const INPUT_CLS =
  "w-full bg-surface-4 md:bg-surface-base border border-brand/20 focus:border-brand/50 text-ivory text-xs sm:text-sm font-['Montserrat'] px-3.5 py-3 sm:px-4 sm:py-3.5 outline-none transition-colors placeholder-warm-gray/50 rounded-sm";
const TEXTAREA_CLS = INPUT_CLS + " resize-none";
const LABEL_CLS =
  "block text-[9px] sm:text-[10px] md:text-xs tracking-[0.15em] sm:tracking-[0.2em] uppercase font-['Montserrat'] text-warm-gray font-bold mb-2 sm:mb-3";

function Field({ label, children }) {
  return (
    <div className="mb-4 sm:mb-5 md:mb-0 w-full">
      <label className={LABEL_CLS}>{label}</label>
      {children}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="border border-brand/15 bg-surface-1 p-4 sm:p-6 md:p-8 mb-5 sm:mb-6 md:mb-8 rounded-sm shadow-sm w-full">
      <h2 className="font-['Cormorant_Garamond'] text-2xl sm:text-3xl md:text-4xl font-medium text-ivory mb-4 sm:mb-6 md:mb-8 pb-3 sm:pb-4 border-b border-brand/10">
        {title}
      </h2>
      <div className="space-y-0 md:space-y-6 w-full">{children}</div>
    </div>
  );
}

export function AdminContent() {
  const settings = useSiteSettingsStore();
  const { token } = useAuthStore();
  const [saved, setSaved] = useState(false);

  const [draft, setDraft] = useState({
    announcementText: settings.announcementText,
    announcementVisible: settings.announcementVisible,
    heroHeadline: settings.heroHeadline,
    heroHeadlineItalic: settings.heroHeadlineItalic,
    heroSubheadline: settings.heroSubheadline,
    heroBadgeText: settings.heroBadgeText,
    heroCtaText: settings.heroCtaText,
    heroImages: (() => {
      try {
        return typeof settings.heroImages === 'string' ? JSON.parse(settings.heroImages) : (settings.heroImages || []);
      } catch (e) {
        return [];
      }
    })(),
    heroImagesMobile: (() => {
      try {
        return typeof settings.heroImagesMobile === 'string' ? JSON.parse(settings.heroImagesMobile) : (settings.heroImagesMobile || []);
      } catch (e) {
        return [];
      }
    })(),
    homeSectionPriority: (() => {
      try {
        return typeof settings.homeSectionPriority === 'string' ? JSON.parse(settings.homeSectionPriority) : (settings.homeSectionPriority || []);
      } catch (e) {
        return [];
      }
    })(),
    newsletterTitle: settings.newsletterTitle,
    newsletterSub: settings.newsletterSub,
  });

  const set = (key, value) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const handleImagesUpload = (e, key) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    const readPromises = files.map(file => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (ev) => resolve(ev.target.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    });

    Promise.all(readPromises).then(base64Images => {
      setDraft(d => ({ ...d, [key]: [...(d[key] || []), ...base64Images] }));
      toast.success(`${files.length} image(s) added successfully!`);
    }).catch(() => {
      toast.error("Failed to read images.");
    });
    e.target.value = null;
  };

  const removeImage = (idx, key) => {
    setDraft(d => {
      const newImgs = [...(d[key] || [])];
      newImgs.splice(idx, 1);
      return { ...d, [key]: newImgs };
    });
  };

  const moveSection = (idx, direction) => {
    const newPriority = [...draft.homeSectionPriority];
    if (direction === "up" && idx > 0) {
      const temp = newPriority[idx];
      newPriority[idx] = newPriority[idx - 1];
      newPriority[idx - 1] = temp;
    } else if (direction === "down" && idx < newPriority.length - 1) {
      const temp = newPriority[idx];
      newPriority[idx] = newPriority[idx + 1];
      newPriority[idx + 1] = temp;
    }
    set("homeSectionPriority", newPriority);
  };

  const toggleSectionEnabled = (idx) => {
    const newPriority = [...draft.homeSectionPriority];
    newPriority[idx].enabled = !newPriority[idx].enabled;
    set("homeSectionPriority", newPriority);
  };

  const handleSave = async () => {
    const payload = {
      ...draft,
      heroImages: JSON.stringify(draft.heroImages),
      heroImagesMobile: JSON.stringify(draft.heroImagesMobile),
      homeSectionPriority: JSON.stringify(draft.homeSectionPriority)
    };
    try {
      await settings.updateSettings(payload, token);
      setSaved(true);
      toast.success("Homepage content saved to database — changes are live");
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      toast.error("Failed to save homepage content to database");
    }
  };

  const handleReset = () => {
    settings.resetToDefaults();
    setDraft({
      announcementText: "Complimentary Shipping on Orders Over Rs. 150 · New Collection Now Available",
      announcementVisible: true,
      heroHeadline: "Dressed in",
      heroHeadlineItalic: "Nothing But Luxury",
      heroSubheadline:
        "Handcrafted lingerie for the woman who understands that true luxury begins with what lies beneath.",
      heroBadgeText: "New Collection · Spring 2026",
      heroCtaText: "Shop The Collection",
      heroImages: [],
      heroImagesMobile: [],
      homeSectionPriority: JSON.parse(settings.DEFAULTS?.homeSectionPriority || "[]"),
      newsletterTitle: "Join Our Inner Circle",
      newsletterSub:
        "Be the first to discover new collections, exclusive offers, and intimate styling notes.",
    });
    toast.success("Reset to defaults");
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 lg:p-10 max-w-[1200px] mx-auto pb-28 md:pb-8 relative w-full overflow-x-hidden">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 md:mb-10 gap-3 md:gap-0 w-full">
        <div>
          <h1 className="font-['Cormorant_Garamond'] text-3xl sm:text-4xl md:text-5xl font-medium text-ivory">Homepage Content</h1>
          <p className="text-warm-gray text-xs sm:text-sm font-['Montserrat'] mt-1 sm:mt-2">
            Changes apply immediately to the live storefront
          </p>
        </div>

        <div className="hidden md:flex gap-3 sm:gap-4 shrink-0">
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-5 py-3.5 border border-brand/20 text-[10px] sm:text-xs tracking-[0.15em] uppercase font-['Montserrat'] text-warm-gray hover:text-ivory hover:border-brand/40 transition-colors rounded-sm font-bold"
          >
            <RotateCcw size={14} className="sm:w-[16px] sm:h-[16px]" strokeWidth={2} />
            Reset
          </button>
          <button
            onClick={handleSave}
            className={`flex items-center gap-2 px-6 py-3.5 text-[10px] sm:text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold transition-colors rounded-sm shadow-md ${saved
                ? "bg-green-500/20 text-green-400 border border-green-500/30"
                : "bg-brand text-surface-base hover:bg-brand-hover"
              }`}
          >
            {saved ? <CheckCircle size={14} className="sm:w-[16px] sm:h-[16px]" strokeWidth={2} /> : <Save size={14} className="sm:w-[16px] sm:h-[16px]" strokeWidth={2} />}
            {saved ? "Saved!" : "Save Changes"}
          </button>
        </div>
      </div>

      <Section title="Announcement Bar">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 md:mb-5 gap-3 sm:gap-0 border-b border-brand/10 pb-4 w-full">
          <label className={LABEL_CLS + " mb-0"}>Visibility</label>
          <button
            onClick={() => set("announcementVisible", !draft.announcementVisible)}
            className={`flex items-center justify-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold px-4 py-2.5 sm:px-5 sm:py-3 border transition-colors rounded-sm w-full sm:w-auto ${draft.announcementVisible
                ? "border-brand text-brand bg-brand/10"
                : "border-brand/20 text-warm-gray hover:border-brand/40 bg-surface-2 sm:bg-transparent"
              }`}
          >
            {draft.announcementVisible ? <Eye size={14} className="sm:w-[16px] sm:h-[16px]" strokeWidth={2} /> : <EyeOff size={14} className="sm:w-[16px] sm:h-[16px]" strokeWidth={2} />}
            {draft.announcementVisible ? "Visible" : "Hidden"}
          </button>
        </div>
        <Field label="Announcement Text">
          <input
            type="text"
            value={draft.announcementText}
            onChange={(e) => set("announcementText", e.target.value)}
            className={INPUT_CLS}
            placeholder="Complimentary Shipping on Orders Over Rs. 150…"
          />
        </Field>
        <div className={`mt-4 py-2.5 px-3 sm:py-3 sm:px-4 text-center text-[9px] sm:text-[10px] md:text-xs tracking-[0.15em] sm:tracking-[0.2em] uppercase font-['Montserrat'] font-bold transition-all rounded-sm border border-brand/20 w-full truncate ${draft.announcementVisible ? "bg-brand-deep text-ivory" : "bg-surface-4 text-warm-gray line-through opacity-50"
          }`}>
          {draft.announcementText || "No text set"}
        </div>
        <p className="text-[9px] sm:text-[10px] font-['Montserrat'] text-warm-gray/50 mt-1.5 sm:mt-2 text-center md:text-left italic uppercase tracking-widest">↑ Live preview</p>
      </Section>

      <Section title="Hero Section">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-5 sm:mb-6 w-full">
          {/* Desktop Images */}
          <div className="border border-brand/20 p-4 sm:p-5 rounded-sm bg-surface-4 w-full">
            <label className={LABEL_CLS}>Desktop Hero Images (Carousel)</label>
            <div className="flex flex-col gap-3 mb-4">
              <div className="text-[9px] sm:text-[10px] text-warm-gray font-['Montserrat'] leading-relaxed">
                Upload horizontal images to be displayed on desktop viewports. Recommended aspect ratio: 16:9.
              </div>
              <label className="cursor-pointer bg-brand/10 border border-brand/30 text-brand px-4 py-2.5 sm:px-5 sm:py-3 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-brand hover:text-surface-base transition-colors flex items-center gap-1.5 sm:gap-2 justify-center">
                <UploadCloud size={14} className="sm:w-[16px] sm:h-[16px]" /> Upload Desktop Images
                <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleImagesUpload(e, 'heroImages')} />
              </label>
            </div>

            {(draft.heroImages && draft.heroImages.length > 0) ? (
              <div className="flex flex-wrap gap-2 sm:gap-3 pt-3 sm:pt-4 border-t border-brand/10 w-full">
                {draft.heroImages.map((img, idx) => (
                  <div key={idx} className="relative group w-[calc(33.33%-0.5rem)] sm:w-20 md:w-24 shrink-0">
                    <img src={img} alt="Desktop slide" className="w-full h-16 sm:h-20 object-cover rounded-sm border border-brand/30 bg-surface-base" />
                    <button type="button" onClick={() => removeImage(idx, 'heroImages')} className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shadow-md">
                      <X size={10} className="sm:w-[12px] sm:h-[12px]" strokeWidth={3} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center p-4 sm:p-6 border border-dashed border-brand/20 rounded-sm w-full bg-surface-2">
                <p className="text-[10px] sm:text-xs text-warm-gray italic">No desktop images added. Fallbacks will apply.</p>
              </div>
            )}
          </div>

          {/* Mobile Images */}
          <div className="border border-brand/20 p-4 sm:p-5 rounded-sm bg-surface-4 w-full">
            <label className={LABEL_CLS}>Mobile Hero Images (Carousel)</label>
            <div className="flex flex-col gap-3 mb-4">
              <div className="text-[9px] sm:text-[10px] text-warm-gray font-['Montserrat'] leading-relaxed">
                Upload vertical images to be displayed on mobile viewports. Recommended aspect ratio: 9:16 (portrait).
              </div>
              <label className="cursor-pointer bg-brand/10 border border-brand/30 text-brand px-4 py-2.5 sm:px-5 sm:py-3 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-brand hover:text-surface-base transition-colors flex items-center gap-1.5 sm:gap-2 justify-center">
                <UploadCloud size={14} className="sm:w-[16px] sm:h-[16px]" /> Upload Mobile Images
                <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleImagesUpload(e, 'heroImagesMobile')} />
              </label>
            </div>

            {(draft.heroImagesMobile && draft.heroImagesMobile.length > 0) ? (
              <div className="flex flex-wrap gap-2 sm:gap-3 pt-3 sm:pt-4 border-t border-brand/10 w-full">
                {draft.heroImagesMobile.map((img, idx) => (
                  <div key={idx} className="relative group w-[calc(33.33%-0.5rem)] sm:w-20 md:w-24 shrink-0">
                    <img src={img} alt="Mobile slide" className="w-full h-16 sm:h-20 object-cover rounded-sm border border-brand/30 bg-surface-base" />
                    <button type="button" onClick={() => removeImage(idx, 'heroImagesMobile')} className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shadow-md">
                      <X size={10} className="sm:w-[12px] sm:h-[12px]" strokeWidth={3} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center p-4 sm:p-6 border border-dashed border-brand/20 rounded-sm w-full bg-surface-2">
                <p className="text-[10px] sm:text-xs text-warm-gray italic">No mobile images added. Fallbacks will apply.</p>
              </div>
            )}
          </div>
        </div>

        <Field label="Badge Text">
          <input
            type="text"
            value={draft.heroBadgeText}
            onChange={(e) => set("heroBadgeText", e.target.value)}
            className={INPUT_CLS}
            placeholder="New Collection · Spring 2026"
          />
        </Field>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-0 md:gap-5 w-full">
          <Field label="Headline (first line)">
            <input
              type="text"
              value={draft.heroHeadline}
              onChange={(e) => set("heroHeadline", e.target.value)}
              className={INPUT_CLS}
            />
          </Field>
          <Field label="Headline (italic accent)">
            <input
              type="text"
              value={draft.heroHeadlineItalic}
              onChange={(e) => set("heroHeadlineItalic", e.target.value)}
              className={INPUT_CLS}
            />
          </Field>
        </div>
        <Field label="Subheadline">
          <textarea
            value={draft.heroSubheadline}
            onChange={(e) => set("heroSubheadline", e.target.value)}
            rows={4}
            className={TEXTAREA_CLS}
          />
        </Field>
        <Field label="Primary CTA Button Text">
          <input
            type="text"
            value={draft.heroCtaText}
            onChange={(e) => set("heroCtaText", e.target.value)}
            className={INPUT_CLS}
            placeholder="Shop The Collection"
          />
        </Field>

        <div className="mt-5 sm:mt-6 border border-brand/15 bg-surface-base text-center rounded-sm shadow-inner py-8 px-4 sm:py-10 sm:px-6 w-full">
          <p className="text-brand text-[8px] sm:text-[9px] md:text-[10px] tracking-[0.2em] sm:tracking-[0.3em] uppercase font-['Montserrat'] font-bold mb-2.5 sm:mb-4">
            {draft.heroBadgeText}
          </p>
          <p className="font-['Cormorant_Garamond'] text-3xl sm:text-4xl md:text-5xl font-medium text-ivory mb-1 sm:mb-2 leading-tight">
            {draft.heroHeadline}
          </p>
          <p className="font-['Cormorant_Garamond'] text-3xl sm:text-4xl md:text-5xl font-medium text-brand italic mb-3 sm:mb-6 leading-tight">
            {draft.heroHeadlineItalic}
          </p>
          <p className="text-warm-gray text-[10px] sm:text-xs md:text-sm font-['Montserrat'] font-medium mb-5 sm:mb-8 max-w-[280px] sm:max-w-md md:max-w-xl mx-auto leading-relaxed">
            {draft.heroSubheadline}
          </p>
          <span className="inline-block bg-brand text-surface-base px-5 py-2.5 sm:px-8 sm:py-3.5 text-[8px] sm:text-[9px] md:text-[10px] tracking-[0.2em] uppercase font-['Montserrat'] font-bold rounded-sm shadow-md">
            {draft.heroCtaText}
          </span>
          <p className="text-[8px] sm:text-[9px] font-['Montserrat'] text-warm-gray/40 mt-6 sm:mt-8 uppercase tracking-widest italic">↑ Live preview</p>
        </div>
      </Section>

      {/* Homepage layout prioritization */}
      <Section title="Homepage Layout & Priority Settings">
        <div className="flex items-center gap-3 mb-4 pb-3 border-b border-brand/10">
          <Layers size={18} strokeWidth={1.5} className="text-brand" />
          <h3 className="font-['Montserrat'] text-[11px] sm:text-xs tracking-[0.15em] uppercase text-ivory font-bold">Priority & Sliders Control</h3>
        </div>
        <p className="text-[10px] sm:text-xs text-warm-gray font-['Montserrat'] mb-6 leading-relaxed">
          Enable, disable, or reorder the sections displayed on your website's Homepage. Use the up and down arrows to tailor your storefront layout and prioritize specific badges or sliders (e.g. New Arrivals, Trending Collections, Limited Editions, Best Sellers, etc.).
        </p>
        <div className="space-y-2.5 w-full">
          {draft.homeSectionPriority && draft.homeSectionPriority.map((sec, idx) => (
            <div key={sec.id} className="flex items-center justify-between bg-surface-4 p-3.5 sm:p-4 rounded-sm border border-brand/10 w-full gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <span className={`w-2 h-2 rounded-full shrink-0 ${sec.enabled !== false ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]'}`} />
                <p className="font-['Montserrat'] text-xs sm:text-sm font-semibold text-ivory truncate">{sec.label}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleSectionEnabled(idx)}
                  className={`px-3 py-1.5 text-[8px] sm:text-[9px] font-bold uppercase tracking-widest border rounded-sm transition-colors ${
                    sec.enabled !== false
                      ? "border-green-500/30 text-green-400 bg-green-500/5 hover:bg-green-500/10"
                      : "border-red-500/30 text-red-400 bg-red-500/5 hover:bg-red-500/10"
                  }`}
                >
                  {sec.enabled !== false ? "Enabled" : "Disabled"}
                </button>
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveSection(idx, "up")}
                  className="p-1.5 text-warm-gray hover:text-ivory hover:bg-surface-4 rounded-sm disabled:opacity-20 disabled:pointer-events-none border border-brand/10 transition-colors"
                >
                  ▲
                </button>
                <button
                  type="button"
                  disabled={idx === draft.homeSectionPriority.length - 1}
                  onClick={() => moveSection(idx, "down")}
                  className="p-1.5 text-warm-gray hover:text-ivory hover:bg-surface-4 rounded-sm disabled:opacity-20 disabled:pointer-events-none border border-brand/10 transition-colors"
                >
                  ▼
                </button>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Newsletter Section">
        <Field label="Newsletter Title">
          <input
            type="text"
            value={draft.newsletterTitle}
            onChange={(e) => set("newsletterTitle", e.target.value)}
            className={INPUT_CLS}
          />
        </Field>
        <Field label="Newsletter Subtext">
          <textarea
            value={draft.newsletterSub}
            onChange={(e) => set("newsletterSub", e.target.value)}
            rows={3}
            className={TEXTAREA_CLS}
          />
        </Field>
      </Section>

      {/* Fixed bottom bar for Mobile only */}
      <div className="fixed bottom-0 left-0 right-0 p-3 sm:p-4 bg-surface-2/95 backdrop-blur-md border-t border-brand/15 flex gap-2.5 sm:gap-3 z-40 md:hidden w-full">
        <button
          onClick={handleReset}
          className="flex items-center justify-center gap-1.5 px-3 py-3.5 sm:py-4 bg-surface-4 border border-brand/20 text-[9px] sm:text-[10px] tracking-[0.15em] uppercase font-['Montserrat'] font-bold text-ivory rounded-sm shrink-0"
        >
          <RotateCcw size={14} className="sm:w-[16px] sm:h-[16px]" strokeWidth={2} />
          Reset
        </button>
        <button
          onClick={handleSave}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-3.5 sm:py-4 text-[9px] sm:text-[10px] tracking-[0.15em] uppercase font-['Montserrat'] font-bold rounded-sm shadow-lg transition-colors ${saved
              ? "bg-green-500 text-surface-base"
              : "bg-brand text-surface-base"
            }`}
        >
          {saved ? <CheckCircle size={14} className="sm:w-[16px] sm:h-[16px]" strokeWidth={2} /> : <Save size={14} className="sm:w-[16px] sm:h-[16px]" strokeWidth={2} />}
          {saved ? "Saved!" : "Save"}
        </button>
      </div>

    </div>
  );
}
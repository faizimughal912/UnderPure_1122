import React, { useState } from "react";
import { Save, Plus, X, Trash2, CheckCircle, ChevronDown, ChevronUp } from "lucide-react";
import { useSiteSettingsStore } from "../../store/siteSettingsStore";
import { useAuthStore } from "../../store/authStore";
import { toast } from "sonner";

const INPUT_CLS =
  "w-full bg-surface-4 md:bg-surface-base border border-brand/20 focus:border-brand/50 text-ivory text-xs sm:text-sm md:text-sm font-['Montserrat'] px-3.5 py-3.5 sm:px-4 sm:py-3 md:px-5 md:py-4 outline-none transition-colors placeholder-warm-gray/50 rounded-sm";
const LABEL_CLS =
  "block text-[9px] sm:text-[11px] md:text-xs tracking-[0.15em] sm:tracking-[0.2em] uppercase font-['Montserrat'] text-warm-gray font-bold md:font-bold mb-1.5 sm:mb-2 md:mb-3";

const getPlainText = (val) => {
  if (!val) return "";
  if (val.includes("<li") || val.includes("<span")) {
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = val;
    const lis = tempDiv.getElementsByTagName("li");
    if (lis.length > 0) {
      const lines = [];
      for (let i = 0; i < lis.length; i++) {
        lines.push(lis[i].textContent.trim());
      }
      return lines.join("\n");
    }
    return val.replace(/<[^>]+>/g, "").trim();
  }
  return val;
};

function Field({ label, children, hint }) {
  return (
    <div className="mb-4 w-full">
      <label className={LABEL_CLS}>{label}</label>
      {children}
      {hint && <p className="text-[9px] sm:text-[10px] md:text-xs font-['Montserrat'] text-warm-gray/60 mt-1.5">{hint}</p>}
    </div>
  );
}

export default function AdminSupport() {
  const settings = useSiteSettingsStore();
  const { token } = useAuthStore();
  const [activeTab, setActiveTab] = useState("faq");
  const [saved, setSaved] = useState(false);

  // States initialized from store
  const [draftFaq, setDraftFaq] = useState(
    typeof settings.supportFaq === "string" ? JSON.parse(settings.supportFaq || "[]") : (settings.supportFaq || [])
  );
  const [draftShipping, setDraftShipping] = useState(
    typeof settings.supportShipping === "string" ? JSON.parse(settings.supportShipping || "[]") : (settings.supportShipping || [])
  );
  const [draftSizeGuide, setDraftSizeGuide] = useState(
    typeof settings.supportSizeGuide === "string" ? JSON.parse(settings.supportSizeGuide || "{}") : (settings.supportSizeGuide || {})
  );
  const [draftCare, setDraftCare] = useState(
    typeof settings.supportCare === "string" ? JSON.parse(settings.supportCare || "[]") : (settings.supportCare || [])
  );

  const handleSave = async () => {
    const payload = {
      supportFaq: JSON.stringify(draftFaq),
      supportShipping: JSON.stringify(draftShipping),
      supportSizeGuide: JSON.stringify(draftSizeGuide),
      supportCare: JSON.stringify(draftCare),
    };
    try {
      await settings.updateSettings(payload, token);
      setSaved(true);
      toast.success("Help pages updated successfully");
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      toast.error("Failed to save updates");
    }
  };

  // --- FAQ Handlers ---
  const addFaqCategory = () => {
    setDraftFaq([...draftFaq, { category: "New Category", questions: [] }]);
  };
  const removeFaqCategory = (catIdx) => {
    setDraftFaq(draftFaq.filter((_, i) => i !== catIdx));
  };
  const updateFaqCategory = (catIdx, newTitle) => {
    const newFaq = [...draftFaq];
    newFaq[catIdx].category = newTitle;
    setDraftFaq(newFaq);
  };
  const addQuestion = (catIdx) => {
    const newFaq = [...draftFaq];
    newFaq[catIdx].questions.push({ q: "New Question?", a: "Answer goes here." });
    setDraftFaq(newFaq);
  };
  const updateQuestion = (catIdx, qIdx, field, value) => {
    const newFaq = [...draftFaq];
    newFaq[catIdx].questions[qIdx][field] = value;
    setDraftFaq(newFaq);
  };
  const removeQuestion = (catIdx, qIdx) => {
    const newFaq = [...draftFaq];
    newFaq[catIdx].questions = newFaq[catIdx].questions.filter((_, i) => i !== qIdx);
    setDraftFaq(newFaq);
  };

  // --- Shipping Handlers ---
  const updateShippingTitle = (idx, value) => {
    const newShip = [...draftShipping];
    newShip[idx].title = value;
    setDraftShipping(newShip);
  };
  const updateShippingContent = (idx, value) => {
    const newShip = [...draftShipping];
    newShip[idx].content = value.split("\n").filter(line => line.trim() !== "");
    setDraftShipping(newShip);
  };

  // --- Size Guide Handlers ---
  const addSizeRow = () => {
    const sizes = draftSizeGuide.sizes || [];
    setDraftSizeGuide({ ...draftSizeGuide, sizes: [...sizes, { size: "NEW", bust: "", waist: "", hips: "" }] });
  };
  const updateSizeRow = (idx, field, value) => {
    const newSizes = [...(draftSizeGuide.sizes || [])];
    newSizes[idx][field] = value;
    setDraftSizeGuide({ ...draftSizeGuide, sizes: newSizes });
  };
  const removeSizeRow = (idx) => {
    const newSizes = (draftSizeGuide.sizes || []).filter((_, i) => i !== idx);
    setDraftSizeGuide({ ...draftSizeGuide, sizes: newSizes });
  };

  // --- Care Handlers ---
  const updateCare = (idx, field, value) => {
    const newCare = [...draftCare];
    newCare[idx][field] = value;
    setDraftCare(newCare);
  };

  const tabs = [
    { id: "faq", label: "FAQ" },
    { id: "shipping", label: "Shipping & Returns" },
    { id: "size", label: "Size Guide" },
    { id: "care", label: "Care Instructions" },
  ];

  return (
    <div className="p-4 sm:p-6 md:p-8 lg:p-10 max-w-[1200px] mx-auto pb-28 md:pb-10 relative w-full overflow-x-hidden">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 md:mb-10 gap-4">
        <div>
          <h1 className="font-['Cormorant_Garamond'] text-3xl sm:text-4xl md:text-5xl font-medium text-ivory">Help Pages</h1>
          <p className="text-warm-gray text-xs sm:text-sm font-['Montserrat'] mt-2">Manage customer support and policy content</p>
        </div>
        <button
          onClick={handleSave}
          className={`hidden md:flex items-center gap-2 px-6 py-4 text-xs md:text-sm tracking-[0.15em] uppercase font-['Montserrat'] font-bold rounded-sm transition-colors ${
            saved ? "bg-green-500/20 text-green-400 border border-green-500/30" : "bg-brand text-surface-base hover:bg-brand-hover"
          }`}
        >
          {saved ? <CheckCircle size={16} /> : <Save size={16} />}
          {saved ? "Saved!" : "Save Changes"}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto border-b border-brand/20 mb-8 custom-scrollbar">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`whitespace-nowrap px-6 py-3 text-[10px] sm:text-xs font-['Montserrat'] font-bold tracking-widest uppercase transition-colors border-b-2 ${
              activeTab === tab.id ? "text-ivory border-brand" : "text-warm-gray border-transparent hover:text-ivory"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* FAQ Editor */}
      {activeTab === "faq" && (
        <div className="space-y-8">
          {draftFaq.map((cat, catIdx) => (
            <div key={catIdx} className="bg-surface-1 border border-brand/20 p-5 rounded-sm">
              <div className="flex flex-col sm:flex-row sm:items-end gap-4 mb-6">
                <Field label={`Category ${catIdx + 1} Title`}>
                  <input
                    type="text"
                    value={cat.category}
                    onChange={(e) => updateFaqCategory(catIdx, e.target.value)}
                    className={INPUT_CLS}
                  />
                </Field>
                <button
                  onClick={() => removeFaqCategory(catIdx)}
                  className="mb-4 sm:mb-0 px-4 py-3 sm:py-3.5 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-sm transition-colors shrink-0 flex items-center justify-center"
                  title="Remove Category"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <div className="space-y-4 pl-4 sm:pl-8 border-l border-brand/10">
                <h4 className="text-[10px] uppercase tracking-widest font-['Montserrat'] text-warm-gray mb-4">Questions in {cat.category}</h4>
                {cat.questions.map((q, qIdx) => (
                  <div key={qIdx} className="bg-surface-4 p-4 rounded-sm border border-brand/5 relative">
                    <button
                      onClick={() => removeQuestion(catIdx, qIdx)}
                      className="absolute top-2 right-2 p-1.5 text-red-400 hover:bg-red-500/10 rounded-sm"
                    >
                      <X size={14} />
                    </button>
                    <div className="pr-8 space-y-4">
                      <Field label="Question">
                        <input type="text" value={q.q} onChange={(e) => updateQuestion(catIdx, qIdx, "q", e.target.value)} className={INPUT_CLS} />
                      </Field>
                      <Field label="Answer">
                        <textarea value={q.a} onChange={(e) => updateQuestion(catIdx, qIdx, "a", e.target.value)} className={INPUT_CLS + " resize-y"} rows={3} />
                      </Field>
                    </div>
                  </div>
                ))}
                <button
                  onClick={() => addQuestion(catIdx)}
                  className="text-[10px] text-brand font-bold tracking-widest uppercase hover:underline flex items-center gap-1 mt-4"
                >
                  <Plus size={14} /> Add Question
                </button>
              </div>
            </div>
          ))}
          <button
            onClick={addFaqCategory}
            className="w-full py-4 border border-dashed border-brand/40 text-warm-gray hover:text-ivory hover:border-brand text-xs font-['Montserrat'] uppercase tracking-widest transition-colors flex items-center justify-center gap-2"
          >
            <Plus size={16} /> Add FAQ Category
          </button>
        </div>
      )}

      {/* Shipping Editor */}
      {activeTab === "shipping" && (
        <div className="space-y-6">
          <p className="text-warm-gray text-sm font-['Montserrat'] mb-4">Note: The icons for these sections are fixed to preserve the layout design.</p>
          {draftShipping.map((ship, idx) => (
            <div key={idx} className="bg-surface-1 border border-brand/20 p-5 rounded-sm">
              <Field label={`Section ${idx + 1} Title`}>
                <input type="text" value={ship.title} onChange={(e) => updateShippingTitle(idx, e.target.value)} className={INPUT_CLS} />
              </Field>
              <Field label="Content Points (One per line)">
                <textarea
                  value={ship.content.join("\n")}
                  onChange={(e) => updateShippingContent(idx, e.target.value)}
                  className={INPUT_CLS + " resize-y font-mono"}
                  rows={6}
                />
              </Field>
            </div>
          ))}
        </div>
      )}

      {/* Size Guide Editor */}
      {activeTab === "size" && (
        <div className="space-y-8">
          <div className="bg-surface-1 border border-brand/20 p-5 rounded-sm overflow-x-auto">
            <h3 className="font-['Cormorant_Garamond'] text-2xl text-ivory mb-6">Size Chart</h3>
            <table className="w-full text-left border-collapse min-w-[500px]">
              <thead>
                <tr className="border-b border-brand/20">
                  <th className="p-3 text-warm-gray text-[10px] uppercase tracking-widest">Size</th>
                  <th className="p-3 text-warm-gray text-[10px] uppercase tracking-widest">Bust (in)</th>
                  <th className="p-3 text-warm-gray text-[10px] uppercase tracking-widest">Waist (in)</th>
                  <th className="p-3 text-warm-gray text-[10px] uppercase tracking-widest">Hips (in)</th>
                  <th className="p-3 w-10"></th>
                </tr>
              </thead>
              <tbody>
                {(draftSizeGuide.sizes || []).map((row, idx) => (
                  <tr key={idx} className="border-b border-brand/10">
                    <td className="p-2"><input type="text" value={row.size} onChange={e => updateSizeRow(idx, 'size', e.target.value)} className={INPUT_CLS} /></td>
                    <td className="p-2"><input type="text" value={row.bust} onChange={e => updateSizeRow(idx, 'bust', e.target.value)} className={INPUT_CLS} /></td>
                    <td className="p-2"><input type="text" value={row.waist} onChange={e => updateSizeRow(idx, 'waist', e.target.value)} className={INPUT_CLS} /></td>
                    <td className="p-2"><input type="text" value={row.hips} onChange={e => updateSizeRow(idx, 'hips', e.target.value)} className={INPUT_CLS} /></td>
                    <td className="p-2">
                      <button onClick={() => removeSizeRow(idx)} className="p-2 text-red-400 hover:bg-red-500/10 rounded-sm"><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button
              onClick={addSizeRow}
              className="mt-4 text-[10px] text-brand font-bold tracking-widest uppercase hover:underline flex items-center gap-1"
            >
              <Plus size={14} /> Add Row
            </button>
          </div>

          <div className="bg-surface-1 border border-brand/20 p-5 rounded-sm">
            <Field label="How to Measure" hint="Enter each point on a new line. Format: 'Label: Description' (e.g. 'Bust: Measure around...'). No HTML allowed.">
              <textarea
                value={getPlainText(draftSizeGuide.howToMeasure || "")}
                onChange={(e) => setDraftSizeGuide({ ...draftSizeGuide, howToMeasure: e.target.value })}
                className={INPUT_CLS}
                rows={5}
                placeholder="Bust: Measure around the fullest part of your chest.&#10;Waist: Measure around the narrowest part of your waistline."
              />
            </Field>
          </div>

          <div className="bg-surface-1 border border-brand/20 p-5 rounded-sm">
            <Field label="Fit Tips">
              <textarea
                value={draftSizeGuide.fitTips || ""}
                onChange={(e) => setDraftSizeGuide({ ...draftSizeGuide, fitTips: e.target.value })}
                className={INPUT_CLS}
                rows={5}
              />
            </Field>
          </div>
        </div>
      )}

      {/* Care Editor */}
      {activeTab === "care" && (
        <div className="space-y-6">
          <p className="text-warm-gray text-sm font-['Montserrat'] mb-4">Note: The icons for these steps are fixed to preserve the layout design.</p>
          {draftCare.map((step, idx) => (
            <div key={idx} className="bg-surface-1 border border-brand/20 p-5 rounded-sm">
              <Field label={`Step ${idx + 1} Title`}>
                <input type="text" value={step.title} onChange={(e) => updateCare(idx, "title", e.target.value)} className={INPUT_CLS} />
              </Field>
              <Field label="Description">
                <textarea
                  value={step.description}
                  onChange={(e) => updateCare(idx, "description", e.target.value)}
                  className={INPUT_CLS + " resize-y"}
                  rows={3}
                />
              </Field>
            </div>
          ))}
        </div>
      )}

      {/* Mobile Sticky Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 p-3 sm:p-4 bg-surface-2/95 backdrop-blur-md border-t border-brand/15 flex z-40 md:hidden w-full">
        <button
          onClick={handleSave}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-3.5 sm:py-4 text-[9px] sm:text-[10px] tracking-[0.15em] uppercase font-['Montserrat'] font-bold rounded-sm shadow-lg transition-colors ${
            saved ? "bg-green-500 text-surface-base" : "bg-brand text-surface-base"
          }`}
        >
          {saved ? <CheckCircle size={14} /> : <Save size={14} />}
          <span className="truncate">{saved ? "Saved!" : "Save Changes"}</span>
        </button>
      </div>
    </div>
  );
}

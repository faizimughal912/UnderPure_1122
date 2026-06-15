import { useState, useEffect } from "react";
import { Plus, Trash2, Edit2, CheckCircle, Tag, X, Sparkles, Award } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import { fetchBadges, createBadge, updateBadge, deleteBadge } from "../../lib/api";
import { useAuthStore } from "../../store/authStore";

const EMPTY_FORM = {
  name: "",
};

const INPUT_CLS =
  "w-full bg-surface-4 md:bg-surface-base border border-brand/20 focus:border-brand/50 text-ivory text-xs sm:text-sm font-['Montserrat'] px-3.5 py-3.5 md:px-4 md:py-4 outline-none transition-colors placeholder-warm-gray/50 rounded-sm";
const LABEL_CLS =
  "block text-[10px] sm:text-[11px] md:text-xs tracking-[0.15em] sm:tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-warm-gray mb-1.5 sm:mb-2 md:mb-3";

function Field({ label, children }) {
  return (
    <div className="mb-4 sm:mb-4 md:mb-0 w-full">
      <label className={LABEL_CLS}>{label}</label>
      {children}
    </div>
  );
}

export function AdminBadges() {
  const { token } = useAuthStore();
  const [badges, setBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editBadge, setEditBadge] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [deleteId, setDeleteId] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadBadges();
  }, []);

  const loadBadges = async () => {
    setLoading(true);
    try {
      const data = await fetchBadges();
      setBadges(data || []);
    } catch (err) {
      toast.error("Failed to load badges");
    } finally {
      setLoading(false);
    }
  };

  const setField = (key, value) =>
    setForm((f) => ({ ...f, [key]: value }));

  const openCreate = () => {
    setEditBadge(null);
    setForm({ ...EMPTY_FORM });
    setModalOpen(true);
  };

  const openEdit = (badge) => {
    setEditBadge(badge);
    setForm({ name: badge.name });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error("Please enter a badge name");
      return;
    }
    
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim().toUpperCase(),
      };

      if (editBadge) {
        await updateBadge(token, editBadge.id, payload);
        toast.success(`Badge "${payload.name}" updated successfully!`);
      } else {
        await createBadge(token, payload);
        toast.success(`Badge "${payload.name}" created successfully!`);
      }

      setModalOpen(false);
      setForm({ ...EMPTY_FORM });
      setEditBadge(null);
      loadBadges();
    } catch (err) {
      toast.error(err.message || "Failed to save badge");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteBadge(token, id);
      toast.success("Badge deleted successfully");
      setDeleteId(null);
      loadBadges();
    } catch (err) {
      toast.error(err.message || "Failed to delete badge");
    }
  };

  const usedBadgesCount = badges.filter((b) => b.product_count > 0).length;
  const totalProductConnections = badges.reduce((acc, b) => acc + (b.product_count || 0), 0);

  return (
    <div className="p-4 sm:p-6 md:p-8 lg:p-10 max-w-[1400px] mx-auto w-full overflow-x-hidden pb-20 md:pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-5 sm:mb-6 md:mb-10 gap-4 md:gap-0 w-full">
        <div>
          <h1 className="font-['Cormorant_Garamond'] text-3xl sm:text-4xl md:text-5xl font-medium text-ivory">Badges</h1>
          <p className="text-warm-gray text-xs sm:text-sm font-['Montserrat'] mt-1 sm:mt-2">
            {badges.length} badges registered · {usedBadgesCount} in active use
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center justify-center gap-2 bg-brand text-surface-base px-5 py-3.5 sm:px-6 sm:py-4 md:px-8 md:py-4 text-[10px] sm:text-xs md:text-sm tracking-[0.15em] sm:tracking-[0.2em] uppercase font-['Montserrat'] font-bold hover:bg-brand-hover transition-colors rounded-sm shadow-md w-full md:w-auto shrink-0"
        >
          <Plus size={16} className="sm:w-[18px] sm:h-[18px]" strokeWidth={2} />
          New Badge
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 md:gap-6 mb-5 sm:mb-6 md:mb-10 w-full">
        {[
          { label: "Total Badges", value: badges.length, icon: Award, color: "text-brand" },
          { label: "Active in Store", value: usedBadgesCount, icon: CheckCircle, color: "text-green-400" },
          { label: "Assigned Products", value: totalProductConnections, icon: Tag, color: "text-blue-400", colSpanMobile: true },
        ].map((s) => (
          <div key={s.label} className={`border border-brand/15 md:border-brand/20 bg-surface-1 p-4 sm:p-5 md:p-8 rounded-sm shadow-sm md:shadow-md flex flex-col justify-center w-full ${s.colSpanMobile ? "col-span-2 sm:col-span-1" : ""}`}>
            <div className="flex items-center justify-between mb-2 sm:mb-3 w-full">
              <s.icon size={18} className={`sm:w-[20px] sm:h-[20px] md:w-[24px] md:h-[24px] ${s.color}`} strokeWidth={1.5} />
            </div>
            <p className="font-['Cormorant_Garamond'] text-3xl sm:text-4xl md:text-5xl font-medium text-ivory mb-0.5 sm:mb-1">{s.value}</p>
            <p className="text-[9px] sm:text-[10px] md:text-xs tracking-[0.15em] sm:tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-warm-gray mt-1 sm:mt-2 truncate">{s.label}</p>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4 w-full">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 bg-surface-1 border border-brand/10 rounded-sm animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* ====== MOBILE VIEW (Cards View) ====== */}
          <div className="md:hidden space-y-3 sm:space-y-4 w-full">
            {badges.map((badge) => (
              <div key={badge.id} className="bg-surface-1 border border-brand/15 p-4 sm:p-5 rounded-sm shadow-sm relative w-full text-left">
                <div className="flex justify-between items-center mb-3 w-full">
                  <span className="text-sm font-semibold text-ivory tracking-wide font-['Montserrat'] bg-surface-2 px-3 py-1.5 border border-brand/20 rounded-sm">
                    {badge.name}
                  </span>
                  <span className={`text-[9px] font-bold px-2 py-1 rounded-sm uppercase tracking-wider ${
                    badge.product_count > 0 ? "text-green-400 bg-green-400/10" : "text-warm-gray bg-surface-4"
                  }`}>
                    {badge.product_count} {badge.product_count === 1 ? "Product" : "Products"}
                  </span>
                </div>
                
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-brand/10 w-full">
                  <p className="text-[9px] sm:text-[10px] font-['Montserrat'] text-warm-gray font-medium">
                    Registered: {badge.created_at ? new Date(badge.created_at).toLocaleDateString("en-GB") : "Auto"}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEdit(badge)}
                      className="text-warm-gray hover:text-brand p-2 bg-surface-2 border border-brand/20 rounded-sm transition-colors"
                      title="Edit Badge Name"
                    >
                      <Edit2 size={12} />
                    </button>
                    <button
                      onClick={() => setDeleteId(badge.id)}
                      className="text-warm-gray hover:text-red-400 p-2 bg-surface-2 border border-red-500/20 rounded-sm transition-colors"
                      title="Delete Badge"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {badges.length === 0 && (
              <div className="p-8 text-center bg-surface-2 border border-brand/10 rounded-sm w-full">
                <p className="text-xs text-warm-gray font-['Montserrat'] italic">No badges registered in the database.</p>
              </div>
            )}
          </div>

          {/* ====== DESKTOP VIEW (Table View) ====== */}
          <div className="hidden md:block border border-brand/20 overflow-hidden bg-surface-1 rounded-sm shadow-md w-full">
            <div className="overflow-x-auto w-full custom-scrollbar">
              <table className="w-full min-w-[600px]">
                <thead>
                  <tr className="border-b border-brand/20 bg-surface-base">
                    {["Badge Name", "Assigned Products", "Registered Date", ""].map((h) => (
                      <th key={h} className="px-6 py-4 text-left text-[10px] lg:text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-warm-gray whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand/10 w-full">
                  {badges.map((badge) => (
                    <tr key={badge.id} className="hover:bg-brand/5 transition-colors group w-full">
                      <td className="px-6 py-4">
                        <span className="text-xs lg:text-sm font-semibold font-mono text-brand bg-brand/10 px-3 py-1.5 rounded-sm border border-brand/20 tracking-wider">
                          {badge.name}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs lg:text-sm font-['Montserrat'] font-medium text-ivory">
                        <span className={`px-2.5 py-1 rounded-sm text-[10px] font-bold tracking-wider ${
                          badge.product_count > 0 ? "text-green-400 bg-green-400/10 border border-green-400/20" : "text-warm-gray bg-surface-4 border border-brand/10"
                        }`}>
                          {badge.product_count} {badge.product_count === 1 ? "Product" : "Products"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs lg:text-sm font-['Montserrat'] text-warm-gray whitespace-nowrap">
                        {badge.created_at ? new Date(badge.created_at).toLocaleDateString("en-GB") : "Default"}
                      </td>
                      <td className="px-6 py-4 w-28 text-right">
                        <div className="flex items-center gap-2.5 justify-end opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => openEdit(badge)}
                            className="text-warm-gray hover:text-brand transition-colors p-2 bg-surface-2 hover:bg-brand/10 rounded-sm border border-brand/15"
                            title="Edit Badge Name"
                          >
                            <Edit2 size={14} strokeWidth={1.5} />
                          </button>
                          <button
                            onClick={() => setDeleteId(badge.id)}
                            className="text-warm-gray hover:text-red-400 transition-colors p-2 bg-surface-2 hover:bg-red-400/10 rounded-sm border border-red-500/20"
                            title="Delete Badge"
                          >
                            <Trash2 size={14} strokeWidth={1.5} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {badges.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-warm-gray text-sm font-['Montserrat'] italic">
                        No badges registered in the database.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ====== Create/Edit Modal ====== */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 w-full">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-surface-base/80 backdrop-blur-sm w-full" onClick={() => setModalOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: 50, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 50, scale: 0.95 }} transition={{ duration: 0.2 }}
              className="relative w-[95%] sm:w-full md:max-w-md bg-surface-2 border border-brand/20 z-50 rounded-sm max-h-[90vh] overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="flex items-center justify-between px-5 py-4 sm:px-6 sm:py-5 md:px-8 md:py-6 border-b border-brand/15 bg-surface-4 shrink-0 w-full">
                <p className="text-[10px] sm:text-xs md:text-sm tracking-[0.15em] sm:tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-ivory truncate">
                  {editBadge ? "Edit Badge Name" : "Create New Badge"}
                </p>
                <button onClick={() => setModalOpen(false)} className="text-warm-gray hover:text-ivory bg-surface-2 sm:bg-surface-4 p-1.5 sm:p-2 rounded-sm border border-brand/10 transition-transform hover:rotate-90 shrink-0">
                  <X size={16} strokeWidth={1.5} />
                </button>
              </div>
              <div className="p-4 sm:p-6 md:p-8 space-y-4 sm:space-y-5 overflow-y-auto custom-scrollbar flex-1 w-full pb-24 md:pb-8 text-left">
                <Field label="Badge Name *">
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setField("name", e.target.value)}
                    placeholder="e.g. LIMITED, TRENDING, SUMMER26"
                    className={INPUT_CLS}
                    disabled={saving}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSave();
                      }
                    }}
                  />
                </Field>
                
                {editBadge && editBadge.product_count > 0 && (
                  <div className="p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-sm text-yellow-500 text-[10px] sm:text-xs font-['Montserrat'] leading-relaxed">
                    <strong>Warning:</strong> Updating this badge name will automatically update the badge list on the <strong>{editBadge.product_count}</strong> product(s) currently using it.
                  </div>
                )}

                {/* Desktop Buttons */}
                <div className="hidden md:flex gap-4 pt-4 border-t border-brand/15 w-full">
                  <button onClick={() => setModalOpen(false)} className="flex-1 bg-surface-4 border border-brand/20 text-ivory py-4 text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold transition-colors rounded-sm hover:bg-surface-4" disabled={saving}>Cancel</button>
                  <button onClick={handleSave} className="flex-1 bg-brand text-surface-base py-4 text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold hover:bg-brand-hover transition-colors rounded-sm shadow-md" disabled={saving}>
                    {saving ? "Saving..." : editBadge ? "Save Changes" : "Create Badge"}
                  </button>
                </div>
              </div>

              {/* Mobile Sticky Buttons */}
              <div className="md:hidden fixed bottom-0 left-0 right-0 p-3 sm:p-4 bg-surface-2/95 backdrop-blur-md border-t border-brand/15 flex gap-2.5 sm:gap-3 z-20 w-full">
                <button onClick={() => setModalOpen(false)} className="flex-1 bg-surface-4 border border-brand/20 text-ivory py-3.5 sm:py-4 text-[10px] sm:text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold rounded-sm" disabled={saving}>Cancel</button>
                <button onClick={handleSave} className="flex-1 bg-brand text-surface-base py-3.5 sm:py-4 text-[10px] sm:text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold hover:bg-brand-hover rounded-sm shadow-lg" disabled={saving}>
                  {saving ? "Saving..." : editBadge ? "Save" : "Create"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete confirm */}
      <AnimatePresence>
        {deleteId && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 w-full">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-surface-base/80 backdrop-blur-sm w-full" onClick={() => setDeleteId(null)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-[90%] sm:w-full md:max-w-sm bg-surface-2 border border-brand/20 z-[60] p-6 sm:p-8 md:p-10 text-center rounded-sm shadow-2xl"
            >
              <Award size={48} className="mx-auto text-red-400 mb-4" strokeWidth={1.5} />
              <p className="font-['Cormorant_Garamond'] text-2xl sm:text-3xl md:text-4xl font-medium text-ivory mb-2 sm:mb-3 md:mb-4">Delete Badge?</p>
              
              {(() => {
                const target = badges.find(b => b.id === deleteId);
                const count = target ? target.product_count : 0;
                return count > 0 ? (
                  <p className="text-xs sm:text-sm text-yellow-500 font-['Montserrat'] mb-6 sm:mb-8 font-medium bg-yellow-500/5 p-3 rounded-sm border border-yellow-500/20 leading-relaxed">
                    <strong>Caution:</strong> This badge is active on <strong>{count} product(s)</strong>. Deleting it will remove the badge from those products.
                  </p>
                ) : (
                  <p className="text-xs sm:text-sm text-warm-gray font-['Montserrat'] mb-6 sm:mb-8 font-medium">
                    Are you sure you want to delete this badge? This action cannot be undone.
                  </p>
                );
              })()}

              <div className="flex gap-2 sm:gap-3 md:gap-4 w-full">
                <button onClick={() => setDeleteId(null)} className="flex-1 bg-surface-4 border border-brand/20 text-ivory py-3 sm:py-3.5 md:py-4 text-[10px] sm:text-xs md:text-sm tracking-[0.15em] uppercase font-['Montserrat'] font-bold hover:bg-surface-4 transition-colors rounded-sm">Cancel</button>
                <button onClick={() => handleDelete(deleteId)} className="flex-1 bg-red-500/90 text-white py-3 sm:py-3.5 md:py-4 text-[10px] sm:text-xs md:text-sm tracking-[0.15em] uppercase font-['Montserrat'] font-bold hover:bg-red-500 transition-colors rounded-sm shadow-md">Delete</button>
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

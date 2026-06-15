import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Search,
  X,
  ShoppingBag,
  User,
  Mail,
  Calendar,
  ArrowUpRight,
  Award,
  Plus,
  Trash2,
  Edit2,
} from "lucide-react";
import { fetchCustomers, promoteToVip, updateCustomerVip } from "../../lib/api";
import { useAuthStore } from "../../store/authStore";
import { useSiteSettingsStore } from "../../store/siteSettingsStore";
import { toast } from "sonner";

const MOCK_CUSTOMERS = [];

export function AdminCustomers() {
  const { token } = useAuthStore();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [customers, setCustomers] = useState(MOCK_CUSTOMERS);
  const [loading, setLoading] = useState(true);

  // Global privileges state from Settings Store
  const { premiumPrivileges = [], updateSettings } = useSiteSettingsStore();
  const [privilegesModalOpen, setPrivilegesModalOpen] = useState(false);
  const [newPrivilegeInput, setNewPrivilegeInput] = useState("");
  const [editingPrivIndex, setEditingPrivIndex] = useState(-1);
  const [editingPrivValue, setEditingPrivValue] = useState("");

  // Customer specific VIP states
  const [isVipState, setIsVipState] = useState(false);
  const [customerPrivileges, setCustomerPrivileges] = useState([]);
  const [savingCustomerVip, setSavingCustomerVip] = useState(false);

  useEffect(() => {
    if (token) {
      fetchCustomers(token)
        .then((data) => setCustomers(data || []))
        .catch((err) => console.error("Failed to fetch customers:", err))
        .finally(() => setLoading(false));
    }
  }, [token]);

  const handleSelectCustomer = (c) => {
    setSelected(c);
    if (c) {
      setIsVipState(c.isVip === true);
      setCustomerPrivileges(c.vipPrivileges || []);
    } else {
      setIsVipState(false);
      setCustomerPrivileges([]);
    }
  };

  const handleSaveCustomerVip = async () => {
    if (!token || !selected) return;
    setSavingCustomerVip(true);
    try {
      await updateCustomerVip(token, selected.id, isVipState, isVipState ? customerPrivileges : []);
      toast.success("VIP settings saved successfully!");
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === selected.id
            ? { ...c, isVip: isVipState, vipPrivileges: isVipState ? customerPrivileges : [] }
            : c
        )
      );
      handleSelectCustomer(null);
    } catch (err) {
      toast.error(err.message || "Failed to save VIP settings");
    } finally {
      setSavingCustomerVip(false);
    }
  };

  const handleAddGlobalPrivilege = async () => {
    const val = newPrivilegeInput.trim();
    if (!val) return;
    if (premiumPrivileges.includes(val)) {
      toast.error("Privilege already exists");
      return;
    }
    const newList = [...premiumPrivileges, val];
    try {
      await updateSettings({ premiumPrivileges: newList }, token);
      toast.success(`Privilege "${val}" added!`);
      setNewPrivilegeInput("");
    } catch (err) {
      toast.error("Failed to save changes");
    }
  };

  const handleDeleteGlobalPrivilege = async (indexToDelete) => {
    const newList = premiumPrivileges.filter((_, idx) => idx !== indexToDelete);
    try {
      await updateSettings({ premiumPrivileges: newList }, token);
      toast.success("Privilege removed");
    } catch (err) {
      toast.error("Failed to remove privilege");
    }
  };

  const handleStartEditGlobalPrivilege = (index) => {
    setEditingPrivIndex(index);
    setEditingPrivValue(premiumPrivileges[index]);
  };

  const handleSaveEditGlobalPrivilege = async (index) => {
    const val = editingPrivValue.trim();
    if (!val) return;
    if (premiumPrivileges.includes(val) && premiumPrivileges.indexOf(val) !== index) {
      toast.error("Privilege name already exists");
      return;
    }
    const newList = premiumPrivileges.map((p, idx) => (idx === index ? val : p));
    try {
      await updateSettings({ premiumPrivileges: newList }, token);
      toast.success("Privilege updated");
      setEditingPrivIndex(-1);
      setEditingPrivValue("");
    } catch (err) {
      toast.error("Failed to update privilege");
    }
  };

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    const matchSearch =
      !search ||
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q);
    const matchFilter =
      filter === "all" ||
      (filter === "vip" && c.isVip) ||
      (filter === "active" && c.status === "active") ||
      (filter === "inactive" && c.status === "inactive");
    return matchSearch && matchFilter;
  });

  const totalRevenue = customers.reduce((s, c) => s + c.totalSpent, 0);
  const vipCount = customers.filter((c) => c.isVip).length;
  const avgOrderValue =
    totalRevenue / Math.max(1, customers.reduce((s, c) => s + c.orders, 0));

  return (
    <div className="p-4 md:p-8 max-w-[1400px] mx-auto relative h-full w-full overflow-x-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 md:mb-10 gap-4 md:gap-0 w-full">
        <div>
          <h1 className="font-['Cormorant_Garamond'] text-4xl md:text-5xl font-medium text-ivory">
            Customers
          </h1>
          <p className="text-warm-gray text-xs sm:text-sm font-['Montserrat'] mt-1 sm:mt-2">
            {customers.length} registered clients · {vipCount} VIP members
          </p>
        </div>
        <button
          onClick={() => setPrivilegesModalOpen(true)}
          className="flex items-center justify-center gap-2 bg-brand/10 hover:bg-brand hover:text-surface-base border border-brand/30 text-brand px-5 py-3 sm:px-6 sm:py-3.5 text-[10px] sm:text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold transition-all rounded-sm shadow-md w-full sm:w-auto shrink-0 animate-fade-in"
        >
          <Award size={14} className="shrink-0" />
          Manage Premium Privileges
        </button>
      </div>

      {/* Summary stats - Mobile Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5 mb-6 md:mb-10 w-full">
        {[
          { label: "Total Clients", value: customers.length },
          { label: "VIP Members", value: vipCount },
          { label: "Avg Order Value", value: `Rs. ${avgOrderValue.toFixed(0)}` },
          {
            label: "Total Revenue",
            value: `Rs. ${totalRevenue.toLocaleString("en-GB", { minimumFractionDigits: 0 })}`,
          },
        ].map((s) => (
          <div
            key={s.label}
            className="border border-brand/15 md:border-brand/20 bg-surface-1 p-4 md:p-6 rounded-sm shadow-sm md:shadow-md flex flex-col justify-center"
          >
            <p className="font-['Cormorant_Garamond'] text-2xl sm:text-3xl md:text-4xl font-medium text-ivory mb-1 md:mb-2 truncate w-full">
              {s.value}
            </p>
            <p className="text-[9px] sm:text-[10px] md:text-xs tracking-[0.15em] sm:tracking-[0.2em] uppercase font-['Montserrat'] font-semibold text-warm-gray truncate w-full">
              {s.label}
            </p>
          </div>
        ))}
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col xl:flex-row gap-4 md:gap-6 mb-6 md:mb-8 w-full">
        <div className="relative w-full xl:w-96 shrink-0">
          <Search
            size={16}
            className="absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2 text-warm-gray sm:w-[18px] sm:h-[18px]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email…"
            className="bg-surface-2 border border-brand/20 focus:border-brand/50 text-ivory text-xs sm:text-sm font-['Montserrat'] pl-10 sm:pl-12 pr-4 py-3 sm:py-3.5 outline-none placeholder-warm-gray/50 transition-colors w-full rounded-sm"
          />
        </div>
        <div className="flex flex-wrap gap-2 w-full">
          {["all", "vip", "active", "inactive"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`text-[10px] sm:text-xs tracking-[0.15em] uppercase font-['Montserrat'] font-bold md:font-semibold px-4 py-2.5 sm:px-5 sm:py-3 border transition-colors rounded-sm flex-1 sm:flex-none text-center ${filter === f
                  ? "border-brand text-brand bg-brand/10"
                  : "border-brand/15 text-warm-gray hover:text-ivory hover:border-brand/40"
                }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-4 md:gap-8 relative w-full">

        {/* ====== MOBILE VIEW (Cards View) ====== */}
        <div className="md:hidden w-full space-y-3 sm:space-y-4">
          {loading && <p className="text-warm-gray font-['Montserrat'] text-center py-8 text-xs">Loading...</p>}
          {!loading && filtered.map((c) => (
            <div
              key={c.id}
              onClick={() => handleSelectCustomer(selected?.id === c.id ? null : c)}
              className={`border border-brand/15 p-3.5 sm:p-4 rounded-sm relative shadow-sm cursor-pointer transition-colors w-full ${selected?.id === c.id ? "bg-brand/5 border-brand/40" : "bg-surface-1 hover:border-brand/30"}`}
            >
              <div className="flex gap-3 sm:gap-4 w-full">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-brand/15 border border-brand/30 flex items-center justify-center shrink-0 mt-0.5 sm:mt-1">
                  <span className="text-base sm:text-lg font-['Cormorant_Garamond'] font-medium text-brand">
                    {c.name.split(" ").map((n) => n[0]).join("")}
                  </span>
                </div>
                <div className="flex-1 min-w-0 pr-1">
                  <div className="flex justify-between items-start gap-2">
                    <p className="text-sm sm:text-base font-['Montserrat'] text-ivory font-semibold mb-0.5 truncate flex-1">
                      {c.name}
                    </p>
                    {c.isVip && (
                      <span className="text-[8px] sm:text-[9px] tracking-[0.15em] uppercase bg-brand/20 text-brand font-bold px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-sm shrink-0">
                        VIP
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] sm:text-xs text-warm-gray font-['Montserrat'] mb-2.5 sm:mb-3 truncate w-full">{c.email}</p>

                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[10px] sm:text-xs font-['Montserrat'] text-ivory">
                    <span className="bg-surface-2 px-2 py-1 sm:px-2.5 sm:py-1 rounded-sm border border-brand/10">{c.orders} Orders</span>
                    <span className="bg-surface-2 px-2 py-1 sm:px-2.5 sm:py-1 rounded-sm border border-brand/10">Rs. {c.totalSpent.toFixed(0)}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
          {filtered.length === 0 && !loading && (
            <div className="p-8 text-center text-warm-gray text-xs sm:text-sm font-['Montserrat'] border border-brand/15 bg-surface-1 rounded-sm w-full">
              No customers found
            </div>
          )}
        </div>

        {/* ====== DESKTOP VIEW (Table View) ====== */}
        <div className="hidden md:block flex-1 border border-brand/20 overflow-hidden bg-surface-1 rounded-sm shadow-md w-full">
          <div className="overflow-x-auto w-full custom-scrollbar">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr className="border-b border-brand/20 bg-surface-base">
                  {[
                    "Customer", "Country", "Orders", "Total Spent", "Last Order", "Status", ""
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-6 py-5 text-left text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-warm-gray"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-brand/10">
                {loading && (
                  <tr>
                    <td colSpan={7} className="px-6 py-16 text-center text-warm-gray text-sm font-['Montserrat'] italic">
                      Loading...
                    </td>
                  </tr>
                )}
                {!loading && filtered.map((c) => (
                  <tr
                    key={c.id}
                    className={`hover:bg-brand/5 transition-colors cursor-pointer ${selected?.id === c.id ? "bg-brand/10" : ""
                      }`}
                    onClick={() => handleSelectCustomer(selected?.id === c.id ? null : c)}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-full bg-brand/15 border border-brand/20 flex items-center justify-center shrink-0">
                          <span className="text-xs lg:text-sm font-['Montserrat'] font-bold text-brand">
                            {c.name.split(" ").map((n) => n[0]).join("")}
                          </span>
                        </div>
                        <div className="min-w-0 pr-2">
                          <p className="text-sm font-['Montserrat'] text-ivory font-medium flex flex-wrap items-center gap-2 truncate">
                            {c.name}
                            {c.isVip && (
                              <span className="text-[9px] lg:text-[10px] tracking-[0.15em] uppercase bg-brand/20 text-brand px-1.5 py-0.5 rounded-sm font-bold shrink-0">
                                VIP
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-warm-gray font-['Montserrat'] mt-1 truncate">
                            {c.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs lg:text-sm font-['Montserrat'] text-warm-gray truncate max-w-[100px]">
                      {c.country}
                    </td>
                    <td className="px-6 py-4 text-xs lg:text-sm font-['Montserrat'] text-ivory">
                      {c.orders}
                    </td>
                    <td className="px-6 py-4 text-xs lg:text-sm font-['Montserrat'] text-ivory whitespace-nowrap">
                      Rs. {c.totalSpent.toLocaleString("en-GB", { minimumFractionDigits: 0 })}
                    </td>
                    <td className="px-6 py-4 text-[10px] lg:text-xs font-['Montserrat'] text-warm-gray whitespace-nowrap">
                      {c.lastOrder === "Never" ? "Never" : new Date(c.lastOrder).toLocaleDateString("en-GB", {
                        day: "numeric", month: "short", year: "numeric",
                      })}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`text-[9px] lg:text-[10px] tracking-[0.15em] uppercase font-['Montserrat'] font-bold px-2 py-1 lg:px-3 lg:py-1.5 rounded-sm whitespace-nowrap ${c.status === "active"
                          ? "text-green-400 bg-green-400/10 border border-green-400/20"
                          : "text-warm-gray bg-warm-gray/10 border border-warm-gray/20"
                          }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleSelectCustomer(c); }}
                        className="text-warm-gray hover:text-brand transition-colors p-2 lg:p-2.5 bg-surface-2 hover:bg-brand/10 rounded-sm border border-brand/20"
                      >
                        <ArrowUpRight size={16} className="lg:w-[18px] lg:h-[18px]" strokeWidth={1.5} />
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && !loading && (
                  <tr>
                    <td colSpan={7} className="px-6 py-16 text-center text-warm-gray text-sm font-['Montserrat']">
                      No customers found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ====== DETAIL PANEL (Mobile: Bottom Sheet/Overlay, Desktop: Side Panel) ====== */}
        <AnimatePresence>
          {selected && (
            <>
              {/* Responsive Backdrop */}
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-surface-base/80 backdrop-blur-sm z-40" onClick={() => handleSelectCustomer(null)} />

              <motion.div
                initial={{ opacity: 0, y: 50, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 50, scale: 0.95 }}
                transition={{ duration: 0.25 }}
                className="fixed bottom-0 left-0 right-0 md:bottom-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 max-h-[90vh] overflow-y-auto custom-scrollbar z-50 md:w-[480px] border-t md:border border-brand/25 bg-surface-2 rounded-t-2xl md:rounded-sm shadow-2xl w-full"
              >
                <div className="flex items-center justify-between px-5 py-4 sm:px-6 sm:py-5 md:px-6 md:py-6 border-b border-brand/15 sticky top-0 bg-surface-2 z-10 shrink-0">
                  <p className="text-[10px] sm:text-xs md:text-sm tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-warm-gray">
                    Profile Details
                  </p>
                  <button
                    onClick={() => handleSelectCustomer(null)}
                    className="text-warm-gray hover:text-ivory transition-all p-1.5 sm:p-2 bg-surface-4 rounded-sm hover:rotate-90 duration-300 border border-brand/10"
                  >
                    <X size={16} className="sm:w-[20px] sm:h-[20px]" strokeWidth={1.5} />
                  </button>
                </div>

                <div className="p-5 sm:p-6 md:p-8 w-full overflow-x-hidden">
                  {/* Avatar */}
                  <div className="flex flex-col items-center mb-6 sm:mb-8 text-center w-full">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full bg-brand/15 border border-brand/30 flex items-center justify-center mb-3 sm:mb-4 shadow-sm shrink-0">
                      <span className="font-['Cormorant_Garamond'] text-2xl sm:text-3xl md:text-4xl text-brand">
                        {selected.name.split(" ").map((n) => n[0]).join("")}
                      </span>
                    </div>
                    <p className="font-['Cormorant_Garamond'] text-2xl sm:text-3xl md:text-3xl font-medium text-ivory truncate w-full px-4">
                      {selected.name}
                    </p>
                    {selected.isVip && (
                      <span className="text-[8px] sm:text-[9px] md:text-[10px] tracking-[0.2em] uppercase bg-brand/20 text-brand font-bold px-2 py-1 sm:px-3 sm:py-1.5 mt-2 sm:mt-3 rounded-sm">
                        VIP Member
                      </span>
                    )}
                  </div>

                  {/* Details */}
                  <div className="space-y-3 sm:space-y-4 mb-6 sm:mb-8 bg-surface-base md:bg-transparent p-4 md:p-0 rounded-sm border border-brand/10 md:border-none w-full">
                    {[
                      { icon: Mail, label: selected.email },
                      { icon: Calendar, label: `Joined ${new Date(selected.joined).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}` },
                      { icon: ShoppingBag, label: `${selected.orders} orders placed` },
                      { icon: User, label: selected.country },
                    ].map((item, i) => (
                      <div key={i} className="flex items-center gap-3 sm:gap-4 w-full">
                        <item.icon size={14} className="sm:w-[16px] sm:h-[16px] text-brand shrink-0" strokeWidth={1.5} />
                        <p className="text-xs sm:text-sm font-['Montserrat'] font-medium text-warm-gray truncate flex-1">
                          {item.label}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Stats */}
                  <div className="border border-brand/20 bg-surface-4 md:bg-surface-2 p-4 sm:p-5 md:p-6 mb-6 sm:mb-8 rounded-sm w-full">
                    <p className="text-[9px] sm:text-[10px] md:text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-semibold text-warm-gray mb-1.5 sm:mb-2">
                      Lifetime Value
                    </p>
                    <p className="font-['Cormorant_Garamond'] text-3xl sm:text-4xl font-medium text-brand truncate w-full">
                      Rs. {selected.totalSpent.toLocaleString("en-GB", { minimumFractionDigits: 0 })}
                    </p>
                    <p className="text-[10px] sm:text-xs md:text-sm font-['Montserrat'] font-medium text-warm-gray mt-1.5 sm:mt-2 truncate w-full">
                      Avg: Rs. {(selected.totalSpent / Math.max(1, selected.orders)).toFixed(0)} / order
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="space-y-2.5 sm:space-y-3 pb-2 w-full">
                    <div className="flex gap-2 w-full">
                        <a
                        href={`mailto:${selected.email}`}
                        className="flex-1 flex items-center justify-center gap-2 py-3 sm:py-4 bg-brand text-surface-base text-[10px] sm:text-xs tracking-[0.15em] sm:tracking-[0.2em] uppercase font-['Montserrat'] font-bold hover:bg-brand-hover transition-colors rounded-sm shadow-md"
                        >
                        <Mail size={14} className="sm:w-[16px] sm:h-[16px]" strokeWidth={2} />
                        Email
                        </a>
                        {selected.phone && (
                          <a
                          href={`https://wa.me/${selected.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hello ${selected.name},\n\n`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 flex items-center justify-center gap-2 py-3 sm:py-4 bg-[#25D366] text-white text-[10px] sm:text-xs tracking-[0.15em] sm:tracking-[0.2em] uppercase font-['Montserrat'] font-bold hover:bg-[#20bd5a] transition-colors rounded-sm shadow-md"
                          >
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3 sm:w-4 sm:h-4">
                              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.305-.885-.653-1.482-1.459-1.656-1.756-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.422-.272.347-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/>
                          </svg>
                          WhatsApp
                          </a>
                        )}
                    </div>
                  </div>

                  {/* VIP & Privileges Management Section */}
                  <div className="mt-6 border-t border-brand/15 pt-6 w-full">
                    <p className="text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-ivory mb-4">
                      VIP Status & Privileges
                    </p>
                    
                    <label className="flex items-center justify-between cursor-pointer bg-surface-1 p-4 rounded-sm border border-brand/15 hover:border-brand/30 transition-all mb-4">
                      <div className="flex flex-col">
                        <span className="text-sm font-['Montserrat'] font-semibold text-ivory">VIP Membership</span>
                        <span className="text-[10px] font-['Montserrat'] text-warm-gray mt-0.5">Enable premium access for this client</span>
                      </div>
                      <div className="relative shrink-0">
                        <input
                          type="checkbox"
                          checked={isVipState}
                          onChange={(e) => setIsVipState(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-surface-4 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-warm-gray peer-checked:after:bg-surface-base after:border-none after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand" />
                      </div>
                    </label>

                    {isVipState && (
                      <div className="space-y-2 mb-4 animate-fade-in">
                        <p className="text-[10px] tracking-[0.15em] uppercase font-['Montserrat'] font-bold text-warm-gray mb-2">
                          Granted Privileges
                        </p>
                        {premiumPrivileges.length > 0 ? (
                          <div className="grid grid-cols-1 gap-2">
                            {premiumPrivileges.map((privilege) => {
                              const isChecked = customerPrivileges.includes(privilege);
                              return (
                                <label
                                  key={privilege}
                                  className={`flex items-center gap-3 cursor-pointer p-3 rounded-sm border transition-all ${
                                    isChecked
                                      ? "border-brand/40 bg-brand/5 text-ivory"
                                      : "border-brand/10 bg-surface-base text-warm-gray hover:text-ivory"
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setCustomerPrivileges([...customerPrivileges, privilege]);
                                      } else {
                                        setCustomerPrivileges(customerPrivileges.filter((p) => p !== privilege));
                                      }
                                    }}
                                    className="rounded border-brand/30 text-brand focus:ring-0 focus:ring-offset-0 bg-surface-2 w-4 h-4"
                                  />
                                  <span className="text-xs font-['Montserrat'] font-medium">{privilege}</span>
                                </label>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-xs font-['Montserrat'] text-warm-gray italic bg-surface-base p-3 rounded-sm border border-brand/10">
                            No premium privileges configured. Click "Manage Premium Privileges" at the top to add them.
                          </p>
                        )}
                      </div>
                    )}

                    <button
                      onClick={handleSaveCustomerVip}
                      disabled={savingCustomerVip}
                      className="w-full flex items-center justify-center gap-2 py-3 sm:py-3.5 bg-brand/10 hover:bg-brand hover:text-surface-base border border-brand/30 text-brand text-[10px] sm:text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-bold transition-all rounded-sm shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {savingCustomerVip ? "Saving..." : "Save VIP Settings"}
                    </button>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* ====== GLOBAL PRIVILEGES DIALOG ====== */}
        <AnimatePresence>
          {privilegesModalOpen && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-surface-base/80 backdrop-blur-sm z-[60]"
                onClick={() => {
                  setPrivilegesModalOpen(false);
                  setEditingPrivIndex(-1);
                }}
              />

              {/* Modal Container */}
              <motion.div
                initial={{ opacity: 0, y: 50, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 50, scale: 0.95 }}
                transition={{ duration: 0.25 }}
                className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 max-h-[90vh] overflow-y-auto custom-scrollbar z-[70] w-[95%] sm:w-[480px] border border-brand/25 bg-surface-2 rounded-sm shadow-2xl"
              >
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-5 border-b border-brand/15 sticky top-0 bg-surface-2 z-10">
                  <p className="text-xs sm:text-sm tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-warm-gray">
                    Premium Privileges
                  </p>
                  <button
                    onClick={() => {
                      setPrivilegesModalOpen(false);
                      setEditingPrivIndex(-1);
                    }}
                    className="text-warm-gray hover:text-ivory transition-all p-1.5 bg-surface-4 rounded-sm hover:rotate-90 duration-300 border border-brand/10"
                  >
                    <X size={16} strokeWidth={1.5} />
                  </button>
                </div>

                {/* Body */}
                <div className="p-6 space-y-6">
                  {/* Add Privilege Input */}
                  <div className="space-y-2">
                    <label className="text-[10px] tracking-[0.15em] uppercase font-['Montserrat'] font-bold text-warm-gray">
                      Add New Privilege
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newPrivilegeInput}
                        onChange={(e) => setNewPrivilegeInput(e.target.value)}
                        placeholder="e.g. Free Gift, 20% Discount..."
                        className="flex-1 bg-surface-base border border-brand/20 focus:border-brand/50 text-ivory text-xs font-['Montserrat'] px-4 py-3 outline-none placeholder-warm-gray/40 transition-colors rounded-sm"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleAddGlobalPrivilege();
                        }}
                      />
                      <button
                        onClick={handleAddGlobalPrivilege}
                        className="bg-brand hover:bg-brand-hover text-surface-base p-3 transition-colors rounded-sm shadow-sm flex items-center justify-center shrink-0"
                      >
                        <Plus size={16} strokeWidth={2.5} />
                      </button>
                    </div>
                  </div>

                  {/* List of current privileges */}
                  <div className="space-y-3">
                    <p className="text-[10px] tracking-[0.15em] uppercase font-['Montserrat'] font-bold text-warm-gray">
                      Configured Privileges
                    </p>
                    <div className="divide-y divide-brand/10 border border-brand/15 bg-surface-base rounded-sm">
                      {premiumPrivileges.length > 0 ? (
                        premiumPrivileges.map((privilege, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between p-3.5 gap-4"
                          >
                            {editingPrivIndex === index ? (
                              <div className="flex items-center gap-2 w-full">
                                <input
                                  type="text"
                                  value={editingPrivValue}
                                  onChange={(e) => setEditingPrivValue(e.target.value)}
                                  className="flex-1 bg-surface-2 border border-brand/35 text-ivory text-xs font-['Montserrat'] px-3 py-1.5 outline-none rounded-sm"
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") handleSaveEditGlobalPrivilege(index);
                                  }}
                                  autoFocus
                                />
                                <button
                                  onClick={() => handleSaveEditGlobalPrivilege(index)}
                                  className="text-brand hover:text-brand-hover font-['Montserrat'] text-[10px] uppercase font-bold tracking-wider px-2 py-1"
                                >
                                  Save
                                </button>
                                <button
                                  onClick={() => setEditingPrivIndex(-1)}
                                  className="text-warm-gray hover:text-ivory font-['Montserrat'] text-[10px] uppercase font-bold tracking-wider px-2 py-1"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <>
                                <span className="text-xs font-['Montserrat'] text-ivory font-medium break-all">
                                  {privilege}
                                </span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    onClick={() => handleStartEditGlobalPrivilege(index)}
                                    className="p-1.5 text-warm-gray hover:text-brand bg-surface-2 hover:bg-brand/10 border border-brand/10 hover:border-brand/30 transition-all rounded-sm"
                                    title="Edit"
                                  >
                                    <Edit2 size={13} strokeWidth={1.8} />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteGlobalPrivilege(index)}
                                    className="p-1.5 text-warm-gray hover:text-red-400 bg-surface-2 hover:bg-red-400/10 border border-brand/10 hover:border-red-400/30 transition-all rounded-sm"
                                    title="Delete"
                                  >
                                    <Trash2 size={13} strokeWidth={1.8} />
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        ))
                      ) : (
                        <div className="p-8 text-center text-warm-gray text-xs font-['Montserrat'] italic">
                          No premium privileges configured yet
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #111;
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #d4a59a60;
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #d4a59a;
        }
      `}</style>
      </div>
    </div>
  );
}
import { motion } from "motion/react";
import { Link } from "react-router";
import { ArrowRight } from "lucide-react";

export function PremiumSection({ title, subtitle, linkTo, linkText = "Explore Collection", children }) {
  return (
    <section className="relative py-16 sm:py-24 px-4 sm:px-6 w-full overflow-hidden my-8 sm:my-16">
      {/* Ultra Premium Dark Box with Gold Border - Full Width Background */}
      <div className="absolute inset-0 bg-black/60 border-y border-brand/20 shadow-[inset_0_0_100px_rgba(0,0,0,0.9)] pointer-events-none" />
      
      {/* Glowing Divider Lines */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-[800px] h-[1px] bg-gradient-to-r from-transparent via-brand to-transparent opacity-60" />
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[800px] h-[1px] bg-gradient-to-r from-transparent via-brand to-transparent opacity-60" />
      
      {/* Glowing Orb */}
      <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-brand/40 blur-[150px] rounded-full pointer-events-none translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-brand/40 blur-[150px] rounded-full pointer-events-none -translate-x-1/2 translate-y-1/2" />

      <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-50px" }} transition={{ duration: 1, ease: "easeOut" }} className="relative z-10 max-w-[1800px] lg:px-8 xl:px-12 mx-auto w-full">
        <div className="flex flex-col items-center text-center mb-10 sm:mb-14">
          {subtitle && (
            <p className="text-brand text-[9px] sm:text-[10px] tracking-[0.4em] uppercase font-['Montserrat'] font-bold mb-4 flex items-center justify-center gap-3">
              <span className="w-8 h-[1px] bg-brand/50"></span>
              {subtitle}
              <span className="w-8 h-[1px] bg-brand/50"></span>
            </p>
          )}
          <h2 className="font-['Cormorant_Garamond'] text-5xl sm:text-6xl md:text-7xl font-medium text-brand drop-shadow-lg mb-6 capitalize">{title}</h2>
          {linkTo && (
            <Link to={linkTo} className="group inline-flex items-center gap-3 border border-brand/30 px-8 py-3 text-[9px] sm:text-[10px] tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-ivory hover:bg-brand hover:text-black transition-all duration-500 rounded-sm">
              {linkText} <ArrowRight size={14} strokeWidth={2} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          )}
        </div>
        {children}
      </motion.div>
    </section>
  );
}

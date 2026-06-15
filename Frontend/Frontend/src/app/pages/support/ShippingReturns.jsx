import React from 'react';
import { motion } from 'framer-motion';
import { Truck, RefreshCw, Globe, ShieldCheck } from 'lucide-react';
import { useSiteSettingsStore } from '../../store/siteSettingsStore';

export default function ShippingReturns() {
  const { supportShipping } = useSiteSettingsStore();
  const dbSections = typeof supportShipping === 'string' ? JSON.parse(supportShipping || "[]") : (supportShipping || []);

  const ICONS = [
    <Truck className="text-brand w-6 h-6" />,
 <RefreshCw className="text-brand w-6 h-6" />,
 <Globe className="text-brand w-6 h-6" />,
 <ShieldCheck className="text-brand w-6 h-6" />,
 ];

 const sections = dbSections.map((section, idx) => ({
 title: section.title,
 icon: ICONS[idx % ICONS.length],
 content: section.content
 }));

 return (
 <div className=" min-h-screen pt-28 pb-20 px-4">
      <div className="max-w-5xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <h1 className="font-['Cormorant_Garamond'] text-4xl md:text-5xl text-ivory mb-4">Shipping & Returns</h1>
          <p className="text-warm-gray font-['Montserrat'] text-sm tracking-widest uppercase">Everything you need to know about your order</p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {sections.map((section, idx) => (
            <motion.div 
              key={section.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="bg-surface-2 p-8 border border-brand/10 rounded-sm hover:border-brand/30 transition-colors"
            >
              <div className="mb-6">{section.icon}</div>
              <h3 className="font-['Cormorant_Garamond'] text-2xl text-ivory mb-6 border-b border-brand/10 pb-2 inline-block">
                {section.title}
              </h3>
              <ul className="space-y-4 text-warm-gray font-['Montserrat'] text-sm leading-relaxed">
                {section.content.map((item, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="text-brand">✦</span>
                    {item}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>

        <div className="mt-16 bg-surface-4 p-8 md:p-12 border border-brand/20 rounded-sm text-center">
          <h3 className="font-['Cormorant_Garamond'] text-3xl text-ivory mb-4">Need further assistance?</h3>
          <p className="text-warm-gray font-['Montserrat'] text-sm mb-8 max-w-lg mx-auto">
            Our customer care team is here to help with any questions regarding shipping or returns.
          </p>
          <a 
            href="/contact-us" 
            className="inline-block bg-brand text-surface-base px-10 py-4 text-xs tracking-[0.2em] uppercase font-['Montserrat'] font-bold hover:bg-brand-hover transition-colors rounded-sm"
          >
            Contact Support
          </a>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Minus, Search } from 'lucide-react';
import { useSiteSettingsStore } from '../../store/siteSettingsStore';

export default function FAQ() {
  const { supportFaq } = useSiteSettingsStore();
  const faqs = typeof supportFaq === 'string' ? JSON.parse(supportFaq || "[]") : (supportFaq || []);
  
  const [activeCategory, setActiveCategory] = useState(faqs[0]?.category || '');
  const [expandedIndex, setExpandedIndex] = useState(null);

  return (
    <div className="min-h-screen pt-28 pb-20 px-4">
      <div className="max-w-4xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <h1 className="font-['Cormorant_Garamond'] text-4xl md:text-5xl text-ivory mb-4">Frequently Asked Questions</h1>
          <p className="text-warm-gray font-['Montserrat'] text-sm tracking-widest uppercase">Find quick answers to common queries</p>
        </motion.div>

        <div className="flex flex-wrap justify-center gap-4 mb-12">
          {faqs.map((cat) => (
            <button
              key={cat.category}
              onClick={() => { setActiveCategory(cat.category); setExpandedIndex(null); }}
              className={`px-6 py-3 text-[10px] tracking-[0.2em] uppercase font-['Montserrat'] font-bold rounded-sm border transition-all ${activeCategory === cat.category ? 'bg-brand text-surface-base border-brand' : 'text-warm-gray border-brand/20 hover:border-brand/50'}`}
            >
              {cat.category}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeCategory}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.3 }}
            >
              {faqs.find(c => c.category === activeCategory).questions.map((item, idx) => (
                <div key={idx} className="mb-4 border border-brand/10 rounded-sm overflow-hidden bg-surface-2">
                  <button
                    onClick={() => setExpandedIndex(expandedIndex === idx ? null : idx)}
                    className="w-full flex items-center justify-between p-6 text-left hover:bg-surface-4 transition-colors"
                  >
                    <span className="font-['Cormorant_Garamond'] text-xl text-ivory font-medium">{item.q}</span>
                    {expandedIndex === idx ? (
                      <Minus className="text-brand w-5 h-5 shrink-0" />
                    ) : (
                      <Plus className="text-brand w-5 h-5 shrink-0" />
                    )}
                  </button>
                  <AnimatePresence>
                    {expandedIndex === idx && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                      >
                        <div className="px-6 pb-6 pt-2 text-warm-gray font-['Montserrat'] text-sm leading-relaxed border-t border-brand/5">
                          {item.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-16 text-center">
          <p className="text-warm-gray font-['Montserrat'] text-sm mb-6">Can't find what you're looking for?</p>
          <a 
            href="/contact-us" 
            className="text-[10px] tracking-[0.2em] uppercase font-['Montserrat'] font-bold text-brand border-b border-brand/40 hover:border-brand transition-all pb-1"
          >
            Ask a personal question
          </a>
        </div>
      </div>
    </div>
  );
}

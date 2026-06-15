import React from 'react';
import { motion } from 'framer-motion';
import { Droplets, Wind, Sun, AlertTriangle } from 'lucide-react';
import { useSiteSettingsStore } from '../../store/siteSettingsStore';

export default function CareInstructions() {
  const { supportCare } = useSiteSettingsStore();
  const dbSteps = typeof supportCare === 'string' ? JSON.parse(supportCare || "[]") : (supportCare || []);

  const ICONS = [
    <Droplets className="w-10 h-10 text-brand" />,
 <Wind className="w-10 h-10 text-brand" />,
 <Sun className="w-10 h-10 text-brand" />,
 <AlertTriangle className="w-10 h-10 text-brand" />
 ];

 const steps = dbSteps.map((step, idx) => ({
 title: step.title,
 icon: ICONS[idx % ICONS.length],
 description: step.description
 }));

 return (
 <div className=" min-h-screen pt-28 pb-20 px-4">
      <div className="max-w-6xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <h1 className="font-['Cormorant_Garamond'] text-4xl md:text-5xl text-ivory mb-4">Care Instructions</h1>
          <p className="text-warm-gray font-['Montserrat'] text-sm tracking-widest uppercase">Preserve the elegance of your pieces</p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
          {steps.map((step, idx) => (
            <motion.div 
              key={step.title}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.1 }}
              className="bg-surface-2 p-10 border border-brand/10 rounded-sm text-center flex flex-col items-center group hover:bg-surface-4 transition-all"
            >
              <div className="mb-8 transform group-hover:scale-110 transition-transform duration-500">
                {step.icon}
              </div>
              <h3 className="font-['Cormorant_Garamond'] text-2xl text-ivory mb-6">
                {step.title}
              </h3>
              <p className="text-warm-gray font-['Montserrat'] text-sm leading-relaxed">
                {step.description}
              </p>
            </motion.div>
          ))}
        </div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-20 bg-surface-2 border border-brand/10 rounded-sm overflow-hidden flex flex-col md:flex-row"
        >
          <div className="flex-1 p-10 md:p-16">
            <h2 className="font-['Cormorant_Garamond'] text-3xl text-ivory mb-6">Expert Tip</h2>
            <p className="text-warm-gray font-['Montserrat'] text-base leading-relaxed italic border-l-2 border-brand pl-6">
              "To keep your delicate lace looking new for years, add a tablespoon of white vinegar to the final rinse water. It helps remove soap residue and restores the fabric's natural luster."
            </p>
          </div>
          <div className="w-full md:w-1/3 bg-brand/5 flex items-center justify-center p-10">
            <div className="w-full aspect-square border border-brand/30 rounded-full flex flex-col items-center justify-center text-center p-6">
              <span className="text-[10px] tracking-[0.3em] uppercase text-brand font-bold mb-2">Since</span>
              <span className="font-['Cormorant_Garamond'] text-4xl text-ivory">2024</span>
              <span className="text-[9px] tracking-[0.2em] uppercase text-warm-gray mt-2">Quality First</span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

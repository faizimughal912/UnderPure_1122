import React from 'react';
import { motion } from 'framer-motion';
import { useSiteSettingsStore } from '../../store/siteSettingsStore';

export default function SizeGuide() {
  const { supportSizeGuide } = useSiteSettingsStore();
  let guideData = { sizes: [], howToMeasure: "", fitTips: "" };
  try {
    guideData = typeof supportSizeGuide === 'string' ? JSON.parse(supportSizeGuide || "{}") : (supportSizeGuide || {});
  } catch (e) {
    guideData = { sizes: [], howToMeasure: "", fitTips: "" };
  }
  
  const sizes = guideData.sizes || [];

  const renderHowToMeasure = (howToMeasure) => {
    if (!howToMeasure) return null;

    // Check if it contains legacy HTML tags
    if (howToMeasure.includes("<li") || howToMeasure.includes("<span")) {
      return (
        <ul 
          className="space-y-4 text-warm-gray font-['Montserrat'] text-sm leading-relaxed"
 dangerouslySetInnerHTML={{ __html: howToMeasure }}
 />
 );
 }

 // Otherwise, parse plain text line-by-line
 const lines = howToMeasure.split("\n").map(l => l.trim()).filter(Boolean);
 return (
 <ul className="space-y-4 text-warm-gray font-['Montserrat'] text-sm leading-relaxed">
 {lines.map((line, idx) => {
 const colonIdx = line.indexOf(":");
 if (colonIdx > -1) {
 const label = line.substring(0, colonIdx + 1); // e.g. "Bust:"
 const desc = line.substring(colonIdx + 1);
 return (
 <li key={idx}>
 <span className="text-brand font-bold mr-2">{label}</span>
 {desc}
 </li>
 );
 }
 return <li key={idx}>{line}</li>;
 })}
 </ul>
 );
 };

 return (
 <div className=" min-h-screen pt-28 pb-20 px-4">
      <div className="max-w-4xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <h1 className="font-['Cormorant_Garamond'] text-4xl md:text-5xl text-ivory mb-4">Size Guide</h1>
          <p className="text-warm-gray font-['Montserrat'] text-sm tracking-widest uppercase">Find your perfect fit</p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-surface-2 border border-brand/10 rounded-sm overflow-hidden shadow-2xl"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-brand/20 bg-surface-4">
                  <th className="px-6 py-4 text-brand font-['Montserrat'] text-xs tracking-widest uppercase">Size</th>
                  <th className="px-6 py-4 text-brand font-['Montserrat'] text-xs tracking-widest uppercase">Bust (in)</th>
                  <th className="px-6 py-4 text-brand font-['Montserrat'] text-xs tracking-widest uppercase">Waist (in)</th>
                  <th className="px-6 py-4 text-brand font-['Montserrat'] text-xs tracking-widest uppercase">Hips (in)</th>
                </tr>
              </thead>
              <tbody className="text-warm-gray font-['Montserrat'] text-sm">
                {sizes.map((row, i) => (
                  <tr key={row.size} className="border-b border-brand/5 hover:bg-brand/5 transition-colors">
                    <td className="px-6 py-4 font-bold text-ivory">{row.size}</td>
                    <td className="px-6 py-4">{row.bust}</td>
                    <td className="px-6 py-4">{row.waist}</td>
                    <td className="px-6 py-4">{row.hips}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-surface-2 p-8 border border-brand/10 rounded-sm">
            <h3 className="font-['Cormorant_Garamond'] text-2xl text-ivory mb-4">How to Measure</h3>
            {renderHowToMeasure(guideData.howToMeasure)}
          </div>
          <div className="bg-surface-2 p-8 border border-brand/10 rounded-sm">
            <h3 className="font-['Cormorant_Garamond'] text-2xl text-ivory mb-4">Fit Tips</h3>
            <p className="text-warm-gray font-['Montserrat'] text-sm leading-relaxed whitespace-pre-wrap">
              {guideData.fitTips}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

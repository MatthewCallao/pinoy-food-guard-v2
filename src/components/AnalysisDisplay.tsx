/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FoodAnalysis, HealthMode } from "../types";
import ScoreGauge from "./ScoreGauge";
import { motion } from "motion/react";
import { AlertTriangle, CheckCircle, List, Sparkles, ShoppingBag, HeartPulse, Ban, User, ShieldCheck, Shield, Leaf } from "lucide-react";
import { ReactNode } from "react";

interface AnalysisDisplayProps {
  analysis: FoodAnalysis;
  healthMode: HealthMode;
}

export default function AnalysisDisplay({ analysis, healthMode }: AnalysisDisplayProps) {
  return (
    <div className="w-full max-w-2xl mx-auto space-y-10 pb-32">
      {/* Hero Section */}
      <div className="bg-white rounded-[3rem] p-10 shadow-xl shadow-healthy/5 border border-white flex flex-col items-center relative overflow-hidden">
        {/* Decorative corner */}
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-healthy/5 organic-shape" />
        
        {/* Mode Badge */}
        <div className="absolute top-8 right-8 flex items-center gap-2 px-4 py-1.5 bg-neutral-50 rounded-full text-[9px] font-extrabold uppercase tracking-widest text-neutral-400 border border-neutral-100 shadow-sm">
          {healthMode === 'General' && <User size={12} className="text-healthy" />}
          {healthMode === 'Hypertension' && <HeartPulse size={12} className="text-brand-red" />}
          {healthMode === 'Diabetic' && <Ban size={12} className="text-brand-yellow" />}
          {healthMode} Guard Activated
        </div>

        <div className="w-full text-center mt-6">
          <h2 className="text-3xl font-display font-black text-neutral-800 mb-2 tracking-tight">
            {analysis.productName}
          </h2>
          <div className="h-1 w-12 bg-healthy/20 mx-auto rounded-full mb-8" />
        </div>

        <ScoreGauge score={analysis.healthScore} status={analysis.status} />
        
        <div className="mt-12 text-center max-w-md">
          <p className="text-lg text-neutral-600 leading-relaxed font-medium">
            <span className="text-healthy font-serif italic text-2xl mr-1 opacity-40">“</span>
            {analysis.summary}
            <span className="text-healthy font-serif italic text-2xl ml-1 opacity-40">”</span>
          </p>
        </div>
      </div>

      {/* Local Advice Card */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.98 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        className="bg-brand-blue/5 border border-brand-blue/10 p-8 rounded-[2.5rem] relative"
      >
        <div className="flex flex-col sm:flex-row items-start gap-6">
          <div className="w-14 h-14 bg-brand-blue text-white rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-brand-blue/20">
            <Sparkles size={28} />
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <h3 className="font-display font-extrabold text-brand-blue uppercase tracking-[0.2em] text-[10px]">
                Pinoy Nutri-Gabay
              </h3>
            </div>
            <p className="text-lg text-neutral-800 leading-relaxed font-serif italic opacity-90">
              {analysis.pinoyAdvice}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Healthier Alternative Section */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        className="bg-healthy/5 border border-healthy/10 p-8 rounded-[2.5rem] overflow-hidden relative group"
      >
        <div className="absolute -bottom-6 -right-6 p-4 opacity-5 group-hover:scale-110 transition-transform duration-700">
          <ShoppingBag size={140} />
        </div>
        <div className="flex flex-col sm:flex-row items-start gap-6 relative z-10">
          <div className="w-14 h-14 bg-healthy text-white rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-healthy/20">
            <CheckCircle size={28} />
          </div>
          <div>
            <h3 className="font-display font-extrabold text-healthy uppercase tracking-[0.2em] text-[10px] mb-2">
              Masustansyang Alternatibo
            </h3>
            <p className="text-2xl font-display font-black text-neutral-800 tracking-tight">
              {analysis.healthierAlternative}
            </p>
            <div className="text-sm text-neutral-500 mt-3 font-medium flex items-center gap-2">
              <div className="w-1 h-1 bg-healthy rounded-full" />
              Better choice for your {healthMode.toLowerCase()} needs.
            </div>
          </div>
        </div>
      </motion.div>

      {/* Flagged Ingredients */}
      <div className="space-y-6">
        <div className="flex items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-neutral-100 rounded-lg">
              <AlertTriangle size={16} className="text-neutral-500" />
            </div>
            <h3 className="font-display font-extrabold uppercase tracking-[0.2em] text-neutral-400 text-[10px]">
              Critical Risk Flags
            </h3>
          </div>
          <span className="text-[10px] font-bold text-neutral-300">({analysis.flags.length})</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {analysis.flags.length > 0 ? (
            analysis.flags.map((flag, idx) => (
              <motion.div 
                key={idx}
                initial={{ opacity: 0, x: idx % 2 === 0 ? -10 : 10 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="bg-white p-6 rounded-[2rem] border border-neutral-100 flex items-start gap-4 shadow-sm"
              >
                <div className="w-10 h-10 bg-caution/10 text-caution rounded-xl flex items-center justify-center shrink-0">
                  <Ban size={18} />
                </div>
                <div className="space-y-1">
                  <span className="font-bold text-neutral-800 text-sm tracking-tight">{flag.ingredient}</span>
                  <p className="text-xs text-neutral-400 leading-relaxed font-medium">{flag.reason}</p>
                </div>
              </motion.div>
            ))
          ) : (
            <div className="col-span-2 bg-healthy/5 border border-dashed border-healthy/20 py-12 rounded-[2rem] flex flex-col items-center">
               <div className="relative flex items-center justify-center mb-4 opacity-30">
                 <Shield size={48} strokeWidth={1.5} className="text-healthy" />
                 <Leaf size={24} className="absolute text-healthy fill-healthy" style={{ top: '48%', left: '50%', transform: 'translate(-50%, -50%)' }} />
               </div>
               <p className="text-healthy/60 text-sm font-bold uppercase tracking-widest">Ligtas ang mga sangkap!</p>
            </div>
          )}
        </div>
      </div>

      {/* Ingredients List */}
      <div className="space-y-6">
        <div className="flex items-center gap-3 px-4">
          <div className="p-1.5 bg-neutral-100 rounded-lg">
            <List size={16} className="text-neutral-500" />
          </div>
          <h3 className="font-display font-extrabold uppercase tracking-[0.2em] text-neutral-400 text-[10px]">
            Talaan ng mga Sangkap
          </h3>
        </div>
        <div className="bg-white p-8 rounded-[2.5rem] border border-neutral-100 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-neutral-50 organic-shape -z-10 translate-x-16 -translate-y-16" />
          <div className="flex flex-wrap gap-2 relative z-10">
            {analysis.ingredientsFound.map((ing, idx) => (
              <span key={idx} className="text-[11px] font-bold bg-neutral-50 border border-neutral-100 px-4 py-2 rounded-full text-neutral-500 hover:bg-healthy/10 hover:text-healthy hover:border-healthy/20 transition-all cursor-default">
                {ing}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

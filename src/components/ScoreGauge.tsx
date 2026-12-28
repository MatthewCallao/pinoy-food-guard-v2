/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from "motion/react";

interface ScoreGaugeProps {
  score: number;
  status: 'Healthy' | 'Moderate' | 'Caution';
}

export default function ScoreGauge({ score, status }: ScoreGaugeProps) {
  const getColor = () => {
    if (status === 'Healthy') return 'var(--color-healthy)';
    if (status === 'Moderate') return 'var(--color-moderate)';
    return 'var(--color-caution)';
  };

  const circumference = 2 * Math.PI * 45;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg className="w-48 h-48 transform -rotate-90">
        {/* Background circle */}
        <circle
          cx="96"
          cy="96"
          r="45"
          fill="transparent"
          stroke="currentColor"
          strokeWidth="10"
          className="text-neutral-200"
        />
        {/* Progress circle */}
        <motion.circle
          cx="96"
          cy="96"
          r="45"
          fill="transparent"
          stroke={getColor()}
          strokeWidth="10"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center -mt-1">
        <motion.span 
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 }}
          className="text-6xl font-display font-black leading-none text-neutral-800"
        >
          {score}
        </motion.span>
        <span className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-neutral-400 -mt-0.5">
          Safety Score
        </span>
      </div>
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="mt-4 px-4 py-1 rounded-full text-white font-bold uppercase tracking-widest text-sm"
        style={{ backgroundColor: getColor() }}
      >
        {status}
      </motion.div>
    </div>
  );
}

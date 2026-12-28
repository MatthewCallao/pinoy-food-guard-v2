/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Camera, Upload, Loader2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface IngredientScannerProps {
  onScan: (base64: string, mimeType: string) => void;
  isLoading: boolean;
}

export default function IngredientScanner({ onScan, isLoading }: IngredientScannerProps) {
  const [preview, setPreview] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(',')[1];
      setPreview(reader.result as string);
      onScan(base64, file.type);
    };
    reader.readAsDataURL(file);
  }, [onScan]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] },
    multiple: false,
    disabled: isLoading
  } as any);

  const clearPreview = () => {
    setPreview(null);
  };

  return (
    <div className="w-full max-w-xl mx-auto">
      <AnimatePresence mode="wait">
        {!preview ? (
          <div 
            {...getRootProps()}
            className="cursor-pointer group"
          >
            <motion.div
              key="dropzone"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`
                relative border-2 border-dashed rounded-[3rem] p-16 transition-all 
                flex flex-col items-center justify-center gap-6 text-center overflow-hidden
                ${isDragActive ? 'border-healthy bg-healthy/5' : 'border-neutral-200 hover:border-healthy hover:bg-white'}
                ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}
                bg-white/40 backdrop-blur-sm shadow-sm group-hover:shadow-xl group-hover:-translate-y-1 duration-300
              `}
            >
              <div className="absolute -top-12 -left-12 w-32 h-32 bg-healthy/5 rounded-full blur-2xl" />
              <input {...getInputProps()} />
              <div className="w-20 h-20 bg-healthy text-white rounded-3xl flex items-center justify-center shadow-lg shadow-healthy/20 group-hover:scale-110 transition-transform">
                <Camera size={36} />
              </div>
              <div className="space-y-2">
                <p className="text-2xl font-display font-black text-neutral-800 tracking-tight">
                  Scan Your Label
                </p>
                <p className="text-neutral-500 text-sm font-medium leading-relaxed max-w-[200px] mx-auto">
                  Snap a photo or drop a file to see if it's <span className="text-healthy font-bold">Safe.</span>
                </p>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-neutral-100 rounded-full text-neutral-400 text-[10px] font-extrabold uppercase tracking-widest">
                <Upload size={12} />
                <span>Supports JPG, PNG</span>
              </div>
            </motion.div>
          </div>
        ) : (
          <motion.div
            key="preview"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative rounded-[3rem] overflow-hidden shadow-2xl border-4 border-white bg-white"
          >
            <img src={preview} alt="Label scan preview" className="w-full aspect-[4/3] object-cover" />
            
            {isLoading && (
              <div className="absolute inset-0 bg-forest/80 backdrop-blur-md flex flex-col items-center justify-center text-white gap-6">
                <div className="relative">
                  <div className="absolute -inset-4 bg-healthy/20 rounded-full animate-ping" />
                  <Loader2 size={56} className="animate-spin text-healthy relative z-10" />
                </div>
                <div className="text-center space-y-1">
                  <p className="font-display font-black text-2xl tracking-tight">Pinoy Guard Analyzing...</p>
                  <p className="text-sm font-medium text-healthy/80 tracking-widest uppercase">Expert Review in Progress</p>
                </div>
              </div>
            )}

            {!isLoading && (
              <button
                onClick={clearPreview}
                className="absolute top-4 right-4 w-10 h-10 bg-black/50 text-white rounded-full flex items-center justify-center hover:bg-black/70 transition-colors"
              >
                <X size={20} />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

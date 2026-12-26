import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { SafeImage } from './SafeImage';

interface LightboxModalProps {
  images: string[];
  activeIndex: number;
  isOpen: boolean;
  title: string;
  onClose: () => void;
  onChangeIndex: (idx: number) => void;
}

export const LightboxModal: React.FC<LightboxModalProps> = ({
  images,
  activeIndex,
  isOpen,
  title,
  onClose,
  onChangeIndex,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onChangeIndex((activeIndex + 1) % images.length);
      if (e.key === 'ArrowLeft') onChangeIndex((activeIndex - 1 + images.length) % images.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, activeIndex, images.length, onClose, onChangeIndex]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-black/95 flex flex-col justify-between p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={`Gallery for ${title}`}
          onClick={onClose}
        >
          <div
            className="flex items-center justify-between text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <p className="font-display text-lg">{title}</p>
              <p className="text-xs text-white/60 tabular-nums">
                {activeIndex + 1} / {images.length}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close lightbox"
              className="w-10 h-10 rounded-full border border-white/25 flex items-center justify-center hover:border-[#B99A68] hover:text-[#B99A68]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            className="relative flex-1 flex items-center justify-center my-4 min-h-0"
            onClick={(e) => e.stopPropagation()}
          >
            {images.length > 1 && (
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex - 1 + images.length) % images.length)}
                aria-label="Previous image"
                className="absolute left-2 sm:left-4 z-10 w-11 h-11 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center hover:border-[#B99A68]"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <motion.div
              key={activeIndex}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
              className="max-w-5xl max-h-full w-full h-full flex items-center justify-center"
            >
              <SafeImage
                src={images[activeIndex]}
                alt={`${title} view ${activeIndex + 1}`}
                className="max-w-full max-h-full object-contain"
                fallbackLabel={title}
              />
            </motion.div>

            {images.length > 1 && (
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex + 1) % images.length)}
                aria-label="Next image"
                className="absolute right-2 sm:right-4 z-10 w-11 h-11 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center hover:border-[#B99A68]"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>

          {images.length > 1 && (
            <div
              className="flex items-center justify-center gap-2 overflow-x-auto pb-1"
              onClick={(e) => e.stopPropagation()}
            >
              {images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => onChangeIndex(idx)}
                  className={`w-16 h-12 shrink-0 overflow-hidden border transition-all ${
                    idx === activeIndex ? 'border-[#B99A68] opacity-100' : 'border-white/15 opacity-50 hover:opacity-80'
                  }`}
                >
                  <SafeImage src={img} alt={`Thumb ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

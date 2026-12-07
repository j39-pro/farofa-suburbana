import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Crop, X } from 'lucide-react';
import { MobileAspectPreset, MobileAspectRatioKey } from '../../utils/imageCropUtils';
import { CropperUI } from './CropperUI';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

interface MobileImageCropperModalProps {
  isOpen: boolean;
  title: string;
  imageSrc: string;
  initialAspectRatio: MobileAspectRatioKey;
  allowedRatios?: MobileAspectRatioKey[];
  captionTitle?: string;
  captionSubtitle?: string;
  confirmLabel?: string;
  onConfirm: (dataUrl: string, preset: MobileAspectPreset) => void;
  onClose: () => void;
}

export const MobileImageCropperModal: React.FC<MobileImageCropperModalProps> = ({
  isOpen,
  title,
  imageSrc,
  initialAspectRatio,
  allowedRatios = ['1:1', '4:3', '9:16'],
  captionTitle,
  captionSubtitle,
  confirmLabel = 'Aplicar Recorte',
  onConfirm,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-cropper-modal-title"
      className="fixed inset-0 z-[110] bg-[#2D1C15]/75 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[94dvh] bg-[#FBF7F0] border border-[#2D1C15]/20 rounded-xl shadow-[0_24px_64px_rgba(45,28,21,0.38)] overflow-hidden flex flex-col my-auto"
      >
        <div className="bg-[#2D1C15] text-[#FAF6EA] px-4 py-3 border-b border-[#F0B41E]/35 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Crop className="w-5 h-5 text-[#F0B41E] shrink-0" />
            <h2
              id="mobile-cropper-modal-title"
              className="font-brand-impact text-base sm:text-lg tracking-wide uppercase truncate"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar recortador de imagem"
            className="min-h-[40px] min-w-[40px] bg-transparent text-[#FAF6EA]/80 hover:text-[#F0B41E] flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3.5 sm:p-5 overflow-y-auto flex-1">
          <CropperUI
            initialImageSrc={imageSrc}
            initialAspectRatio={initialAspectRatio}
            allowedRatios={allowedRatios}
            captionTitle={captionTitle}
            captionSubtitle={captionSubtitle}
            confirmLabel={confirmLabel}
            showDownloadButton={false}
            showMobilePreview={false}
            onConfirmCropped={(dataUrl, preset) => {
              onConfirm(dataUrl, preset);
              onClose();
            }}
          />
        </div>
      </div>
    </div>,
    document.body
  );
};

export default MobileImageCropperModal;

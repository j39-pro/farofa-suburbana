import React, { useEffect, useRef, useState } from 'react';
import { CupSoda, UtensilsCrossed } from 'lucide-react';
import {
  AdaptiveImageSlot,
  optimizeImageForViewport,
} from '../services/adaptiveImagePipeline';

interface SmartMenuImageProps {
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  fit?: 'cover' | 'contain';
  priority?: boolean;
  /** Semantic display slot used by the adaptive Canvas resizing pipeline */
  slot?: AdaptiveImageSlot;
  /** Semantic fallback icon kind: shows a cup for beverages and cutlery for dishes/portions */
  fallbackKind?: 'food' | 'beverage';
}

const BEVERAGE_ALT_HINT = /suco|refri|coca|guaran|guaravita|agua|água|bebida|lata|garrafa|2\s*l|350\s*ml|500\s*ml/i;

const VERSIONED_STATIC_ASSET_PATHS: Record<string, string> = {
  '/assets/cropped/feijao.webp': '/assets/cropped/feijao.webp?v=4',
  '/assets/cropped/bife_parmegiana.webp': '/assets/cropped/bife_parmegiana.webp?v=4',
  '/assets/cropped/bife_milanesa.webp': '/assets/cropped/bife_milanesa.webp?v=5',
  '/assets/cropped/bife_milanesa.webp?v=4': '/assets/cropped/bife_milanesa.webp?v=5',
  '/assets/cropped/contra_file.webp': '/assets/cropped/contra_file.webp?v=4',
  '/assets/cropped/card_almoco.webp': '/assets/cropped/card_almoco.webp?v=4',
  '/assets/cropped/frango_parmegiana.webp': '/assets/cropped/frango_parmegiana.webp?v=4',
  '/assets/cropped/frango_parmegiana.webp?v=2': '/assets/cropped/frango_parmegiana.webp?v=4',
  '/assets/cropped/frango_milanesa.webp': '/assets/cropped/frango_milanesa.webp?v=2',
  '/assets/cropped/franguinho_grelhado.webp': '/assets/cropped/franguinho_grelhado.webp?v=4',
  '/assets/cropped/franguinho_grelhado.webp?v=2': '/assets/cropped/franguinho_grelhado.webp?v=4',
  '/assets/cropped/peixe_dore.webp': '/assets/cropped/peixe_dore.webp?v=3',
  '/assets/cropped/peixe_dore.webp?v=2': '/assets/cropped/peixe_dore.webp?v=3',
  '/assets/cropped/prato_dia_carne_assada.webp': '/assets/cropped/prato_dia_carne_assada.webp?v=1',
};

function normalizeStaticAssetVersion(url: string): string {
  return VERSIONED_STATIC_ASSET_PATHS[url] || url;
}

/**
 * Quiet Luxury menu image component with:
 * - Native lazy loading (`loading="lazy"`) + async decoding (`decoding="async"`)
 * - Viewport IntersectionObserver gating so off-screen photos never consume main-thread
 *   or Canvas resize resources on low-end mobile devices until scrolled near viewport
 * - Adaptive WebP/JPEG compression before render with calm editorial placeholder
 */
export const SmartMenuImage: React.FC<SmartMenuImageProps> = ({
  src,
  alt,
  className = '',
  containerClassName = 'w-full h-full',
  fit = 'cover',
  priority = false,
  slot = 'card',
  fallbackKind,
}) => {
  const effectiveSrc = normalizeStaticAssetVersion(src);
  const isBeverageFallback =
    fallbackKind === 'beverage' ||
    (fallbackKind !== 'food' && (fit === 'contain' || BEVERAGE_ALT_HINT.test(alt)));
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [inView, setInView] = useState<boolean>(priority);
  const [resolvedSrc, setResolvedSrc] = useState<string>(effectiveSrc);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  // Defer adaptive Canvas resize until near viewport to avoid main-thread spikes on low-end phones
  useEffect(() => {
    if (priority || inView) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '220px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [priority, inView]);

  // Adaptive non-blocking WebP resize based on user's current screen width
  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    setResolvedSrc(effectiveSrc);

    if (!effectiveSrc || !inView) {
      return;
    }

    // For contain cutouts (e.g. transparent PNG beverage cans), preserve alpha transparency as-is
    if (fit === 'contain') {
      return;
    }

    void optimizeImageForViewport(effectiveSrc, slot).then((res) => {
      if (!cancelled && res.src) {
        setResolvedSrc(res.src);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [effectiveSrc, slot, fit, inView]);

  useEffect(() => {
    if (
      imgRef.current &&
      imgRef.current.complete &&
      imgRef.current.naturalWidth > 0
    ) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [resolvedSrc]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden ${
        fit === 'contain' ? 'bg-[#FFFFFF]' : 'bg-[#F5EDE3]'
      } ${containerClassName}`}
    >
      {/* Calm warm editorial placeholder (no pulse/bounce) visible while image decodes */}
      {(!loaded || failed) && (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex flex-col items-center justify-center bg-[#F5EDE3] text-[#6B4D3E]/45 select-none"
        >
          {isBeverageFallback ? (
            <CupSoda className="w-6 h-6 stroke-[1.6]" />
          ) : (
            <UtensilsCrossed className="w-6 h-6 stroke-[1.6]" />
          )}
        </div>
      )}

      {!failed && Boolean(resolvedSrc) && (
        <img
          ref={imgRef}
          src={resolvedSrc}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'low'}
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => {
            if (resolvedSrc !== effectiveSrc) {
              setResolvedSrc(effectiveSrc);
            } else {
              setFailed(true);
            }
          }}
          className={`w-full h-full ${
            fit === 'contain' ? 'object-contain' : 'object-cover'
          } transition-opacity duration-300 ${
            loaded ? 'opacity-100' : 'opacity-0'
          } ${className}`}
        />
      )}
    </div>
  );
};

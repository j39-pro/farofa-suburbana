import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Camera,
  Check,
  Image as ImageIcon,
  RefreshCw,
  RotateCcw,
  Smartphone,
  X,
} from 'lucide-react';
import {
  capture3x4PortraitFromVideo,
  prepareSafeCredentialPhotoFromFile,
} from '../../utils/credentialPhotoSafe';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

interface CredentialCameraModalProps {
  isOpen: boolean;
  holderName?: string;
  onCaptured: (dataUrl: string) => void;
  onClose: () => void;
}

/**
 * Lightweight In-App Camera Modal (getUserMedia at low resolution ~720x960).
 * Solves Android/iOS Out-Of-Memory crashes caused by loading multi-megabyte raw files
 * into memory, with automatic constraint fallback, retry button, native camera fallback
 * (capture="user" routed through subsampled low-RAM decoder), and gallery picker.
 */
export const CredentialCameraModal: React.FC<CredentialCameraModalProps> = ({
  isOpen,
  holderName,
  onCaptured,
  onClose,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [retryTick, setRetryTick] = useState(0);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [processingFile, setProcessingFile] = useState(false);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  // Lock body scroll & ESC close
  useEffect(() => {
    if (!isOpen) return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopStream();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  // Start lightweight camera stream whenever modal is open and no preview is frozen
  useEffect(() => {
    if (!isOpen || previewDataUrl) {
      stopStream();
      return;
    }

    let cancelled = false;
    setCameraReady(false);
    setCameraError(null);

    const requestWithFallback = async (): Promise<MediaStream> => {
      const attempts: MediaStreamConstraints[] = [
        {
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 720, max: 1280 },
            height: { ideal: 960, max: 1280 },
          },
          audio: false,
        },
        {
          video: { facingMode },
          audio: false,
        },
        {
          video: true,
          audio: false,
        },
      ];

      let lastErr: unknown = null;
      for (const constraints of attempts) {
        try {
          return await navigator.mediaDevices.getUserMedia(constraints);
        } catch (err) {
          lastErr = err;
          const errName = err instanceof DOMException ? err.name : '';
          if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
            throw err;
          }
        }
      }
      throw lastErr || new Error('Câmera indisponível.');
    };

    const startCamera = async () => {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        if (!cancelled) {
          setCameraError(
            'Câmera ao vivo indisponível neste navegador. Use "Câmera do Celular" ou "Escolher da Galeria" abaixo (ambos já otimizados para pouca memória).'
          );
        }
        return;
      }

      try {
        const stream = await requestWithFallback();

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {
            // autoplay handled by playsInline + muted
          });
          if (!cancelled) {
            setCameraReady(true);
          }
        }
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraError(
            'Permissão da câmera bloqueada pelo navegador. Toque no cadeado ao lado do endereço para liberar "Câmera" e clique em Tentar Novamente — ou use "Câmera do Celular" / "Galeria" abaixo.'
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setCameraError(
            'Nenhuma câmera encontrada neste aparelho. Use "Escolher da Galeria" abaixo.'
          );
        } else {
          setCameraError(
            'Não foi possível abrir a câmera ao vivo neste momento. Use "Câmera do Celular" ou "Escolher da Galeria" abaixo (modo leve sem travar).'
          );
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [isOpen, facingMode, previewDataUrl, retryTick]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      const dataUrl = capture3x4PortraitFromVideo(video, facingMode === 'user');
      stopStream();
      setPreviewDataUrl(dataUrl);
    } catch (err) {
      setCameraError(
        err instanceof Error ? err.message : 'Não foi possível capturar a foto.'
      );
    }
  };

  const handleFileFallback = async (file: File | undefined) => {
    if (!file) return;
    setProcessingFile(true);
    setCameraError(null);
    try {
      const safeUrl = await prepareSafeCredentialPhotoFromFile(file);
      stopStream();
      setPreviewDataUrl(safeUrl);
    } catch (err) {
      setCameraError(
        err instanceof Error
          ? err.message
          : 'Não foi possível ler a foto escolhida.'
      );
    } finally {
      setProcessingFile(false);
    }
  };

  const handleConfirm = () => {
    if (!previewDataUrl) return;
    const finalUrl = previewDataUrl;
    setPreviewDataUrl(null);
    stopStream();
    onCaptured(finalUrl);
    onClose();
  };

  const handleClose = () => {
    setPreviewDataUrl(null);
    stopStream();
    onClose();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="credential-camera-modal-title"
      className="fixed inset-0 z-[120] bg-[#2D1C15]/85 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#FBF7F0] border border-[#2D1C15]/20 rounded-xl shadow-[0_24px_64px_rgba(45,28,21,0.4)] overflow-hidden flex flex-col my-auto"
      >
        {/* Header */}
        <div className="bg-[#2D1C15] text-[#FAF6EA] px-4 py-3 border-b border-[#F0B41E]/35 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Camera className="w-4 h-4 text-[#F0B41E] shrink-0" />
            <div className="min-w-0">
              <h2
                id="credential-camera-modal-title"
                className="font-brand-impact text-base tracking-wide uppercase truncate"
              >
                Câmera Leve · Foto 3×4
              </h2>
              {holderName && (
                <p className="text-[11px] text-[#FAF6EA]/75 truncate">{holderName}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fechar câmera"
            className="min-h-[44px] min-w-[44px] rounded-[3px] bg-[#FAF6EA]/10 hover:bg-[#FAF6EA]/20 text-[#FAF6EA] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Camera / Preview Viewport (3:4 Portrait) */}
        <div className="p-4 space-y-3">
          <div className="relative mx-auto w-full max-w-[260px] aspect-[3/4] bg-[#1B1410] rounded-lg overflow-hidden border border-[#2D1C15]/25 flex items-center justify-center">
            {previewDataUrl ? (
              <img
                src={previewDataUrl}
                alt="Prévia da foto 3×4 capturada"
                className="w-full h-full object-cover"
              />
            ) : (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${
                    facingMode === 'user' ? 'scale-x-[-1]' : ''
                  }`}
                />
                {/* Subtle 3x4 head/shoulders framing guide */}
                {cameraReady && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-4 border border-dashed border-[#FAF6EA]/60 rounded-md"
                  />
                )}
                {!cameraReady && !cameraError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#1B1410]/80 text-[#FAF6EA] px-4 text-center">
                    <RefreshCw className="w-6 h-6 animate-spin text-[#F0B41E]" />
                    <p className="text-xs font-semibold">Abrindo câmera leve...</p>
                  </div>
                )}
                {cameraError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#1B1410]/88 text-[#FAF6EA] px-5 text-center">
                    <Camera className="w-8 h-8 text-[#F0B41E]" />
                    <p className="text-xs font-bold uppercase tracking-wider">
                      Câmera ao vivo pausada
                    </p>
                    <p className="text-[11px] text-[#FAF6EA]/80 leading-snug">
                      Use um dos botões abaixo para tirar ou escolher a foto com segurança.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          {cameraError && (
            <div
              role="alert"
              className="rounded-lg bg-[#FAF6EA] border border-[#F0B41E]/75 p-2.5 text-xs text-[#2D1C15] flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-[#8A5A10] shrink-0 mt-0.5" />
              <p className="leading-snug">{cameraError}</p>
            </div>
          )}

          <p className="text-[11px] text-[#6B4D3E] text-center leading-snug">
            Redução automática para 420×560 px em baixa memória para evitar travamento do celular e salvar na hora.
          </p>

          {/* Controls */}
          {previewDataUrl ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPreviewDataUrl(null)}
                className="min-h-[46px] px-3 rounded-[3px] bg-[#F8F2EA] hover:bg-[#EFE7DC] border border-[#2D1C15]/18 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Tirar Outra</span>
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="min-h-[46px] px-3 rounded-[3px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4 text-[#F0B41E] shrink-0" />
                <span>Usar Foto</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {!cameraError ? (
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'))
                    }
                    className="min-h-[46px] px-2.5 rounded-[3px] bg-[#F8F2EA] hover:bg-[#EFE7DC] border border-[#2D1C15]/18 text-[#2D1C15] text-[11px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {facingMode === 'user' ? 'Traseira' : 'Frontal'}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={!cameraReady}
                    onClick={handleCapture}
                    className="col-span-2 min-h-[46px] px-4 rounded-[3px] bg-[#3E482A] hover:brightness-110 disabled:opacity-50 text-[#FAF6EA] text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2"
                  >
                    <Camera className="w-4 h-4 text-[#F0B41E] shrink-0" />
                    <span>Capturar Foto 3×4</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setRetryTick((prev) => prev + 1)}
                  className="w-full min-h-[44px] px-3 rounded-[3px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-4 h-4 text-[#F0B41E] shrink-0" />
                  <span>Tentar Câmera Novamente</span>
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                <label className="min-h-[44px] px-2.5 rounded-[3px] bg-[#FFFFFF] hover:bg-[#F8F2EA] border border-[#2D1C15]/16 text-[#2D1C15] text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                  <Smartphone className="w-4 h-4 text-[#3E482A] shrink-0" />
                  <span className="truncate">
                    {processingFile ? 'Otimizando...' : 'Câmera Celular'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="user"
                    disabled={processingFile}
                    className="sr-only"
                    onChange={(e) => {
                      void handleFileFallback(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>

                <label className="min-h-[44px] px-2.5 rounded-[3px] bg-[#FFFFFF] hover:bg-[#F8F2EA] border border-[#2D1C15]/16 text-[#2D1C15] text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                  <ImageIcon className="w-4 h-4 text-[#3E482A] shrink-0" />
                  <span className="truncate">
                    {processingFile ? 'Otimizando...' : 'Da Galeria'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={processingFile}
                    className="sr-only"
                    onChange={(e) => {
                      void handleFileFallback(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

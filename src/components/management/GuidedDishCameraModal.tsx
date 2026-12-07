import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  Check,
  CheckCircle2,
  Compass,
  Eye,
  FlipHorizontal2,
  Focus,
  Grid,
  Move,
  RefreshCw,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  applyOrientationTransformToDataUrl,
  DEFAULT_ORIENTATION_TRANSFORM,
  DishPhotoEnhancePreset,
  DishPhotoOrientationTransform,
  EnhancedDishPhotoResult,
  enhanceDishPhotoToStorefrontStandard,
  getFineAngleCoverScale,
  isDefaultOrientationTransform,
} from '../../services/dishPhotoEnhancer';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

interface GuidedDishCameraModalProps {
  isOpen: boolean;
  title?: string;
  subtitle?: string;
  /** Optional pre-selected file (e.g. from gallery picker) to jump straight to auto-enhance review */
  initialFile?: File | null;
  /** Optional existing image URL/dataUrl to jump straight into orientation/framing review */
  initialImageSrc?: string | null;
  onClose: () => void;
  onConfirm: (
    dataUrl: string,
    meta: { preset: DishPhotoEnhancePreset; sizeLabel: string }
  ) => void | Promise<void>;
}

interface DeviceOrientationEventWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

type CameraGuideMode = 'marmita' | 'thirds' | 'level' | 'none';
type CameraAnglePresetId = 'vitrine45' | 'topo90' | 'macro25';

const ANGLE_PRESETS: Array<{
  id: CameraAnglePresetId;
  label: string;
  targetDeg: number;
  minDeg: number;
  maxDeg: number;
  hint: string;
}> = [
  {
    id: 'vitrine45',
    label: '45° Vitrine',
    targetDeg: 42,
    minDeg: 34,
    maxDeg: 50,
    hint: 'Padrão oficial do cardápio',
  },
  {
    id: 'topo90',
    label: '90° Topo',
    targetDeg: 5,
    minDeg: 0,
    maxDeg: 14,
    hint: 'Reto de cima (pratos coloridos)',
  },
  {
    id: 'macro25',
    label: '25° Macro',
    targetDeg: 64,
    minDeg: 56,
    maxDeg: 74,
    hint: 'Baixo e rente (Stories / Divulgação)',
  },
];

const IDEAL_ROLL_MAX = 4;

const PRESET_OPTIONS: Array<{
  id: DishPhotoEnhancePreset;
  label: string;
  hint: string;
}> = [
  { id: 'vitrine', label: 'Padrão Vitrine', hint: 'Luz quente + nitidez' },
  { id: 'claro', label: 'Luz Clara', hint: 'Ideal p/ bancada escura' },
  { id: 'original', label: 'Original 1:1', hint: 'Só recorte e compressão' },
];

const CAMERA_GUIDE_OPTIONS: Array<{ id: CameraGuideMode; label: string }> = [
  { id: 'marmita', label: 'Guia 3D' },
  { id: 'thirds', label: 'Grade 3×3' },
  { id: 'level', label: 'Horizonte' },
  { id: 'none', label: 'Sem guia' },
];

/**
 * Computes 2D projected SVG polygon points for a 3D rectangular H-03 marmitex
 * based on phone tilt angle (beta 0° = flat overhead 90° topo, 45° = vitrine, 65° = low macro).
 */
function buildH03WireframePoints(betaDeg: number) {
  const b = Math.max(0, Math.min(78, betaDeg));
  const t = b / 78; // 0 = flat top-down, 1 = steep low macro
  const cx = 200;
  const cy = 226 + t * 18;
  const frontW = 266 + t * 24;
  const backW = frontW * (1 - t * 0.24);
  const depthH = 176 * (1 - t * 0.56);
  const frontWallH = Math.max(4, Math.round(t * 36));
  const lidH = Math.round(14 + t * 112);
  const lidTopW = backW * (1 - t * 0.08);

  const flx = cx - frontW / 2;
  const frx = cx + frontW / 2;
  const blx = cx - backW / 2;
  const brx = cx + backW / 2;

  const frontY = cy + depthH / 2;
  const backY = cy - depthH / 2;
  const lidTopY = Math.max(24, backY - lidH);
  const ltlx = cx - lidTopW / 2;
  const ltrx = cx + lidTopW / 2;

  return {
    baseRim: `${blx.toFixed(1)},${backY.toFixed(1)} ${brx.toFixed(1)},${backY.toFixed(1)} ${frx.toFixed(1)},${frontY.toFixed(1)} ${flx.toFixed(1)},${frontY.toFixed(1)}`,
    frontWall: `${flx.toFixed(1)},${frontY.toFixed(1)} ${frx.toFixed(1)},${frontY.toFixed(1)} ${(frx - 8).toFixed(1)},${(frontY + frontWallH).toFixed(1)} ${(flx + 8).toFixed(1)},${(frontY + frontWallH).toFixed(1)}`,
    lidPoly: `${ltlx.toFixed(1)},${lidTopY.toFixed(1)} ${ltrx.toFixed(1)},${lidTopY.toFixed(1)} ${brx.toFixed(1)},${backY.toFixed(1)} ${blx.toFixed(1)},${backY.toFixed(1)}`,
    centerX: cx,
    centerY: cy,
    backY,
    frontY,
    lidTopY,
    showLid: t > 0.16,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export const GuidedDishCameraModal: React.FC<GuidedDishCameraModalProps> = ({
  isOpen,
  title = 'Câmera Guiada · Padrão Vitrine',
  subtitle = 'Enquadre a marmita a ~40°, alinhe o horizonte e ajuste orientação com custo R$ 0.',
  initialFile = null,
  initialImageSrc = null,
  onClose,
  onConfirm,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceFileRef = useRef<File | null>(null);
  const previewFrameRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origOffsetX: number;
    origOffsetY: number;
  } | null>(null);

  const [stage, setStage] = useState<'camera' | 'review'>('camera');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [guideMode, setGuideMode] = useState<CameraGuideMode>('marmita');
  const [anglePresetId, setAnglePresetId] = useState<CameraAnglePresetId>('vitrine45');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);

  // Live dual-axis orientation sensors (beta = pitch, gamma = horizon roll ~0°)
  const [tiltAngle, setTiltAngle] = useState<number | null>(null);
  const [rollAngle, setRollAngle] = useState<number | null>(null);
  const [needsIosSensorGrant, setNeedsIosSensorGrant] = useState(false);

  // Auto-enhance & advanced orientation review state
  const [preset, setPreset] = useState<DishPhotoEnhancePreset>('vitrine');
  const [processing, setProcessing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [showOriginalCompare, setShowOriginalCompare] = useState(false);
  const [showReviewGrid, setShowReviewGrid] = useState(true);
  const [showFineSliders, setShowFineSliders] = useState(false);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const [orientation, setOrientation] = useState<DishPhotoOrientationTransform>(
    DEFAULT_ORIENTATION_TRANSFORM
  );
  const [enhancedCache, setEnhancedCache] = useState<
    Partial<Record<DishPhotoEnhancePreset, EnhancedDishPhotoResult>>
  >({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  const processPreset = useCallback(
    async (
      source: File | HTMLCanvasElement,
      targetPreset: DishPhotoEnhancePreset
    ): Promise<EnhancedDishPhotoResult> => {
      return enhanceDishPhotoToStorefrontStandard(source, targetPreset);
    },
    []
  );

  const loadSourceIntoReview = useCallback(
    async (source: File | HTMLCanvasElement) => {
      stopCameraStream();
      setStage('review');
      setProcessing(true);
      setErrorMsg(null);
      setShowOriginalCompare(false);
      setShowFineSliders(false);
      setOrientation(DEFAULT_ORIENTATION_TRANSFORM);
      setPreset('vitrine');
      setEnhancedCache({});

      if (source instanceof File) {
        sourceFileRef.current = source;
        sourceCanvasRef.current = null;
      } else {
        sourceCanvasRef.current = source;
        sourceFileRef.current = null;
      }

      try {
        const [vitrineRes, originalRes] = await Promise.all([
          processPreset(source, 'vitrine'),
          processPreset(source, 'original'),
        ]);
        setEnhancedCache({
          vitrine: vitrineRes,
          original: originalRes,
        });
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Não foi possível tratar a imagem selecionada.'
        );
      } finally {
        setProcessing(false);
      }
    },
    [processPreset, stopCameraStream]
  );

  // Safe reference-counted body scroll lock while camera modal is open
  useEffect(() => {
    if (!isOpen) return;
    return lockBodyScroll();
  }, [isOpen]);

  // Preload an existing image URL/dataUrl directly into the orientation & enhancement review stage
  const loadedInitialSrcRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isOpen) {
      loadedInitialSrcRef.current = null;
      return;
    }
    if (!initialImageSrc || initialFile) return;
    if (loadedInitialSrcRef.current === initialImageSrc) return;
    loadedInitialSrcRef.current = initialImageSrc;

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const w = img.naturalWidth || img.width || 800;
      const h = img.naturalHeight || img.height || 800;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, w, h);
        void loadSourceIntoReview(canvas);
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setStage('camera');
      }
    };
    img.src = initialImageSrc;
    return () => {
      cancelled = true;
    };
  }, [isOpen, initialImageSrc, initialFile, loadSourceIntoReview]);

  // Start camera stream when open in 'camera' stage
  useEffect(() => {
    if (!isOpen) {
      stopCameraStream();
      return;
    }

    if (initialFile) {
      void loadSourceIntoReview(initialFile);
      return;
    }

    if (initialImageSrc && loadedInitialSrcRef.current === initialImageSrc && stage === 'camera') {
      // Initial preload effect handles transitioning to review unless user explicitly chose Retake
      return;
    }

    if (stage !== 'camera') {
      stopCameraStream();
      return;
    }

    let cancelled = false;
    setCameraError(null);
    setCameraReady(false);

    const startCamera = async () => {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        if (!cancelled) {
          setCameraError(
            'Câmera ao vivo indisponível neste navegador. Use a galeria ou a câmera nativa abaixo.'
          );
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 1280 },
          },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => undefined);
          if (!cancelled) setCameraReady(true);
        }
      } catch {
        if (!cancelled) {
          setCameraError(
            'Permissão de câmera não liberada. Você pode tirar pela câmera do celular ou escolher da galeria abaixo — o tratamento automático e a orientação continuam funcionando!'
          );
        }
      }
    };

    void startCamera();
    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [isOpen, stage, facingMode, initialFile, loadSourceIntoReview, stopCameraStream]);

  // Reset modal internal state when closed
  useEffect(() => {
    if (!isOpen) {
      setStage('camera');
      setEnhancedCache({});
      setErrorMsg(null);
      setShowOriginalCompare(false);
      setShowFineSliders(false);
      setOrientation(DEFAULT_ORIENTATION_TRANSFORM);
      setTiltAngle(null);
      setRollAngle(null);
      sourceCanvasRef.current = null;
      sourceFileRef.current = null;
    }
  }, [isOpen]);

  // Device orientation sensors (real-time ~40° pitch + 0° horizon roll)
  useEffect(() => {
    if (!isOpen || stage !== 'camera' || typeof window === 'undefined') return;
    if (!('DeviceOrientationEvent' in window)) return;

    const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission;
    if (typeof ctor.requestPermission === 'function') {
      setNeedsIosSensorGrant(true);
      return;
    }

    const handleOrientation = (evt: DeviceOrientationEvent) => {
      if (typeof evt.beta === 'number' && !Number.isNaN(evt.beta)) {
        setTiltAngle(Math.round(clamp(Math.abs(evt.beta), 0, 90)));
      }
      if (typeof evt.gamma === 'number' && !Number.isNaN(evt.gamma)) {
        setRollAngle(Math.round(clamp(evt.gamma, -45, 45)));
      }
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, [isOpen, stage]);

  const handleRequestIosSensor = async () => {
    const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission;
    if (typeof ctor?.requestPermission !== 'function') return;
    try {
      const res = await ctor.requestPermission();
      if (res === 'granted') {
        setNeedsIosSensorGrant(false);
        const listener = (evt: DeviceOrientationEvent) => {
          if (typeof evt.beta === 'number' && !Number.isNaN(evt.beta)) {
            setTiltAngle(Math.round(clamp(Math.abs(evt.beta), 0, 90)));
          }
          if (typeof evt.gamma === 'number' && !Number.isNaN(evt.gamma)) {
            setRollAngle(Math.round(clamp(evt.gamma, -45, 45)));
          }
        };
        window.addEventListener('deviceorientation', listener);
      }
    } catch {
      setNeedsIosSensorGrant(false);
    }
  };

  // Lock body scroll & Esc key while open
  useEffect(() => {
    if (!isOpen) return;
    const unlockScroll = lockBodyScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !confirming) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, confirming, onClose]);

  const handleCaptureFrame = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const sw = video.videoWidth;
    const sh = video.videoHeight;
    const side = Math.min(sw, sh);
    const sx = Math.floor((sw - side) / 2);
    const sy = Math.floor((sh - side) / 2);

    const captureCanvas = document.createElement('canvas');
    captureCanvas.width = side;
    captureCanvas.height = side;
    const ctx = captureCanvas.getContext('2d');
    if (!ctx) return;

    if (facingMode === 'user') {
      ctx.translate(side, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, sx, sy, side, side, 0, 0, side, side);

    await loadSourceIntoReview(captureCanvas);
  };

  const handleSelectPreset = async (nextPreset: DishPhotoEnhancePreset) => {
    setPreset(nextPreset);
    setShowOriginalCompare(false);
    if (enhancedCache[nextPreset]) return;

    const source = sourceFileRef.current || sourceCanvasRef.current;
    if (!source) return;

    setProcessing(true);
    try {
      const result = await processPreset(source, nextPreset);
      setEnhancedCache((prev) => ({ ...prev, [nextPreset]: result }));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erro ao aplicar ajuste na foto.'
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleConfirmPhoto = async () => {
    const activeResult = enhancedCache[preset];
    if (!activeResult) return;
    setConfirming(true);
    setErrorMsg(null);
    try {
      const oriented = await applyOrientationTransformToDataUrl(
        activeResult.dataUrl,
        orientation
      );
      await onConfirm(oriented.dataUrl, {
        preset: activeResult.preset,
        sizeLabel: oriented.sizeLabel,
      });
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Não foi possível salvar a foto.'
      );
    } finally {
      setConfirming(false);
    }
  };

  const handlePickFile = (file: File | undefined) => {
    if (!file) return;
    void loadSourceIntoReview(file);
  };

  // Drag-to-pan pointer handlers for 1:1 review preview
  const maxPanPct = Math.round(((orientation.zoom - 1) / (2 * orientation.zoom)) * 100) + 12;

  const handlePreviewPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (processing || confirming || !previewFrameRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingPhoto(true);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origOffsetX: orientation.offsetX,
      origOffsetY: orientation.offsetY,
    };
  };

  const handlePreviewPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const frame = previewFrameRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !frame) return;

    const rect = frame.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const dxPct = ((e.clientX - drag.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - drag.startY) / rect.height) * 100;
    const limit = clamp(maxPanPct, 12, 34);

    setOrientation((prev) => ({
      ...prev,
      offsetX: Number(clamp(drag.origOffsetX + dxPct, -limit, limit).toFixed(1)),
      offsetY: Number(clamp(drag.origOffsetY + dyPct, -limit, limit).toFixed(1)),
    }));
  };

  const handlePreviewPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current?.pointerId === e.pointerId) {
      dragStateRef.current = null;
      setIsDraggingPhoto(false);
    }
  };

  const handleRotateStep = (delta: number) => {
    setOrientation((prev) => ({
      ...prev,
      rotate90: (((prev.rotate90 + delta) % 360) + 360) % 360,
    }));
  };

  const handleZoomChange = (nextZoom: number) => {
    const clampedZoom = Number(clamp(nextZoom, 1, 2.2).toFixed(2));
    const nextLimit = clamp(
      Math.round(((clampedZoom - 1) / (2 * clampedZoom)) * 100) + 12,
      12,
      34
    );
    setOrientation((prev) => ({
      ...prev,
      zoom: clampedZoom,
      offsetX: clamp(prev.offsetX, -nextLimit, nextLimit),
      offsetY: clamp(prev.offsetY, -nextLimit, nextLimit),
    }));
  };

  if (!isOpen || typeof document === 'undefined') return null;

  const activeAnglePreset =
    ANGLE_PRESETS.find((p) => p.id === anglePresetId) || ANGLE_PRESETS[0];

  const isAngleIdeal =
    tiltAngle !== null &&
    tiltAngle >= activeAnglePreset.minDeg &&
    tiltAngle <= activeAnglePreset.maxDeg;
  const isRollLevel = rollAngle === null || Math.abs(rollAngle) <= IDEAL_ROLL_MAX;
  const isFullIdeal = isAngleIdeal && isRollLevel;

  const targetWireframe = buildH03WireframePoints(activeAnglePreset.targetDeg);
  const liveWireframe = buildH03WireframePoints(
    tiltAngle !== null ? tiltAngle : activeAnglePreset.targetDeg
  );
  const pitchDiff =
    tiltAngle !== null ? tiltAngle - activeAnglePreset.targetDeg : 0;
  const directionArrow =
    tiltAngle === null
      ? null
      : isFullIdeal
        ? '✓ Encaixe 3D perfeito!'
        : !isRollLevel && rollAngle !== null
          ? rollAngle > 0
            ? '↺ Endireite à esquerda'
            : '↻ Endireite à direita'
          : tiltAngle < activeAnglePreset.minDeg
            ? '↑ Levante um pouco o celular'
            : '↓ Incline mais para baixo';

  const angleFeedback =
    tiltAngle === null
      ? `Alinhe a caixa 3D (${activeAnglePreset.label}) com luz lateral`
      : isFullIdeal
        ? `Ângulo 3D ideal (${activeAnglePreset.label}) · ${tiltAngle}°`
        : `${directionArrow} · ${tiltAngle}°`;

  const currentResult = enhancedCache[preset];
  const originalResult = enhancedCache.original;
  const previewSrc =
    showOriginalCompare && originalResult
      ? originalResult.dataUrl
      : currentResult?.dataUrl || '';

  const hasOrientationEdits = !isDefaultOrientationTransform(orientation);
  const coverScale = getFineAngleCoverScale(orientation.fineAngle);
  const effectiveScale = Math.max(1, orientation.zoom) * coverScale;
  const totalRotationDeg = orientation.rotate90 + orientation.fineAngle;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[120] bg-[#1C120E]/85 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-md bg-[#FAF6EA] border border-[#2D1C15]/20 rounded-2xl shadow-2xl overflow-hidden font-brand-sans my-auto">
        {/* Compact 1-line Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#FFFFFF] border-b border-[#2D1C15]/12">
          <div className="min-w-0">
            <h3 className="font-brand-impact text-base text-[#2D1C15] tracking-wide uppercase truncate flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-[#3E482A] shrink-0" />
              <span className="truncate">{title}</span>
            </h3>
            <p className="text-[11px] text-[#6B4D3E] truncate">{subtitle}</p>
          </div>
          <button
            type="button"
            disabled={confirming}
            onClick={onClose}
            aria-label="Fechar câmera guiada"
            className="w-9 h-9 rounded-lg bg-[#F8F2EA] hover:bg-[#EFE6D8] border border-[#2D1C15]/15 text-[#2D1C15] flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* STAGE 1: LIVE GUIDED CAMERA VIEWFINDER */}
        {stage === 'camera' && (
          <div className="p-3.5 space-y-2.5">
            {/* Real-time Dual-Axis Angle & Horizon Bar */}
            <div
              className={`rounded-lg px-3 py-2 text-xs font-bold flex items-center justify-between gap-2 border transition-colors ${
                isFullIdeal
                  ? 'bg-[#EEF3EB] border-[#3E482A]/40 text-[#3E482A]'
                  : 'bg-[#FFF8E6] border-[#F0B41E]/55 text-[#7A5100]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 min-w-0">
                {isFullIdeal ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#3E482A]" />
                ) : (
                  <Compass className="w-4 h-4 shrink-0 text-[#B47B00]" />
                )}
                <span className="truncate font-price tabular-nums">{angleFeedback}</span>
              </span>
              {needsIosSensorGrant && (
                <button
                  type="button"
                  onClick={() => void handleRequestIosSensor()}
                  className="shrink-0 px-2 py-1 rounded bg-[#2D1C15] text-[#FAF6EA] text-[10px] font-bold uppercase tracking-wider"
                >
                  Ativar Nível
                </button>
              )}
            </div>

            {/* 3 Symmetrical Target Angle Selector Buttons (45° Vitrine, 90° Topo, 25° Macro) */}
            {!cameraError && (
              <div className="grid grid-cols-3 gap-1.5">
                {ANGLE_PRESETS.map((ap) => {
                  const selected = anglePresetId === ap.id;
                  return (
                    <button
                      key={ap.id}
                      type="button"
                      onClick={() => {
                        setAnglePresetId(ap.id);
                        setGuideMode('marmita');
                      }}
                      title={ap.hint}
                      className={`min-h-[34px] px-2 rounded-lg border text-[11px] font-extrabold transition-colors ${
                        selected
                          ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                          : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#EFE6D8]'
                      }`}
                    >
                      {ap.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* 1:1 Square Viewfinder with Real-Time 3D Perspective Wireframe Guide */}
            <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-[#1D1512] border border-[#2D1C15]/20">
              {!cameraError ? (
                <>
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    className={`w-full h-full object-cover ${
                      facingMode === 'user' ? 'scale-x-[-1]' : ''
                    }`}
                  />

                  {!cameraReady && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[#FAF6EA]/85 bg-[#1D1512]">
                      <Camera className="w-7 h-7 animate-pulse text-[#F0B41E]" />
                      <span className="text-xs font-semibold">
                        Abrindo câmera...
                      </span>
                    </div>
                  )}

                  {/* Real-Time 3D Perspective H-03 Wireframe Guide */}
                  {cameraReady && guideMode === 'marmita' && (
                    <svg
                      viewBox="0 0 400 400"
                      className="absolute inset-0 w-full h-full pointer-events-none"
                      aria-hidden="true"
                    >
                      {/* Outer Framing Brackets */}
                      <path
                        d="M 24 54 L 24 24 L 54 24 M 346 24 L 376 24 L 376 54 M 24 346 L 24 376 L 54 376 M 346 376 L 376 376 L 376 346"
                        fill="none"
                        stroke={isFullIdeal ? '#86EFAC' : '#FAF6EA'}
                        strokeOpacity="0.82"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                      />

                      {/* FIXED TARGET 3D H-03 BOX (dashed reference wireframe) */}
                      <g opacity="0.88">
                        {targetWireframe.showLid && (
                          <polygon
                            points={targetWireframe.lidPoly}
                            fill="none"
                            stroke={isFullIdeal ? '#86EFAC' : '#FAF6EA'}
                            strokeOpacity="0.45"
                            strokeWidth="1.6"
                            strokeDasharray="6 6"
                          />
                        )}
                        <polygon
                          points={targetWireframe.baseRim}
                          fill={isFullIdeal ? 'rgba(134,239,172,0.08)' : 'rgba(240,180,30,0.04)'}
                          stroke={isFullIdeal ? '#86EFAC' : '#F0B41E'}
                          strokeWidth="2.4"
                          strokeDasharray="9 6"
                          strokeLinejoin="round"
                        />
                        <polygon
                          points={targetWireframe.frontWall}
                          fill="none"
                          stroke={isFullIdeal ? '#86EFAC' : '#F0B41E'}
                          strokeOpacity="0.65"
                          strokeWidth="1.6"
                          strokeDasharray="5 5"
                          strokeLinejoin="round"
                        />
                      </g>

                      {/* LIVE DYNAMIC 3D H-03 WIREFRAME (moves in real time with phone pitch & roll!) */}
                      {tiltAngle !== null && (
                        <g
                          transform={`translate(0, ${clamp(pitchDiff * -0.9, -28, 28).toFixed(1)}) rotate(${-(rollAngle ?? 0)} ${liveWireframe.centerX} ${liveWireframe.centerY})`}
                        >
                          {liveWireframe.showLid && (
                            <polygon
                              points={liveWireframe.lidPoly}
                              fill="none"
                              stroke={isFullIdeal ? '#4ADE80' : '#38BDF8'}
                              strokeOpacity="0.55"
                              strokeWidth="1.5"
                            />
                          )}
                          <polygon
                            points={liveWireframe.baseRim}
                            fill="none"
                            stroke={isFullIdeal ? '#4ADE80' : '#38BDF8'}
                            strokeWidth="2.6"
                            strokeLinejoin="round"
                          />
                          <polygon
                            points={liveWireframe.frontWall}
                            fill="none"
                            stroke={isFullIdeal ? '#4ADE80' : '#38BDF8'}
                            strokeOpacity="0.72"
                            strokeWidth="1.5"
                            strokeLinejoin="round"
                          />
                          {/* Center 3D Horizon Axis */}
                          <line
                            x1={liveWireframe.centerX - 34}
                            y1={liveWireframe.centerY}
                            x2={liveWireframe.centerX + 34}
                            y2={liveWireframe.centerY}
                            stroke={isRollLevel ? '#4ADE80' : '#F0B41E'}
                            strokeWidth="2.2"
                            strokeLinecap="round"
                          />
                          <circle
                            cx={liveWireframe.centerX}
                            cy={liveWireframe.centerY}
                            r="4"
                            fill={isFullIdeal ? '#4ADE80' : '#38BDF8'}
                          />
                        </g>
                      )}

                      {/* MINI SIDE-PROFILE 3D ANGLE GAUGE (bottom-right corner) */}
                      <g transform="translate(310, 306)">
                        <rect
                          x="0"
                          y="0"
                          width="70"
                          height="70"
                          rx="10"
                          fill="#1D1512"
                          fillOpacity="0.72"
                          stroke="#FAF6EA"
                          strokeOpacity="0.22"
                          strokeWidth="1"
                        />
                        {/* Table & H-03 side silhouette */}
                        <line x1="10" y1="54" x2="60" y2="54" stroke="#FAF6EA" strokeOpacity="0.5" strokeWidth="1.5" />
                        <rect x="23" y="47" width="24" height="7" rx="2" fill="#F0B41E" fillOpacity="0.85" />
                        {/* Target Angle Ray */}
                        <line
                          x1="35"
                          y1="47"
                          x2={(35 + Math.sin((activeAnglePreset.targetDeg * Math.PI) / 180) * 28).toFixed(1)}
                          y2={(47 - Math.cos((activeAnglePreset.targetDeg * Math.PI) / 180) * 28).toFixed(1)}
                          stroke="#F0B41E"
                          strokeOpacity="0.75"
                          strokeWidth="1.6"
                          strokeDasharray="3 3"
                        />
                        {/* Live Phone Angle Ray */}
                        <line
                          x1="35"
                          y1="47"
                          x2={(
                            35 +
                            Math.sin((((tiltAngle ?? activeAnglePreset.targetDeg) * Math.PI) / 180)) * 28
                          ).toFixed(1)}
                          y2={(
                            47 -
                            Math.cos((((tiltAngle ?? activeAnglePreset.targetDeg) * Math.PI) / 180)) * 28
                          ).toFixed(1)}
                          stroke={isFullIdeal ? '#4ADE80' : '#38BDF8'}
                          strokeWidth="2.4"
                          strokeLinecap="round"
                        />
                        <text
                          x="35"
                          y="14"
                          textAnchor="middle"
                          fill={isFullIdeal ? '#86EFAC' : '#FAF6EA'}
                          fontSize="9.5"
                          fontWeight="800"
                        >
                          {tiltAngle !== null ? `${tiltAngle}°` : activeAnglePreset.label.split(' ')[0]}
                        </text>
                      </g>

                      {/* Top Intuitive Callout Pill */}
                      <rect
                        x="72"
                        y="16"
                        width="256"
                        height="24"
                        rx="8"
                        fill="#1D1512"
                        fillOpacity="0.72"
                      />
                      <text
                        x="200"
                        y="32"
                        textAnchor="middle"
                        fill={isFullIdeal ? '#86EFAC' : '#F0B41E'}
                        fontSize="11.5"
                        fontWeight="800"
                      >
                        {directionArrow || `ENCAIXE A MARMITA H-03 (${activeAnglePreset.label})`}
                      </text>
                    </svg>
                  )}

                  {cameraReady && guideMode === 'thirds' && (
                    <svg
                      viewBox="0 0 300 300"
                      className="absolute inset-0 w-full h-full pointer-events-none"
                      aria-hidden="true"
                    >
                      <line x1="100" y1="0" x2="100" y2="300" stroke="#FAF6EA" strokeOpacity="0.65" strokeWidth="1" />
                      <line x1="200" y1="0" x2="200" y2="300" stroke="#FAF6EA" strokeOpacity="0.65" strokeWidth="1" />
                      <line x1="0" y1="100" x2="300" y2="100" stroke="#FAF6EA" strokeOpacity="0.65" strokeWidth="1" />
                      <line x1="0" y1="200" x2="300" y2="200" stroke="#FAF6EA" strokeOpacity="0.65" strokeWidth="1" />
                      <circle cx="150" cy="150" r="14" fill="none" stroke="#F0B41E" strokeOpacity="0.85" strokeWidth="1.5" />
                      <line x1="142" y1="150" x2="158" y2="150" stroke="#F0B41E" strokeWidth="1.5" />
                      <line x1="150" y1="142" x2="150" y2="158" stroke="#F0B41E" strokeWidth="1.5" />
                    </svg>
                  )}

                  {cameraReady && guideMode === 'level' && (
                    <svg
                      viewBox="0 0 300 300"
                      className="absolute inset-0 w-full h-full pointer-events-none"
                      aria-hidden="true"
                    >
                      {/* Fixed center reference ticks */}
                      <line x1="55" y1="150" x2="105" y2="150" stroke="#FAF6EA" strokeOpacity="0.7" strokeWidth="2" />
                      <line x1="195" y1="150" x2="245" y2="150" stroke="#FAF6EA" strokeOpacity="0.7" strokeWidth="2" />
                      {/* Dynamic tilted horizon line */}
                      <g transform={`rotate(${-(rollAngle ?? 0)} 150 150)`}>
                        <line
                          x1="108"
                          y1="150"
                          x2="192"
                          y2="150"
                          stroke={isRollLevel ? '#86EFAC' : '#F0B41E'}
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                        <circle
                          cx="150"
                          cy="150"
                          r="6"
                          fill="none"
                          stroke={isRollLevel ? '#86EFAC' : '#F0B41E'}
                          strokeWidth="2"
                        />
                      </g>
                    </svg>
                  )}
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-center p-6 gap-3 text-[#FAF6EA]">
                  <Camera className="w-10 h-10 text-[#F0B41E]/85" />
                  <p className="text-xs leading-relaxed text-[#FAF6EA]/90 max-w-xs">
                    {cameraError}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-xs pt-1">
                    <label className="min-h-[42px] px-3 rounded-lg bg-[#F0B41E] text-[#2D1C15] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                      <Camera className="w-4 h-4" />
                      <span>Câmera do Celular</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => {
                          handlePickFile(e.target.files?.[0]);
                          e.currentTarget.value = '';
                        }}
                      />
                    </label>
                    <label className="min-h-[42px] px-3 rounded-lg bg-[#FAF6EA] text-[#2D1C15] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                      <Upload className="w-4 h-4" />
                      <span>Galeria</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          handlePickFile(e.target.files?.[0]);
                          e.currentTarget.value = '';
                        }}
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* 4 Symmetrical Guide Mode Selector Buttons */}
            {!cameraError && (
              <div className="grid grid-cols-4 gap-1.5">
                {CAMERA_GUIDE_OPTIONS.map((opt) => {
                  const active = guideMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setGuideMode(opt.id)}
                      className={`min-h-[34px] px-1.5 rounded-lg border text-[10.5px] font-bold transition-colors ${
                        active
                          ? 'bg-[#2D1C15] border-[#2D1C15] text-[#F0B41E]'
                          : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#EFE6D8]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Symmetrical Camera Control Bar */}
            <div className="grid grid-cols-3 items-center gap-2 pt-0.5">
              <label className="min-h-[44px] px-3 rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/15 hover:bg-[#EFE6D8] text-[#2D1C15] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                <Upload className="w-4 h-4 text-[#3E482A]" />
                <span>Galeria</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    handlePickFile(e.target.files?.[0]);
                    e.currentTarget.value = '';
                  }}
                />
              </label>

              <button
                type="button"
                disabled={!cameraReady}
                onClick={() => void handleCaptureFrame()}
                className={`min-h-[48px] px-4 rounded-xl font-extrabold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-all shadow-sm disabled:opacity-45 ${
                  isFullIdeal
                    ? 'bg-[#3E482A] hover:bg-[#4B5733] text-[#FAF6EA] ring-2 ring-[#3E482A]/35'
                    : 'bg-[#2D1C15] hover:bg-[#3F2920] text-[#F0B41E]'
                }`}
              >
                <Camera className="w-4 h-4" />
                <span>Capturar</span>
              </button>

              <button
                type="button"
                disabled={Boolean(cameraError)}
                onClick={() =>
                  setFacingMode((prev) =>
                    prev === 'environment' ? 'user' : 'environment'
                  )
                }
                className="min-h-[44px] px-3 rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/15 hover:bg-[#EFE6D8] text-[#2D1C15] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-45"
              >
                <RefreshCw className="w-4 h-4 text-[#3E482A]" />
                <span>Virar</span>
              </button>
            </div>
          </div>
        )}

        {/* STAGE 2: AUTO-ENHANCE REVIEW + ADVANCED ORIENTATION STUDIO */}
        {stage === 'review' && (
          <div className="p-3.5 space-y-2.5">
            {errorMsg && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-bold text-red-700">
                {errorMsg}
              </div>
            )}

            {/* 1:1 Interactive Orientation & Selective Focus Preview */}
            <div
              ref={previewFrameRef}
              onPointerDown={handlePreviewPointerDown}
              onPointerMove={handlePreviewPointerMove}
              onPointerUp={handlePreviewPointerUp}
              onPointerCancel={handlePreviewPointerUp}
              className={`relative w-full aspect-square rounded-xl overflow-hidden border border-[#2D1C15]/18 select-none touch-none bg-[#1D1512] ${
                isDraggingPhoto ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              <div className="relative w-full h-full overflow-hidden">
                {previewSrc ? (
                  <img
                    src={previewSrc}
                    alt="Prévia da foto tratada"
                    draggable={false}
                    style={{
                      transform: `translate(${orientation.offsetX}%, ${orientation.offsetY}%) scale(${
                        effectiveScale * (orientation.flipX ? -1 : 1)
                      }, ${effectiveScale}) rotate(${totalRotationDeg}deg)`,
                    }}
                    className="w-full h-full object-cover pointer-events-none transition-transform duration-75 will-change-transform"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs font-bold text-[#FAF6EA]/80">
                    Aplicando tratamento automático...
                  </div>
                )}

                {/* Optional Selective Focus Vignette Preview */}
                {orientation.focusVignette && previewSrc && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at center, rgba(0,0,0,0) 42%, rgba(29,21,18,0.12) 72%, rgba(29,21,18,0.44) 100%)',
                    }}
                  />
                )}
              </div>

              {/* Toggleable 3x3 Editorial Alignment Grid */}
              {showReviewGrid && previewSrc && !processing && (
                <svg
                  viewBox="0 0 300 300"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  <line x1="100" y1="0" x2="100" y2="300" stroke="#FAF6EA" strokeOpacity={isDraggingPhoto ? '0.75' : '0.42'} strokeWidth="1" />
                  <line x1="200" y1="0" x2="200" y2="300" stroke="#FAF6EA" strokeOpacity={isDraggingPhoto ? '0.75' : '0.42'} strokeWidth="1" />
                  <line x1="0" y1="100" x2="300" y2="100" stroke="#FAF6EA" strokeOpacity={isDraggingPhoto ? '0.75' : '0.42'} strokeWidth="1" />
                  <line x1="0" y1="200" x2="300" y2="200" stroke="#FAF6EA" strokeOpacity={isDraggingPhoto ? '0.75' : '0.42'} strokeWidth="1" />
                  <circle cx="150" cy="150" r="10" fill="none" stroke="#F0B41E" strokeOpacity="0.65" strokeWidth="1.2" />
                </svg>
              )}

              {processing && (
                <div className="absolute inset-0 bg-[#FAF6EA]/75 backdrop-blur-[1px] flex items-center justify-center">
                  <span className="px-3 py-1.5 rounded-lg bg-[#2D1C15] text-[#F0B41E] text-xs font-bold inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                    <span>Ajustando luz e nitidez...</span>
                  </span>
                </div>
              )}

              {/* Top Overlay Controls: Grade 3x3 (left) & Ver Original (right) */}
              {!processing && previewSrc && (
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => setShowReviewGrid((v) => !v)}
                    className={`pointer-events-auto px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 border transition-colors ${
                      showReviewGrid
                        ? 'bg-[#2D1C15]/80 text-[#F0B41E] border-[#F0B41E]/40'
                        : 'bg-[#2D1C15]/65 text-[#FAF6EA] border-white/20'
                    }`}
                  >
                    <Grid className="w-3.5 h-3.5" />
                    <span>Grade</span>
                  </button>

                  {originalResult && preset !== 'original' && (
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => setShowOriginalCompare((v) => !v)}
                      className="pointer-events-auto px-2.5 py-1.5 rounded-lg bg-[#2D1C15]/80 hover:bg-[#2D1C15] text-[#FAF6EA] text-[11px] font-bold inline-flex items-center gap-1.5 border border-white/20"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#F0B41E]" />
                      <span>
                        {showOriginalCompare ? 'Vendo: Original' : 'Ver Original'}
                      </span>
                    </button>
                  )}
                </div>
              )}

              {currentResult && !processing && (
                <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
                  <span className="px-2.5 py-1 rounded-md bg-[#2D1C15]/82 text-[#FAF6EA] text-[10.5px] font-bold inline-flex items-center gap-1">
                    <Move className="w-3 h-3 text-[#F0B41E]" />
                    <span>
                      {hasOrientationEdits
                        ? `${Math.round(totalRotationDeg)}° · ${orientation.zoom.toFixed(1)}×`
                        : 'Arraste para enquadrar'}
                    </span>
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-[#3E482A]/90 text-[#FAF6EA] text-[10.5px] font-bold font-price tabular-nums">
                    {currentResult.sizeLabel} · WebP
                  </span>
                </div>
              )}
            </div>

            {/* Quick Studio Controls: 5 compact icon/label buttons */}
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-2 space-y-2">
              <div className="grid grid-cols-5 gap-1.5">
                <button
                  type="button"
                  disabled={processing || confirming}
                  onClick={() => handleRotateStep(-90)}
                  title="Girar 90° à esquerda"
                  aria-label="Girar 90 graus à esquerda"
                  className="min-h-[36px] px-1.5 rounded-lg bg-[#F8F2EA] hover:bg-[#EFE6D8] border border-[#2D1C15]/14 text-[#2D1C15] text-[10.5px] font-bold inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                  <span>-90°</span>
                </button>

                <button
                  type="button"
                  disabled={processing || confirming}
                  onClick={() => handleRotateStep(90)}
                  title="Girar 90° à direita"
                  aria-label="Girar 90 graus à direita"
                  className="min-h-[36px] px-1.5 rounded-lg bg-[#F8F2EA] hover:bg-[#EFE6D8] border border-[#2D1C15]/14 text-[#2D1C15] text-[10.5px] font-bold inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <RotateCw className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                  <span>+90°</span>
                </button>

                <button
                  type="button"
                  disabled={processing || confirming}
                  onClick={() =>
                    setOrientation((prev) => ({ ...prev, flipX: !prev.flipX }))
                  }
                  title="Espelhar horizontalmente"
                  aria-label="Espelhar horizontalmente"
                  className={`min-h-[36px] px-1.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 transition-colors ${
                    orientation.flipX
                      ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#F8F2EA] hover:bg-[#EFE6D8] border-[#2D1C15]/14 text-[#2D1C15]'
                  }`}
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Espelhar</span>
                </button>

                <button
                  type="button"
                  disabled={processing || confirming}
                  onClick={() => {
                    setShowFineSliders((v) => !v);
                  }}
                  title="Ajuste fino de inclinação e zoom"
                  aria-label="Ajuste fino de nível e zoom"
                  className={`min-h-[36px] px-1.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 transition-colors ${
                    showFineSliders ||
                    Math.abs(orientation.fineAngle) >= 0.5 ||
                    orientation.zoom > 1.01
                      ? 'bg-[#2D1C15] border-[#2D1C15] text-[#F0B41E]'
                      : 'bg-[#F8F2EA] hover:bg-[#EFE6D8] border-[#2D1C15]/14 text-[#2D1C15]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                  <span>Nível</span>
                </button>

                <button
                  type="button"
                  disabled={processing || confirming}
                  onClick={() =>
                    setOrientation((prev) => ({
                      ...prev,
                      focusVignette: !prev.focusVignette,
                    }))
                  }
                  title="Foco seletivo no prato central"
                  aria-label="Ativar foco seletivo no centro do prato"
                  className={`min-h-[36px] px-1.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 transition-colors ${
                    orientation.focusVignette
                      ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#F8F2EA] hover:bg-[#EFE6D8] border-[#2D1C15]/14 text-[#2D1C15]'
                  }`}
                >
                  <Focus className="w-3.5 h-3.5 shrink-0" />
                  <span>Foco</span>
                </button>
              </div>

              {/* Expandable Fine Horizon Level & Zoom Precision Controls */}
              {showFineSliders && (
                <div className="pt-2 border-t border-[#2D1C15]/10 space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {/* Horizon Straightening (-15° to +15°) */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10.5px]">
                        <span className="font-bold text-[#2D1C15] inline-flex items-center gap-1">
                          <Compass className="w-3 h-3 text-[#3E482A]" />
                          <span>Inclinação fina</span>
                        </span>
                        <span className="font-price tabular-nums font-bold text-[#3E482A]">
                          {orientation.fineAngle > 0
                            ? `+${orientation.fineAngle}°`
                            : `${orientation.fineAngle}°`}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-15}
                        max={15}
                        step={0.5}
                        value={orientation.fineAngle}
                        onChange={(e) =>
                          setOrientation((prev) => ({
                            ...prev,
                            fineAngle: Number(e.target.value),
                          }))
                        }
                        aria-label="Inclinação fina da foto em graus"
                        className="w-full accent-[#3E482A] h-1.5 cursor-pointer"
                      />
                    </div>

                    {/* Zoom (1.0x to 2.2x) */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10.5px]">
                        <span className="font-bold text-[#2D1C15] inline-flex items-center gap-1">
                          <ZoomIn className="w-3 h-3 text-[#3E482A]" />
                          <span>Aproximar (Zoom)</span>
                        </span>
                        <span className="font-price tabular-nums font-bold text-[#3E482A]">
                          {orientation.zoom.toFixed(2)}×
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={2.2}
                        step={0.05}
                        value={orientation.zoom}
                        onChange={(e) => handleZoomChange(Number(e.target.value))}
                        aria-label="Zoom da foto do prato"
                        className="w-full accent-[#3E482A] h-1.5 cursor-pointer"
                      />
                    </div>
                  </div>

                  {hasOrientationEdits && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setOrientation(DEFAULT_ORIENTATION_TRANSFORM)}
                        className="text-[11px] font-bold text-[#6B4D3E] hover:text-[#2D1C15] underline underline-offset-2"
                      >
                        Restaurar ajustes originais
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 3 Symmetrical Auto-Treatment Presets (100% Free) */}
            <div className="grid grid-cols-3 gap-1.5">
              {PRESET_OPTIONS.map((opt) => {
                const active = preset === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={processing || confirming}
                    onClick={() => void handleSelectPreset(opt.id)}
                    className={`min-h-[48px] px-2 py-1.5 rounded-lg border text-center transition-colors flex flex-col items-center justify-center ${
                      active
                        ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                        : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#EFE6D8]'
                    }`}
                  >
                    <span className="text-[11px] font-extrabold leading-tight inline-flex items-center gap-1">
                      {opt.id === 'vitrine' && <Sparkles className="w-3 h-3 shrink-0" />}
                      {opt.id === 'claro' && <Sun className="w-3 h-3 shrink-0" />}
                      <span>{opt.label}</span>
                    </span>
                    <span
                      className={`text-[9.5px] mt-0.5 leading-tight ${
                        active ? 'text-[#FAF6EA]/80' : 'text-[#6B4D3E]'
                      }`}
                    >
                      {opt.hint}
                    </span>
                  </button>
                );
              })}
            </div>

            {currentResult && currentResult.autoBrightnessLiftPct > 0 && preset !== 'original' && (
              <p className="text-[11px] text-[#3E482A] font-semibold bg-[#EEF3EB] border border-[#3E482A]/25 rounded-lg px-2.5 py-1.5 text-center">
                Luminosidade ajustada automaticamente (+{currentResult.autoBrightnessLiftPct}%) para equilibrar a luz da cozinha.
              </p>
            )}

            {/* Final Symmetrical Action Footer */}
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                disabled={confirming}
                onClick={() => {
                  setStage('camera');
                  setEnhancedCache({});
                  setOrientation(DEFAULT_ORIENTATION_TRANSFORM);
                  setErrorMsg(null);
                }}
                className="min-h-[44px] px-3 rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/18 hover:bg-[#EFE6D8] text-[#2D1C15] text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Tirar Outra</span>
              </button>

              <button
                type="button"
                disabled={processing || confirming || !currentResult}
                onClick={() => void handleConfirmPhoto()}
                className="min-h-[44px] px-3 rounded-xl bg-[#3E482A] hover:bg-[#4B5733] text-[#FAF6EA] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>{confirming ? 'Salvando...' : 'Usar na Vitrine'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

import React, { useEffect, useRef, useState } from 'react';
import {
  Clock,
  LayoutGrid,
  List,
  Maximize2,
  Minimize2,
  Moon,
  MoreVertical,
  Sun,
  Type,
  X,
} from 'lucide-react';

import {
  type AppThemeMode,
  applyAppTheme,
  readStoredAppTheme,
} from '../../utils/appTheme';

export type PortalReadingScale = 'standard' | 'large' | 'extra_large';
export type PortalLayoutMode = 'grid' | 'list';
export type PortalThemeMode = AppThemeMode;

const PORTAL_READING_STORAGE_KEY = 'farofa_portal_reading_scale';
const PORTAL_LAYOUT_STORAGE_KEY = 'farofa_portal_layout_mode';
const PORTAL_LAYOUT_EVENT = 'farofa:portal-layout-mode-change';

export const readStoredPortalTheme = (): PortalThemeMode => readStoredAppTheme();

export const savePortalTheme = (theme: PortalThemeMode): void => {
  applyAppTheme(theme);
};

export const readStoredPortalReadingScale = (): PortalReadingScale => {
  try {
    const stored = window.localStorage.getItem(PORTAL_READING_STORAGE_KEY);
    if (stored === 'standard' || stored === 'large' || stored === 'extra_large') {
      return stored;
    }
  } catch {
    // ignore storage errors
  }
  return 'large';
};

export const savePortalReadingScale = (scale: PortalReadingScale): void => {
  try {
    window.localStorage.setItem(PORTAL_READING_STORAGE_KEY, scale);
  } catch {
    // ignore storage errors
  }
};

export const readStoredPortalLayoutMode = (): PortalLayoutMode => {
  try {
    const stored = window.localStorage.getItem(PORTAL_LAYOUT_STORAGE_KEY);
    if (stored === 'grid' || stored === 'list') {
      return stored;
    }
  } catch {
    // ignore storage errors
  }
  return 'grid';
};

export const savePortalLayoutMode = (mode: PortalLayoutMode): void => {
  try {
    window.localStorage.setItem(PORTAL_LAYOUT_STORAGE_KEY, mode);
    window.dispatchEvent(
      new CustomEvent<PortalLayoutMode>(PORTAL_LAYOUT_EVENT, { detail: mode })
    );
  } catch {
    // ignore storage errors
  }
};

export const usePortalLayoutMode = (): [
  PortalLayoutMode,
  (mode: PortalLayoutMode) => void,
] => {
  const [mode, setMode] = useState<PortalLayoutMode>(() =>
    typeof window !== 'undefined' ? readStoredPortalLayoutMode() : 'grid'
  );

  useEffect(() => {
    const handleEvent = (event: Event) => {
      const custom = event as CustomEvent<PortalLayoutMode>;
      if (custom.detail === 'grid' || custom.detail === 'list') {
        setMode(custom.detail);
      }
    };
    window.addEventListener(PORTAL_LAYOUT_EVENT, handleEvent);
    return () => window.removeEventListener(PORTAL_LAYOUT_EVENT, handleEvent);
  }, []);

  const updateMode = (nextMode: PortalLayoutMode) => {
    setMode(nextMode);
    savePortalLayoutMode(nextMode);
  };

  return [mode, updateMode];
};

export interface VisualAccessibilityMenuProps {
  readingScale: PortalReadingScale;
  onChangeScale: (scale: PortalReadingScale) => void;
  focusMode?: boolean;
  onToggleFocusMode?: () => void;
  layoutMode?: PortalLayoutMode;
  onChangeLayoutMode?: (mode: PortalLayoutMode) => void;
  compactMode?: boolean;
  onToggleCompactMode?: () => void;
  portalTheme?: PortalThemeMode;
  onChangePortalTheme?: (theme: PortalThemeMode) => void;
  variant?: 'admin' | 'developer';
  triggerAriaLabel?: string;
  triggerTitle?: string;
  menuTitle?: string;
  darkTrigger?: boolean;
  showTriggerLabel?: boolean;
  alwaysShowLabel?: boolean;
  /** Optional contextual controls & secondary tools tucked cleanly inside the ⋮ menu */
  extraContent?: React.ReactNode | ((closeMenu: () => void) => React.ReactNode);
}

/**
 * Compact vertical three-dots (`⋮`) overflow menu for visual accessibility controls
 * (A / A+ / A++, theme, layout grid/list, reading focus, compact density)
 * plus optional grouped secondary tools.
 */
export const VisualAccessibilityMenu: React.FC<VisualAccessibilityMenuProps> = ({
  readingScale,
  onChangeScale,
  focusMode,
  onToggleFocusMode,
  layoutMode,
  onChangeLayoutMode,
  compactMode,
  onToggleCompactMode,
  portalTheme,
  onChangePortalTheme,
  variant = 'admin',
  triggerAriaLabel = 'Opções, ferramentas e acessibilidade',
  triggerTitle = 'Opções, ferramentas e acessibilidade',
  menuTitle = 'Opções & Acessibilidade',
  darkTrigger = false,
  showTriggerLabel = false,
  alwaysShowLabel = false,
  extraContent,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isDev = variant === 'developer';

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const activeBtnClass = isDev
    ? 'bg-[#2D1C15] text-[#F0B41E]'
    : 'bg-[#3E482A] text-[#FAF6EA]';

  const idleBtnClass =
    'bg-[#F8F2EA]/70 text-[#2D1C15] hover:bg-[#EFE7DC]';

  const closeMenu = () => setOpen(false);
  const resolvedExtraContent =
    typeof extraContent === 'function' ? extraContent(closeMenu) : extraContent;

  return (
    <div ref={containerRef} className="relative inline-flex items-center shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={triggerAriaLabel}
        title={triggerTitle}
        className={`min-h-[36px] ${
          showTriggerLabel ? 'px-2 gap-1' : 'min-w-[36px]'
        } inline-flex items-center justify-center rounded-md transition-colors whitespace-nowrap ${
          open
            ? isDev
              ? 'bg-[#2D1C15] text-[#F0B41E]'
              : 'bg-[#3E482A] text-[#FAF6EA]'
            : darkTrigger
              ? 'text-[#FDF7ED] hover:bg-[#FDF7ED]/12'
              : 'text-[#2D1C15] hover:bg-[#2D1C15]/8'
        }`}
      >
        {showTriggerLabel && (
          <span
            className={`text-[11px] font-semibold tracking-tight ${
              alwaysShowLabel ? 'inline' : 'hidden sm:inline'
            }`}
          >
            Opções
          </span>
        )}
        <MoreVertical className="w-4 h-4 shrink-0" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={menuTitle}
          className="absolute right-0 top-full mt-1.5 z-50 w-72 max-w-[calc(100vw-1.5rem)] bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl shadow-[0_14px_34px_rgba(45,28,21,0.18)] p-3 space-y-3 font-brand-sans text-left text-[#2D1C15] max-h-[82dvh] overflow-y-auto"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#6B4D3E] inline-flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5 text-[#3E482A]" />
              <span>{menuTitle}</span>
            </span>
            <button
              type="button"
              onClick={closeMenu}
              aria-label="Fechar menu"
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15] -mr-1.5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Font Scale Group: A / A+ / A++ */}
          <div className="space-y-1">
            <p className="text-[10px] text-[#6B4D3E]/75">Fonte</p>
            <div
              className="grid grid-cols-3 gap-1.5"
              role="group"
              aria-label="Tamanho da fonte"
            >
              {(
                [
                  { id: 'standard', label: 'A', title: 'Letra padrão' },
                  { id: 'large', label: 'A+', title: 'Letra confortável' },
                  { id: 'extra_large', label: 'A++', title: 'Letra ampliada' },
                ] as const
              ).map((opt) => {
                const active = readingScale === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.title}
                    aria-label={opt.title}
                    aria-pressed={active}
                    onClick={() => onChangeScale(opt.id)}
                    className={`min-h-[44px] rounded-md text-xs font-bold transition-colors ${
                      active ? activeBtnClass : idleBtnClass
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Theme Switcher Group: Claro / Auto (18h–6h) / Escuro */}
          {portalTheme && onChangePortalTheme && (
            <div className="space-y-1">
              <p className="text-[10px] text-[#6B4D3E]/75">Tema</p>
              <div
                className="grid grid-cols-3 gap-1"
                role="group"
                aria-label="Tema do aplicativo"
              >
                <button
                  type="button"
                  aria-pressed={portalTheme === 'light'}
                  onClick={() => onChangePortalTheme('light')}
                  className={`min-h-[44px] px-1.5 rounded-md text-[10.5px] font-bold flex flex-col items-center justify-center gap-0.5 transition-colors ${
                    portalTheme === 'light' ? activeBtnClass : idleBtnClass
                  }`}
                >
                  <Sun className="w-3.5 h-3.5 shrink-0" />
                  <span>Claro</span>
                </button>
                <button
                  type="button"
                  aria-pressed={portalTheme === 'auto'}
                  title="Alterna automaticamente às 18h e às 6h"
                  onClick={() => onChangePortalTheme('auto')}
                  className={`min-h-[44px] px-1.5 rounded-md text-[10.5px] font-bold flex flex-col items-center justify-center gap-0.5 transition-colors ${
                    portalTheme === 'auto' ? activeBtnClass : idleBtnClass
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>18h–6h</span>
                </button>
                <button
                  type="button"
                  aria-pressed={portalTheme === 'dark'}
                  onClick={() => onChangePortalTheme('dark')}
                  className={`min-h-[44px] px-1.5 rounded-md text-[10.5px] font-bold flex flex-col items-center justify-center gap-0.5 transition-colors ${
                    portalTheme === 'dark' ? activeBtnClass : idleBtnClass
                  }`}
                >
                  <Moon className="w-3.5 h-3.5 shrink-0" />
                  <span>Escuro</span>
                </button>
              </div>
            </div>
          )}

          {/* Layout Mode Group (Grid / List) */}
          {layoutMode && onChangeLayoutMode && (
            <div className="space-y-1">
              <p className="text-[10px] text-[#6B4D3E]/75">Exibição</p>
              <div
                className="grid grid-cols-2 gap-1.5"
                role="group"
                aria-label="Formato de exibição"
              >
                <button
                  type="button"
                  aria-pressed={layoutMode === 'grid'}
                  onClick={() => onChangeLayoutMode('grid')}
                  className={`min-h-[44px] px-2.5 rounded-md text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    layoutMode === 'grid' ? activeBtnClass : idleBtnClass
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                  <span>Grade</span>
                </button>
                <button
                  type="button"
                  aria-pressed={layoutMode === 'list'}
                  onClick={() => onChangeLayoutMode('list')}
                  className={`min-h-[44px] px-2.5 rounded-md text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    layoutMode === 'list' ? activeBtnClass : idleBtnClass
                  }`}
                >
                  <List className="w-3.5 h-3.5 shrink-0" />
                  <span>Lista</span>
                </button>
              </div>
            </div>
          )}

          {/* Reading Focus & Compact Density toggles */}
          {(onToggleFocusMode || onToggleCompactMode) && (
            <div className="space-y-1.5 pt-0.5">
              {onToggleFocusMode && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleFocusMode();
                    closeMenu();
                  }}
                  aria-pressed={Boolean(focusMode)}
                  className={`w-full min-h-[44px] px-3 rounded-md text-xs font-semibold inline-flex items-center justify-between gap-2 transition-colors ${
                    focusMode ? activeBtnClass : idleBtnClass
                  }`}
                >
                  <span>{focusMode ? 'Mostrar topo' : 'Modo foco'}</span>
                  {focusMode ? (
                    <Minimize2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <Maximize2 className="w-4 h-4 shrink-0 text-[#3E482A]" />
                  )}
                </button>
              )}
              {onToggleCompactMode && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleCompactMode();
                    closeMenu();
                  }}
                  aria-pressed={Boolean(compactMode)}
                  className={`w-full min-h-[44px] px-3 rounded-md text-xs font-semibold inline-flex items-center justify-between gap-2 transition-colors ${
                    compactMode ? activeBtnClass : idleBtnClass
                  }`}
                >
                  <span>{compactMode ? 'Conforto' : 'Compacto'}</span>
                  <span className="text-[10px]">
                    {compactMode ? 'Ativo' : 'Off'}
                  </span>
                </button>
              )}
            </div>
          )}

          {resolvedExtraContent && (
            <div className="pt-2.5 border-t border-[#2D1C15]/10 space-y-2.5">
              {resolvedExtraContent}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export interface VerticalOverflowMenuProps {
  title: string;
  triggerAriaLabel: string;
  variant?: 'admin' | 'developer';
  darkTrigger?: boolean;
  align?: 'right' | 'left';
  children: (closeMenu: () => void) => React.ReactNode;
}

/**
 * Reusable vertical three-dots (`⋮`) menu for secondary tools and screen-specific
 * accessibility toggles (e.g. KDS counter zoom/sound, Dispatch street mode,
 * Orders chime/reprint, Finance exports).
 */
export const VerticalOverflowMenu: React.FC<VerticalOverflowMenuProps> = ({
  title,
  triggerAriaLabel,
  variant = 'admin',
  darkTrigger = false,
  align = 'right',
  children,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isDev = variant === 'developer';

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const closeMenu = () => setOpen(false);

  return (
    <div ref={containerRef} className="relative inline-flex items-center shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={triggerAriaLabel}
        title={title}
        className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg transition-colors shrink-0 ${
          open
            ? isDev
              ? 'bg-[#2D1C15] text-[#F0B41E]'
              : 'bg-[#3E482A] text-[#FAF6EA]'
            : darkTrigger
              ? 'text-[#FDF7ED] hover:bg-[#FDF7ED]/12'
              : 'text-[#2D1C15] hover:bg-[#2D1C15]/8 border border-[#2D1C15]/14 bg-[#FFFFFF]'
        }`}
      >
        <MoreVertical className="w-4 h-4 shrink-0" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={title}
          className={`absolute ${
            align === 'left' ? 'left-0' : 'right-0'
          } top-full mt-1.5 z-50 w-72 max-w-[calc(100vw-1.5rem)] bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl shadow-[0_14px_34px_rgba(45,28,21,0.18)] p-3 space-y-2.5 font-brand-sans text-left text-[#2D1C15] max-h-[80dvh] overflow-y-auto`}
        >
          <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#2D1C15]/10">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
              {title}
            </span>
            <button
              type="button"
              onClick={closeMenu}
              aria-label="Fechar menu"
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15] -mr-1.5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {children(closeMenu)}
        </div>
      )}
    </div>
  );
};

interface PortalReadingBarProps {
  readingScale: PortalReadingScale;
  onChangeScale: (scale: PortalReadingScale) => void;
  focusMode: boolean;
  onToggleFocusMode: () => void;
  layoutMode?: PortalLayoutMode;
  onChangeLayoutMode?: (mode: PortalLayoutMode) => void;
  portalTheme?: PortalThemeMode;
  onChangePortalTheme?: (theme: PortalThemeMode) => void;
  activeSectionLabel?: string;
  variant?: 'admin' | 'developer';
}

/**
 * Minimalist portal utility row with ALL visual accessibility and theme controls
 * (A / A+ / A++, Tema Claro/18h–6h/Escuro, Grade/Lista, Modo Foco) grouped cleanly
 * inside a single vertical three-dots (`⋮`) button.
 */
export const PortalReadingBar: React.FC<PortalReadingBarProps> = ({
  readingScale,
  onChangeScale,
  focusMode,
  onToggleFocusMode,
  layoutMode,
  onChangeLayoutMode,
  portalTheme,
  onChangePortalTheme,
  activeSectionLabel,
  variant = 'admin',
}) => {
  return (
    <div
      role="region"
      data-portal-toolbar="true"
      aria-label={
        activeSectionLabel
          ? `Controles visuais: ${activeSectionLabel}`
          : 'Controles de visualização do painel'
      }
      className="w-full max-w-full min-w-0 flex items-center justify-end gap-1 px-1 font-brand-sans"
    >
      <VisualAccessibilityMenu
        readingScale={readingScale}
        onChangeScale={onChangeScale}
        focusMode={focusMode}
        onToggleFocusMode={onToggleFocusMode}
        layoutMode={layoutMode}
        onChangeLayoutMode={onChangeLayoutMode}
        portalTheme={portalTheme}
        onChangePortalTheme={onChangePortalTheme}
        variant={variant}
        showTriggerLabel={false}
      />
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  Check,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  Save,
  X,
} from 'lucide-react';
import {
  MenuItemRecord,
  PresentationCoverId,
  SiteCmsConfig,
  SiteCmsSections,
} from '../types/order';
import {
  SCREEN_EDITABLE_TEXT_FIELDS,
  useStorefrontEdit,
} from '../context/StorefrontEditContext';
import { DEFAULT_CMS_SECTIONS } from '../data/siteCms';
import { PRESENTATION_COVERS } from '../data/presentationCovers';
import { saveMenuItem, saveSiteCms } from '../services/firestoreService';
import { compressAdminImage } from '../services/imageCompressionService';
import { PromoBadgeField } from './management/PromoBadgeField';
import { lockBodyScroll } from '../utils/bodyScrollLock';

interface StorefrontQuickEditModalProps {
  actorUid: string;
  actorName: string;
  actorEmail?: string;
  onSavedToast?: (msg: string) => void;
}

export const StorefrontQuickEditModal: React.FC<
  StorefrontQuickEditModalProps
> = ({ actorUid, actorName, actorEmail, onSavedToast }) => {
  const { enabled, activeTarget, siteCms, canEditScope, closeEditor } =
    useStorefrontEdit();

  // Item state
  const [itemName, setItemName] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemImage, setItemImage] = useState('');
  const [itemPromoBadge, setItemPromoBadge] = useState('');
  const [itemActive, setItemActive] = useState(true);
  const [imageChanged, setImageChanged] = useState(false);

  // Single text state
  const [textValue, setTextValue] = useState('');

  // Screen batch texts state
  const [batchTexts, setBatchTexts] = useState<Record<string, string>>({});

  // Cover state
  const [selectedCover, setSelectedCover] =
    useState<PresentationCoverId>('parmegiana');

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!activeTarget) return;
    setErrorMsg(null);
    setImageChanged(false);

    if (activeTarget.kind === 'item') {
      setItemName(activeTarget.item.name);
      setItemDesc(activeTarget.item.description || '');
      setItemPrice(
        Number(activeTarget.item.price || 0)
          .toFixed(2)
          .replace('.', ',')
      );
      setItemImage(activeTarget.item.image || '');
      setItemPromoBadge(activeTarget.item.promoBadge || '');
      setItemActive(activeTarget.item.active !== false);
    } else if (activeTarget.kind === 'cms_option') {
      const list = siteCms[activeTarget.listKey] || [];
      const found = list.find((o) => o.id === activeTarget.optionId);
      if (found) {
        setItemName(found.name);
        setItemDesc(found.description || '');
        setItemImage(found.image || '');
        setItemActive(found.active !== false);
      }
    } else if (activeTarget.kind === 'text') {
      const current = siteCms.sections[activeTarget.fieldKey];
      const fallback = DEFAULT_CMS_SECTIONS[activeTarget.fieldKey];
      setTextValue(
        typeof current === 'string'
          ? current
          : typeof fallback === 'string'
            ? fallback
            : ''
      );
    } else if (activeTarget.kind === 'cover') {
      setSelectedCover(siteCms.sections.presentationCoverId || 'parmegiana');
    } else if (activeTarget.kind === 'screen_texts') {
      const fields = (
        SCREEN_EDITABLE_TEXT_FIELDS[activeTarget.screen] || []
      ).filter((f) => canEditScope(f.scope));
      const initial: Record<string, string> = {};
      for (const f of fields) {
        const current = siteCms.sections[f.key];
        const fallback = DEFAULT_CMS_SECTIONS[f.key];
        initial[f.key] =
          typeof current === 'string'
            ? current
            : typeof fallback === 'string'
              ? fallback
              : '';
      }
      setBatchTexts(initial);
      setSelectedCover(siteCms.sections.presentationCoverId || 'parmegiana');
    }
  }, [activeTarget, siteCms, canEditScope]);

  useEffect(() => {
    if (!enabled || !activeTarget || typeof document === 'undefined') return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) closeEditor();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [enabled, activeTarget, saving, closeEditor]);

  if (!enabled || !activeTarget || typeof document === 'undefined') return null;

  const handlePhotoUpload = async (
    file: File | undefined,
    preset: 'dish' | 'option'
  ) => {
    if (!file) return;
    setUploading(true);
    setErrorMsg(null);
    try {
      const res = await compressAdminImage(file, { preset });
      setItemImage(res.dataUrl);
      setImageChanged(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Não foi possível processar a imagem.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      if (activeTarget.kind === 'item') {
        const cleanName = itemName.trim();
        if (!cleanName) {
          setErrorMsg('Informe o nome do item.');
          setSaving(false);
          return;
        }
        const parsedPrice = Number(
          itemPrice.replace(/\./g, '').replace(',', '.').trim()
        );
        if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
          setErrorMsg('Informe um preço válido (ex.: 24,99).');
          setSaving(false);
          return;
        }

        const updated: MenuItemRecord = {
          ...activeTarget.item,
          name: cleanName,
          description: itemDesc.trim(),
          price: parsedPrice,
          image: itemImage.trim() || activeTarget.item.image,
          promoBadge: itemPromoBadge.trim(),
          active: itemActive,
        };
        await saveMenuItem(
          updated,
          imageChanged
            ? {
                changed: true,
                uid: actorUid,
                name: actorName,
                email: actorEmail,
              }
            : undefined
        );
        onSavedToast?.(`"${cleanName}" atualizado na vitrine.`);
        closeEditor();
      } else if (activeTarget.kind === 'cms_option') {
        const cleanName = itemName.trim();
        if (!cleanName) {
          setErrorMsg('Informe o nome da opção.');
          setSaving(false);
          return;
        }
        const listKey = activeTarget.listKey;
        const nextCms: Omit<SiteCmsConfig, 'updatedAtMs'> = {
          sections: siteCms.sections,
          riceOptions:
            listKey === 'riceOptions'
              ? siteCms.riceOptions.map((o) =>
                  o.id === activeTarget.optionId
                    ? {
                        ...o,
                        name: cleanName,
                        description: itemDesc.trim(),
                        image: itemImage.trim() || o.image,
                        active: itemActive,
                      }
                    : o
                )
              : siteCms.riceOptions,
          garnishOptions:
            listKey === 'garnishOptions'
              ? siteCms.garnishOptions.map((o) =>
                  o.id === activeTarget.optionId
                    ? {
                        ...o,
                        name: cleanName,
                        description: itemDesc.trim(),
                        image: itemImage.trim() || o.image,
                        active: itemActive,
                      }
                    : o
                )
              : siteCms.garnishOptions,
          accompanimentOptions:
            listKey === 'accompanimentOptions'
              ? siteCms.accompanimentOptions.map((o) =>
                  o.id === activeTarget.optionId
                    ? {
                        ...o,
                        name: cleanName,
                        description: itemDesc.trim(),
                        image: itemImage.trim() || o.image,
                        active: itemActive,
                      }
                    : o
                )
              : siteCms.accompanimentOptions,
          customFields: siteCms.customFields || [],
        };
        await saveSiteCms(nextCms, actorUid);
        onSavedToast?.(`"${cleanName}" atualizado na vitrine.`);
        closeEditor();
      } else if (activeTarget.kind === 'text') {
        const nextSections: SiteCmsSections = {
          ...siteCms.sections,
          [activeTarget.fieldKey]: textValue.trim(),
        };
        await saveSiteCms(
          {
            sections: nextSections,
            riceOptions: siteCms.riceOptions,
            garnishOptions: siteCms.garnishOptions,
            accompanimentOptions: siteCms.accompanimentOptions,
            customFields: siteCms.customFields || [],
          },
          actorUid
        );
        onSavedToast?.('Texto atualizado na vitrine.');
        closeEditor();
      } else if (activeTarget.kind === 'cover') {
        await saveSiteCms(
          {
            sections: {
              ...siteCms.sections,
              presentationCoverId: selectedCover,
            },
            riceOptions: siteCms.riceOptions,
            garnishOptions: siteCms.garnishOptions,
            accompanimentOptions: siteCms.accompanimentOptions,
            customFields: siteCms.customFields || [],
          },
          actorUid
        );
        onSavedToast?.('Capa da tela inicial atualizada.');
        closeEditor();
      } else if (activeTarget.kind === 'screen_texts') {
        const nextSections: SiteCmsSections = {
          ...siteCms.sections,
          ...(activeTarget.screen === 'presentation'
            ? { presentationCoverId: selectedCover }
            : {}),
        };
        for (const [k, val] of Object.entries(batchTexts)) {
          (nextSections as unknown as Record<string, unknown>)[k] = val.trim();
        }
        await saveSiteCms(
          {
            sections: nextSections,
            riceOptions: siteCms.riceOptions,
            garnishOptions: siteCms.garnishOptions,
            accompanimentOptions: siteCms.accompanimentOptions,
            customFields: siteCms.customFields || [],
          },
          actorUid
        );
        onSavedToast?.('Textos desta tela salvos na vitrine.');
        closeEditor();
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar a alteração. Tente novamente.'
      );
    } finally {
      setSaving(false);
    }
  };

  const modalTitle =
    activeTarget.kind === 'item'
      ? `Editar Item · ${activeTarget.item.name}`
      : activeTarget.kind === 'cms_option'
        ? `Editar Opção · ${itemName || 'Montagem'}`
        : activeTarget.kind === 'text'
          ? activeTarget.label
          : activeTarget.kind === 'cover'
            ? 'Foto de Capa da Tela Inicial'
            : 'Textos Editáveis desta Tela';

  const screenFields =
    activeTarget.kind === 'screen_texts'
      ? (SCREEN_EDITABLE_TEXT_FIELDS[activeTarget.screen] || []).filter((f) =>
          canEditScope(f.scope)
        )
      : [];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="storefront-quick-edit-title"
      className="fixed inset-0 z-[140] bg-[#1C1917]/75 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4 font-brand-sans"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) closeEditor();
      }}
    >
      <form
        onSubmit={handleSave}
        className="w-full max-w-lg max-h-[90dvh] bg-[#FCFBF8] border border-[#E5E0D5] rounded-xl shadow-[0_24px_60px_rgba(28,25,23,0.32)] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-[#FFFFFF] border-b border-[#E5E0D5] px-4 py-3 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h2
              id="storefront-quick-edit-title"
              className="text-sm sm:text-base font-extrabold text-[#1C1917] truncate"
            >
              {modalTitle}
            </h2>
            <p className="text-[11px] text-[#57534E]">
              Edição rápida pela vitrine · só aplica quando você clicar em Salvar
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={closeEditor}
            aria-label="Fechar editor rápido"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#57534E] hover:text-[#1C1917]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-3.5">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg bg-[#FEF2F2] border border-[#FCA5A5] px-3 py-2 text-xs font-semibold text-[#991B1B]"
            >
              {errorMsg}
            </div>
          )}

          {(activeTarget.kind === 'item' ||
            activeTarget.kind === 'cms_option') && (
            <>
              {/* Photo + Upload */}
              <div className="flex items-center gap-3">
                <div className="w-20 h-20 rounded-lg overflow-hidden border border-[#2D1C15]/15 bg-[#F5EDE3] shrink-0">
                  {itemImage ? (
                    <img
                      src={itemImage}
                      alt={itemName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : null}
                </div>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <label
                    className={`min-h-[38px] px-3 rounded-[5px] bg-[#3E482A] hover:bg-[#4B5733] text-[#FAF6EA] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      uploading ? 'opacity-60 pointer-events-none' : ''
                    }`}
                  >
                    <Camera className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {uploading ? 'Processando foto...' : 'Trocar foto'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      disabled={uploading || saving}
                      onChange={(e) => {
                        void handlePhotoUpload(
                          e.target.files?.[0],
                          activeTarget.kind === 'item' ? 'dish' : 'option'
                        );
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <p className="text-[11px] text-[#57534E]">
                    Compressão automática para carregar rápido no celular.
                  </p>
                </div>
              </div>

              {/* Name */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#2D1C15]">
                  Nome exibido na vitrine
                </label>
                <input
                  type="text"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  maxLength={90}
                  required
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/18 text-sm text-[#1C1917] focus:outline-none focus:border-[#3E482A]"
                />
              </div>

              {/* Price (only for MenuItemRecord) */}
              {activeTarget.kind === 'item' && (
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#2D1C15]">
                    Preço (R$)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value)}
                    placeholder="24,99"
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/18 text-sm font-price font-bold text-[#1C1917] focus:outline-none focus:border-[#3E482A]"
                  />
                </div>
              )}

              {/* Description */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#2D1C15]">
                  Descrição
                </label>
                <textarea
                  rows={2}
                  value={itemDesc}
                  onChange={(e) => setItemDesc(e.target.value)}
                  maxLength={240}
                  className="w-full px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/18 text-sm text-[#1C1917] focus:outline-none focus:border-[#3E482A]"
                />
              </div>

              {/* Optional Highlight Badge (only for MenuItemRecord) */}
              {activeTarget.kind === 'item' && (
                <PromoBadgeField
                  value={itemPromoBadge}
                  onChange={setItemPromoBadge}
                  compact
                />
              )}

              {/* Availability toggle */}
              <div className="flex items-center justify-between gap-3 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/12 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#1C1917]">
                    Disponibilidade agora
                  </p>
                  <p className="text-[11px] text-[#57534E]">
                    {itemActive
                      ? 'Visível para clientes pedirem'
                      : 'Pausado (em falta) na vitrine'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setItemActive((prev) => !prev)}
                  className={`min-h-[36px] px-3 rounded-[5px] text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors ${
                    itemActive
                      ? 'bg-[#EEF3EB] border border-[#3E482A]/35 text-[#3E482A]'
                      : 'bg-[#FEF2F2] border border-[#FCA5A5] text-[#991B1B]'
                  }`}
                >
                  {itemActive ? (
                    <>
                      <PlayCircle className="w-3.5 h-3.5" />
                      <span>Ativo</span>
                    </>
                  ) : (
                    <>
                      <PauseCircle className="w-3.5 h-3.5" />
                      <span>Pausado</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}

          {activeTarget.kind === 'text' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-[#2D1C15]">
                  Texto exibido
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const fallback = DEFAULT_CMS_SECTIONS[activeTarget.fieldKey];
                    if (typeof fallback === 'string') setTextValue(fallback);
                  }}
                  className="text-[11px] font-semibold text-[#57534E] hover:text-[#1C1917] inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Restaurar padrão</span>
                </button>
              </div>
              {activeTarget.multiline ? (
                <textarea
                  rows={3}
                  value={textValue}
                  onChange={(e) => setTextValue(e.target.value)}
                  maxLength={280}
                  className="w-full px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/18 text-sm text-[#1C1917] focus:outline-none focus:border-[#3E482A]"
                />
              ) : (
                <input
                  type="text"
                  value={textValue}
                  onChange={(e) => setTextValue(e.target.value)}
                  maxLength={140}
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/18 text-sm text-[#1C1917] focus:outline-none focus:border-[#3E482A]"
                />
              )}
              <p className="text-[11px] text-[#6B4D3E] text-right font-price tabular-nums">
                {textValue.length} caracteres
              </p>
            </div>
          )}

          {(activeTarget.kind === 'cover' ||
            (activeTarget.kind === 'screen_texts' &&
              activeTarget.screen === 'presentation')) && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#2D1C15]">
                Foto de capa da tela inicial
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PRESENTATION_COVERS.map((cov) => {
                  const active = selectedCover === cov.id;
                  return (
                    <button
                      key={cov.id}
                      type="button"
                      onClick={() => setSelectedCover(cov.id)}
                      className={`rounded-lg overflow-hidden border text-left transition-all ${
                        active
                          ? 'border-[#3E482A] ring-2 ring-[#3E482A]/35 bg-[#EEF3EB]'
                          : 'border-[#2D1C15]/15 bg-[#FFFFFF] hover:border-[#3E482A]/50'
                      }`}
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden bg-[#F5EDE3] relative">
                        <img
                          src={cov.src}
                          alt={cov.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        {active && (
                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#3E482A] text-[#FAF6EA] flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <p className="px-2 py-1.5 text-[11px] font-bold text-[#1C1917] truncate">
                        {cov.shortLabel}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTarget.kind === 'screen_texts' && (
            <div className="space-y-3">
              {screenFields.map((field) => (
                <div key={field.key} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-[#2D1C15]">
                      {field.label}
                    </label>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B4D3E]">
                      {field.scope === 'dev' ? 'DEV' : 'ADM/DEV'}
                    </span>
                  </div>
                  {field.multiline ? (
                    <textarea
                      rows={2}
                      value={batchTexts[field.key] ?? ''}
                      onChange={(e) =>
                        setBatchTexts((prev) => ({
                          ...prev,
                          [field.key]: e.target.value,
                        }))
                      }
                      maxLength={280}
                      className="w-full px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/18 text-sm text-[#1C1917] focus:outline-none focus:border-[#3E482A]"
                    />
                  ) : (
                    <input
                      type="text"
                      value={batchTexts[field.key] ?? ''}
                      onChange={(e) =>
                        setBatchTexts((prev) => ({
                          ...prev,
                          [field.key]: e.target.value,
                        }))
                      }
                      maxLength={140}
                      className="w-full min-h-[40px] px-3 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/18 text-sm text-[#1C1917] focus:outline-none focus:border-[#3E482A]"
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-[#FFFFFF] border-t border-[#E5E0D5] px-4 py-3 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            disabled={saving}
            onClick={closeEditor}
            className="min-h-[40px] px-4 rounded-[5px] bg-[#FFFFFF] border border-[#2D1C15]/20 hover:bg-[#F8F2EA] text-xs font-bold text-[#2D1C15]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving || uploading}
            className="min-h-[40px] px-4 rounded-[5px] bg-[#3E482A] hover:bg-[#4B5733] text-[#FAF6EA] text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Salvando...' : 'Salvar na Vitrine'}</span>
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
};

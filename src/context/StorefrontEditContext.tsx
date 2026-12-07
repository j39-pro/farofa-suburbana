import React, { createContext, useContext } from 'react';
import { Image as ImageIcon, Pencil } from 'lucide-react';
import {
  MenuItemRecord,
  ScreenId,
  SiteCmsConfig,
  SiteCmsSections,
} from '../types/order';
import { DEFAULT_CMS_SECTIONS } from '../data/siteCms';

export type StorefrontEditRole = 'admin' | 'dev';
export type StorefrontEditScope = 'adm' | 'dev';

export interface EditableTextFieldDef {
  key: keyof SiteCmsSections;
  label: string;
  scope: StorefrontEditScope;
  multiline?: boolean;
  hint?: string;
}

export const SCREEN_EDITABLE_TEXT_FIELDS: Partial<
  Record<ScreenId, EditableTextFieldDef[]>
> = {
  presentation: [
    {
      key: 'presentationSlogan',
      label: 'Frase principal da capa (Slogan)',
      scope: 'adm',
      multiline: true,
    },
    {
      key: 'presentationCtaLabel',
      label: 'Texto do botão principal (CTA)',
      scope: 'dev',
    },
  ],
  menu_main: [
    {
      key: 'menuTitle',
      label: 'Título do Cardápio Principal',
      scope: 'adm',
    },
    {
      key: 'menuSubtitle',
      label: 'Subtítulo do Cardápio Principal',
      scope: 'adm',
      multiline: true,
    },
    {
      key: 'menuAlmocoTitle',
      label: 'Título do Card de Almoço',
      scope: 'adm',
    },
    {
      key: 'menuPorcoesTitle',
      label: 'Título do Card de Porções & Adicionais',
      scope: 'adm',
    },
    {
      key: 'menuBebidasTitle',
      label: 'Título do Card de Bebidas',
      scope: 'adm',
    },
  ],
  almoco_pratos: [
    {
      key: 'pratosTitle',
      label: 'Título da Tela de Pratos',
      scope: 'adm',
    },
    {
      key: 'pratosSubtitle',
      label: 'Subtítulo da Tela de Pratos',
      scope: 'adm',
      multiline: true,
    },
    {
      key: 'pratoDoDiaBadge',
      label: 'Selo do Prato do Dia',
      scope: 'adm',
    },
    {
      key: 'bovinoCarouselTitle',
      label: 'Título da Seção Bovinos',
      scope: 'adm',
    },
    {
      key: 'frangoCarouselTitle',
      label: 'Título da Seção Frango',
      scope: 'adm',
    },
    {
      key: 'peixeCarouselTitle',
      label: 'Título da Seção Peixe',
      scope: 'adm',
    },
    {
      key: 'outrosCarouselTitle',
      label: 'Título de Outros Pratos',
      scope: 'adm',
    },
  ],
  almoco_arroz: [
    {
      key: 'arrozTitle',
      label: 'Título da Etapa do Arroz',
      scope: 'dev',
    },
    {
      key: 'arrozSubtitle',
      label: 'Instrução da Etapa do Arroz',
      scope: 'dev',
      multiline: true,
    },
  ],
  almoco_guarnicao: [
    {
      key: 'guarnicaoTitle',
      label: 'Título da Etapa da Guarnição',
      scope: 'dev',
    },
    {
      key: 'guarnicaoSubtitle',
      label: 'Instrução da Etapa da Guarnição',
      scope: 'dev',
      multiline: true,
    },
  ],
  almoco_acompanhamentos: [
    {
      key: 'acompanhamentosTitle',
      label: 'Título da Etapa de Acompanhamentos',
      scope: 'dev',
    },
    {
      key: 'acompanhamentosSubtitle',
      label: 'Instrução de Acompanhamentos',
      scope: 'dev',
      multiline: true,
    },
    {
      key: 'acompanhamentosNotesLabel',
      label: 'Rótulo do Campo de Observação',
      scope: 'dev',
    },
    {
      key: 'acompanhamentosNotesPlaceholder',
      label: 'Exemplo dentro da Observação',
      scope: 'dev',
    },
    {
      key: 'acompanhamentosConfirmLabel',
      label: 'Botão de Confirmar Marmita',
      scope: 'dev',
    },
  ],
  porcoes: [
    {
      key: 'porcoesTitle',
      label: 'Título da Tela de Porções',
      scope: 'adm',
    },
    {
      key: 'porcoesSubtitle',
      label: 'Subtítulo de Porções & Bebidas',
      scope: 'adm',
      multiline: true,
    },
    {
      key: 'porcoesNotesLabel',
      label: 'Rótulo da Observação das Porções',
      scope: 'dev',
    },
    {
      key: 'porcoesNotesPlaceholder',
      label: 'Exemplo da Observação das Porções',
      scope: 'dev',
    },
  ],
  bebidas: [
    {
      key: 'bebidasTitle',
      label: 'Título da Tela de Bebidas',
      scope: 'adm',
    },
    {
      key: 'porcoesSubtitle',
      label: 'Subtítulo da Tela de Bebidas',
      scope: 'adm',
      multiline: true,
    },
  ],
  pos_selecao: [
    {
      key: 'reviewTitle',
      label: 'Título da Conferência do Carrinho',
      scope: 'dev',
    },
    {
      key: 'reviewSubtitle',
      label: 'Subtítulo da Conferência do Carrinho',
      scope: 'dev',
      multiline: true,
    },
  ],
  finalize_pedido: [
    {
      key: 'checkoutTitle',
      label: 'Título da Finalização',
      scope: 'dev',
    },
    {
      key: 'checkoutSubtitle',
      label: 'Subtítulo da Finalização',
      scope: 'dev',
    },
    {
      key: 'cutleryQuestion',
      label: 'Pergunta de Talheres',
      scope: 'dev',
    },
    {
      key: 'cutleryHelper',
      label: 'Texto auxiliar de Talheres',
      scope: 'dev',
    },
    {
      key: 'customerTitle',
      label: 'Título da Etapa de Dados do Cliente',
      scope: 'dev',
    },
    {
      key: 'serviceTitle',
      label: 'Título da Etapa Entrega / Retirada',
      scope: 'dev',
    },
    {
      key: 'paymentTitle',
      label: 'Título da Etapa de Pagamento',
      scope: 'dev',
    },
  ],
};

export type StorefrontEditTarget =
  | { kind: 'item'; item: MenuItemRecord }
  | {
      kind: 'cms_option';
      listKey: 'riceOptions' | 'garnishOptions' | 'accompanimentOptions';
      optionId: string;
    }
  | {
      kind: 'text';
      fieldKey: keyof SiteCmsSections;
      label: string;
      scope: StorefrontEditScope;
      multiline?: boolean;
    }
  | { kind: 'cover' }
  | { kind: 'screen_texts'; screen: ScreenId };

export interface StorefrontEditContextValue {
  enabled: boolean;
  role: StorefrontEditRole | null;
  activeScreen: ScreenId;
  menuItems: MenuItemRecord[];
  siteCms: SiteCmsConfig;
  activeTarget: StorefrontEditTarget | null;
  canEditScope: (scope: StorefrontEditScope) => boolean;
  openItemEditorById: (itemId: string) => void;
  openCmsOptionEditor: (
    listKey: 'riceOptions' | 'garnishOptions' | 'accompanimentOptions',
    optionId: string
  ) => void;
  openTextEditor: (
    fieldKey: keyof SiteCmsSections,
    label: string,
    scope: StorefrontEditScope,
    multiline?: boolean
  ) => void;
  openCoverEditor: () => void;
  openCurrentScreenTextsEditor: () => void;
  closeEditor: () => void;
  disableEditMode: () => void;
  returnToPanel: () => void;
}

const NOOP = () => {};

const DEFAULT_CONTEXT: StorefrontEditContextValue = {
  enabled: false,
  role: null,
  activeScreen: 'presentation',
  menuItems: [],
  siteCms: {
    sections: DEFAULT_CMS_SECTIONS,
    riceOptions: [],
    garnishOptions: [],
    accompanimentOptions: [],
    customFields: [],
  },
  activeTarget: null,
  canEditScope: () => false,
  openItemEditorById: NOOP,
  openCmsOptionEditor: NOOP,
  openTextEditor: NOOP,
  openCoverEditor: NOOP,
  openCurrentScreenTextsEditor: NOOP,
  closeEditor: NOOP,
  disableEditMode: NOOP,
  returnToPanel: NOOP,
};

export const StorefrontEditContext =
  createContext<StorefrontEditContextValue>(DEFAULT_CONTEXT);

export function useStorefrontEdit(): StorefrontEditContextValue {
  return useContext(StorefrontEditContext);
}

interface StorefrontTextEditTriggerProps {
  fieldKey: keyof SiteCmsSections;
  label: string;
  scope?: StorefrontEditScope;
  multiline?: boolean;
  className?: string;
}

/**
 * Compact inline pencil trigger for editing a storefront text field in place.
 * Returns null immediately when Storefront Edit Mode is inactive or out of role scope.
 */
export const StorefrontTextEditTrigger: React.FC<
  StorefrontTextEditTriggerProps
> = ({ fieldKey, label, scope = 'adm', multiline = false, className = '' }) => {
  const { enabled, canEditScope, openTextEditor } = useStorefrontEdit();
  if (!enabled || !canEditScope(scope)) return null;

  return (
    <span
      role="button"
      tabIndex={0}
      aria-label={`Editar texto: ${label}`}
      title={`Editar: ${label}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openTextEditor(fieldKey, label, scope, multiline);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          openTextEditor(fieldKey, label, scope, multiline);
        }
      }}
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] bg-[#1C1917] text-[#F0B41E] border border-[#F0B41E]/70 shadow-sm hover:bg-[#2D1C15] cursor-pointer text-[10px] font-extrabold uppercase tracking-wider leading-none align-middle select-none transition-colors ${className}`}
    >
      <Pencil className="w-2.5 h-2.5 shrink-0" />
      <span>Editar</span>
    </span>
  );
};

interface StorefrontItemEditTriggerProps {
  itemId: string;
  itemName?: string;
  className?: string;
}

/**
 * Compact floating edit badge for any menu item card (dish, portion, beverage).
 * Invisible to normal customers; appears only while Storefront Edit Mode is ON.
 */
export const StorefrontItemEditTrigger: React.FC<
  StorefrontItemEditTriggerProps
> = ({ itemId, itemName, className = '' }) => {
  const { enabled, openItemEditorById } = useStorefrontEdit();
  if (!enabled) return null;

  return (
    <button
      type="button"
      aria-label={`Editar item ${itemName || ''}`.trim()}
      title={`Editar ${itemName || 'item'} (foto, nome, preço, pausa)`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openItemEditorById(itemId);
      }}
      className={`inline-flex items-center gap-1 min-h-[30px] px-2 py-1 rounded-[5px] bg-[#1C1917]/95 text-[#F0B41E] border border-[#F0B41E]/80 shadow-md hover:bg-[#2D1C15] text-[10px] font-extrabold uppercase tracking-wider leading-none transition-colors ${className}`}
    >
      <Pencil className="w-3 h-3 shrink-0" />
      <span>Editar</span>
    </button>
  );
};

interface StorefrontCmsOptionEditTriggerProps {
  listKey: 'riceOptions' | 'garnishOptions' | 'accompanimentOptions';
  optionId: string;
  optionName?: string;
  className?: string;
}

export const StorefrontCmsOptionEditTrigger: React.FC<
  StorefrontCmsOptionEditTriggerProps
> = ({ listKey, optionId, optionName, className = '' }) => {
  const { enabled, openCmsOptionEditor } = useStorefrontEdit();
  if (!enabled) return null;
  if (optionId === 'sem-arroz' || optionId === 'sem-guarnicao') return null;

  return (
    <button
      type="button"
      aria-label={`Editar opção ${optionName || ''}`.trim()}
      title={`Editar ${optionName || 'opção'} (foto, nome, pausa)`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openCmsOptionEditor(listKey, optionId);
      }}
      className={`inline-flex items-center gap-1 min-h-[30px] px-2 py-1 rounded-[5px] bg-[#1C1917]/95 text-[#F0B41E] border border-[#F0B41E]/80 shadow-md hover:bg-[#2D1C15] text-[10px] font-extrabold uppercase tracking-wider leading-none transition-colors ${className}`}
    >
      <Pencil className="w-3 h-3 shrink-0" />
      <span>Editar</span>
    </button>
  );
};

export const StorefrontCoverEditTrigger: React.FC<{ className?: string }> = ({
  className = '',
}) => {
  const { enabled, canEditScope, openCoverEditor } = useStorefrontEdit();
  if (!enabled || !canEditScope('adm')) return null;

  return (
    <button
      type="button"
      aria-label="Trocar foto de capa da vitrine"
      title="Trocar foto de capa da vitrine"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openCoverEditor();
      }}
      className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 rounded-[5px] bg-[#1C1917]/95 text-[#F0B41E] border border-[#F0B41E]/80 shadow-md hover:bg-[#2D1C15] text-[10.5px] font-extrabold uppercase tracking-wider leading-none transition-colors ${className}`}
    >
      <ImageIcon className="w-3.5 h-3.5 shrink-0" />
      <span>Trocar Capa</span>
    </button>
  );
};

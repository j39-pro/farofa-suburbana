/**
 * Utilitário de compartilhamento de Mensagens de Luz & Conhecimento.
 * Permite partilhar sabedoria, saúde natural, finanças e princípios das Escrituras
 * por WhatsApp ou compartilhamento nativo do celular, sem jamais usar window.open/alert.
 */

export interface WisdomSharePayload {
  moduleTitle: string;
  chapterTitle?: string;
  lessonTitle: string;
  summary: string;
  keyInsight?: string;
  verse?: string;
  quote?: string;
  application?: string;
}

export function buildWisdomShareText(payload: WisdomSharePayload): string {
  const lines: string[] = [
    `☀️ *MENSAGEM DE LUZ & SABEDORIA*`,
    `📖 *${payload.lessonTitle}*`,
    `_${payload.moduleTitle}${payload.chapterTitle ? ` · ${payload.chapterTitle}` : ''}_`,
    '',
    payload.summary.trim(),
  ];

  if (payload.keyInsight?.trim()) {
    const cleanInsight = payload.keyInsight.trim();
    const excerpt =
      cleanInsight.length > 420
        ? `${cleanInsight.slice(0, 417).trimEnd()}...`
        : cleanInsight;
    lines.push('', `🌿 *Essência Prática:*`, excerpt);
  }

  if (payload.verse && payload.quote) {
    lines.push('', `📜 *${payload.verse}*`, `"${payload.quote.trim()}"`);
    if (payload.application?.trim()) {
      lines.push(`💡 _${payload.application.trim()}_`);
    }
  }

  lines.push(
    '',
    '—',
    '🍞 _"Nem só de pão viverá o homem, mas de toda palavra que sai da boca de Deus." (Mt 4:4)_',
    'Compartilhado via *Farofa Suburbana*'
  );

  return lines.join('\n');
}

export async function shareWisdomMessage(
  payload: WisdomSharePayload
): Promise<'shared' | 'copied' | 'failed'> {
  const text = buildWisdomShareText(payload);

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({
        title: `${payload.lessonTitle} — Mensagem de Luz`,
        text,
      });
      return 'shared';
    }
  } catch (err) {
    // User canceled native share sheet -> do not treat as hard error; fallback only if unsupported
    if (err instanceof Error && err.name === 'AbortError') {
      return 'failed';
    }
  }

  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return 'copied';
    }
  } catch {
    // Fallback below
  }

  return 'failed';
}

export function buildWisdomWhatsappHref(payload: WisdomSharePayload): string {
  return `https://wa.me/?text=${encodeURIComponent(buildWisdomShareText(payload))}`;
}

import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Download,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
  Smartphone,
} from 'lucide-react';
import { StoreSettings } from '../../types/order';
import whatsappCardPhoto from '../../assets/images/cartao_whatsapp_marmita_1795462138841.webp';
import {
  drawFarofaTwoBandWordmark,
  preloadFarofaShirtFont,
  splitFarofaBrandLines,
} from '../../utils/farofaBandLockup';

interface WhatsAppBusinessCardBuilderProps {
  storeSettings: StoreSettings;
  appPublicUrl: string;
  qrDataUrl: string;
  onFeedback?: (feedback: { type: 'ok' | 'err'; text: string }) => void;
}

type CardFormat = 'chat' | 'status';

function loadBrowserImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não foi possível carregar a imagem do cartão.'));
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
): void {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.max(dw / iw, dh / ih);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

async function renderWhatsAppCardJpeg(params: {
  format: CardFormat;
  storeSettings: StoreSettings;
  appPublicUrl: string;
  qrDataUrl: string;
}): Promise<{ dataUrl: string; blob: Blob; fileName: string }> {
  const { format, storeSettings, appPublicUrl, qrDataUrl } = params;
  const isStatus = format === 'status';
  const width = 1080;
  const height = isStatus ? 1920 : 1350;

  const [foodImg, qrImg] = await Promise.all([
    loadBrowserImage(whatsappCardPhoto),
    qrDataUrl ? loadBrowserImage(qrDataUrl).catch(() => null) : Promise.resolve(null),
    preloadFarofaShirtFont(),
  ]);

  const [brandTop, brandBottom] = splitFarofaBrandLines(storeSettings.storeName);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Navegador não suportou geração local da imagem.');
  }

  // 1. Warm linen off-white canvas background
  ctx.fillStyle = '#FBF7F0';
  ctx.fillRect(0, 0, width, height);

  // 2. Signature Two-Band Uniform Header (Mustard Yellow FAROFA + Coffee Brown SUBURBANA)
  const topSafeOffset = isStatus ? 82 : 0;
  const singleBandH = isStatus ? 96 : 80;
  const subtitleStripH = isStatus ? 46 : 40;

  if (topSafeOffset > 0) {
    ctx.fillStyle = '#2D1C15';
    ctx.fillRect(0, 0, width, topSafeOffset);
  }

  const twoBandH = drawFarofaTwoBandWordmark(ctx, {
    x: 0,
    y: topSafeOffset,
    width,
    bandHeight: singleBandH,
    topText: brandTop,
    bottomText: brandBottom,
    align: 'center',
    radius: 0,
  });

  // Crisp Olive subtitle bar directly below the two uniform bands
  ctx.fillStyle = '#3E482A';
  ctx.fillRect(0, topSafeOffset + twoBandH, width, subtitleStripH);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FAF6EA';
  ctx.font = `800 ${isStatus ? 24 : 21}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(
    (storeSettings.subtitle || 'GASTRONOMIA PERIFÉRICA').toUpperCase(),
    width / 2,
    topSafeOffset + twoBandH + subtitleStripH / 2
  );
  ctx.textBaseline = 'alphabetic';

  // 3. Pure Sharp-Cornered Real Food Photo (ZERO text or overlays covering food)
  const photoY = topSafeOffset + twoBandH + subtitleStripH;
  const photoHeight = isStatus ? 750 : 530;
  drawCoverImage(ctx, foodImg, 0, photoY, width, photoHeight);

  // Subtle dark espresso divider below photo
  ctx.fillStyle = '#2D1C15';
  ctx.fillRect(0, photoY + photoHeight, width, 6);

  // 4. Editorial Info & CTA Area
  const contentTop = photoY + photoHeight + 52;
  const padX = 64;

  // Olive tag headline
  ctx.textAlign = 'left';
  ctx.fillStyle = '#3E482A';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('SAINDO NO PONTO DA COZINHA · TEMPERO DA CASA', padX, contentTop);

  // Main simple value proposition
  ctx.fillStyle = '#2D1C15';
  ctx.font = 'bold 42px sans-serif';
  const headlineLines = wrapCanvasLines(
    ctx,
    'Monte sua marmita em segundos direto pelo nosso cardápio online.',
    width - padX * 2,
    2
  );
  headlineLines.forEach((line, idx) => {
    ctx.fillText(line, padX, contentTop + 58 + idx * 52);
  });

  const detailsTop = contentTop + 58 + headlineLines.length * 52 + (isStatus ? 36 : 20);
  const qrBoxSize = isStatus ? 268 : 232;
  const qrX = width - padX - qrBoxSize;
  const textColMaxWidth = qrImg ? qrX - padX - 36 : width - padX * 2;

  // Store details block (left column)
  const cleanHours =
    storeSettings.hours || 'Segunda a Sábado, 10:00 às 15:00';
  const cleanWhatsapp = storeSettings.whatsapp || '(21) 99171-9686';
  const cleanAddress =
    storeSettings.address || 'Av. Dom Hélder Câmara, 1501 - Jacarezinho, RJ';

  let infoY = detailsTop + 18;
  ctx.fillStyle = '#3E482A';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('HORÁRIO DE ATENDIMENTO', padX, infoY);
  infoY += 34;
  ctx.fillStyle = '#2D1C15';
  ctx.font = '600 26px sans-serif';
  const hourLines = wrapCanvasLines(ctx, cleanHours, textColMaxWidth, 2);
  hourLines.forEach((line) => {
    ctx.fillText(line, padX, infoY);
    infoY += 34;
  });

  infoY += 16;
  ctx.fillStyle = '#3E482A';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('WHATSAPP & PEDIDOS', padX, infoY);
  infoY += 34;
  ctx.fillStyle = '#2D1C15';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(cleanWhatsapp, padX, infoY);

  infoY += 46;
  ctx.fillStyle = '#3E482A';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('ENTREGA & RETIRADA', padX, infoY);
  infoY += 32;
  ctx.fillStyle = '#4F362B';
  ctx.font = '600 23px sans-serif';
  const addrLines = wrapCanvasLines(ctx, cleanAddress, textColMaxWidth, 2);
  addrLines.forEach((line) => {
    ctx.fillText(line, padX, infoY);
    infoY += 30;
  });

  // Crisp QR Code Box (right column)
  if (qrImg) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(qrX, detailsTop - 6, qrBoxSize, qrBoxSize + 52);
    ctx.strokeStyle = '#2D1C15';
    ctx.lineWidth = 3;
    ctx.strokeRect(qrX, detailsTop - 6, qrBoxSize, qrBoxSize + 52);

    ctx.drawImage(qrImg, qrX + 16, detailsTop + 10, qrBoxSize - 32, qrBoxSize - 32);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#2D1C15';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(
      'APONTE E PEÇA',
      qrX + qrBoxSize / 2,
      detailsTop + qrBoxSize + 24
    );
  }

  // 5. Institutional Olive Footer CTA Banner (safe margin for WhatsApp Status bottom UI)
  const footerHeight = isStatus ? 168 : 138;
  const footerY = height - footerHeight - (isStatus ? 120 : 38);

  ctx.fillStyle = '#3E482A';
  ctx.fillRect(padX, footerY, width - padX * 2, footerHeight);

  ctx.fillStyle = '#F0B41E';
  ctx.fillRect(padX, footerY, width - padX * 2, 8);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FAF6EA';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(
    'PEÇA PELO LINK DO CARDÁPIO DIGITAL',
    width / 2,
    footerY + (isStatus ? 68 : 58)
  );

  ctx.fillStyle = '#F0B41E';
  ctx.font = '600 24px sans-serif';
  const displayUrl = appPublicUrl.replace(/^https?:\/\//i, '');
  const shortDisplayUrl =
    displayUrl.length > 56 ? `${displayUrl.slice(0, 53)}...` : displayUrl;
  ctx.fillText(
    shortDisplayUrl,
    width / 2,
    footerY + (isStatus ? 114 : 100)
  );

  if (isStatus) {
    ctx.fillStyle = '#6B4D3E';
    ctx.font = '600 24px sans-serif';
    ctx.fillText(
      'Toque no link abaixo ou chame no WhatsApp para fazer seu pedido',
      width / 2,
      height - 52
    );
  }

  const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Falha ao gerar arquivo JPEG.'))),
      'image/jpeg',
      0.94
    );
  });

  return {
    dataUrl,
    blob,
    fileName: isStatus
      ? 'farofa-suburbana-status-whatsapp-1080x1920.jpg'
      : 'farofa-suburbana-cartao-whatsapp-1080x1350.jpg',
  };
}

export const WhatsAppBusinessCardBuilder: React.FC<WhatsAppBusinessCardBuilderProps> = ({
  storeSettings,
  appPublicUrl,
  qrDataUrl,
  onFeedback,
}) => {
  const [format, setFormat] = useState<CardFormat>('chat');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!copiedId) return;
    const t = window.setTimeout(() => setCopiedId(null), 2400);
    return () => window.clearTimeout(t);
  }, [copiedId]);

  const storeName = storeSettings.storeName || 'Farofa Suburbana';
  const storeHours =
    storeSettings.hours || 'Segunda a Sábado, 10:00 às 15:00';
  const storeWhatsapp = storeSettings.whatsapp || '(21) 99171-9686';
  const storeAddress =
    storeSettings.address || 'Av. Dom Hélder Câmara, 1501 - Jacarezinho, RJ';

  const messageTemplates = [
    {
      id: 'msg-whatsapp',
      title: 'Texto Principal · WhatsApp & Grupos',
      hint: 'Descontraído, assertivo e direto — ideal para conversas, listas de transmissão e grupos do bairro.',
      text: `🍽️ *${storeName}*\nAquele prato que resolve o seu dia inteiro — preparo na hora, porção farta e tempero fresco.\n\nEscolha sua proteína, porções ou bebidas direto no nosso app oficial (sem instalar nada):\n👉 ${appPublicUrl}\n\n⏰ ${storeHours}\n🛵 Entrega ágil ou retirada no balcão\n💳 Pix, Cartão ou Dinheiro\n📲 WhatsApp: ${storeWhatsapp}`,
    },
    {
      id: 'msg-status',
      title: 'Legenda Curta · Status do WhatsApp',
      hint: 'Para colar junto com a foto do Cartão no Status da loja entre 10h30 e 12h30.',
      text: `🍽️ Senta, respira e come bem: a cozinha da *${storeName}* já está a todo vapor!\nMonte seu pedido sem fila direto pelo link:\n👉 ${appPublicUrl}\n\n⏰ ${storeHours} · 🛵 Entrega ou retirada`,
    },
    {
      id: 'msg-novo-cliente',
      title: 'Cartão de Boas-Vindas · Novos Contatos',
      hint: 'Para enviar quando um cliente novo manda "Oi" ou salva o contato da loja.',
      text: `Olá! Que bom receber você na *${storeName}* 👋\n\nPor aqui você já confere os pratos de hoje com foto, vê a taxa exata do seu bairro e faz seu pedido em menos de 1 minuto:\n👉 ${appPublicUrl}\n\n📍 ${storeAddress}\n⏰ ${storeHours}\nQualquer dúvida, é só chamar por aqui!`,
    },
  ];

  const primaryShareText = messageTemplates[0].text;

  const handleCopy = async (id: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onFeedback?.({ type: 'ok', text: `${label} copiado — pronto para colar no WhatsApp.` });
    } catch {
      onFeedback?.({
        type: 'err',
        text: 'Não foi possível copiar automaticamente. Selecione o texto manualmente.',
      });
    }
  };

  const handleDownloadCard = async (targetFormat: CardFormat) => {
    const key = `dl-${targetFormat}`;
    setBusyAction(key);
    try {
      const { dataUrl, fileName } = await renderWhatsAppCardJpeg({
        format: targetFormat,
        storeSettings,
        appPublicUrl,
        qrDataUrl,
      });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onFeedback?.({
        type: 'ok',
        text:
          targetFormat === 'status'
            ? 'Arte para Status do WhatsApp (1080×1920) salva em JPEG pronta para postar.'
            : 'Cartão de Visita para WhatsApp (1080×1350) salvo em JPEG pronto para enviar.',
      });
    } catch (err) {
      onFeedback?.({
        type: 'err',
        text: err instanceof Error ? err.message : 'Falha ao gerar o cartão em JPEG.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleShareCard = async () => {
    setBusyAction('share');
    try {
      const { blob, fileName } = await renderWhatsAppCardJpeg({
        format,
        storeSettings,
        appPublicUrl,
        qrDataUrl,
      });
      const file = new File([blob], fileName, { type: 'image/jpeg' });
      const textToShare =
        format === 'status' ? messageTemplates[1].text : primaryShareText;

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: `${storeName} — Cartão Digital`,
          text: textToShare,
          files: [file],
        });
        onFeedback?.({
          type: 'ok',
          text: 'Cartão com foto e texto enviado para o menu de compartilhamento do celular.',
        });
        return;
      }

      // Desktop/unsupported Web Share fallback: download JPEG + copy caption
      await handleDownloadCard(format);
      await navigator.clipboard.writeText(textToShare).catch(() => null);
      onFeedback?.({
        type: 'ok',
        text: 'Cartão baixado em JPEG e texto com link copiado — agora é só anexar no WhatsApp!',
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      onFeedback?.({
        type: 'err',
        text: 'Não foi possível compartilhar direto. Use o botão "Baixar Cartão" ao lado.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div
      id="mkt-sec-cartao-whatsapp"
      className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-4 sm:p-5 shadow-[0_2px_10px_rgba(45,28,21,0.03)] space-y-5 scroll-mt-4"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[#3E482A] text-xs font-bold uppercase tracking-widest">
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>Cartão de Visita Digital · WhatsApp &amp; Status</span>
          </div>
          <h2 className="font-brand-impact text-xl sm:text-2xl tracking-wide text-[#2D1C15] uppercase leading-tight">
            Cartão Pronto com Foto, Dados &amp; Link
          </h2>
          <p className="text-xs sm:text-sm text-[#6B4D3E] leading-relaxed">
            Baixe a imagem pronta em alta definição (para conversas ou Status) e copie a descrição simples com o link do app.
          </p>
        </div>

        {/* Format switcher */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setFormat('chat')}
            className={`min-h-[44px] px-3.5 rounded-[3px] text-xs font-bold uppercase tracking-wider border transition-colors ${
              format === 'chat'
                ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                : 'bg-[#FBF7F0] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#EFE7DC]'
            }`}
          >
            WhatsApp (4:5)
          </button>
          <button
            type="button"
            onClick={() => setFormat('status')}
            className={`min-h-[44px] px-3.5 rounded-[3px] text-xs font-bold uppercase tracking-wider border transition-colors ${
              format === 'status'
                ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                : 'bg-[#FBF7F0] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#EFE7DC]'
            }`}
          >
            Status (9:16)
          </button>
        </div>
      </div>

      {/* Main Layout: Live Card Preview + Action Buttons & Ready Texts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Live Visual Business Card Preview */}
        <div className="lg:col-span-5 flex flex-col items-center gap-3">
          <div className="w-full max-w-[340px] bg-[#FBF7F0] border-2 border-[#2D1C15]/18 rounded-xl overflow-hidden shadow-[0_12px_30px_rgba(45,28,21,0.12)]">
            {/* Signature Two-Band Uniform Header (Mustard FAROFA + Coffee SUBURBANA) */}
            {(() => {
              const [previewTop, previewBottom] = splitFarofaBrandLines(storeName);
              return (
                <div className="w-full">
                  <div className="bg-[#E5A817] px-3 py-1.5 text-center">
                    <p className="font-['Merriweather',Georgia,serif] font-black text-xl sm:text-2xl tracking-[0.07em] text-[#2D1C15] uppercase leading-none">
                      {previewTop}
                    </p>
                  </div>
                  <div className="bg-[#2D1C15] px-3 py-1.5 text-center">
                    <p className="font-['Merriweather',Georgia,serif] font-black text-xl sm:text-2xl tracking-[0.07em] text-[#FAF6EA] uppercase leading-none">
                      {previewBottom}
                    </p>
                  </div>
                  <div className="bg-[#3E482A] px-3 py-1 text-center">
                    <p className="text-[9px] font-extrabold tracking-[0.18em] text-[#FAF6EA] uppercase">
                      {storeSettings.subtitle || 'Gastronomia Periférica'}
                    </p>
                  </div>
                </div>
              );
            })()}

            {/* Pure Sharp-Cornered Real Food Photograph (zero overlays on food) */}
            <div className={format === 'status' ? 'aspect-[4/3] w-full bg-[#F5EDE3]' : 'aspect-[16/11] w-full bg-[#F5EDE3]'}>
              <img
                src={whatsappCardPhoto}
                alt="Marmita caseira Farofa Suburbana com suco natural"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover rounded-none"
              />
            </div>

            {/* Crisp Editorial Details + QR Code */}
            <div className="p-3.5 space-y-3 border-t-2 border-[#2D1C15]">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#3E482A]">
                  Saindo no ponto da cozinha
                </p>
                <p className="text-sm font-extrabold text-[#2D1C15] leading-snug mt-0.5">
                  Monte sua marmita em segundos direto pelo cardápio online.
                </p>
              </div>

              <div className="flex items-start justify-between gap-2.5">
                <div className="space-y-1.5 text-[11px] text-[#2D1C15] min-w-0 flex-1">
                  <p className="flex items-start gap-1.5 leading-snug">
                    <Clock className="w-3.5 h-3.5 text-[#3E482A] shrink-0 mt-0.5" />
                    <span>{storeHours}</span>
                  </p>
                  <p className="flex items-center gap-1.5 font-bold">
                    <Phone className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                    <span>{storeWhatsapp}</span>
                  </p>
                  <p className="flex items-start gap-1.5 text-[#6B4D3E] leading-snug">
                    <MapPin className="w-3.5 h-3.5 text-[#3E482A] shrink-0 mt-0.5" />
                    <span>{storeAddress}</span>
                  </p>
                </div>

                {qrDataUrl && (
                  <div className="w-[74px] shrink-0 bg-[#FFFFFF] border border-[#2D1C15]/25 p-1 text-center">
                    <img
                      src={qrDataUrl}
                      alt="QR Code do cardápio digital"
                      className="w-full aspect-square object-contain rounded-none"
                    />
                    <p className="text-[8px] font-extrabold uppercase tracking-wider text-[#2D1C15] mt-0.5">
                      Peça no App
                    </p>
                  </div>
                )}
              </div>

              {/* Olive CTA bar */}
              <div className="bg-[#3E482A] border-t-2 border-[#F0B41E] px-3 py-2 text-center">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#FAF6EA]">
                  Peça pelo link · Sem baixar nada
                </p>
                <p className="text-[10px] font-mono text-[#F0B41E] truncate mt-0.5">
                  {appPublicUrl.replace(/^https?:\/\//i, '')}
                </p>
              </div>
            </div>
          </div>

          {/* Primary Download & Share Controls */}
          <div className="w-full max-w-[340px] space-y-2">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleShareCard()}
              className="w-full min-h-[46px] px-4 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] disabled:opacity-50 text-[#FAF6EA] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
            >
              <Share2 className="w-4 h-4 text-[#F0B41E]" />
              <span>
                {busyAction === 'share'
                  ? 'Preparando imagem...'
                  : 'Enviar Foto + Texto (WhatsApp)'}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleDownloadCard('chat')}
                className="min-h-[44px] px-3 rounded-[3px] bg-[#2D1C15] hover:bg-[#3B261D] disabled:opacity-50 text-[#F0B41E] text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>{busyAction === 'dl-chat' ? 'Gerando...' : 'Baixar 4:5'}</span>
              </button>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleDownloadCard('status')}
                className="min-h-[44px] px-3 rounded-[3px] bg-[#FBF7F0] hover:bg-[#EFE7DC] disabled:opacity-50 border border-[#2D1C15]/20 text-[#2D1C15] text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                <span>{busyAction === 'dl-status' ? 'Gerando...' : 'Baixar Status'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: 3 Simple & Functional Texts Ready to Copy / Send */}
        <div className="lg:col-span-7 space-y-3">
          <div className="space-y-0.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#3E482A]">
              Textos Simples &amp; Funcionais com Link Pronto
            </p>
            <p className="text-xs text-[#6B4D3E]">
              Escolha o modelo abaixo, copie com 1 toque ou abra direto no WhatsApp para encaminhar.
            </p>
          </div>

          {messageTemplates.map((tpl) => {
            const waHref = `https://wa.me/?text=${encodeURIComponent(tpl.text)}`;
            return (
              <div
                key={tpl.id}
                className="bg-[#FAF6EA] border border-[#2D1C15]/14 rounded-xl p-3.5 space-y-2.5"
              >
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15]">
                    {tpl.title}
                  </p>
                  <p className="text-[11px] text-[#6B4D3E] mt-0.5">{tpl.hint}</p>
                </div>

                <pre className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg p-3 text-xs text-[#2D1C15] font-brand-sans whitespace-pre-wrap leading-relaxed select-all">
                  {tpl.text}
                </pre>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopy(tpl.id, tpl.text, tpl.title)}
                    className="w-full min-w-0 min-h-[44px] px-3 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {copiedId === tpl.id ? (
                      <>
                        <Check className="w-4 h-4 shrink-0" />
                        <span className="truncate">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 shrink-0" />
                        <span className="truncate">Copiar Texto</span>
                      </>
                    )}
                  </button>

                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-w-0 min-h-[44px] px-3 rounded-[3px] bg-[#FFFFFF] hover:bg-[#EFE7DC] border border-[#2D1C15]/18 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#3E482A] shrink-0" />
                    <span className="truncate">Enviar WhatsApp</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

import React, { useId } from 'react';

export type J9TekBrandVariant = 'flat-dark' | 'flat-light' | 'metallic-dark';
export type J9TekBrandLayout = 'wordmark' | 'horizontal' | 'icon';

interface J9TekBrandLogoProps {
  variant?: J9TekBrandVariant;
  layout?: J9TekBrandLayout;
  className?: string;
  ariaLabel?: string;
}

/**
 * Custom traced geometric futuristic display glyphs ("J9 tek") matching the
 * attached J9 tek artwork (clean J with top-left flag & rounded bottom hook,
 * clean squircle 9 with diagonal leg, rounded-foot t, geometric squircle e,
 * unified tall-stem k) — zero fallback to regular system fonts.
 */
const J9_TEK_WORDMARK_PATHS = [
  // J (x: 34..122, y: 26..114)
  {
    d: 'M 72 26 H 116 Q 122 26 122 32 V 88 C 122 104 110 114 94 114 H 62 C 46 114 34 104 34 88 V 78 C 34 73 38 69 43 69 C 48 69 52 73 52 78 V 86 C 52 93 57 97 64 97 H 92 C 99 97 104 93 104 86 V 43 H 72 C 66 43 62 39 62 34.5 C 62 30 66 26 72 26 Z',
    evenOdd: false,
  },
  // 9 (x: 140..224, y: 26..114 — clean top arch, diagonal tail)
  {
    d: 'M 168 26 H 196 C 213 26 224 38 224 55 C 224 66 221 75 214 84 L 188 114 H 165 L 194 80 C 188 82 181 83 174 83 C 154 83 140 71 140 54 C 140 37 152 26 168 26 Z M 171 42 C 162 42 157 47 157 54 C 157 62 163 67 175 67 H 188 C 199 67 206 62 206 54 C 206 46 200 42 190 42 Z',
    evenOdd: true,
  },
  // t (x: 246..319, y: 30..114)
  {
    d: 'M 274 30 H 280 C 283.5 30 286 32.5 286 36 V 49 H 308 C 312.5 49 316 52.5 316 56.5 C 316 60.5 312.5 64 308 64 H 286 V 91 C 286 95.5 289.5 98 294 98 H 311 C 315.5 98 319 101.5 319 106 C 319 110.5 315.5 114 311 114 H 290 C 276 114 268 106 268 91 V 64 H 254 C 249.5 64 246 60.5 246 56.5 C 246 52.5 249.5 49 254 49 H 268 V 36 C 268 32.5 270.5 30 274 30 Z',
    evenOdd: false,
  },
  // e (x: 334..418, y: 48..114)
  {
    d: 'M 360 48 H 392 C 408 48 418 58 418 74 V 80 C 418 85 415 88 410 88 H 352 V 91 C 352 96 356 99 362 99 H 409 C 414 99 417 102 417 106.5 C 417 111 414 114 409 114 H 360 C 344 114 334 104 334 88 V 74 C 334 58 344 48 360 48 Z M 362 63 C 355 63 352 66 352 72 V 74 H 400 V 72 C 400 66 396 63 390 63 Z',
    evenOdd: true,
  },
  // k (x: 438..524, y: 22..114 — unified stem + chevron arms)
  {
    d: 'M 444 22 H 450 C 453.5 22 456 24.5 456 28 V 74 L 497 49.5 C 499.5 48 501.5 48 504 48 H 516 C 520.5 48 522.5 53 519 56 L 482 80 L 522 108 C 525.5 110.5 523.5 114 519 114 H 503 C 500 114 497.5 113 495 111 L 462 86 H 456 V 108 C 456 111.5 453.5 114 450 114 H 444 C 440.5 114 438 111.5 438 108 V 28 C 438 24.5 440.5 22 444 22 Z',
    evenOdd: false,
  },
] as const;

/**
 * Geometric split-seal J9 monogram inspired by Option 2, simplified for crisp
 * readability from 24px UI badges up to 1024px profile icons.
 */
const J9_MONOGRAM_STROKES = [
  // Left geometric J block
  'M 44 14 H 20 C 14 14 10 18 10 24 V 44 H 30 V 32 H 22',
  'M 44 26 V 76 C 44 82 40 86 34 86 H 20 C 14 86 10 82 10 76 V 58 H 24 V 72 H 32',
  // Right geometric 9 block
  'M 56 14 H 80 C 86 14 90 18 90 24 V 76 C 90 82 86 86 80 86 H 58',
  'M 90 48 H 64 C 58 48 56 44 56 39 V 29 C 56 25 58 23 64 23 H 78',
  'M 58 64 H 74',
] as const;

export function buildJ9TekSvgMarkup(
  variant: J9TekBrandVariant = 'metallic-dark',
  layout: J9TekBrandLayout = 'wordmark',
  options?: { withBackground?: boolean; uidPrefix?: string }
): string {
  const p = options?.uidPrefix || 'j9tek';
  const withBg = options?.withBackground === true;

  const isLight = variant === 'flat-light';
  const isMetallic = variant === 'metallic-dark';

  const bgFill = isLight ? '#FFFFFF' : isMetallic ? `url(#${p}-slate-bg)` : '#0D0E10';
  const primaryFill = isMetallic
    ? `url(#${p}-steel-main)`
    : isLight
      ? '#141517'
      : '#F2F4F7';
  const lineFill = isMetallic
    ? `url(#${p}-steel-line)`
    : isLight
      ? '#8C939E'
      : '#6D7480';
  const subFill = isMetallic
    ? `url(#${p}-steel-sub)`
    : isLight
      ? '#262A30'
      : '#DCE1E8';
  const filterAttr = isMetallic ? ` filter="url(#${p}-bevel-shadow)"` : '';

  const defs = `
  <defs>
    <linearGradient id="${p}-steel-main" x1="12%" y1="0%" x2="88%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="22%" stop-color="#E4E8EE"/>
      <stop offset="46%" stop-color="#B1B8C2"/>
      <stop offset="68%" stop-color="#F6F8FB"/>
      <stop offset="86%" stop-color="#AEB6C2"/>
      <stop offset="100%" stop-color="#D7DCE4"/>
    </linearGradient>
    <linearGradient id="${p}-steel-sub" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="52%" stop-color="#CFD5DE"/>
      <stop offset="100%" stop-color="#9BA3B0"/>
    </linearGradient>
    <linearGradient id="${p}-steel-line" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#9CA4B0" stop-opacity="0.25"/>
      <stop offset="15%" stop-color="#EEF2F7" stop-opacity="0.95"/>
      <stop offset="50%" stop-color="#FFFFFF" stop-opacity="1"/>
      <stop offset="85%" stop-color="#EEF2F7" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="#9CA4B0" stop-opacity="0.25"/>
    </linearGradient>
    <pattern id="${p}-brushed-grain" width="24" height="4" patternUnits="userSpaceOnUse">
      <line x1="0" y1="1" x2="24" y2="1" stroke="#FFFFFF" stroke-opacity="0.14" stroke-width="0.7"/>
      <line x1="0" y1="3" x2="24" y2="3" stroke="#111317" stroke-opacity="0.1" stroke-width="0.7"/>
    </pattern>
    <radialGradient id="${p}-slate-bg" cx="50%" cy="42%" r="70%">
      <stop offset="0%" stop-color="#292D33"/>
      <stop offset="60%" stop-color="#17191D"/>
      <stop offset="100%" stop-color="#0C0D10"/>
    </radialGradient>
    <filter id="${p}-bevel-shadow" x="-8%" y="-12%" width="118%" height="132%">
      <feDropShadow dx="0" dy="3.5" stdDeviation="3.2" flood-color="#000000" flood-opacity="0.58"/>
    </filter>
  </defs>`;

  const renderGlyphPathsSvg = () =>
    J9_TEK_WORDMARK_PATHS.map(({ d, evenOdd }) => {
      const rule = evenOdd ? ' fill-rule="evenodd"' : '';
      if (!isMetallic) {
        return `<path d="${d}"${rule} fill="${primaryFill}"/>`;
      }
      return `
        <path d="${d}"${rule} fill="#1D2025" transform="translate(1.2, 1.6)" opacity="0.55"/>
        <path d="${d}"${rule} fill="${primaryFill}" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="1"/>
        <path d="${d}"${rule} fill="url(#${p}-brushed-grain)"/>
      `;
    }).join('');

  const renderMonogramSvg = () =>
    J9_MONOGRAM_STROKES.map((d) => {
      if (!isMetallic) {
        return `<path d="${d}" fill="none" stroke="${primaryFill}" stroke-width="7.2" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      return `
        <path d="${d}" fill="none" stroke="#181B20" stroke-width="7.8" stroke-linecap="round" stroke-linejoin="round" transform="translate(1.2, 1.5)" opacity="0.55"/>
        <path d="${d}" fill="none" stroke="${primaryFill}" stroke-width="7.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${d}" fill="none" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" transform="translate(-0.7, -0.7)"/>
      `;
    }).join('');

  if (layout === 'icon') {
    const bgRect = withBg
      ? `<rect width="120" height="120" rx="22" fill="${bgFill}"/>`
      : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" role="img" aria-label="J9 tek">
  ${defs}
  ${bgRect}
  <g transform="translate(10, 10)"${filterAttr}>
    ${renderMonogramSvg()}
  </g>
</svg>`;
  }

  const wordmarkGroup = (offsetX: number, offsetY: number) => `
  <g transform="translate(${offsetX}, ${offsetY})"${filterAttr}>
    <g transform="translate(90, 29) scale(0.68)">
      ${renderGlyphPathsSvg()}
    </g>
    <rect x="38" y="122" width="484" height="2.4" rx="1.2" fill="${lineFill}"/>
    <text
      x="280"
      y="158"
      text-anchor="middle"
      font-family="'Plus Jakarta Sans', 'Montserrat', 'Segoe UI', system-ui, -apple-system, sans-serif"
      font-size="27"
      font-weight="500"
      letter-spacing="8.5"
      fill="${subFill}"
    >Design &amp; Soluções</text>
  </g>`;

  if (layout === 'horizontal') {
    const bgRect = withBg
      ? `<rect width="710" height="186" rx="18" fill="${bgFill}"/>`
      : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 710 186" width="710" height="186" role="img" aria-label="J9 tek — Design &amp; Soluções">
  ${defs}
  ${bgRect}
  <g transform="translate(36, 40) scale(1.06)"${filterAttr}>
    ${renderMonogramSvg()}
  </g>
  ${wordmarkGroup(154, 4)}
</svg>`;
  }

  // Default: 'wordmark' (Option 3 clean custom artwork)
  const bgRect = withBg
    ? `<rect width="560" height="182" rx="16" fill="${bgFill}"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 182" width="560" height="182" role="img" aria-label="J9 tek — Design &amp; Soluções">
  ${defs}
  ${bgRect}
  ${wordmarkGroup(0, 4)}
</svg>`;
}

export function downloadJ9TekSvg(
  variant: J9TekBrandVariant,
  layout: J9TekBrandLayout,
  withBackground = false
): void {
  const svg = buildJ9TekSvgMarkup(variant, layout, {
    withBackground,
    uidPrefix: `j9dl-${variant}-${layout}`,
  });
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `j9tek-${layout}-${variant}${withBackground ? '-fundo' : '-transparente'}.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadJ9TekPng(
  variant: J9TekBrandVariant,
  layout: J9TekBrandLayout,
  withBackground = false
): Promise<void> {
  const svg = buildJ9TekSvgMarkup(variant, layout, {
    withBackground,
    uidPrefix: `j9png-${variant}-${layout}`,
  });
  const width = layout === 'icon' ? 1024 : layout === 'horizontal' ? 2840 : 2240;
  const height = layout === 'icon' ? 1024 : layout === 'horizontal' ? 744 : 728;

  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Falha ao renderizar PNG da marca J9 tek.'));
      image.src = svgUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas indisponível neste navegador.');
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Falha ao exportar PNG.'))),
        'image/png'
      );
    });
    const pngUrl = URL.createObjectURL(pngBlob);
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `j9tek-${layout}-${variant}${withBackground ? '-fundo' : '-transparente'}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(pngUrl), 1500);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

export const J9TekBrandLogo: React.FC<J9TekBrandLogoProps> = ({
  variant = 'metallic-dark',
  layout = 'wordmark',
  className = 'h-10 w-auto',
  ariaLabel = 'J9 tek — Design & Soluções',
}) => {
  const reactId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const isLight = variant === 'flat-light';
  const isMetallic = variant === 'metallic-dark';

  const primaryFill = isMetallic
    ? `url(#${reactId}-steel-main)`
    : isLight
      ? '#141517'
      : '#F2F4F7';
  const lineFill = isMetallic
    ? `url(#${reactId}-steel-line)`
    : isLight
      ? '#8C939E'
      : '#6D7480';
  const subFill = isMetallic
    ? `url(#${reactId}-steel-sub)`
    : isLight
      ? '#262A30'
      : '#DCE1E8';

  const sharedDefs = (
    <defs>
      <linearGradient id={`${reactId}-steel-main`} x1="12%" y1="0%" x2="88%" y2="100%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="22%" stopColor="#E4E8EE" />
        <stop offset="46%" stopColor="#B1B8C2" />
        <stop offset="68%" stopColor="#F6F8FB" />
        <stop offset="86%" stopColor="#AEB6C2" />
        <stop offset="100%" stopColor="#D7DCE4" />
      </linearGradient>
      <linearGradient id={`${reactId}-steel-sub`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="52%" stopColor="#CFD5DE" />
        <stop offset="100%" stopColor="#9BA3B0" />
      </linearGradient>
      <linearGradient id={`${reactId}-steel-line`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#9CA4B0" stopOpacity="0.25" />
        <stop offset="15%" stopColor="#EEF2F7" stopOpacity="0.95" />
        <stop offset="50%" stopColor="#FFFFFF" stopOpacity="1" />
        <stop offset="85%" stopColor="#EEF2F7" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#9CA4B0" stopOpacity="0.25" />
      </linearGradient>
      <pattern
        id={`${reactId}-brushed-grain`}
        width="24"
        height="4"
        patternUnits="userSpaceOnUse"
      >
        <line
          x1="0"
          y1="1"
          x2="24"
          y2="1"
          stroke="#FFFFFF"
          strokeOpacity="0.14"
          strokeWidth="0.7"
        />
        <line
          x1="0"
          y1="3"
          x2="24"
          y2="3"
          stroke="#111317"
          strokeOpacity="0.1"
          strokeWidth="0.7"
        />
      </pattern>
      {isMetallic && (
        <filter id={`${reactId}-shadow`} x="-8%" y="-12%" width="118%" height="132%">
          <feDropShadow
            dx="0"
            dy="3"
            stdDeviation="2.8"
            floodColor="#000000"
            floodOpacity="0.56"
          />
        </filter>
      )}
    </defs>
  );

  const monogramBlock = (
    <>
      {J9_MONOGRAM_STROKES.map((d, idx) =>
        isMetallic ? (
          <React.Fragment key={idx}>
            <path
              d={d}
              fill="none"
              stroke="#181B20"
              strokeWidth="7.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              transform="translate(1.2, 1.5)"
              opacity="0.55"
            />
            <path
              d={d}
              fill="none"
              stroke={primaryFill}
              strokeWidth="7.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={d}
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.45"
              strokeWidth="1.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              transform="translate(-0.7, -0.7)"
            />
          </React.Fragment>
        ) : (
          <path
            key={idx}
            d={d}
            fill="none"
            stroke={primaryFill}
            strokeWidth="7.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )
      )}
    </>
  );

  const wordmarkBlock = (tx: number, ty: number) => (
    <g
      transform={`translate(${tx}, ${ty})`}
      filter={isMetallic ? `url(#${reactId}-shadow)` : undefined}
    >
      <g transform="translate(90, 29) scale(0.68)">
        {J9_TEK_WORDMARK_PATHS.map(({ d, evenOdd }, idx) =>
          isMetallic ? (
            <React.Fragment key={idx}>
              <path
                d={d}
                fillRule={evenOdd ? 'evenodd' : undefined}
                fill="#1D2025"
                transform="translate(1.2, 1.6)"
                opacity="0.55"
              />
              <path
                d={d}
                fillRule={evenOdd ? 'evenodd' : undefined}
                fill={primaryFill}
                stroke="#FFFFFF"
                strokeOpacity="0.55"
                strokeWidth="1"
              />
              <path
                d={d}
                fillRule={evenOdd ? 'evenodd' : undefined}
                fill={`url(#${reactId}-brushed-grain)`}
              />
            </React.Fragment>
          ) : (
            <path
              key={idx}
              d={d}
              fillRule={evenOdd ? 'evenodd' : undefined}
              fill={primaryFill}
            />
          )
        )}
      </g>
      <rect x="38" y="122" width="484" height="2.4" rx="1.2" fill={lineFill} />
      <text
        x="280"
        y="158"
        textAnchor="middle"
        fontFamily="'Plus Jakarta Sans', 'Montserrat', 'Segoe UI', system-ui, -apple-system, sans-serif"
        fontSize="27"
        fontWeight="500"
        letterSpacing="8.5"
        fill={subFill}
      >
        Design &amp; Soluções
      </text>
    </g>
  );

  if (layout === 'icon') {
    return (
      <svg
        viewBox="0 0 120 120"
        className={className}
        role="img"
        aria-label={ariaLabel}
      >
        {sharedDefs}
        <g
          transform="translate(10, 10)"
          filter={isMetallic ? `url(#${reactId}-shadow)` : undefined}
        >
          {monogramBlock}
        </g>
      </svg>
    );
  }

  if (layout === 'horizontal') {
    return (
      <svg
        viewBox="0 0 710 186"
        className={className}
        role="img"
        aria-label={ariaLabel}
      >
        {sharedDefs}
        <g
          transform="translate(36, 40) scale(1.06)"
          filter={isMetallic ? `url(#${reactId}-shadow)` : undefined}
        >
          {monogramBlock}
        </g>
        {wordmarkBlock(154, 4)}
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 560 182"
      className={className}
      role="img"
      aria-label={ariaLabel}
    >
      {sharedDefs}
      {wordmarkBlock(0, 4)}
    </svg>
  );
};

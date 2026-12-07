/**
 * Lightweight, real Structural Similarity Index (SSIM) calculator for comparing
 * an original image against its optimized WebP/JPEG output directly in the browser.
 *
 * Uses the standard Wang et al. (2004) luminance SSIM formulation over 8x8 blocks
 * on a normalized comparison surface (<= 256px longest edge) so it completes in
 * ~5-15ms on mobile devices without blocking the UI thread.
 */

export type SsimQualityTier = 'excelente' | 'muito_boa' | 'aceitavel' | 'atencao';

export interface SsimComparisonResult {
  /** Normalized SSIM index in [0, 1] */
  ssim: number;
  /** Fidelity percentage (0.0 - 100.0) */
  fidelityPercent: number;
  /** Structural degradation percentage (0.0 - 100.0) */
  degradationPercent: number;
  tier: SsimQualityTier;
  tierLabel: string;
  plainExplanation: string;
  sampleWidth: number;
  sampleHeight: number;
}

const C1 = (0.01 * 255) ** 2; // 6.5025
const C2 = (0.03 * 255) ** 2; // 58.5225
const MAX_SAMPLE_EDGE = 256;
const BLOCK_SIZE = 8;

function loadImageForSsim(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não foi possível carregar a imagem para análise SSIM.'));
    img.src = src;
  });
}

function drawNormalizedLuminance(
  img: HTMLImageElement,
  width: number,
  height: number
): Float32Array {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Canvas 2D indisponível para cálculo de SSIM.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const rgba = ctx.getImageData(0, 0, width, height).data;
  const pixelCount = width * height;
  const luma = new Float32Array(pixelCount);

  for (let i = 0; i < pixelCount; i += 1) {
    const off = i * 4;
    // Rec. 601 perceptual luminance
    luma[i] = 0.299 * rgba[off] + 0.587 * rgba[off + 1] + 0.114 * rgba[off + 2];
  }
  return luma;
}

function computeBlockSsim(
  lumaA: Float32Array,
  lumaB: Float32Array,
  width: number,
  height: number
): number {
  const blocksX = Math.max(1, Math.floor(width / BLOCK_SIZE));
  const blocksY = Math.max(1, Math.floor(height / BLOCK_SIZE));
  let ssimSum = 0;
  let blockCount = 0;

  for (let by = 0; by < blocksY; by += 1) {
    const startY = by * BLOCK_SIZE;
    const endY = Math.min(height, startY + BLOCK_SIZE);

    for (let bx = 0; bx < blocksX; bx += 1) {
      const startX = bx * BLOCK_SIZE;
      const endX = Math.min(width, startX + BLOCK_SIZE);

      let n = 0;
      let sumA = 0;
      let sumB = 0;

      for (let y = startY; y < endY; y += 1) {
        const rowOffset = y * width;
        for (let x = startX; x < endX; x += 1) {
          const idx = rowOffset + x;
          sumA += lumaA[idx];
          sumB += lumaB[idx];
          n += 1;
        }
      }

      if (n === 0) continue;
      const meanA = sumA / n;
      const meanB = sumB / n;

      let varA = 0;
      let varB = 0;
      let covAB = 0;

      for (let y = startY; y < endY; y += 1) {
        const rowOffset = y * width;
        for (let x = startX; x < endX; x += 1) {
          const idx = rowOffset + x;
          const da = lumaA[idx] - meanA;
          const db = lumaB[idx] - meanB;
          varA += da * da;
          varB += db * db;
          covAB += da * db;
        }
      }

      const denomN = Math.max(1, n - 1);
      varA /= denomN;
      varB /= denomN;
      covAB /= denomN;

      const numerator = (2 * meanA * meanB + C1) * (2 * covAB + C2);
      const denominator = (meanA * meanA + meanB * meanB + C1) * (varA + varB + C2);
      const blockScore = denominator > 0 ? numerator / denominator : 1;

      ssimSum += Math.min(1, Math.max(0, blockScore));
      blockCount += 1;
    }
  }

  if (blockCount === 0) return 1;
  return Math.min(1, Math.max(0, ssimSum / blockCount));
}

export function classifySsimScore(ssim: number): {
  tier: SsimQualityTier;
  tierLabel: string;
  plainExplanation: string;
} {
  const pct = (ssim * 100).toFixed(1).replace('.', ',');
  if (ssim >= 0.96) {
    return {
      tier: 'excelente',
      tierLabel: 'Preservação Excelente',
      plainExplanation: `${pct}% de fidelidade visual — a versão otimizada mantém praticamente todos os detalhes e texturas da foto original.`,
    };
  }
  if (ssim >= 0.91) {
    return {
      tier: 'muito_boa',
      tierLabel: 'Qualidade Muito Boa',
      plainExplanation: `${pct}% de fidelidade visual — diferença imperceptível para o cliente no celular, com ótima economia de peso.`,
    };
  }
  if (ssim >= 0.84) {
    return {
      tier: 'aceitavel',
      tierLabel: 'Qualidade Aceitável',
      plainExplanation: `${pct}% de fidelidade — há leve suavização em detalhes finos (ou alteração de recorte). Confira no Zoom 2× antes de salvar.`,
    };
  }
  return {
    tier: 'atencao',
    tierLabel: 'Atenção à Degradação',
    plainExplanation: `${pct}% de fidelidade — diferença visual perceptível (pode ser compressão forte ou recorte diferente do original). Considere aumentar a qualidade WebP.`,
  };
}

/**
 * Computes structural similarity between the original image and the optimized image.
 * Returns null if the images cannot be decoded or are blocked by cross-origin canvas taint.
 */
export async function computeImageSsim(
  originalSrc: string,
  optimizedSrc: string
): Promise<SsimComparisonResult | null> {
  if (!originalSrc || !optimizedSrc || typeof document === 'undefined') {
    return null;
  }

  try {
    const [origImg, optImg] = await Promise.all([
      loadImageForSsim(originalSrc),
      loadImageForSsim(optimizedSrc),
    ]);

    const refW = optImg.naturalWidth || optImg.width || origImg.naturalWidth || origImg.width;
    const refH = optImg.naturalHeight || optImg.height || origImg.naturalHeight || origImg.height;
    if (!refW || !refH) return null;

    const scale = Math.min(1, MAX_SAMPLE_EDGE / Math.max(refW, refH));
    const sampleWidth = Math.max(16, Math.round(refW * scale));
    const sampleHeight = Math.max(16, Math.round(refH * scale));

    const lumaOrig = drawNormalizedLuminance(origImg, sampleWidth, sampleHeight);
    const lumaOpt = drawNormalizedLuminance(optImg, sampleWidth, sampleHeight);

    const ssim = computeBlockSsim(lumaOrig, lumaOpt, sampleWidth, sampleHeight);
    const fidelityPercent = Math.round(ssim * 1000) / 10;
    const degradationPercent = Math.max(0, Math.round((1 - ssim) * 1000) / 10);
    const { tier, tierLabel, plainExplanation } = classifySsimScore(ssim);

    return {
      ssim,
      fidelityPercent,
      degradationPercent,
      tier,
      tierLabel,
      plainExplanation,
      sampleWidth,
      sampleHeight,
    };
  } catch {
    return null;
  }
}

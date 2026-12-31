// ── Encoder de GPU por sistema ───────────────────────────────
//
//  Windows/Linux → NVENC         (CQ 1–51,  menor = melhor)
//  macOS         → VideoToolbox  (-q:v 1–100, maior = melhor)

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

/**
 * @param {string} platform - process.platform
 * @returns {"nvenc"|"videotoolbox"}
 */
function gpuEncoderFor(platform) {
  return platform === "darwin" ? "videotoolbox" : "nvenc";
}

// Reta calibrada com VMAF num M1 Pro: CQ 28 (padrão HD) ↔ q 65.
// Medições em docs/superpowers/specs/2026-12-31-macos-support-design.md
const BASE_CQ = 28;
const BASE_Q  = 65;
const Q_PER_CQ = 1.5;

function cqToVtQuality(cq) {
  return clamp(Math.round(BASE_Q + (BASE_CQ - cq) * Q_PER_CQ), 1, 100);
}

function vtQualityToCq(q) {
  return clamp(Math.round(BASE_CQ - (q - BASE_Q) / Q_PER_CQ), 1, 51);
}

/**
 * Troca o encoder de GPU pelo disponível neste sistema, convertendo a qualidade.
 * Vale para config, presets prontos e presets salvos. CPU fica como está.
 * @param {object} fields - precisa de encoder, cqHD e cqSD
 * @param {"nvenc"|"videotoolbox"} gpuEncoder
 * @returns {object}
 */
function adaptEncoderFields(fields, gpuEncoder) {
  if (fields.encoder === "cpu" || fields.encoder === gpuEncoder) return fields;
  const convert = gpuEncoder === "videotoolbox" ? cqToVtQuality : vtQualityToCq;
  return { ...fields, encoder: gpuEncoder, cqHD: convert(fields.cqHD), cqSD: convert(fields.cqSD) };
}

module.exports = { gpuEncoderFor, cqToVtQuality, vtQualityToCq, adaptEncoderFields };

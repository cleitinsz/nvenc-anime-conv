const { buildVF, buildArgsGPU, buildArgsCPU, buildArgs, buildPreviewArgs } = require("../src/utils/ffmpegArgs");

const baseConfig = {
  gpu: 0, preset: "p6", cqHD: 28, cqSD: 26,
  profile: "anime", encoder: "nvenc",
  cpuPreset: "medium", outputRes: "original",
};

const makeItem = (overrides = {}) => ({
  fullPath:     "/videos/test.mkv",
  saida:        "/videos/test_hevc.mkv",
  progressFile: "/tmp/progress.tmp",
  height:       720,
  ...overrides,
});

// ──────────────────────────────────────────────
//  buildVF
// ──────────────────────────────────────────────

describe("buildVF", () => {
  test("retorna null quando outputRes é original e sem profVf", () => {
    expect(buildVF(null, { ...baseConfig, outputRes: "original" })).toBeNull();
  });

  test("retorna apenas filtro de escala quando outputRes é 1080p e sem profVf", () => {
    expect(buildVF(null, { ...baseConfig, outputRes: "1080p" }))
      .toBe("scale=-2:1080:flags=lanczos");
  });

  test("retorna apenas filtro de escala quando outputRes é 720p e sem profVf", () => {
    expect(buildVF(null, { ...baseConfig, outputRes: "720p" }))
      .toBe("scale=-2:720:flags=lanczos");
  });

  test("combina escala e profVf quando ambos estão presentes", () => {
    const result = buildVF("hqdn3d=1.2:1.2:5:5,gradfun", { ...baseConfig, outputRes: "720p" });
    expect(result).toBe("scale=-2:720:flags=lanczos,hqdn3d=1.2:1.2:5:5,gradfun");
  });

  test("retorna apenas profVf quando outputRes é original mas profVf está presente", () => {
    expect(buildVF("hqdn3d=1.2:1.2:5:5,gradfun", { ...baseConfig, outputRes: "original" }))
      .toBe("hqdn3d=1.2:1.2:5:5,gradfun");
  });
});

// ──────────────────────────────────────────────
//  buildArgsGPU
// ──────────────────────────────────────────────

describe("buildArgsGPU", () => {
  test("contém -hwaccel cuda quando não há filtro de vídeo (liveaction + res original)", () => {
    const cfg  = { ...baseConfig, profile: "liveaction", outputRes: "original" };
    const args = buildArgsGPU(makeItem(), cfg);
    const idx  = args.indexOf("-hwaccel");
    expect(idx).toBeGreaterThanOrEqual(0);
    expect(args[idx + 1]).toBe("cuda");
  });

  test("NÃO contém -hwaccel cuda quando há filtro de vídeo ativo (perfil anime)", () => {
    const args = buildArgsGPU(makeItem(), baseConfig);
    expect(args).not.toContain("cuda");
  });

  test("usa cqHD para itens com altura >= 1000", () => {
    const args   = buildArgsGPU(makeItem({ height: 1080 }), baseConfig);
    const cqIdx  = args.indexOf("-cq");
    expect(args[cqIdx + 1]).toBe(String(baseConfig.cqHD));
  });

  test("usa cqSD para itens com altura < 1000", () => {
    const args  = buildArgsGPU(makeItem({ height: 720 }), baseConfig);
    const cqIdx = args.indexOf("-cq");
    expect(args[cqIdx + 1]).toBe(String(baseConfig.cqSD));
  });

  test("caminho de saída é o último argumento", () => {
    const item = makeItem();
    const args = buildArgsGPU(item, baseConfig);
    expect(args[args.length - 1]).toBe(item.saida);
  });

  test("arquivo de progresso é o penúltimo argumento", () => {
    const item = makeItem();
    const args = buildArgsGPU(item, baseConfig);
    expect(args[args.length - 2]).toBe(item.progressFile);
  });

  test("usa o preset da config", () => {
    const cfg    = { ...baseConfig, preset: "p7" };
    const args   = buildArgsGPU(makeItem(), cfg);
    const preIdx = args.indexOf("-preset");
    expect(args[preIdx + 1]).toBe("p7");
  });

  test("usa o índice de GPU correto", () => {
    const cfg    = { ...baseConfig, gpu: 1 };
    const args   = buildArgsGPU(makeItem(), cfg);
    const gpuIdx = args.indexOf("-gpu");
    expect(args[gpuIdx + 1]).toBe("1");
  });

  test("inclui codec hevc_nvenc", () => {
    const args = buildArgsGPU(makeItem(), baseConfig);
    expect(args).toContain("hevc_nvenc");
  });

  test("aplica -vf quando há filtro (anime + res original)", () => {
    const args   = buildArgsGPU(makeItem(), baseConfig);
    const vfIdx  = args.indexOf("-vf");
    expect(vfIdx).toBeGreaterThanOrEqual(0);
    expect(args[vfIdx + 1]).toContain("hqdn3d");
  });

  test("aplica filtro de escala combinado quando outputRes é 1080p", () => {
    const cfg    = { ...baseConfig, outputRes: "1080p" };
    const args   = buildArgsGPU(makeItem(), cfg);
    const vfIdx  = args.indexOf("-vf");
    expect(args[vfIdx + 1]).toContain("scale=-2:1080:flags=lanczos");
    expect(args[vfIdx + 1]).toContain("hqdn3d");
  });

  test("usa aqStrength correto para perfil liveaction", () => {
    const cfg  = { ...baseConfig, profile: "liveaction" };
    const args = buildArgsGPU(makeItem(), cfg);
    const aqIdx = args.indexOf("-aq-strength");
    expect(args[aqIdx + 1]).toBe("10");
  });

  test("usa aqStrength correto para perfil anime", () => {
    const args  = buildArgsGPU(makeItem(), baseConfig);
    const aqIdx = args.indexOf("-aq-strength");
    expect(args[aqIdx + 1]).toBe("8");
  });

  test("cai para perfil anime quando profile é inválido", () => {
    const cfg  = { ...baseConfig, profile: "desconhecido" };
    const args = buildArgsGPU(makeItem(), cfg);
    expect(args).toContain("hevc_nvenc");
  });
});

// ──────────────────────────────────────────────
//  buildArgsCPU
// ──────────────────────────────────────────────

describe("buildArgsCPU", () => {
  test("usa codec libx265", () => {
    const args = buildArgsCPU(makeItem(), baseConfig);
    expect(args).toContain("libx265");
  });

  test("usa -crf, não -cq", () => {
    const args = buildArgsCPU(makeItem(), baseConfig);
    expect(args).toContain("-crf");
    expect(args).not.toContain("-cq");
  });

  test("inclui -x265-params do perfil", () => {
    const args = buildArgsCPU(makeItem(), baseConfig);
    expect(args).toContain("-x265-params");
  });

  test("usa cpuPreset da config", () => {
    const cfg    = { ...baseConfig, cpuPreset: "slow" };
    const args   = buildArgsCPU(makeItem(), cfg);
    const preIdx = args.indexOf("-preset");
    expect(args[preIdx + 1]).toBe("slow");
  });

  test("caminho de saída é o último argumento", () => {
    const item = makeItem();
    const args = buildArgsCPU(item, baseConfig);
    expect(args[args.length - 1]).toBe(item.saida);
  });

  test("usa cqHD como crf para altura >= 1000", () => {
    const args   = buildArgsCPU(makeItem({ height: 1080 }), baseConfig);
    const crfIdx = args.indexOf("-crf");
    expect(args[crfIdx + 1]).toBe(String(baseConfig.cqHD));
  });

  test("usa cqSD como crf para altura < 1000", () => {
    const args   = buildArgsCPU(makeItem({ height: 720 }), baseConfig);
    const crfIdx = args.indexOf("-crf");
    expect(args[crfIdx + 1]).toBe(String(baseConfig.cqSD));
  });

  test("NÃO inclui -hwaccel cuda", () => {
    const args = buildArgsCPU(makeItem(), baseConfig);
    expect(args).not.toContain("cuda");
  });

  test("inclui x265-params do perfil liveaction", () => {
    const cfg  = { ...baseConfig, profile: "liveaction" };
    const args = buildArgsCPU(makeItem(), cfg);
    const paramIdx = args.indexOf("-x265-params");
    expect(args[paramIdx + 1]).toContain("aq-mode=2");
  });

  test("inclui x265-params do perfil anime", () => {
    const args     = buildArgsCPU(makeItem(), baseConfig);
    const paramIdx = args.indexOf("-x265-params");
    expect(args[paramIdx + 1]).toContain("aq-mode=3");
  });
});

// ──────────────────────────────────────────────
//  buildArgs (dispatcher)
// ──────────────────────────────────────────────

describe("buildArgs", () => {
  test("delega para GPU quando encoder é nvenc", () => {
    const args = buildArgs(makeItem(), { ...baseConfig, encoder: "nvenc" });
    expect(args).toContain("hevc_nvenc");
    expect(args).not.toContain("libx265");
  });

  test("delega para CPU quando encoder é cpu", () => {
    const args = buildArgs(makeItem(), { ...baseConfig, encoder: "cpu" });
    expect(args).toContain("libx265");
    expect(args).not.toContain("hevc_nvenc");
  });
});

// ──────────────────────────────────────────────
//  Mapeamento de streams (backlog #01)
// ──────────────────────────────────────────────

const mapsOf = (args) => args.flatMap((a, i) => (a === "-map" ? [args[i + 1]] : []));

describe.each([
  ["buildArgsGPU", buildArgsGPU],
  ["buildArgsCPU", buildArgsCPU],
])("%s — mapeamento de streams", (_name, build) => {
  test("áudio é opcional, para não falhar em vídeo sem trilha de áudio", () => {
    expect(mapsOf(build(makeItem(), baseConfig))).toContain("0:a:0?");
  });

  test("não exige trilha de áudio obrigatória", () => {
    expect(mapsOf(build(makeItem(), baseConfig))).not.toContain("0:a:0");
  });

  test("vídeo continua obrigatório e legendas continuam opcionais", () => {
    const maps = mapsOf(build(makeItem(), baseConfig));
    expect(maps).toContain("0:v:0");
    expect(maps).toContain("0:s?");
  });
});

// ──────────────────────────────────────────────
//  buildPreviewArgs (backlog #03: preview fiel ao encode real)
// ──────────────────────────────────────────────

// Trecho que define a qualidade do vídeo: do -c:v até o valor do -pix_fmt
const videoOpts = (args) => {
  const from = args.indexOf("-c:v");
  const to   = args.indexOf("-pix_fmt") + 1;
  return args.slice(from, to + 1);
};

const previewOpts = { startSec: 600, durationSec: 10, out: "/tmp/preview.mkv" };

describe.each([
  ["GPU", "nvenc", buildArgsGPU],
  ["CPU", "cpu",   buildArgsCPU],
])("buildPreviewArgs — %s", (_name, encoder, buildReal) => {
  const cases = [
    ["1080p, perfil anime",              makeItem({ height: 1080 }), { encoder }],
    ["720p usa o CQ de SD",              makeItem({ height: 720 }),  { encoder }],
    ["downscale para 720p",              makeItem({ height: 1080 }), { encoder, outputRes: "720p" }],
    ["GPU 1, perfil liveaction",         makeItem({ height: 1080 }), { encoder, gpu: 1, profile: "liveaction" }],
  ];

  test.each(cases)("opções de vídeo idênticas ao encode real (%s)", (_c, item, over) => {
    const config = { ...baseConfig, ...over };
    const vf = (args) => args.includes("-vf") ? args[args.indexOf("-vf") + 1] : null;
    const preview = buildPreviewArgs(item, config, previewOpts);
    const real    = buildReal(item, config);

    expect(videoOpts(preview)).toEqual(videoOpts(real));
    expect(vf(preview)).toBe(vf(real));
  });

  test("começa no ponto pedido e codifica só a duração do trecho", () => {
    const args = buildPreviewArgs(makeItem(), { ...baseConfig, encoder }, previewOpts);
    expect(args.indexOf("-ss")).toBeLessThan(args.indexOf("-i"));
    expect(args[args.indexOf("-ss") + 1]).toBe("600");
    expect(args[args.indexOf("-t") + 1]).toBe("10");
  });

  test("só vídeo, sem arquivo de progresso, saída por último", () => {
    const args = buildPreviewArgs(makeItem(), { ...baseConfig, encoder }, previewOpts);
    expect(args).toContain("-an");
    expect(args).not.toContain("-progress");
    expect(args[args.length - 1]).toBe("/tmp/preview.mkv");
  });
});

// ──────────────────────────────────────────────
//  VideoToolbox (macOS)
// ──────────────────────────────────────────────

const { buildArgsVT } = require("../src/utils/ffmpegArgs");

describe("buildArgsVT", () => {
  const vtConfig = { ...baseConfig, encoder: "videotoolbox", cqHD: 65, cqSD: 68 };
  const after = (args, flag) => args[args.indexOf(flag) + 1];

  test("usa hevc_videotoolbox em 10 bits", () => {
    const args = buildArgsVT(makeItem(), vtConfig);
    expect(after(args, "-c:v")).toBe("hevc_videotoolbox");
    expect(after(args, "-profile:v")).toBe("main10");
    expect(after(args, "-pix_fmt")).toBe("p010le");
  });

  test("qualidade por resolução via -q:v", () => {
    expect(after(buildArgsVT(makeItem({ height: 1080 }), vtConfig), "-q:v")).toBe("65");
    expect(after(buildArgsVT(makeItem({ height: 720 }),  vtConfig), "-q:v")).toBe("68");
  });

  test("não leva opções exclusivas do NVENC", () => {
    const args = buildArgsVT(makeItem(), { ...vtConfig, profile: "liveaction" });
    for (const opt of ["cuda", "-gpu", "-cq", "-rc", "-preset", "-aq-strength", "-rc-lookahead"]) {
      expect(args).not.toContain(opt);
    }
  });

  test("mantém filtros, streams opcionais e saída no fim", () => {
    const item = makeItem();
    const args = buildArgsVT(item, { ...vtConfig, outputRes: "720p" });
    expect(after(args, "-vf")).toBe("scale=-2:720:flags=lanczos,hqdn3d=1.2:1.2:5:5,gradfun");
    expect(mapsOf(args)).toEqual(["0:v:0", "0:a:0?", "0:s?"]);
    expect(args[args.length - 1]).toBe(item.saida);
  });

  test("buildArgs delega para VideoToolbox", () => {
    expect(buildArgs(makeItem(), vtConfig)).toEqual(buildArgsVT(makeItem(), vtConfig));
  });

  test("preview usa as mesmas opções de vídeo do encode real", () => {
    const item = makeItem({ height: 1080 });
    const preview = buildPreviewArgs(item, vtConfig, previewOpts);
    expect(videoOpts(preview)).toEqual(videoOpts(buildArgsVT(item, vtConfig)));
    expect(preview).not.toContain("cuda");
  });
});

describe("sincronia de frames", () => {
  test.each([["nvenc"], ["videotoolbox"]])("%s usa -fps_mode (o -vsync saiu do ffmpeg 9)", (encoder) => {
    const args = buildArgs(makeItem(), { ...baseConfig, encoder });
    expect(args).not.toContain("-vsync");
    expect(args[args.indexOf("-fps_mode") + 1]).toBe("passthrough");
  });
});

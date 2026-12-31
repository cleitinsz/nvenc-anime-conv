const { gpuEncoderFor, cqToVtQuality, vtQualityToCq, adaptEncoderFields } = require("../src/utils/encoders");

describe("gpuEncoderFor", () => {
  test("macOS usa VideoToolbox; Windows e Linux usam NVENC", () => {
    expect(gpuEncoderFor("darwin")).toBe("videotoolbox");
    expect(gpuEncoderFor("win32")).toBe("nvenc");
    expect(gpuEncoderFor("linux")).toBe("nvenc");
  });
});

describe("conversão de qualidade CQ ↔ VideoToolbox", () => {
  test.each([[28, 65], [26, 68], [24, 71], [22, 74], [32, 59]])("CQ %i → q %i", (cq, q) => {
    expect(cqToVtQuality(cq)).toBe(q);
  });

  test("escala invertida: CQ menor (melhor) gera q maior (melhor)", () => {
    expect(cqToVtQuality(20)).toBeGreaterThan(cqToVtQuality(30));
  });

  test("fica dentro dos limites de cada encoder", () => {
    expect(cqToVtQuality(1)).toBeLessThanOrEqual(100);
    expect(cqToVtQuality(51)).toBeGreaterThanOrEqual(1);
    expect(vtQualityToCq(100)).toBeGreaterThanOrEqual(1);
    expect(vtQualityToCq(1)).toBeLessThanOrEqual(51);
  });

  test("ida e volta preserva qualquer CQ do painel que não bata no limite", () => {
    for (let cq = 5; cq <= 51; cq++) expect(vtQualityToCq(cqToVtQuality(cq))).toBe(cq);
  });
});

describe("adaptEncoderFields", () => {
  const nvenc = { encoder: "nvenc", cqHD: 28, cqSD: 26, preset: "p6", sufixo: "_hevc" };

  test("config NVENC no Mac vira VideoToolbox com qualidade convertida", () => {
    expect(adaptEncoderFields(nvenc, "videotoolbox"))
      .toEqual({ ...nvenc, encoder: "videotoolbox", cqHD: 65, cqSD: 68 });
  });

  test("config do Mac no Windows volta para NVENC", () => {
    const vt = adaptEncoderFields(nvenc, "videotoolbox");
    expect(adaptEncoderFields(vt, "nvenc")).toEqual(nvenc);
  });

  test("aplicar de novo não converte duas vezes", () => {
    const once = adaptEncoderFields(nvenc, "videotoolbox");
    expect(adaptEncoderFields(once, "videotoolbox")).toEqual(once);
  });

  test("NVENC no Windows e CPU em qualquer sistema ficam intactos", () => {
    const cpu = { ...nvenc, encoder: "cpu", cqHD: 20, cqSD: 18 };
    expect(adaptEncoderFields(nvenc, "nvenc")).toEqual(nvenc);
    expect(adaptEncoderFields(cpu, "videotoolbox")).toEqual(cpu);
    expect(adaptEncoderFields(cpu, "nvenc")).toEqual(cpu);
  });

  test("não muta a entrada", () => {
    const copy = { ...nvenc };
    adaptEncoderFields(nvenc, "videotoolbox");
    expect(nvenc).toEqual(copy);
  });
});

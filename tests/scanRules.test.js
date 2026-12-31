const path = require("path").posix;
const { isAppleDouble, isWritableTarget } = require("../src/utils/scanRules");

describe("isAppleDouble", () => {
  test("reconhece só os arquivos ._ do macOS", () => {
    expect(isAppleDouble("._episodio 01.mkv")).toBe(true);
    expect(isAppleDouble("episodio 01.mkv")).toBe(false);
    expect(isAppleDouble(".episodio.mkv")).toBe(false);
  });
});

describe("isWritableTarget", () => {
  const fsWith = (existing, readOnly = []) => ({
    constants:  { W_OK: 2 },
    existsSync: (p) => existing.includes(p),
    accessSync: (p) => { if (readOnly.includes(p)) throw Object.assign(new Error("EROFS"), { code: "EROFS" }); },
  });

  test("pasta existente e gravável", () => {
    expect(isWritableTarget("/v/anime", fsWith(["/", "/v", "/v/anime"]), path)).toBe(true);
  });

  test("subpasta ainda não criada é avaliada pelo ancestral existente", () => {
    expect(isWritableTarget("/v/anime/encoded", fsWith(["/", "/v", "/v/anime"]), path)).toBe(true);
    expect(isWritableTarget("/v/anime/encoded", fsWith(["/", "/v", "/v/anime"], ["/v/anime"]), path)).toBe(false);
  });
});

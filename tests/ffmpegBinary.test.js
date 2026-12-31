const path = require("path");
const { EventEmitter } = require("events");
const { resolveBinary, canRun } = require("../src/utils/ffmpegBinary");

const fsWith = (...files) => ({
  constants: { X_OK: 1 },
  accessSync: (p) => { if (!files.includes(p)) throw Object.assign(new Error("ENOENT"), { code: "ENOENT" }); },
  statSync:   (p) => ({ isFile: () => files.includes(p) }),
});
const mac = (PATH, ...files) => ({ env: { PATH }, platform: "darwin", fs: fsWith(...files), path: path.posix });

describe("resolveBinary", () => {
  test("app aberto pelo Finder (PATH mínimo) acha o ffmpeg do Homebrew", () => {
    expect(resolveBinary("ffmpeg", mac("/usr/bin:/bin", "/opt/homebrew/bin/ffmpeg"))).toBe("/opt/homebrew/bin/ffmpeg");
  });

  test("PATH do usuário tem prioridade sobre as pastas padrão", () => {
    expect(resolveBinary("ffmpeg", mac("/meu/bin", "/meu/bin/ffmpeg", "/opt/homebrew/bin/ffmpeg"))).toBe("/meu/bin/ffmpeg");
  });

  test("não achou: devolve o nome puro", () => {
    expect(resolveBinary("ffmpeg", mac("/usr/bin"))).toBe("ffmpeg");
    expect(resolveBinary("ffmpeg", mac(undefined))).toBe("ffmpeg");
  });

  test("no Windows deixa a busca com o sistema", () => {
    expect(resolveBinary("ffmpeg", { env: { PATH: "C:\\ff" }, platform: "win32", fs: fsWith(), path: path.win32 })).toBe("ffmpeg");
  });
});

describe("canRun", () => {
  const spawnThat = (event, arg) => () => {
    const proc = new EventEmitter();
    process.nextTick(() => proc.emit(event, arg));
    return proc;
  };

  test("true quando o binário responde", async () => {
    expect(await canRun("ffmpeg", spawnThat("close", 0))).toBe(true);
  });

  test("false quando não existe ou falha, sem lançar exceção", async () => {
    expect(await canRun("ffmpeg", spawnThat("error", new Error("ENOENT")))).toBe(false);
    expect(await canRun("ffmpeg", spawnThat("close", 1))).toBe(false);
  });
});

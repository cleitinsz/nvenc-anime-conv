// App aberto pelo Finder recebe um PATH mínimo, sem as pastas do Homebrew/MacPorts.
const MAC_BIN_DIRS = ["/opt/homebrew/bin", "/usr/local/bin", "/opt/local/bin"];

/**
 * Caminho do ffmpeg/ffprobe. No macOS procura no PATH e depois nas pastas
 * padrão dos gerenciadores de pacote; nos outros sistemas o spawn já resolve.
 * @param {string} name
 * @param {{env: object, platform: string, fs: object, path: object}} deps
 * @returns {string} caminho completo, ou o próprio nome se não achou
 */
function resolveBinary(name, { env, platform, fs, path }) {
  if (platform !== "darwin") return name;
  const dirs = [...(env.PATH || "").split(path.delimiter).filter(Boolean), ...MAC_BIN_DIRS];
  for (const dir of dirs) {
    const full = path.join(dir, name);
    try {
      fs.accessSync(full, fs.constants.X_OK);
      if (fs.statSync(full).isFile()) return full;
    } catch {}
  }
  return name;
}

/**
 * O binário existe e roda? Nunca lança.
 * @param {string} bin
 * @param {function} spawn - child_process.spawn (injetável)
 * @returns {Promise<boolean>}
 */
function canRun(bin, spawn) {
  return new Promise((resolve) => {
    const proc = spawn(bin, ["-version"], { stdio: "ignore" });
    proc.on("error", () => resolve(false));
    proc.on("close", (code) => resolve(code === 0));
  });
}

module.exports = { resolveBinary, canRun };

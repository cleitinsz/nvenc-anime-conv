/**
 * Arquivo "._nome" que o macOS cria em discos exFAT/rede para guardar metadados.
 * Tem a extensão do vídeo, mas não é um vídeo.
 */
function isAppleDouble(name) {
  return name.startsWith("._");
}

/**
 * Dá para gravar nesta pasta? Se ela ainda não existe, vale o ancestral mais próximo.
 * No macOS, discos NTFS costumam ser montados como somente leitura.
 * @param {string} dir
 * @param {object} fs - módulo fs (injetável)
 * @param {object} path - módulo path (injetável)
 * @returns {boolean}
 */
function isWritableTarget(dir, fs, path) {
  let current = dir;
  while (!fs.existsSync(current)) {
    const parent = path.dirname(current);
    if (parent === current) return false;
    current = parent;
  }
  try {
    fs.accessSync(current, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

module.exports = { isAppleDouble, isWritableTarget };

// Sem certificado Developer ID o electron-builder pula a assinatura, e o .app sai
// com o selo inválido: em outro Mac ele aparece como "danificado". A assinatura
// ad hoc refaz o selo. Não substitui a notarização da Apple.
const { execFileSync } = require("child_process");
const path = require("path");

exports.default = async function adhocSign({ electronPlatformName, appOutDir, packager }) {
  if (electronPlatformName !== "darwin") return;
  const app = path.join(appOutDir, `${packager.appInfo.productFilename}.app`);
  execFileSync("codesign", ["--force", "--deep", "--sign", "-", app], { stdio: "inherit" });
};

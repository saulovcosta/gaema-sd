/**
 * Fonte serifada do PDF: Liberation Serif (métricas iguais às da Times New Roman), licença SIL OFL 1.1
 * (ver fontes/LICENCA-Liberation-OFL-1.1.txt). Carregada só quando um PDF é gerado.
 */
import regular from "./fontes/LiberationSerif-Regular.ttf?inline";
import negrito from "./fontes/LiberationSerif-Bold.ttf?inline";
import italico from "./fontes/LiberationSerif-Italic.ttf?inline";
import negritoItalico from "./fontes/LiberationSerif-BoldItalic.ttf?inline";

const base64 = (dataUrl: string): string => dataUrl.slice(dataUrl.indexOf(",") + 1);

export const VFS: Record<string, string> = {
  "LiberationSerif-Regular.ttf": base64(regular),
  "LiberationSerif-Bold.ttf": base64(negrito),
  "LiberationSerif-Italic.ttf": base64(italico),
  "LiberationSerif-BoldItalic.ttf": base64(negritoItalico),
};

export const FAMILIA = {
  normal: "LiberationSerif-Regular.ttf",
  bold: "LiberationSerif-Bold.ttf",
  italics: "LiberationSerif-Italic.ttf",
  bolditalics: "LiberationSerif-BoldItalic.ttf",
};

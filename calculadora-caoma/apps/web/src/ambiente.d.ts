declare const __VERSAO_APLICATIVO__: string;

declare module "pdfmake/build/pdfmake" {
  interface SaidaPdf {
    getBlob(): Promise<Blob>;
  }
  const pdfMake: {
    addVirtualFileSystem(vfs: Record<string, string>): void;
    addFonts(fontes: Record<string, Record<string, string>>): void;
    createPdf(definicao: unknown): SaidaPdf;
  };
  export default pdfMake;
}

declare module "pdfmake/build/vfs_fonts" {
  const vfs: Record<string, string>;
  export default vfs;
}

declare module "*.ttf?inline" {
  const dados: string;
  export default dados;
}

declare module "*.png?inline" {
  const dados: string;
  export default dados;
}

/**
 * Só na página de artefato: oferece instalar a calculadora como aplicativo de computador,
 * pelo aplicativo Claude. Fora dele (navegador, celular), o botão não aparece.
 * O aplicativo instalado não pede permissão alguma: não lê nem grava arquivos por conta própria.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { recursoDoClaude } from "./armazenamento";
import { NO_ARTEFATO } from "./rota";

type Resposta = "installed" | "cancelled" | "unavailable" | "failed" | "opened";

interface Computador {
  install?: {
    state(): Promise<"available" | "installed" | "unavailable">;
    request(): Promise<Resposta>;
    open?(): Promise<Resposta>;
  };
  app?: { dock: { setIcon(png: string): Promise<unknown> } };
}

/** Ícone do aplicativo: o mesmo desenho do ícone da página, em 256 px. */
function desenharIcone(): Promise<string | null> {
  return new Promise((resolver) => {
    const imagem = new Image();
    imagem.onload = () => {
      try {
        const tela = document.createElement("canvas");
        tela.width = 256;
        tela.height = 256;
        tela.getContext("2d")?.drawImage(imagem, 0, 0, 256, 256);
        resolver(tela.toDataURL("image/png"));
      } catch {
        resolver(null);
      }
    };
    imagem.onerror = () => resolver(null);
    imagem.src = "icone-512.png";
  });
}

export function InstalarComoAplicativo(): ReactNode {
  const [estado, setEstado] = useState<"oculto" | "disponivel" | "instalado">("oculto");
  const [aviso, setAviso] = useState("");
  const computador = useRef<Computador | null>(null);

  useEffect(() => {
    if (!NO_ARTEFATO) return;
    let vivo = true;
    void (async () => {
      const c = await recursoDoClaude<Computador>("desktop");
      if (!vivo || !c) return;
      computador.current = c;
      if (c.app) {
        const icone = await desenharIcone();
        if (icone) c.app.dock.setIcon(icone).catch(() => undefined);
      }
      const s = await c.install?.state().catch(() => "unavailable" as const);
      if (!vivo) return;
      if (s === "available") setEstado("disponivel");
      else if (s === "installed" && c.install?.open) setEstado("instalado");
    })();
    return () => {
      vivo = false;
    };
  }, []);

  if (estado === "oculto") return null;
  const acionar = (): void => {
    const instalar = computador.current?.install;
    if (!instalar) return;
    const pedido = estado === "instalado" && instalar.open ? instalar.open() : instalar.request();
    pedido.then(
      (r) => {
        if (r === "installed") {
          setEstado("instalado");
          setAviso("Instalação iniciada. O aplicativo aparece entre os programas deste computador.");
        } else if (r === "failed" || r === "unavailable") setAviso("Não foi possível instalar agora. Tente de novo pelo menu do artefato, em “Instalar como aplicativo”.");
        else setAviso("");
      },
      () => setAviso("Não foi possível instalar agora. Tente de novo pelo menu do artefato, em “Instalar como aplicativo”."),
    );
  };
  return (
    <section className="instalar" aria-labelledby="titulo-instalar">
      <h2 id="titulo-instalar">Usar como aplicativo neste computador</h2>
      <p>A calculadora pode ficar instalada, com janela e ícone próprios. Ela não pede permissão para ler nem gravar arquivos.</p>
      <button type="button" className="botao secundario" onClick={acionar}>
        {estado === "instalado" ? "Abrir o aplicativo" : "Instalar como aplicativo"}
      </button>
      <p className="estado" role="status" aria-live="polite">
        {aviso}
      </p>
    </section>
  );
}

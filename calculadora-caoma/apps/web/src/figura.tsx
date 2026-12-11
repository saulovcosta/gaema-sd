/**
 * O desenho da perda (seção 5.3 da nota): quanto dos serviços da vegetação falta, ano a ano.
 * A parte pintada é a perda que a nota mede em hectares-ano. Os pontos vêm do núcleo.
 */
import { deficitNoAno, numCurto, porcento, trajetoriaDoDeficit, valorFormatado } from "@caoma/core";
import type { Calculo, Caso, Trajetoria } from "@caoma/core";
import { useEffect, useId, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";

const ALTURA = 250;
const M = { topo: 30, direita: 14, base: 58, esquerda: 46 };

function useLargura(): [(el: HTMLDivElement | null) => void, number] {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const [largura, setLargura] = useState(640);
  useEffect(() => {
    if (!el) return;
    const medir = (): void => setLargura(Math.max(260, Math.round(el.clientWidth)));
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, [el]);
  return [setEl, largura];
}

export function FiguraDaPerda({ caso, calculo }: { caso: Caso; calculo: Calculo }): ReactNode {
  const t = trajetoriaDoDeficit(caso);
  const acordo = t?.marcas[1];
  const texto = calculo.perda ? `: ${valorFormatado(calculo.perda.passada)} até o ${acordo?.nome.toLowerCase() ?? "acordo"} e ${valorFormatado(calculo.perda.futura)} previstos até o fim da recuperação.` : ".";
  return <FiguraTrajetoria t={t} texto={texto} vazio="O desenho da perda aparece quando houver data do evento, data do acordo, déficit e prazo de recuperação." />;
}

/** Desenho de qualquer trajetória do déficit (os três módulos usam o mesmo desenho). */
export function FiguraTrajetoria({ t, texto, vazio, titulo: nome }: { t: Trajetoria | null; texto: string; vazio: string; titulo?: string }): ReactNode {
  const [ref, largura] = useLargura();
  const [ano, setAno] = useState<number | null>(null);
  const titulo = useId();

  if (!t) {
    return (
      <figure className="figura vazia">
        <figcaption>{vazio}</figcaption>
      </figure>
    );
  }

  const larguraUtil = largura - M.esquerda - M.direita;
  const alturaUtil = ALTURA - M.topo - M.base;
  const x = (a: number): number => M.esquerda + (a / t.anoFinal) * larguraUtil;
  const y = (d: number): number => M.topo + (1 - d) * alturaUtil;
  const base = y(0);

  const linha = t.pontos.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.ano).toFixed(1)},${y(p.deficit).toFixed(1)}`).join(" ");
  const area = `${linha} L${x(t.anoFinal).toFixed(1)},${base} L${x(0).toFixed(1)},${base} Z`;

  const [evento, acordo, fim] = t.marcas;
  const perto = evento && acordo ? x(acordo.ano) - x(evento.ano) < 84 : false;
  const fimNaBorda = fim ? largura - x(fim.ano) < 84 : false;
  // Cauda estreita (tela de celular): o rótulo do resíduo desce para baixo do eixo, para não cruzar a marca.
  const caudaEstreita = fim ? largura - M.direita - x(fim.ano) < 124 : false;

  const mover = (e: PointerEvent<SVGRectElement>): void => {
    const caixa = e.currentTarget.getBoundingClientRect();
    const bruto = ((e.clientX - caixa.left) / caixa.width) * t.anoFinal;
    setAno(Math.min(t.anoFinal, Math.max(0, Math.round(bruto * 2) / 2)));
  };
  const tecla = (e: KeyboardEvent<HTMLDivElement>): void => {
    const atual = ano ?? 0;
    if (e.key === "ArrowRight") setAno(Math.min(t.anoFinal, Math.floor(atual) + 1));
    else if (e.key === "ArrowLeft") setAno(Math.max(0, Math.ceil(atual) - 1));
    else if (e.key === "Home") setAno(0);
    else if (e.key === "End") setAno(t.anoFinal);
    else if (e.key === "Escape") setAno(null);
    else return;
    e.preventDefault();
  };

  const falta = ano === null ? null : deficitNoAno(t, ano);
  const leitura = ano === null || falta === null ? "" : `${numCurto(ano, 1)} ${ano === 1 ? "ano" : "anos"} depois do evento: faltam ${porcento(falta)} dos serviços da vegetação.`;
  const dicaEsquerda = ano !== null && x(ano) > largura / 2;

  return (
    <figure className="figura" aria-labelledby={titulo}>
      <figcaption id={titulo}>
        <span className="figura-titulo">{nome ?? "A perda ao longo do tempo"}</span>
        <span className="figura-texto">
          A linha mostra quanto dos serviços da vegetação falta em cada ano. A parte pintada é a perda
          {texto}
        </span>
      </figcaption>
      <div
        className="figura-quadro"
        ref={ref}
        tabIndex={0}
        role="group"
        aria-label="Desenho da perda ao longo do tempo. Use as setas para a esquerda e para a direita para ler o valor de cada ano."
        onKeyDown={tecla}
        onBlur={() => setAno(null)}
      >
        <svg width={largura} height={ALTURA} viewBox={`0 0 ${largura} ${ALTURA}`} aria-hidden="true" focusable="false">
          {[0, 0.5, 1].map((d) => (
            <g key={d}>
              <line className="fig-grade" x1={M.esquerda} x2={largura - M.direita} y1={y(d)} y2={y(d)} />
              <text className="fig-eixo" x={M.esquerda - 8} y={y(d)} textAnchor="end" dominantBaseline="middle">
                {porcento(d)}
              </text>
            </g>
          ))}
          <path className="fig-area" d={area} />
          {[acordo, fim].map((m) =>
            m ? (
              <g key={m.id}>
                <line className="fig-marca" x1={x(m.ano)} x2={x(m.ano)} y1={M.topo - 8} y2={base} />
                <text className="fig-nome" x={m.id === "fim" && fimNaBorda ? largura - 2 : x(m.ano) + (m.id === "acordo" ? 6 : 0)} y={M.topo - 14} textAnchor={m.id === "fim" ? (fimNaBorda ? "end" : "middle") : "start"}>
                  {m.nome}
                </text>
              </g>
            ) : null,
          )}
          <path className="fig-linha" d={linha} />
          {t.deficitResidual > 0 && !caudaEstreita ? (
            <text className="fig-nome" x={largura - M.direita} y={y(t.deficitResidual) - 9} textAnchor="end">
              {porcento(t.deficitResidual)} não voltam
            </text>
          ) : null}
          {evento ? (
            <text className="fig-eixo" x={x(0)} y={base + 18} textAnchor="start">
              <tspan x={x(0)}>{evento.nome}</tspan>
              <tspan x={x(0)} dy="15">
                {evento.detalhe}
              </tspan>
            </text>
          ) : null}
          {acordo ? (
            <text className="fig-eixo" x={x(acordo.ano)} y={base + (perto ? 48 : 33)} textAnchor={perto ? "start" : "middle"}>
              {perto ? `${acordo.nome}: ${acordo.detalhe}` : acordo.detalhe}
            </text>
          ) : null}
          {fim ? (
            <text className="fig-eixo" x={fimNaBorda ? largura - 2 : x(fim.ano)} y={base + 18} textAnchor={fimNaBorda ? "end" : "middle"}>
              {fim.detalhe}
              {t.deficitResidual > 0 && caudaEstreita ? (
                <tspan className="fig-nome" x={fimNaBorda ? largura - 2 : x(fim.ano)} dy="15">
                  {porcento(t.deficitResidual)} não voltam
                </tspan>
              ) : null}
            </text>
          ) : null}
          {ano !== null && falta !== null ? (
            <g>
              <line className="fig-mira" x1={x(ano)} x2={x(ano)} y1={M.topo - 8} y2={base} />
              <circle className="fig-ponto" cx={x(ano)} cy={y(falta)} r={5} />
            </g>
          ) : null}
          <rect x={M.esquerda} y={M.topo - 8} width={larguraUtil} height={alturaUtil + 8} fill="transparent" onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setAno(null)} />
        </svg>
        {ano !== null && falta !== null ? (
          <p className="fig-dica" style={dicaEsquerda ? { right: largura - x(ano) + 12, top: Math.max(4, y(falta) - 30) } : { left: x(ano) + 12, top: Math.max(4, y(falta) - 30) }}>
            <strong>{porcento(falta)}</strong> dos serviços faltando
            <span>
              {numCurto(ano, 1)} {ano === 1 ? "ano" : "anos"} depois do evento
            </span>
          </p>
        ) : null}
      </div>
      <p className="so-leitor" role="status" aria-live="polite">
        {leitura}
      </p>
      <details className="figura-tabela">
        <summary>Ver os números do desenho</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Momento</th>
              <th scope="col">Anos depois do evento</th>
              <th scope="col">Serviços que faltam</th>
            </tr>
          </thead>
          <tbody>
            {t.marcas.map((m) => (
              <tr key={m.id}>
                <th scope="row">
                  {m.nome} ({m.detalhe})
                </th>
                <td>{numCurto(m.ano, 2)}</td>
                <td>{porcento(m.id === "fim" ? t.deficitResidual : deficitNoAno(t, m.ano))}</td>
              </tr>
            ))}
            <tr>
              <th scope="row">Depois da recuperação</th>
              <td>de {numCurto(t.anoFimRecuperacao, 2)} em diante</td>
              <td>{porcento(t.deficitResidual)}</td>
            </tr>
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/**
 * Cabeçalho institucional dos documentos gerados (Word e PDF): a mesma imagem do cabeçalho das
 * NT 026, 027 e 028/2026 do CAOMA (logotipo do Caoma e do Ministério Público do Estado do
 * Tocantins, com o filete), e o endereço do rodapé das notas.
 *
 * Uso autorizado pelo coordenador do CAOMA em 11/12/2026 (DEC-045): a calculadora é do órgão.
 * Só nos documentos; a tela da calculadora não usa a marca.
 */
import imagemCabecalho from "./cabecalho-caoma.png?inline";

/** Imagem em data URL (PNG, 860 × 146 px). */
export const CABECALHO_CAOMA: string = imagemCabecalho;

/** Proporção altura ÷ largura da imagem. */
export const PROPORCAO_CABECALHO = 146 / 860;

/** Endereço do rodapé das notas técnicas do CAOMA. */
export const ENDERECO_CAOMA = ["Quadra 202 Norte, Conj. 01, Avenida LO 04, Esq. com a Teotônio Segurado - LT. 05/06 -", "CEP: 77.006.218 - Plano Diretor Norte - Palmas/TO"] as const;

/** Bytes da imagem, para o Word. */
export function bytesDoCabecalho(): Uint8Array {
  const base64 = CABECALHO_CAOMA.slice(CABECALHO_CAOMA.indexOf(",") + 1);
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

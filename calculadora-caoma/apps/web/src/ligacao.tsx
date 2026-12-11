/** Link entre telas: endereço de verdade no navegador; troca de tela na memória dentro do artefato. */
import type { ReactNode } from "react";
import { enderecoDe, irPara, NO_ARTEFATO } from "./rota";

interface Props {
  casoId: string | null;
  passo?: string;
  className?: string;
  atual?: boolean;
  children: ReactNode;
}

export function Ligacao({ casoId, passo = "onde", className, atual, children }: Props): ReactNode {
  return (
    <a
      href={enderecoDe(casoId, passo)}
      className={className}
      aria-current={atual ? "step" : undefined}
      onClick={
        NO_ARTEFATO
          ? (e) => {
              e.preventDefault();
              irPara(casoId, passo);
            }
          : undefined
      }
    >
      {children}
    </a>
  );
}

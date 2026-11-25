import { useEffect, useRef } from "react";
import { Button } from "../ui/Button";
import type { SavedTestMapping } from "../../lib/storage/testMappings";

type Props = {
  mappings: SavedTestMapping[];
  knownTests: Set<string>;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmMappingDialog({ mappings, knownTests, onConfirm, onCancel }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    // onCancel = tecla Esc
    <dialog ref={dialog} className="card modal" onCancel={onCancel} aria-labelledby="titulo-depara">
      <p className="eyebrow">Confira antes de salvar</p>
      <h2 id="titulo-depara" className="titulo-secao">De-para de teste</h2>
      <p className="subtitulo">Depois de salvo, o sistema aplica este de-para sozinho nas próximas planilhas.</p>

      <div className="mt-4 space-y-3">
        {mappings.map((item) => (
          <dl key={item.nomePlanilha} className="depara">
            <dt>Nome na planilha</dt>
            <dd className="mono">{item.nomePlanilha}</dd>
            <dt>Nome no sistema</dt>
            <dd className="mono">
              {item.testePrincipal}
              {!knownTests.has(item.testePrincipal) && (
                <span className="badge badge--alerta ml-2">Não está no De-para Teste</span>
              )}
            </dd>
            <dt>Plano de teste</dt>
            <dd>{item.planoDeTeste}</dd>
          </dl>
        ))}
      </div>

      <div className="linha-acoes mt-5 justify-end">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="button" onClick={onConfirm}>
          Confirmar e salvar
        </Button>
      </div>
    </dialog>
  );
}

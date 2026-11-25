import { useRef, useState } from "react";
import { ArrowDownToLine, GitCompare } from "lucide-react";
import { Dropzone } from "../upload/FileUploadCard";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { prepareBaseUpdate } from "../../lib/excel/updateBase";
import type { SavedTestMapping } from "../../lib/storage/testMappings";

type Prepared = Awaited<ReturnType<typeof prepareBaseUpdate>>;

function todayName() {
  const now = new Date();
  const two = (value: number) => String(value).padStart(2, "0");
  return `Base principal ${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}.xlsx`;
}

export function UpdateBasePanel({ savedMappings, onUseBase }: { savedMappings: SavedTestMapping[]; onUseBase: (file: File) => void }) {
  const [baseFile, setBaseFile] = useState<File | null>(null);
  const [updateFile, setUpdateFile] = useState<File | null>(null);
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [includeMappings, setIncludeMappings] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // muda a cada troca de arquivo, para descartar uma comparação que ainda estava em andamento
  const version = useRef(0);

  const choose = (setFile: (file: File | null) => void) => (file: File | null) => {
    version.current += 1;
    setFile(file);
    setPrepared(null);
    setError("");
    setBusy(false);
  };

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };

  const compare = () =>
    run(async () => {
      if (!baseFile || !updateFile) return;
      const current = version.current;
      const result = await prepareBaseUpdate(baseFile, updateFile);
      if (current === version.current) setPrepared(result);
    });

  const buildFile = async () => new File([await prepared!.build(includeMappings ? savedMappings : [])], todayName());

  const download = () =>
    run(async () => {
      const file = await buildFile();
      const url = URL.createObjectURL(file);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.name;
      anchor.click();
      URL.revokeObjectURL(url);
    });

  const summary = prepared?.summary;

  return (
    <>
      <Card eyebrow="Uso diário" title="Atualizar a Base principal" subtitle="Os tickets são comparados pelo número (#). O arquivo original não é alterado.">
        <div className="grid gap-3 md:grid-cols-2">
          <Dropzone title="Base principal atual" hint="A base usada hoje." file={baseFile} onChange={choose(setBaseFile)} />
          <Dropzone
            title="Relatório de tickets originais"
            hint="O que foi extraído com os tickets novos."
            file={updateFile}
            onChange={choose(setUpdateFile)}
          />
        </div>
        <Button type="button" onClick={compare} disabled={!baseFile || !updateFile || busy}>
          <GitCompare size={16} /> {busy ? "Aguarde…" : "Comparar"}
        </Button>
        {error && (
          <div className="aviso aviso--erro" role="alert">
            {error}
          </div>
        )}
      </Card>

      {summary && (
        <Card eyebrow="Conferência" title="O que vai mudar" subtitle={`A base atualizada ficará com ${summary.totalAfter} tickets.`}>
          <div className="kpis">
            {[
              ["Tickets novos", summary.added.length],
              ["Atualizados", summary.updated.length],
              ["Sem mudança", summary.unchanged],
              ["Linhas deslocadas corrigidas", summary.repairedInBase + summary.repairedInUpdate],
            ].map(([label, value]) => (
              <div key={label} className="resumo__item">
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          {summary.added.length > 0 && <p className="subtitulo">Novos: {summary.added.join(", ")}</p>}
          {summary.updated.length > 0 && <p className="subtitulo">Atualizados: {summary.updated.join(", ")}</p>}
          {summary.repairedInBase + summary.repairedInUpdate > 0 && (
            <div className="aviso aviso--alerta">
              {summary.repairedInBase} linha(s) da base e {summary.repairedInUpdate} do relatório estavam com duas colunas a mais, empurrando os
              dados. Elas foram realinhadas e os dois valores sobrando foram removidos.
            </div>
          )}
          {summary.ignoredRows > 0 && (
            <div className="aviso aviso--alerta">{summary.ignoredRows} linha(s) do relatório sem número de ticket foram ignoradas.</div>
          )}
          {savedMappings.length > 0 && (
            <label className="aviso cursor-pointer">
              <input type="checkbox" className="mt-1" checked={includeMappings} onChange={(event) => setIncludeMappings(event.target.checked)} />
              <span>Gravar também os {savedMappings.length} de-para(s) salvos na aba De-para Teste</span>
            </label>
          )}
          <div className="linha-acoes">
            <Button type="button" onClick={download} disabled={busy}>
              <ArrowDownToLine size={16} /> Baixar base atualizada
            </Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => run(async () => onUseBase(await buildFile()))}>
              Usar nas reexecuções de hoje
            </Button>
          </div>
          <p className="subtitulo">Amanhã, comece pela base baixada hoje.</p>
        </Card>
      )}
    </>
  );
}

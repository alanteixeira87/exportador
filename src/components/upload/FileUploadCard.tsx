import { FileInput, Upload } from "lucide-react";

export function FileUploadCard({
  mode,
  singleFile,
  baseFile,
  reexecFile,
  onSingleFileChange,
  onBaseFileChange,
  onReexecFileChange,
}: {
  mode: "single" | "split";
  singleFile: File | null;
  baseFile: File | null;
  reexecFile: File | null;
  onSingleFileChange: (file: File | null) => void;
  onBaseFileChange: (file: File | null) => void;
  onReexecFileChange: (file: File | null) => void;
}) {
  const fileNameClass = "mt-3 truncate rounded-md bg-slate-900 px-3 py-2 text-sm text-slate-300";

  return (
    <div className="space-y-3">
      {mode === "single" ? (
        <label className="group block rounded-lg border border-slate-800 bg-slate-950/80 p-4 transition hover:border-cyan-400">
          <div className="flex items-center gap-3 text-slate-100">
            <FileInput className="h-5 w-5 text-cyan-400" />
            <span className="font-semibold">Selecionar planilha completa</span>
          </div>
          <p className="mt-2 text-sm text-slate-400">A planilha deve conter todas as abas obrigatórias.</p>
          <input
            type="file"
            accept=".xlsx"
            className="invisible absolute h-0 w-0"
            onChange={(event) => onSingleFileChange(event.target.files?.[0] ?? null)}
          />
          {singleFile && <p className={fileNameClass}>Arquivo selecionado: {singleFile.name}</p>}
        </label>
      ) : (
        <>
          <label className="group block rounded-lg border border-slate-800 bg-slate-950/80 p-4 transition hover:border-cyan-400">
            <div className="flex items-center gap-3 text-slate-100">
              <Upload className="h-5 w-5 text-cyan-400" />
              <span className="font-semibold">Selecionar Base Principal</span>
            </div>
            <p className="mt-2 text-sm text-slate-400">Contém Tickets Originais, De-para Teste e De-para Formato.</p>
            <input
              type="file"
              accept=".xlsx"
              className="invisible absolute h-0 w-0"
              onChange={(event) => onBaseFileChange(event.target.files?.[0] ?? null)}
            />
            {baseFile && <p className={fileNameClass}>Arquivo selecionado: {baseFile.name}</p>}
          </label>

          <label className="group block rounded-lg border border-slate-800 bg-slate-950/80 p-4 transition hover:border-cyan-400">
            <div className="flex items-center gap-3 text-slate-100">
              <FileInput className="h-5 w-5 text-cyan-400" />
              <span className="font-semibold">Selecionar Planilha de Reexecução</span>
            </div>
            <p className="mt-2 text-sm text-slate-400">Contém apenas a aba Tickets Reexecucao.</p>
            <input
              type="file"
              accept=".xlsx"
              className="invisible absolute h-0 w-0"
              onChange={(event) => onReexecFileChange(event.target.files?.[0] ?? null)}
            />
            {reexecFile && <p className={fileNameClass}>Arquivo selecionado: {reexecFile.name}</p>}
          </label>
        </>
      )}
      <p className="text-sm text-slate-500">Tamanho máximo recomendado por arquivo: 20 MB.</p>
    </div>
  );
}

import { useState } from "react";
import { FileCheck2, Upload } from "lucide-react";

export function Dropzone({ title, hint, file, onChange }: { title: string; hint: string; file: File | null; onChange: (file: File | null) => void }) {
  const [dragging, setDragging] = useState(false);
  const Icon = file ? FileCheck2 : Upload;

  return (
    <label
      className={`dropzone ${dragging ? "ativo" : ""}`}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const dropped = event.dataTransfer.files[0];
        if (dropped) onChange(dropped);
      }}
    >
      <span className="dropzone__icone" aria-hidden="true">
        <Icon size={32} />
      </span>
      <strong className="block">{title}</strong>
      <span className="subtitulo block">{hint}</span>
      <span className="subtitulo block">{file ? <strong>{file.name}</strong> : "Arraste o arquivo aqui ou clique para selecionar"}</span>
      <input
        type="file"
        accept=".xlsx"
        className="sr-only"
        onChange={(event) => {
          const selected = event.target.files?.[0];
          if (selected) onChange(selected);
          // permite escolher o mesmo arquivo de novo depois de "Limpar"
          event.target.value = "";
        }}
      />
    </label>
  );
}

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
  return (
    <div className="space-y-3">
      {mode === "single" ? (
        <Dropzone
          key="single"
          title="Planilha completa"
          hint="A planilha deve conter todas as abas obrigatórias."
          file={singleFile}
          onChange={onSingleFileChange}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          <Dropzone
            key="base"
            title="Base Principal"
            hint="Contém Tickets Originais, De-para Teste e De-para Formato."
            file={baseFile}
            onChange={onBaseFileChange}
          />
          <Dropzone
            key="reexec"
            title="Planilha de Reexecução"
            hint="Contém apenas a aba Tickets Reexecucao."
            file={reexecFile}
            onChange={onReexecFileChange}
          />
        </div>
      )}
      <p className="subtitulo">Formato .xlsx. Tamanho máximo recomendado por arquivo: 20 MB.</p>
    </div>
  );
}

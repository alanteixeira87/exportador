import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownToLine,
  BarChart3,
  CheckCircle2,
  FileCheck2,
  FolderOpen,
  RefreshCcw,
  Search,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { ImportConfigCard } from "./components/config/ImportConfigCard";
import { ImportPreviewTable } from "./components/processing/ImportPreviewTable";
import { InconsistenciesTable, type TicketCorrectionValue } from "./components/processing/InconsistenciesTable";
import { ManualTestMappingPanel, type ManualTestMappingValue } from "./components/processing/ManualTestMappingPanel";
import { FileUploadCard } from "./components/upload/FileUploadCard";
import { UploadModeSelector } from "./components/upload/UploadModeSelector";
import { Button } from "./components/ui/Button";
import { Card } from "./components/ui/Card";
import { Input } from "./components/ui/Input";
import { Select } from "./components/ui/Select";
import { findWorksheet } from "./lib/excel/findWorksheet";
import { readWorkbookFromFile } from "./lib/excel/readWorkbookFromFile";
import { worksheetToJson } from "./lib/excel/worksheetToJson";
import { buildTestMapping } from "./lib/mappings/buildTestMapping";
import { createComparableKey } from "./lib/normalizers/createComparableKey";
import { normalizeText } from "./lib/normalizers/normalizeText";
import { normalizeTicket } from "./lib/normalizers/normalizeTicket";
import { processReexecucoes } from "./lib/processors/processReexecucoes";
import { loadConfig, saveConfig } from "./lib/storage/localStorageConfig";
import type { ProcessingConfig } from "./lib/types/processing";
import { validateRequiredColumns } from "./lib/validators/validateRequiredColumns";
import { validateWorkbookStructure } from "./lib/validators/validateWorkbookStructure";

const DEFAULT_CONFIG: ProcessingConfig = {
  ciclo: "16",
  grupo: "Reteste",
  wellKnown: "Well-known1",
  slaTeste: "46087",
  cliente: "1",
};

const REEXEC_COLUMNS = ["#", "Número do ticket gerado pela FVP"];
const ORIGINAL_REQUIRED_COLUMNS = ["#", "Authorization Server ID", "Segmento executado"];
const ORIGINAL_DESIRABLE_COLUMNS = [
  "Módulo do teste executado",
  "Módulo de teste executado",
  "Forma de execução",
  "Sistema Operacional",
  "Prazo de SLA",
  "Título",
];
const TEST_MAPPING_COLUMNS = ["Teste antigo", "Nome atualizado", "Plano de teste"];
const FORMAT_MAPPING_COLUMNS = ["Formato", "Formato normalizado"];

type UploadMode = "single" | "split";
type ProcessingScope = "ambos" | "reexecucao" | "contestacao";

type ParsedData = {
  ticketsReexecucao: Array<Record<string, string>>;
  ticketsOriginais: Array<Record<string, string>>;
  deParaTeste: Array<Record<string, string>>;
  deParaFormato: Array<Record<string, string>>;
};

function validateXlsxFile(file: File | null, label: string): string[] {
  if (!file) return [`Selecione ${label} antes de validar a estrutura.`];
  return file.name.toLowerCase().endsWith(".xlsx") ? [] : [`Erro estrutural: ${label} deve ser um arquivo .xlsx.`];
}

function validateSheetHasData(rows: Array<Record<string, string>>, sheetName: string): string[] {
  return rows.length > 0 ? [] : [`Erro estrutural: a aba "${sheetName}" está sem dados.`];
}

function readRequiredSheet(workbook: Awaited<ReturnType<typeof readWorkbookFromFile>>, sheetName: string) {
  const worksheet = findWorksheet(workbook, sheetName);
  if (!worksheet) throw new Error(`Erro estrutural: a aba "${sheetName}" não foi encontrada.`);
  return worksheet;
}

function MetricCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string | number;
  icon: typeof BarChart3;
  tone: "cyan" | "emerald" | "amber" | "rose";
}) {
  const toneClasses = {
    cyan: "border-cyan-500/20 bg-cyan-500/10 text-cyan-200",
    emerald: "border-emerald-500/20 bg-emerald-500/10 text-emerald-200",
    amber: "border-amber-500/20 bg-amber-500/10 text-amber-200",
    rose: "border-rose-500/20 bg-rose-500/10 text-rose-200",
  };

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-400">{label}</p>
        <span className={`rounded-lg border p-2 ${toneClasses[tone]}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 text-3xl font-semibold text-white">{value}</p>
    </div>
  );
}

function App() {
  const [mode, setMode] = useState<UploadMode>("single");
  const [config, setConfigState] = useState<ProcessingConfig>(() => loadConfig() ?? DEFAULT_CONFIG);
  const [singleFile, setSingleFile] = useState<File | null>(null);
  const [baseFile, setBaseFile] = useState<File | null>(null);
  const [reexecFile, setReexecFile] = useState<File | null>(null);
  const [processingScope, setProcessingScope] = useState<ProcessingScope>("ambos");
  const [validationMessages, setValidationMessages] = useState<string[]>([]);
  const [warningMessages, setWarningMessages] = useState<string[]>([]);
  const [parsedData, setParsedData] = useState<ParsedData | null>(null);
  const [processingResult, setProcessingResult] = useState<ReturnType<typeof processReexecucoes> | null>(null);
  const [searchImport, setSearchImport] = useState("");
  const [filterTipoTeste, setFilterTipoTeste] = useState("");
  const [filterPlano, setFilterPlano] = useState("");
  const [searchInconsistency, setSearchInconsistency] = useState("");
  const [filterSeverity, setFilterSeverity] = useState("");
  const [manualTestMappings, setManualTestMappings] = useState<Record<string, ManualTestMappingValue>>({});
  const [manualLookupTickets, setManualLookupTickets] = useState<Record<string, string>>({});
  const [manualLookupMessages, setManualLookupMessages] = useState<Record<string, string>>({});
  const [manualTicketCorrections, setManualTicketCorrections] = useState<Record<string, TicketCorrectionValue>>({});

  useEffect(() => {
    saveConfig(config);
  }, [config]);

  const isStructureValid = validationMessages.length === 0 && parsedData !== null;

  const filteredImportRows = useMemo(() => {
    if (!processingResult) return [];
    return processingResult.validRows.filter((row) => {
      const matchesSearch =
        searchImport === "" ||
        Object.values(row).some((value) => value.toLowerCase().includes(searchImport.toLowerCase()));
      const matchesTipo = filterTipoTeste === "" || row.tipoTeste === filterTipoTeste;
      const matchesPlano = filterPlano === "" || row.planoDeTeste === filterPlano;
      return matchesSearch && matchesTipo && matchesPlano;
    });
  }, [processingResult, searchImport, filterTipoTeste, filterPlano]);

  const filteredInconsistencies = useMemo(() => {
    if (!processingResult) return [];
    return processingResult.inconsistencies.filter((item) => {
      const matchesSearch =
        searchInconsistency === "" ||
        (item.ticketFilho?.toLowerCase().includes(searchInconsistency.toLowerCase()) ?? false) ||
        (item.ticketPai?.toLowerCase().includes(searchInconsistency.toLowerCase()) ?? false);
      const matchesSeverity = filterSeverity === "" || item.severidade === filterSeverity;
      return matchesSearch && matchesSeverity;
    });
  }, [processingResult, searchInconsistency, filterSeverity]);

  const uniqueTipoTestes = useMemo(() => {
    if (!processingResult) return [];
    return Array.from(new Set(processingResult.validRows.map((row) => row.tipoTeste))).sort();
  }, [processingResult]);

  const uniquePlanos = useMemo(() => {
    if (!processingResult) return [];
    return Array.from(new Set(processingResult.validRows.map((row) => row.planoDeTeste))).sort();
  }, [processingResult]);

  const testsWithoutMapping = useMemo(() => {
    if (!processingResult) return [];
    return Array.from(
      new Set(
        processingResult.inconsistencies
          .filter((item) => item.campoComErro === "Teste" && item.motivo.includes("mapeamento"))
          .map((item) => item.valorRecebido ?? "")
          .filter(Boolean),
      ),
    ).sort();
  }, [processingResult]);

  const scopedTicketsCount = useMemo(() => {
    if (!parsedData) return 0;
    if (processingScope === "ambos") return parsedData.ticketsReexecucao.length;
    return parsedData.ticketsReexecucao.filter((row) => {
      const subcategoriaKey = createComparableKey(row.subcategoria);
      if (processingScope === "contestacao") return subcategoriaKey === "contestacao";
      return subcategoriaKey === "reexecucao";
    }).length;
  }, [parsedData, processingScope]);

  const metrics = [
    {
      label: "Linhas lidas",
      value: processingResult?.summary.totalLinhasLidasReexecucao ?? scopedTicketsCount,
      icon: BarChart3,
      tone: "cyan" as const,
    },
    {
      label: "Registros válidos",
      value: processingResult?.summary.totalValidos ?? 0,
      icon: FileCheck2,
      tone: "emerald" as const,
    },
    {
      label: "Inconsistências",
      value: processingResult?.summary.totalInconsistencias ?? 0,
      icon: AlertTriangle,
      tone: processingResult?.summary.totalInconsistencias ? ("rose" as const) : ("amber" as const),
    },
    {
      label: "Status",
      value: isStructureValid ? "Validado" : "Pendente",
      icon: ShieldCheck,
      tone: isStructureValid ? ("emerald" as const) : ("amber" as const),
    },
  ];

  const handleConfigChange = (key: keyof ProcessingConfig, value: string) => {
    setConfigState((current) => ({ ...current, [key]: value }));
  };

  const handleScopeChange = (value: string) => {
    const nextScope = value as ProcessingScope;
    setProcessingScope(nextScope);
    setProcessingResult(null);
    setManualTicketCorrections({});
    setManualTestMappings({});
    setManualLookupTickets({});
    setManualLookupMessages({});
  };

  const getScopedParsedData = (): ParsedData | null => {
    if (!parsedData) return null;
    if (processingScope === "ambos") return parsedData;

    return {
      ...parsedData,
      ticketsReexecucao: parsedData.ticketsReexecucao.filter((row) => {
        const subcategoriaKey = createComparableKey(row.subcategoria);
        if (processingScope === "contestacao") return subcategoriaKey === "contestacao";
        return subcategoriaKey === "reexecucao";
      }),
    };
  };

  const collectWorkbookData = (workbook: Awaited<ReturnType<typeof readWorkbookFromFile>>): ParsedData => {
    return {
      ticketsReexecucao: worksheetToJson(readRequiredSheet(workbook, "Tickets Reexecucao"), REEXEC_COLUMNS),
      ticketsOriginais: worksheetToJson(readRequiredSheet(workbook, "Tickets Originais"), [
        ...ORIGINAL_REQUIRED_COLUMNS,
        ...ORIGINAL_DESIRABLE_COLUMNS,
      ]),
      deParaTeste: worksheetToJson(readRequiredSheet(workbook, "De-para Teste"), TEST_MAPPING_COLUMNS),
      deParaFormato: worksheetToJson(readRequiredSheet(workbook, "De-para Formato"), FORMAT_MAPPING_COLUMNS),
    };
  };

  const validateParsedData = (
    data: ParsedData,
    worksheets: {
      reexec?: ReturnType<typeof readRequiredSheet>;
      originals?: ReturnType<typeof readRequiredSheet>;
    },
  ) => {
    const messages = [
      ...validateSheetHasData(data.ticketsReexecucao, "Tickets Reexecucao"),
      ...validateSheetHasData(data.ticketsOriginais, "Tickets Originais"),
      ...validateSheetHasData(data.deParaTeste, "De-para Teste"),
      ...validateSheetHasData(data.deParaFormato, "De-para Formato"),
    ];
    const warnings: string[] = [];

    if (worksheets.reexec) {
      const reexecColumns = validateRequiredColumns(worksheets.reexec, REEXEC_COLUMNS, []);
      if (reexecColumns.missingRequired.length > 0) {
        messages.push(
          `Erro estrutural: a aba "Tickets Reexecucao" está faltando colunas obrigatórias: ${reexecColumns.missingRequired.join(", ")}`,
        );
      }
    }

    if (worksheets.originals) {
      const originalColumns = validateRequiredColumns(
        worksheets.originals,
        ORIGINAL_REQUIRED_COLUMNS,
        ORIGINAL_DESIRABLE_COLUMNS,
      );
      if (originalColumns.missingRequired.length > 0) {
        messages.push(
          `Erro estrutural: a aba "Tickets Originais" está faltando colunas obrigatórias: ${originalColumns.missingRequired.join(", ")}`,
        );
      }
      if (originalColumns.missingDesirable.length > 0) {
        warnings.push(
          `A aba "Tickets Originais" está faltando colunas desejáveis: ${originalColumns.missingDesirable.join(", ")}`,
        );
      }
    }

    return { messages, warnings };
  };

  const handleValidateStructure = async () => {
    setValidationMessages([]);
    setWarningMessages([]);
    setParsedData(null);
    setProcessingResult(null);

    try {
      const fileMessages =
        mode === "single"
          ? validateXlsxFile(singleFile, "a planilha completa")
          : [
              ...validateXlsxFile(baseFile, "a Base Principal"),
              ...validateXlsxFile(reexecFile, "a Planilha de Reexecução"),
            ];

      if (fileMessages.length > 0) {
        setValidationMessages(fileMessages);
        return;
      }

      if (mode === "single" && singleFile) {
        const workbook = await readWorkbookFromFile(singleFile);
        const messages = validateWorkbookStructure(workbook, [
          "Tickets Reexecucao",
          "Tickets Originais",
          "De-para Teste",
          "De-para Formato",
        ]);

        if (messages.length > 0) {
          setValidationMessages(messages);
          return;
        }

        const data = collectWorkbookData(workbook);
        const validation = validateParsedData(data, {
          reexec: readRequiredSheet(workbook, "Tickets Reexecucao"),
          originals: readRequiredSheet(workbook, "Tickets Originais"),
        });

        setParsedData(validation.messages.length === 0 ? data : null);
        setValidationMessages(validation.messages);
        setWarningMessages(validation.warnings);
        return;
      }

      if (mode === "split" && baseFile && reexecFile) {
        const baseWorkbook = await readWorkbookFromFile(baseFile);
        const reexecWorkbook = await readWorkbookFromFile(reexecFile);
        const messages = [
          ...validateWorkbookStructure(baseWorkbook, ["Tickets Originais", "De-para Teste", "De-para Formato"]),
          ...validateWorkbookStructure(reexecWorkbook, ["Tickets Reexecucao"]),
        ];

        if (messages.length > 0) {
          setValidationMessages(messages);
          return;
        }

        const data: ParsedData = {
          ticketsReexecucao: worksheetToJson(readRequiredSheet(reexecWorkbook, "Tickets Reexecucao"), REEXEC_COLUMNS),
          ticketsOriginais: worksheetToJson(readRequiredSheet(baseWorkbook, "Tickets Originais"), [
            ...ORIGINAL_REQUIRED_COLUMNS,
            ...ORIGINAL_DESIRABLE_COLUMNS,
          ]),
          deParaTeste: worksheetToJson(readRequiredSheet(baseWorkbook, "De-para Teste"), TEST_MAPPING_COLUMNS),
          deParaFormato: worksheetToJson(readRequiredSheet(baseWorkbook, "De-para Formato"), FORMAT_MAPPING_COLUMNS),
        };

        const validation = validateParsedData(data, {
          reexec: readRequiredSheet(reexecWorkbook, "Tickets Reexecucao"),
          originals: readRequiredSheet(baseWorkbook, "Tickets Originais"),
        });

        setParsedData(validation.messages.length === 0 ? data : null);
        setValidationMessages(validation.messages);
        setWarningMessages(validation.warnings);
      }
    } catch (error) {
      setValidationMessages([`Falha ao ler o arquivo: ${String(error)}`]);
      setParsedData(null);
      setProcessingResult(null);
    }
  };

  const handleProcessData = () => {
    const scopedData = getScopedParsedData();
    if (!scopedData) return;
    setProcessingResult(processReexecucoes({ ...scopedData, config, manualTestMappings, manualTicketCorrections }));
  };

  const handleManualMappingChange = (testName: string, field: keyof ManualTestMappingValue, value: string) => {
    setManualTestMappings((current) => ({
      ...current,
      [testName]: {
        planoDeTeste: current[testName]?.planoDeTeste ?? "",
        testePrincipal: current[testName]?.testePrincipal ?? "",
        [field]: value,
      },
    }));
  };

  const handleLookupTicketChange = (testName: string, value: string) => {
    setManualLookupTickets((current) => ({ ...current, [testName]: value }));
  };

  const handleLookupTicket = (testName: string) => {
    if (!parsedData) return;

    const lookupTicket = normalizeTicket(manualLookupTickets[testName]);
    if (!lookupTicket) {
      setManualLookupMessages((current) => ({ ...current, [testName]: "Informe um ticket para consulta." }));
      return;
    }

    const original = parsedData.ticketsOriginais.find((row) => normalizeTicket(row["#"]) === lookupTicket);
    if (!original) {
      setManualLookupMessages((current) => ({ ...current, [testName]: "Ticket não encontrado em Tickets Originais." }));
      return;
    }

    const nomeTesteOriginal = normalizeText(original.modulodotesteexecutado) || normalizeText(original.modulodetesteexecutado);
    if (!nomeTesteOriginal) {
      setManualLookupMessages((current) => ({ ...current, [testName]: "Ticket encontrado, mas sem módulo de teste preenchido." }));
      return;
    }

    const testMapping = buildTestMapping(parsedData.deParaTeste);
    const mappedTest = testMapping.get(createComparableKey(nomeTesteOriginal));
    if (!mappedTest) {
      setManualLookupMessages((current) => ({
        ...current,
        [testName]: `Ticket encontrado com teste "${nomeTesteOriginal}", mas esse teste não está no De/Para.`,
      }));
      return;
    }

    setManualTestMappings((current) => ({
      ...current,
      [testName]: {
        planoDeTeste: mappedTest.planoDeTeste,
        testePrincipal: mappedTest.testePrincipal,
      },
    }));
    setManualLookupMessages((current) => ({
      ...current,
      [testName]: `Dados preenchidos pelo ticket ${lookupTicket}: ${nomeTesteOriginal}`,
    }));
  };

  const handleApplyManualMappings = () => {
    const scopedData = getScopedParsedData();
    if (!scopedData) return;
    setProcessingResult(processReexecucoes({ ...scopedData, config, manualTestMappings, manualTicketCorrections }));
  };

  const handleTicketCorrectionChange = (rowKey: string, field: keyof TicketCorrectionValue, value: string) => {
    setManualTicketCorrections((current) => ({
      ...current,
      [rowKey]: {
        ticketFilho: current[rowKey]?.ticketFilho,
        ticketPai: current[rowKey]?.ticketPai,
        [field]: value,
      },
    }));
  };

  const handleApplyTicketCorrections = () => {
    const scopedData = getScopedParsedData();
    if (!scopedData) return;
    setProcessingResult(processReexecucoes({ ...scopedData, config, manualTestMappings, manualTicketCorrections }));
  };

  const handleExportFinal = async () => {
    if (!processingResult) return;
    const { exportFinalWorkbook } = await import("./lib/excel/exportWorkbook");
    await exportFinalWorkbook(processingResult.validRows, processingResult.inconsistencies);
  };

  const handleClear = () => {
    setSingleFile(null);
    setBaseFile(null);
    setReexecFile(null);
    setParsedData(null);
    setProcessingResult(null);
    setValidationMessages([]);
    setWarningMessages([]);
    setSearchImport("");
    setFilterTipoTeste("");
    setFilterPlano("");
    setSearchInconsistency("");
    setFilterSeverity("");
    setManualTestMappings({});
    setManualLookupTickets({});
    setManualLookupMessages({});
    setManualTicketCorrections({});
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto flex min-h-screen max-w-[1800px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <header className="rounded-lg border border-slate-800 bg-slate-900/90 px-6 py-5 shadow-card">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.24em] text-cyan-300/80">Service Desk</p>
              <h1 className="mt-1 text-3xl font-semibold text-white">Importador de Reexecuções</h1>
              <p className="mt-2 max-w-3xl text-sm text-slate-300">
                Validação, cruzamento e exportação de reexecuções em um painel único.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Button onClick={handleValidateStructure} variant="secondary">
                <FolderOpen className="mr-2 h-4 w-4" /> Validar estrutura
              </Button>
              <Button onClick={handleProcessData} disabled={!isStructureValid}>
                <Zap className="mr-2 h-4 w-4" /> Processar dados
              </Button>
              <Button onClick={handleExportFinal} disabled={!processingResult} variant="secondary">
                <ArrowDownToLine className="mr-2 h-4 w-4" /> Exportar Excel
              </Button>
              <Button onClick={handleClear} variant="ghost">
                <RefreshCcw className="mr-2 h-4 w-4" /> Limpar
              </Button>
            </div>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => (
            <MetricCard key={metric.label} {...metric} />
          ))}
        </section>

        <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(320px,0.8fr)]">
          <div>
            <Card title="Configurações da importação">
              <div className="space-y-5">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-300">Tipo de ticket</label>
                  <select
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 outline-none transition-colors focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20"
                    value={processingScope}
                    onChange={(event) => handleScopeChange(event.target.value)}
                  >
                    <option value="ambos">Ambos</option>
                    <option value="reexecucao">Retestes / Reexecução</option>
                    <option value="contestacao">Contestação</option>
                  </select>
                </div>
                <ImportConfigCard config={config} onConfigChange={handleConfigChange} />
              </div>
            </Card>
          </div>

          <div>
            <Card title="Arquivos">
              <div className="space-y-5">
                <UploadModeSelector mode={mode} onChange={setMode} />
                <FileUploadCard
                  mode={mode}
                  singleFile={singleFile}
                  baseFile={baseFile}
                  reexecFile={reexecFile}
                  onSingleFileChange={setSingleFile}
                  onBaseFileChange={setBaseFile}
                  onReexecFileChange={setReexecFile}
                />
              </div>
            </Card>
          </div>

          <div>
            <Card title="Status de validação">
              <div className="space-y-3">
                {validationMessages.length === 0 ? (
                  <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-4 text-emerald-100">
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="h-4 w-4 text-emerald-300" /> Estrutura válida.
                    </div>
                  </div>
                ) : (
                  validationMessages.map((message) => (
                    <div key={message} className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-4 text-rose-100">
                      <p className="text-sm">{message}</p>
                    </div>
                  ))
                )}

                {warningMessages.length > 0 && (
                  <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-4 text-amber-100">
                    <div className="flex items-center gap-2 text-sm">
                      <ShieldCheck className="h-4 w-4 text-amber-200" /> Avisos:
                    </div>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                      {warningMessages.map((warning) => (
                        <li key={warning}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </section>

        <main className="min-w-0 flex-1 space-y-6">
            <Card title="Prévia da Importação">
              <div className="flex flex-col gap-4">
                <div className="grid gap-3 lg:grid-cols-[minmax(220px,1fr)_220px_220px]">
                  <Input value={searchImport} onChange={(event) => setSearchImport(event.target.value)} placeholder="Buscar na importação" />
                  <Select value={filterTipoTeste} onChange={(event) => setFilterTipoTeste(event.target.value)} options={uniqueTipoTestes} placeholder="Filtrar Tipo Teste" />
                  <Select value={filterPlano} onChange={(event) => setFilterPlano(event.target.value)} options={uniquePlanos} placeholder="Filtrar Plano de teste" />
                </div>
                <ImportPreviewTable rows={filteredImportRows} />
              </div>
            </Card>

            <Card title="Correção manual">
              <ManualTestMappingPanel
                tests={testsWithoutMapping}
                values={manualTestMappings}
                lookupTickets={manualLookupTickets}
                lookupMessages={manualLookupMessages}
                onChange={handleManualMappingChange}
                onLookupTicketChange={handleLookupTicketChange}
                onLookupTicket={handleLookupTicket}
                onApply={handleApplyManualMappings}
              />
              {testsWithoutMapping.length === 0 && (
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-6 text-slate-400">
                  <p>Nenhum teste sem De/Para pendente.</p>
                </div>
              )}
            </Card>

            <Card title="Prévia de Inconsistências">
              <div className="flex flex-col gap-4">
                <div className="grid gap-3 lg:grid-cols-[minmax(220px,1fr)_220px_220px]">
                  <Input value={searchInconsistency} onChange={(event) => setSearchInconsistency(event.target.value)} placeholder="Buscar ticket" />
                  <Select
                    value={filterSeverity}
                    onChange={(event) => setFilterSeverity(event.target.value)}
                    options={["critico", "mapeamento", "obrigatorio", "alerta"]}
                    placeholder="Filtrar Severidade"
                  />
                  <div className="flex min-h-11 items-center gap-2 rounded-lg border border-slate-800 bg-slate-950 px-3 text-slate-400">
                    <Search className="h-4 w-4" />
                    <span>{filteredInconsistencies.length} filtradas</span>
                  </div>
                </div>
                <InconsistenciesTable
                  rows={filteredInconsistencies}
                  corrections={manualTicketCorrections}
                  onCorrectionChange={handleTicketCorrectionChange}
                  onApplyCorrections={handleApplyTicketCorrections}
                />
              </div>
            </Card>
        </main>
      </div>
    </div>
  );
}

export default App;

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownToLine, FolderOpen, Menu, RefreshCcw, Zap } from "lucide-react";
import { UpdateBasePanel } from "./components/base/UpdateBasePanel";
import { ImportConfigCard } from "./components/config/ImportConfigCard";
import { Sidebar, VIEW_TITLES, type View } from "./components/layout/Sidebar";
import { ImportPreviewTable } from "./components/processing/ImportPreviewTable";
import { InconsistenciesTable, type TicketCorrectionValue } from "./components/processing/InconsistenciesTable";
import { ManualTestMappingPanel, type ManualTestMappingValue } from "./components/processing/ManualTestMappingPanel";
import { ConfirmMappingDialog } from "./components/processing/ConfirmMappingDialog";
import { SavedMappingsTable } from "./components/processing/SavedMappingsTable";
import { FileUploadCard } from "./components/upload/FileUploadCard";
import { UploadModeSelector } from "./components/upload/UploadModeSelector";
import { Button } from "./components/ui/Button";
import { Card } from "./components/ui/Card";
import { Input } from "./components/ui/Input";
import { Select } from "./components/ui/Select";
import { exportCsv } from "./lib/csv/exportCsv";
import { isValidSla, todayExcelSerial } from "./lib/excel/excelDate";
import { findWorksheet } from "./lib/excel/findWorksheet";
import { readWorkbookFromFile } from "./lib/excel/readWorkbookFromFile";
import { worksheetToJson } from "./lib/excel/worksheetToJson";
import { buildTestMapping } from "./lib/mappings/buildTestMapping";
import { createComparableKey } from "./lib/normalizers/createComparableKey";
import { normalizeText } from "./lib/normalizers/normalizeText";
import { normalizeTicket } from "./lib/normalizers/normalizeTicket";
import { processReexecucoes } from "./lib/processors/processReexecucoes";
import { loadConfig, saveConfig } from "./lib/storage/localStorageConfig";
import {
  loadTestMappings,
  mergeTestMappings,
  savedMappingsToApply,
  storeTestMappings,
  type SavedTestMapping,
} from "./lib/storage/testMappings";
import type { ProcessingConfig } from "./lib/types/processing";
import { validateRequiredColumns } from "./lib/validators/validateRequiredColumns";
import { validateWorkbookStructure } from "./lib/validators/validateWorkbookStructure";

const DEFAULT_CONFIG: ProcessingConfig = {
  ciclo: "16",
  grupo: "Reteste",
  wellKnown: "Well-known1",
  slaTeste: todayExcelSerial(),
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

function MetricCard({ label, value, hint }: { label: string; value: string | number; hint: string }) {
  return (
    <div className="card kpi">
      <span className="kpi__rotulo">{label}</span>
      <span className={`kpi__valor ${typeof value === "string" ? "kpi__valor--texto" : ""}`}>{value}</span>
      <span className="kpi__legenda">{hint}</span>
    </div>
  );
}

const SIDEBAR_KEY = "sidebar:recolhida";
// mesmo ponto de quebra do CSS: abaixo dele a sidebar vira gaveta
const SMALL_SCREEN = "(max-width: 960px)";

function readCollapsed(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_KEY) === "1";
  } catch {
    return false;
  }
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

  const [view, setView] = useState<View>("arquivos");
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);

  useEffect(() => {
    saveConfig(config);
  }, [config]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_KEY, collapsed ? "1" : "0");
    } catch {
      // sem armazenamento: a preferência vale só nesta sessão
    }
  }, [collapsed]);

  const toggleMenu = () => {
    if (window.matchMedia(SMALL_SCREEN).matches) setMenuOpen(true);
    else setCollapsed((current) => !current);
  };

  const isStructureValid = validationMessages.length === 0 && parsedData !== null;
  const hasSla = isValidSla(config.slaTeste);
  const [ignoreDevice, setIgnoreDevice] = useState(false);
  const [savedMappings, setSavedMappings] = useState(loadTestMappings);
  const [pendingMappings, setPendingMappings] = useState<SavedTestMapping[] | null>(null);
  const [storageFailed, setStorageFailed] = useState(false);
  // muda a cada troca de arquivo, para descartar uma leitura que ainda estava em andamento
  const dataVersion = useRef(0);
  const [isOutdated, setIsOutdated] = useState(false);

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

  // nomes que já existem no De-para Teste, com o plano de cada um
  const knownTests = useMemo(
    () =>
      new Map(
        Array.from(buildTestMapping(parsedData?.deParaTeste ?? []).values()).map((item) => [item.testePrincipal, item.planoDeTeste]),
      ),
    [parsedData],
  );

  const metrics = [
    {
      label: "Linhas lidas",
      value: processingResult?.summary.totalLinhasLidasReexecucao ?? scopedTicketsCount,
      hint: "Tickets de reexecução",
    },
    { label: "Registros válidos", value: processingResult?.summary.totalValidos ?? 0, hint: "Prontos para exportar" },
    { label: "Inconsistências", value: processingResult?.summary.totalInconsistencias ?? 0, hint: "A revisar" },
    {
      label: "Status",
      value: isStructureValid ? "Validado" : "Pendente",
      hint: isStructureValid ? "Estrutura conferida" : "Valide a estrutura",
    },
  ];

  const currentStep = processingResult ? 2 : isStructureValid ? 1 : 0;

  const handleConfigChange = (key: keyof ProcessingConfig, value: string) => {
    setConfigState((current) => ({ ...current, [key]: value }));
    if (processingResult) {
      setProcessingResult(null);
      setIsOutdated(true);
    }
  };

  const resetData = () => {
    dataVersion.current += 1;
    setIsOutdated(false);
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

  const handleModeChange = (nextMode: UploadMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    resetData();
  };

  const handleFileChange = (setFile: (file: File | null) => void) => (file: File | null) => {
    setFile(file);
    resetData();
  };

  const handleIgnoreDeviceChange = (checked: boolean) => {
    setIgnoreDevice(checked);
    if (processingResult) {
      setProcessingResult(null);
      setIsOutdated(true);
    }
  };

  const handleUseUpdatedBase = (file: File) => {
    setMode("split");
    setBaseFile(file);
    resetData();
    setView("arquivos");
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
    setView("arquivos");
    setValidationMessages([]);
    setWarningMessages([]);
    setParsedData(null);
    setProcessingResult(null);
    setIsOutdated(false);
    const version = ++dataVersion.current;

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
        if (version !== dataVersion.current) return;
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
        if (version !== dataVersion.current) return;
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
      if (version !== dataVersion.current) return;
      setValidationMessages([`Falha ao ler o arquivo: ${String(error)}`]);
      setParsedData(null);
      setProcessingResult(null);
    }
  };

  const runProcessing = (data: ParsedData, mappings: SavedTestMapping[]) =>
    processReexecucoes({
      ...data,
      config,
      manualTestMappings: savedMappingsToApply(mappings, data.deParaTeste),
      manualTicketCorrections,
      ignoreDeviceProblems: ignoreDevice,
    });

  const handleProcessData = () => {
    const scopedData = getScopedParsedData();
    if (!scopedData || !hasSla) return;
    setProcessingResult(runProcessing(scopedData, savedMappings));
    setIsOutdated(false);
    setView("importacao");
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

  // abre o pop-up de conferência; nada é salvo antes da confirmação
  const handleApplyManualMappings = () => {
    const completed = testsWithoutMapping
      .map((nomePlanilha) => ({
        nomePlanilha,
        testePrincipal: manualTestMappings[nomePlanilha]?.testePrincipal.trim() ?? "",
        planoDeTeste: manualTestMappings[nomePlanilha]?.planoDeTeste.trim() ?? "",
      }))
      .filter((item) => item.testePrincipal && item.planoDeTeste);
    if (completed.length > 0) setPendingMappings(completed);
  };

  const updateSavedMappings = (next: SavedTestMapping[]) => {
    setSavedMappings(next);
    setStorageFailed(!storeTestMappings(next));
  };

  const handleConfirmMappings = () => {
    if (!pendingMappings) return;
    const next = mergeTestMappings(savedMappings, pendingMappings);
    updateSavedMappings(next);
    setPendingMappings(null);
    const scopedData = getScopedParsedData();
    if (scopedData) setProcessingResult(runProcessing(scopedData, next));
  };

  const handleRemoveMapping = (nomePlanilha: string) => {
    updateSavedMappings(savedMappings.filter((item) => item.nomePlanilha !== nomePlanilha));
    setManualTestMappings({});
    if (processingResult) {
      setProcessingResult(null);
      setIsOutdated(true);
    }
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
    setProcessingResult(runProcessing(scopedData, savedMappings));
  };

  const handleExportFinal = async () => {
    if (!processingResult) return;
    const { exportFinalWorkbook } = await import("./lib/excel/exportWorkbook");
    await exportFinalWorkbook(processingResult.validRows, processingResult.inconsistencies);
  };

  const handleExportCsv = () => {
    if (processingResult) exportCsv(processingResult.validRows);
  };

  const handleClear = () => {
    setView("arquivos");
    setSingleFile(null);
    setBaseFile(null);
    setReexecFile(null);
    resetData();
  };

  return (
    <div className="app">
      <Sidebar
        view={view}
        open={menuOpen}
        collapsed={collapsed}
        counts={{ correcao: testsWithoutMapping.length, inconsistencias: processingResult?.inconsistencies.length }}
        onSelect={setView}
        onClose={() => setMenuOpen(false)}
      />
      <div className="app__main">
        <header className="header">
          <button
            type="button"
            className="btn-icone header__menu"
            onClick={toggleMenu}
            aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
            title={collapsed ? "Expandir menu" : "Recolher menu"}
          >
            <Menu size={20} />
          </button>
          <h1 className="header__titulo">{VIEW_TITLES[view]}</h1>
          <div className="header__acoes">
            <span className="chip chip--verde" title="Os arquivos não saem do seu navegador">
              <span className="chip__ponto" aria-hidden="true" />
              Processamento local
            </span>
            <Button onClick={handleValidateStructure} variant="secondary">
              <FolderOpen size={16} /> Validar estrutura
            </Button>
            <Button onClick={handleProcessData} disabled={!isStructureValid || !hasSla} title={hasSla ? undefined : "Informe o SLA teste"}>
              <Zap size={16} /> Processar dados
            </Button>
            <Button onClick={handleExportFinal} disabled={!processingResult} variant="secondary">
              <ArrowDownToLine size={16} /> Exportar Excel
            </Button>
            <Button onClick={handleExportCsv} disabled={!processingResult?.validRows.length} variant="secondary">
              <ArrowDownToLine size={16} /> Exportar CSV
            </Button>
            <Button onClick={handleClear} variant="ghost">
              <RefreshCcw size={16} /> Limpar
            </Button>
          </div>
        </header>

        <main className="conteudo !pt-5">
          {view !== "atualizar" && (
          <>
          <ol className="passos m-0 list-none p-0">
            {["Arquivos e validação", "Processamento", "Revisão e exportação"].map((step, index) => (
              <li key={step} className={`passo ${index === currentStep ? "atual" : ""} ${index < currentStep ? "feito" : ""}`}>
                <span className="passo__n">{index < currentStep ? "✓" : index + 1}</span>
                {step}
              </li>
            ))}
          </ol>

          <section className="kpis">
            {metrics.map((metric) => (
              <MetricCard key={metric.label} {...metric} />
            ))}
          </section>
          </>
          )}

          {isOutdated && (
            <div className="aviso aviso--alerta" role="status">
              As configurações mudaram. Clique em Processar dados para atualizar o resultado antes de exportar.
            </div>
          )}
          {!hasSla && (
            <div className="aviso aviso--alerta" role="status">
              Informe a data do SLA teste em Arquivos e configuração para poder processar.
            </div>
          )}

          {/* escondido em vez de removido, para não perder a comparação ao trocar de tela */}
          <div className={view === "atualizar" ? "pilha" : "hidden"}>
            <UpdateBasePanel savedMappings={savedMappings} onUseBase={handleUseUpdatedBase} />
          </div>

          {view === "arquivos" && (
            <>
              {validationMessages.map((message) => (
                <div key={message} className="aviso aviso--erro" role="alert">
                  {message}
                </div>
              ))}
              {validationMessages.length === 0 && (
                <div className={`aviso ${parsedData ? "aviso--ok" : ""}`} role="status">
                  {parsedData ? "Estrutura válida. Clique em Processar dados." : "Selecione os arquivos e clique em Validar estrutura."}
                </div>
              )}
              {warningMessages.length > 0 && (
                <div className="aviso aviso--alerta">
                  <div>
                    <strong>Avisos</strong>
                    <ul className="mt-1 list-disc pl-5">
                      {warningMessages.map((warning) => (
                        <li key={warning}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <div className="grade-config">
                <Card eyebrow="Entrada" title="Arquivos">
                  <UploadModeSelector mode={mode} onChange={handleModeChange} />
                  <FileUploadCard
                    mode={mode}
                    singleFile={singleFile}
                    baseFile={baseFile}
                    reexecFile={reexecFile}
                    onSingleFileChange={handleFileChange(setSingleFile)}
                    onBaseFileChange={handleFileChange(setBaseFile)}
                    onReexecFileChange={handleFileChange(setReexecFile)}
                  />
                </Card>
                <Card eyebrow="Parâmetros" title="Configurações da importação">
                  <label className="campo">
                    <span className="campo__rotulo">Tipo de ticket</span>
                    <select className="select" value={processingScope} onChange={(event) => handleScopeChange(event.target.value)}>
                      <option value="ambos">Ambos</option>
                      <option value="reexecucao">Retestes / Reexecução</option>
                      <option value="contestacao">Contestação</option>
                    </select>
                  </label>
                  <ImportConfigCard config={config} onConfigChange={handleConfigChange} />
                  <label className="aviso cursor-pointer">
                    <input type="checkbox" className="mt-1" checked={ignoreDevice} onChange={(event) => handleIgnoreDeviceChange(event.target.checked)} />
                    <span>
                      <strong className="block">Ignorar tipo de dispositivo ausente ou inválido</strong>
                      A linha é aceita se o número do ticket pai aparecer no título ou na descrição do filho. Sem dispositivo válido, vale a forma de execução ou App.
                    </span>
                  </label>
                </Card>
              </div>
            </>
          )}

          {!!processingResult?.deviceIgnored.length && (
            <div className="aviso aviso--alerta" role="status">
              {processingResult.deviceIgnored.length} registro(s) aceito(s) com o dispositivo ignorado e o ticket pai confirmado. Tickets filhos:{" "}
              {processingResult.deviceIgnored.join(", ")}.
            </div>
          )}

          {view === "importacao" && (
            <Card eyebrow="Revisão" title="Registros para importação" subtitle={`${filteredImportRows.length} registros exibidos`}>
              <div className="grid gap-3 lg:grid-cols-[minmax(220px,1fr)_220px_220px]">
                <Input value={searchImport} onChange={(event) => setSearchImport(event.target.value)} placeholder="Buscar na importação" />
                <Select value={filterTipoTeste} onChange={(event) => setFilterTipoTeste(event.target.value)} options={uniqueTipoTestes} placeholder="Filtrar Tipo Teste" />
                <Select value={filterPlano} onChange={(event) => setFilterPlano(event.target.value)} options={uniquePlanos} placeholder="Filtrar Plano de teste" />
              </div>
              <ImportPreviewTable rows={filteredImportRows} />
            </Card>
          )}

          {view === "correcao" && (
            <Card eyebrow="De/Para" title="Testes sem mapeamento">
              <ManualTestMappingPanel
                tests={testsWithoutMapping}
                knownTests={knownTests}
                values={manualTestMappings}
                lookupTickets={manualLookupTickets}
                lookupMessages={manualLookupMessages}
                onChange={handleManualMappingChange}
                onLookupTicketChange={handleLookupTicketChange}
                onLookupTicket={handleLookupTicket}
                onApply={handleApplyManualMappings}
              />
              {testsWithoutMapping.length === 0 && <div className="vazio">Nenhum teste sem De/Para pendente.</div>}
            </Card>
          )}

          {view === "correcao" && (
            <Card
              eyebrow="Memória do sistema"
              title="De-para salvos"
              subtitle="Ficam neste navegador. Se o nome entrar na aba De-para Teste, vale o da planilha."
            >
              {storageFailed && <div className="aviso aviso--erro">O navegador não deixou salvar. Vale só até fechar a página.</div>}
              <SavedMappingsTable mappings={savedMappings} onRemove={handleRemoveMapping} />
            </Card>
          )}

          {view === "inconsistencias" && (
            <Card eyebrow="Revisão" title="Linhas com problema" subtitle={`${filteredInconsistencies.length} inconsistências exibidas`}>
              <div className="grid gap-3 lg:grid-cols-[minmax(220px,1fr)_220px]">
                <Input value={searchInconsistency} onChange={(event) => setSearchInconsistency(event.target.value)} placeholder="Buscar ticket" />
                <Select
                  value={filterSeverity}
                  onChange={(event) => setFilterSeverity(event.target.value)}
                  options={["critico", "mapeamento", "obrigatorio", "alerta"]}
                  placeholder="Filtrar Severidade"
                />
              </div>
              <InconsistenciesTable
                rows={filteredInconsistencies}
                corrections={manualTicketCorrections}
                onCorrectionChange={handleTicketCorrectionChange}
                onApplyCorrections={handleApplyTicketCorrections}
              />
            </Card>
          )}
        </main>
        {pendingMappings && (
          <ConfirmMappingDialog
            mappings={pendingMappings}
            knownTests={new Set(knownTests.keys())}
            onConfirm={handleConfirmMappings}
            onCancel={() => setPendingMappings(null)}
          />
        )}
      </div>
    </div>
  );
}

export default App;

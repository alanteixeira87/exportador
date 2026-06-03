# reexecucao-service-desk-importer

Uma ferramenta web estática para processar planilhas Excel de reexecuções Service Desk diretamente no navegador.

## Objetivo

A aplicação valida tickets de reexecução, cruza com a base original e gera a planilha final de importação com duas abas:

- `Importacao`
- `Inconsistencias`

Tudo ocorre localmente no browser, sem backend, sem API e sem envio de dados para servidores.

## Stack

- Vite
- React
- TypeScript
- Tailwind CSS
- ExcelJS
- Zod
- Lucide React
- LocalStorage

## Como instalar

```bash
npm install
```

## Como rodar localmente

```bash
npm run dev
```

## Como gerar build

```bash
npm run build
```

## Como publicar no GitHub Pages

### Modo 1 — GitHub Actions

O workflow em `.github/workflows/deploy.yml` publica automaticamente a pasta `dist` no GitHub Pages quando houver push na branch `main`.

### Modo 2 — gh-pages

```bash
npm run deploy
```

## Configurar `base` no Vite

O `vite.config.ts` já define o `base` para `"/reexecucao-service-desk-importer/"` em produção.
Em desenvolvimento local, o `base` permanece `"/"`.

## Como usar

1. Selecione o modo de upload:
   - `Planilha única` para documento completo.
   - `Base principal + Reexecução` para dois arquivos separados.
2. Faça upload dos arquivos `.xlsx`.
3. Clique em `Validar estrutura`.
4. Clique em `Processar dados`.
5. Exporte o Excel final.

## Estrutura esperada da planilha

Abas obrigatórias:

- `Tickets Reexecucao`
- `Tickets Originais`
- `De-para Teste`
- `De-para Formato`

A aba `Instruções` é ignorada.

## Regras de negócio

- O ticket filho vem de `Tickets Reexecucao.#`.
- O ticket pai vem de `Tickets Reexecucao.Número do ticket gerado pela FVP`.
- Os dados do ticket pai são buscados em `Tickets Originais`.
- O nome do teste é normalizado usando `De-para Teste`.
- O formato é normalizado usando `De-para Formato`.
- A aba final `Importacao` contém as colunas exigidas e respectiva ordem.

## Validações

- Abas obrigatórias são validadas.
- Colunas obrigatórias são validadas.
- Inconsistências são exibidas em tabela e exportadas.

## Exportar o Excel final

O botão `Exportar Excel final` gera `importacao-reexecucoes-processada.xlsx` com as abas:

- `Importacao`
- `Inconsistencias`

## Limitações do MVP

- Não há backend.
- Não há API.
- Não há persistência de histórico.
- Todos os dados são processados localmente no navegador.

## Privacidade

Nenhum dado da planilha é enviado para servidores externos. Todos os cálculos e o arquivo final são gerados localmente no browser.

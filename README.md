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

## Usar sem instalar nada (arquivo único)

```bash
npm run build:offline
```

Gera `offline/importador-reexecucoes.html`. Abra com dois cliques ou envie para outra pessoa. Os dados continuam sendo processados só no navegador. Sem internet, a fonte Outfit é substituída pela fonte do sistema.

Depois de alterar o código, gere o arquivo de novo.

## Como publicar no GitHub Pages

1. Envie o conteúdo desta pasta (onde está o `package.json`) para a raiz do repositório.
2. No GitHub, em `Settings > Pages`, escolha `GitHub Actions` como origem.
3. Cada push na branch `main` publica o site. O arquivo único também fica disponível em `<endereço do site>/importador-reexecucoes.html`.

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

- Um `#` digitado junto do número do ticket é ignorado.
- `Mobile-browser` é convertido para `App`.
- Opção `Ignorar tipo de dispositivo ausente ou inválido` (desligada por padrão): aceita a linha se o número do ticket pai aparecer no título ou na descrição do filho; usa a forma de execução ou `App`.

## De-para salvo pelo sistema

Em `Correção manual`, informe o nome no sistema de um teste sem de-para, confira no pop-up e confirme. O de-para fica salvo no navegador e é aplicado nas próximas planilhas. A aba `De-para Teste` tem prioridade. Os salvos podem ser removidos na mesma tela.

## Atualizar a Base principal

Na tela `Atualizar base`, envie a base atual e o relatório de tickets originais. Os tickets são comparados por `#`: os novos são incluídos e os existentes atualizados (campo vazio não apaga o preenchido). O original não é alterado; baixe a cópia atualizada.

Linhas com duas colunas a mais junto de `Sistema Operacional` (dados empurrados) são realinhadas, tanto na atualização quanto na leitura para as reexecuções.

## Validações

- Abas obrigatórias são validadas.
- Colunas obrigatórias são validadas.
- Inconsistências são exibidas em tabela e exportadas.

## Exportar o Excel final

O botão `Exportar Excel final` gera `importacao-reexecucoes-processada.xlsx` com as abas:

- `Importacao`
- `Inconsistencias`

## Exportar CSV

O botão `Exportar CSV` gera `importacao-reexecucoes-processada.csv` somente com os registros válidos (as colunas da aba `Importacao`): separado por `;`, UTF-8 com BOM e `SLA teste` no formato mês/dia/ano.

## Limitações do MVP

- Não há backend.
- Não há API.
- Não há persistência de histórico.
- Todos os dados são processados localmente no navegador.

## Privacidade

Nenhum dado da planilha é enviado para servidores externos. Todos os cálculos e o arquivo final são gerados localmente no browser.

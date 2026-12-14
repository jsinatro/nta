# <img src="atlas-logo.svg" width="40" alt=""> Atlas

Árvore genealógica particular, com experiência familiar para usuários iniciantes e instrumentos de pesquisa para genealogistas. Aplicativo independente do catálogo NTA.

[Abrir Atlas](https://jsinatro.github.io/nta/atlas-das-linhagens/)

## Uso

1. Abra o acervo fictício ou **Arquivo → Importar e exportar GEDCOM**.
2. Importe um arquivo local ou um endereço HTTP/HTTPS direto com CORS.
3. Abra **Central** para o painel e os módulos; alterne entre os modos Familiar e Genealogista. **Árvore**, **Pessoa**, **Buscar** e **Acervos** continuam disponíveis.
4. Edite pessoas, famílias, fatos, notas e citações; organize pesquisa, biografias particulares e mídias. Consulte Parentescos para ancestrais comuns e repetidos. Consulte **Pesquisa** para fontes, duplicatas e auditoria.
5. Exporte um GEDCOM atualizado ou um backup completo antes de alterações importantes.

O modo **Familiar** prioriza as tarefas cotidianas; o modo **Genealogista** destaca a pesquisa avançada. A preferência **Abas / Contínua**, independente do modo, controla apenas como a ficha é apresentada. Ambos aceitam tema claro ou escuro.

Na ficha, clique em **Editar** ou **Adicionar** ao lado do nascimento, batismo, falecimento ou sepultamento. Use **Fonte +** para vincular uma fonte existente ou cadastrar uma fonte com a citação no mesmo salvamento. Para editar nome, sexo e identificadores, use **Editar ficha**. As datas aceitam português (ex.: 12/04/1875, cerca de 1875, entre 1870 e 1880); datas já armazenadas não são reinterpretadas quando permanecem intocadas. Os cartões de família permitem incluir pais, irmãos na família de origem selecionada, cônjuges e filhos. Resultados de busca exibem datas, localidades e pais quando registrados. O vínculo é validado antes de salvar; a identificação da pessoa é sempre responsabilidade do usuário. Árvores de ascendência, descendência e leque oferecem zoom, arraste e tela cheia. O seletor de visualização e gerações e os comandos de navegação ficam sobre o próprio mapa, sem acompanhar o zoom ou arraste.

## Organização técnica

| Arquivo | Responsabilidade |
|---|---|
| `index.html` | Estrutura da aplicação, fichas e motor gráfico atual |
| `interface.css`, `interface.js` | Organização visual e navegação |
| `person-model.js`, `person-ui.js`, `person.css` | Entrada em português, edição contextual e cartões familiares |
| `atlas-logo.svg` | Identidade exclusiva |
| `gedcom.js` | Leitura e projeção genealógica |
| `editor-model.js` | Edição preservando registros GEDCOM |
| `workspace.js` | Coleções IndexedDB, salvamento e revisões |
| `advanced.js` | Fatos, vínculos, anexos e backups |
| `duplicates-model.js`, `duplicates-ui.js` | Comparação e fusão conservadora |
| `audit-model.js`, `audit-ui.js` | Auditoria de inconsistências |
| `sources-model.js`, `sources-ui.js` | Fontes e citações reutilizáveis |
| `cloud.js` | Sincronização opcional da edição autenticada |
| `studio-model.js`, `studio-ui.js`, `studio.css` | Central, índices e pesquisa, biografias e mídia particular, parentescos e relatórios |
| `sw.js` | Cache estático offline |
| `data/` | Demonstração fictícia; não armazena GEDCOMs de clientes |

## Persistência e limites

- Importações locais usam IndexedDB; não dependem de envio ao servidor.
- Exportação GEDCOM preserva bytes originais quando não editados; após edição, exporta o acervo atualizado. Mantenha o original como backup.
- Histórico local limitado a 15 revisões; anexos locais de até 10 MB por arquivo e 50 MB por coleção. Backup completo não é criptografado e não inclui o histórico integral.
- A edição independente pode operar offline após o cache inicial. O navegador pode remover armazenamento local; mantenha backups externos.
- Nuvem: implementação piloto, apenas na futura edição autenticada; cinco posições de 20 MB por pacote, sem criptografia ponta a ponta. Não está ativada no GitHub Pages.

## Integração com sites

O Atlas particular não deve ser copiado integralmente para um portal público. O Endogamia Barbalhense mantém uma edição de visitante própria, com dados públicos filtrados na origem. Mantenha o contrato de dados e as rotas; alterações do motor precisam de testes de ascendência, descendência, leque e privacidade. Veja [arquitetura](../docs/ARQUITETURA.md).

Não publique dados reais neste repositório. A homologação de navegador e da edição comercial ainda está pendente.

## Evolução

Leia o [plano modular do Atlas](../docs/ATLAS-EVOLUCAO.md). As extensões privadas de tarefa, biografia e retrato permanecem no GEDCOM mestre e não são publicadas automaticamente. A análise de caminhos é documental, limitada em profundidade, não calcula coeficientes genéticos.


### Testes da ficha

Execute `node --test atlas-das-linhagens/tests/*.cjs` na raiz do NTA.
Para o roteiro de navegador (Playwright/Chromium disponíveis), sirva a raiz por HTTP local na porta 8769 e execute `node atlas-das-linhagens/tests/person-ui-browser.js`. O roteiro usa a demonstração fictícia em um contexto isolado; não deve ser executado sobre acervos reais.


### Integração com Crivo 0.6 (Atlas v36)

Em **Central → Pesquisas pendentes**, use **Abrir Crivo para auditar GEDCOM** e, após a análise, baixe o arquivo em **Enviar pendências ao Atlas**. Importe o JSON no Atlas, confira as pessoas e selecione as pesquisas a incluir. O botão de seleção em lote exige identificador Atlas/FamilySearch único e nome coincidente. Casos envolvendo múltiplas pessoas indicam os registros relacionados, sem pré-selecionar um titular. A importação é reversível pelo histórico local e não altera fatos, fontes ou relações; o relatório antigo do Prisma continua aceito. Dados exclusivamente locais.


### Expandir árvore com o Nexo (Atlas v37)

Na Central, clique em **Expandir árvore com o Nexo → Preparar árvore para o Nexo**. Abra o Nexo e clique em **Usar árvore enviada pelo Atlas**; importe o GEDCOM complementar, confirme identidades, revise famílias e divergências e valide a simulação. Na Exportação, clique em **Entregar resultado ao Atlas**. Volte ao Atlas, atualize a situação e examine as contagens, amostra de registros e backup antes de confirmar.

A troca local no mesmo navegador/origem é voluntária e expira em 24 horas (a cópia expirada é removida no acesso seguinte). Uma transferência de cada vez; é possível encerrá-la sem alterar a árvore. O resultado só é aplicado à coleção e revisão exatas que originaram o mestre, com SHA-256, validação estrutural, IDs mestres e subestruturas privadas verificadas. A atualização conserva ID da coleção, original e anexos, cria uma nova revisão e guarda a anterior no histórico. Hipóteses de filiação marcadas por Nexo/Crivo ficam identificadas na ficha, fora da ascendência/descendência principal e não são usadas como prova biológica. A exportação GEDCOM tradicional continua disponível para uso independente ou arquivos acima de 100 MB.

### Atlas v39 — edição contextual

- Em Dados pessoais, edite nome, sexo ou um evento sem abrir a ficha completa.
- Na árvore, use **Editar pessoa central**.
- Em Família, use **Corrigir vínculos desta família**, selecione a participação incorreta e confira o impacto. Remover um progenitor afeta todos os filhos do núcleo; remover um filho não altera os irmãos. A ficha individual permanece cadastrada. Vínculos com detalhes documentais ou inconsistências são bloqueados na correção direta. A versão anterior permanece no histórico.

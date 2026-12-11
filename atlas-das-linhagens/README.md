# <img src="atlas-logo.svg" width="40" alt=""> Atlas

Árvore genealógica particular, com experiência familiar para usuários iniciantes e instrumentos de pesquisa para genealogistas. Aplicativo independente do catálogo NTA.

[Abrir Atlas](https://jsinatro.github.io/nta/atlas-das-linhagens/)

## Uso

1. Abra o acervo fictício ou **Arquivo → Importar e exportar GEDCOM**.
2. Importe um arquivo local ou um endereço HTTP/HTTPS direto com CORS.
3. Use **Árvore**, **Pessoa**, **Buscar** e **Acervos** para navegar.
4. Edite pessoas, famílias, fatos, notas e citações. Consulte **Pesquisa** para fontes, duplicatas e auditoria.
5. Exporte um GEDCOM atualizado ou um backup completo antes de alterações importantes.

O modo Clássico apresenta abas; o Completo apresenta as informações em sequência. Ambos aceitam tema claro ou escuro. Árvores de ascendência, descendência e leque oferecem zoom, arraste e tela cheia. O seletor de visualização e gerações e os comandos de navegação ficam sobre o próprio mapa, sem acompanhar o zoom ou arraste.

## Organização técnica

| Arquivo | Responsabilidade |
|---|---|
| `index.html` | Estrutura da aplicação, fichas e motor gráfico atual |
| `interface.css`, `interface.js` | Organização visual e navegação |
| `atlas-logo.svg` | Identidade exclusiva |
| `gedcom.js` | Leitura e projeção genealógica |
| `editor-model.js` | Edição preservando registros GEDCOM |
| `workspace.js` | Coleções IndexedDB, salvamento e revisões |
| `advanced.js` | Fatos, vínculos, anexos e backups |
| `duplicates-model.js`, `duplicates-ui.js` | Comparação e fusão conservadora |
| `audit-model.js`, `audit-ui.js` | Auditoria de inconsistências |
| `sources-model.js`, `sources-ui.js` | Fontes e citações reutilizáveis |
| `cloud.js` | Sincronização opcional da edição autenticada |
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

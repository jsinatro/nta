# NTA — Núcleo de Tecnologia Ancestral

Central de ferramentas genealógicas online, independente do portal Endogamia Barbalhense.

**[Abrir catálogo de ferramentas](https://jsinatro.github.io/nta/)**

| Ferramenta | Uso | Documentação |
|---|---|---|
| [Atlas das Linhagens](https://jsinatro.github.io/nta/atlas-das-linhagens/) | Importação GEDCOM por arquivo ou link, exportação, perfis, árvores e leque interativo com numeração Sosa, zoom e pan. | [README](atlas-das-linhagens/README.md) |
| [Endogamia Barbalhense](https://jsinatro.github.io/nta/endogamia-barbalhense/) | Portal genealógico de João Sinatro, memória e ferramentas completas do Atlas. | [README](endogamia-barbalhense/README.md) |
| [Prisma Genealógico](https://jsinatro.github.io/nta/prisma-genealogico/) | Importação, análise, auditoria e revisão local de arquivos GEDCOM (antigo NTA). | [README](prisma-genealogico/README.md) |

## Estrutura

- `index.html`: catálogo de ferramentas e página inicial.
- `atlas-das-linhagens/`: aplicação completa, GEDCOM fictício inicial, importação/exportação e cache offline com escopo próprio.
- `endogamia-barbalhense/`: portal de genealogia e memória de Barbalha, com motor Atlas e cache próprio.
- `prisma-genealogico/`: aplicação autocontida; importa GEDCOMs sem enviá-los ao servidor.
- `examples/`: demonstrações públicas existentes.

O repositório NTA é o ponto de entrada para ferramentas futuras. Cada ferramenta tem pasta própria, documentação e endereço independente dentro do GitHub Pages. O Atlas usa apenas uma demonstração inteiramente fictícia e aceita GEDCOMs na sessão local. O Endogamia usa o recorte público do GEDCOM oficial do Capitão Reinaldo; o GEDCOM mestre e as pessoas protegidas não estão publicados. Não inclua arquivos de trabalho privados, sessões de revisão ou GEDCOMs reais nesta base pública.

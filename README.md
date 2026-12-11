# NTA — Núcleo de Tecnologia Ancestral

Central de ferramentas genealógicas online, independente do portal Endogamia Barbalhense.

**[Abrir catálogo de ferramentas](https://jsinatro.github.io/nta/)**

| Ferramenta | Uso | Documentação |
|---|---|---|
| [Atlas das Linhagens](https://jsinatro.github.io/nta/atlas-das-linhagens/) | Importação GEDCOM por arquivo ou link, exportação, perfis, árvores e leque interativo com numeração Sosa, zoom e pan. | [README](atlas-das-linhagens/README.md) |
| [Prisma Genealógico](https://jsinatro.github.io/nta/prisma-genealogico/) | Importação, análise, auditoria e revisão local de arquivos GEDCOM (antigo NTA). | [README](prisma-genealogico/README.md) |
| [Ponte Genealógica](https://jsinatro.github.io/nta/ponte-genealogica/) | Conversão de ascendência FamilySearch em GEDCOM; demonstração fictícia disponível, login depende de autorização da API oficial. | [README](ponte-genealogica/README.md) |
| [Constelação Genealógica](https://jsinatro.github.io/nta/constelacao-genealogica/) | Mapa interativo de vínculos familiares, com arranjo espacial, notas, SVG e restauração de arranjo JSON. | [README](constelacao-genealogica/README.md) |

## Estrutura

- `index.html`: catálogo de ferramentas e página inicial.
- `logo.svg`: marca genealógica do NTA.
- `constelacao-genealogica/`: cartografia de relações documentadas a partir de GEDCOM.
- `ponte-genealogica/`: integração OAuth e conversor local GEDCOM.
- `atlas-das-linhagens/`: aplicação completa, GEDCOM fictício inicial, importação/exportação e cache offline com escopo próprio.
- `prisma-genealogico/`: aplicação autocontida; importa GEDCOMs sem enviá-los ao servidor.
- `examples/`: demonstrações públicas existentes.

O tema inicial do catálogo e das ferramentas é escuro; o tema claro está disponível no cabeçalho.

O repositório NTA é o ponto de entrada para ferramentas futuras. Cada ferramenta tem pasta própria, documentação e endereço independente dentro do GitHub Pages. O Atlas usa apenas uma demonstração inteiramente fictícia e aceita GEDCOMs na sessão local. Não inclua arquivos de trabalho privados, sessões de revisão ou GEDCOMs reais nesta base pública.

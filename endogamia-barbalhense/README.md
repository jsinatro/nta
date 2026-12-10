# Endogamia Barbalhense — portal NTA

[Abrir o portal](https://jsinatro.github.io/nta/endogamia-barbalhense/) · [Explorador genealógico](https://jsinatro.github.io/nta/endogamia-barbalhense/acervo.html)

Portal da pesquisa de João Sinatro, centrada no Capitão Reinaldo Alves de Sousa e nas famílias de Barbalha e do Cariri, com identidade própria e o motor completo do Atlas das Linhagens.

- `index.html`: página inicial, famílias prioritárias, descendência, caminho mínimo de conexão, cronologia, galeria, fontes e contribuições.
- `portal.js`: módulos alimentados pelo catálogo público; não há duplicação dos dados genealógicos.
- `acervo.html`: explorador completo com fichas, ascendência, descendência, leque Sosa até oito gerações, ancestrais repetidos, pan, zoom e tela cheia.
- `data/catalogo-publico.json`: único catálogo histórico público desta versão; GEDCOM mestre e registros protegidos permanecem fora da publicação.
- `sw.js`: cache offline de escopo próprio para portal, explorador e catálogo.

Fotografias, manuscrito, livro e narrativas editoriais são referenciados do portal de origem, sem publicar novos registros privados nem duplicar material fotográfico não elegível. O motor usa os IDs documentados da base pública; os retratos incorporados estão associados a registros presentes nessa base. O portal oficial anterior permanece intacto.

Para atualizar o catálogo, substituir apenas a cópia pública previamente filtrada, mantendo os identificadores e vínculos consistentes. A cronologia, famílias e descendência são regeneradas no navegador.

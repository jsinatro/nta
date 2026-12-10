# Endogamia Barbalhense — portal NTA

[Abrir o portal](https://jsinatro.github.io/nta/endogamia-barbalhense/) · [Explorador genealógico](https://jsinatro.github.io/nta/endogamia-barbalhense/acervo.html)

Portal da pesquisa de João Sinatro, centrada no Capitão Reinaldo Alves de Sousa e nas famílias de Barbalha e do Cariri, com identidade própria e o motor completo do Atlas das Linhagens.

- `index.html`: página inicial, famílias prioritárias, descendência, caminho mínimo de conexão, cronologia, galeria, fontes e contribuições.
- `portal-v3.js`: módulos alimentados pelo catálogo público; não há duplicação dos dados genealógicos.
- `acervo.html`: explorador completo com fichas, ascendência, descendência, leque Sosa até oito gerações, ancestrais repetidos, pan, zoom e tela cheia.
- `data/catalogo-publico.json`: único catálogo histórico público desta versão; GEDCOM mestre e registros protegidos permanecem fora da publicação.
- `sw.js`: cache offline de escopo próprio para portal, explorador e catálogo.

Fotografias, manuscrito, livro e narrativas editoriais são referenciados do portal de origem, sem publicar novos registros privados nem duplicar material fotográfico não elegível. O motor usa os IDs documentados da base pública; os retratos incorporados estão associados a registros presentes nessa base. O portal oficial anterior permanece intacto.

Para atualizar o catálogo, substituir apenas a cópia pública previamente filtrada, mantendo os identificadores e vínculos consistentes. A cronologia, famílias e descendência são regeneradas no navegador.

## Experiência familiar

A página inicial permite buscar parentes falecidos, consultar os ramos dos filhos de Reinaldo, encontrar o caminho de filiação documentado até ele e guardar fichas para consulta posterior. Os guardados ficam exclusivamente no armazenamento local do navegador e podem ser removidos. Não há cadastro nem coleta de dados pessoais. A contagem de descendentes é deduplicada e limitada ao recorte público. Os ramos individuais podem se sobrepor.

O explorador usa a mesma identidade contemporânea em branco, azul e turquesa que a página inicial, com cores distintas por sexo nos cartões da árvore e contraste escuro preservado no leque. Compartilhamento usa apenas o endereço público da ficha, nunca a lista local de guardados.

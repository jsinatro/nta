# Endogamia Barbalhense — portal NTA

[Abrir o portal](https://jsinatro.github.io/nta/endogamia-barbalhense/) · [Explorador genealógico](https://jsinatro.github.io/nta/endogamia-barbalhense/acervo.html)

Portal da pesquisa de João Sinatro, centrada no Capitão Reinaldo Alves de Sousa e nas famílias de Barbalha e do Cariri, com identidade própria e o motor completo do Atlas das Linhagens.

- `index.html`: página inicial, famílias prioritárias, descendência, caminho mínimo de conexão, cronologia, galeria, fontes e contribuições.
- `portal-v8.js`: módulos alimentados pelo catálogo público; não há duplicação dos dados genealógicos.
- `acervo.html`: explorador completo com fichas, ascendência, descendência, leque Sosa até oito gerações, ancestrais repetidos, pan, zoom e tela cheia.
- `data/catalogo-publico.json`: único catálogo histórico público desta versão; GEDCOM mestre e registros protegidos permanecem fora da publicação.
- `sw.js`: cache offline de escopo próprio para portal, explorador e catálogo.

Fotografias, manuscrito, livro e narrativas editoriais são referenciados do portal de origem, sem publicar novos registros privados nem duplicar material fotográfico não elegível. O motor usa os IDs documentados da base pública; os retratos incorporados estão associados a registros presentes nessa base. O portal oficial anterior permanece intacto.

O arquivo mestre oficial é `Endogamia Barbalhense.ged` (mantido localmente, fora do GitHub). Para atualizar o catálogo, execute na pasta do portal:

```sh
python3 gerar_catalogo.py '/caminho/Endogamia Barbalhense.ged' catalogo-novo.json --previous data/catalogo-publico.json
```

Revise o recorte e substitua `data/catalogo-publico.json` pelo resultado; publique apenas o JSON. O script filtra dados privados, não publica notas e fontes do GEDCOM e usa IDs estáveis FamilySearch (o ID 0 continua reservado ao Capitão Reinaldo). IDs antigos confirmados são tratados como aliases; não se deve usar IDs sequenciais de exportação para biografias, pois podem mudar. O GEDCOM oficial possui 745 registros; o recorte desta atualização possui 481 pessoas e 152 famílias com ambos os cônjuges públicos. A cronologia, famílias e descendência são regeneradas no navegador.

## Experiência familiar

A página inicial permite buscar parentes falecidos, consultar os ramos dos filhos de Reinaldo, encontrar o caminho de filiação documentado até ele e guardar fichas para consulta posterior. Os guardados ficam exclusivamente no armazenamento local do navegador e podem ser removidos. Não há cadastro nem coleta de dados pessoais. A contagem de descendentes é deduplicada e limitada ao recorte público. Os ramos individuais podem se sobrepor.

O explorador usa a mesma identidade contemporânea em branco quente, verde mineral e areia que a página inicial, com azul acinzentado e malva discreto por sexo nos cartões da árvore, destaque âmbar para ancestrais repetidos e contraste escuro preservado no leque. A paleta compartilhada está centralizada em `tema-v8.css`. Compartilhamento usa apenas o endereço público da ficha, nunca a lista local de guardados.


## Biografias personalizadas

Edite apenas [`biografias.md`](./biografias.md). Cada bloco começa com `## ID: IDENTIFICADOR`, usando o identificador exato exibido na ficha pública (por exemplo, `## ID: 0` para Reinaldo). Escreva o texto abaixo do título; subtítulos internos podem usar `###`. São aceitos parágrafos, negrito, itálico, listas e links HTTP/HTTPS. Blocos vazios ou ausentes preservam a biografia automática do catálogo. Não é necessário alterar o GEDCOM, HTML nem JavaScript. O arquivo é carregado automaticamente pelo navegador e, se indisponível, a ficha mantém a biografia gerada. Como este repositório é público, não inclua dados privados ou de pessoas protegidas. A publicação de alterações segue o fluxo normal do GitHub Pages.

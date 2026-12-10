# Atlas das Linhagens

Ferramenta genealógica do NTA. Interface de pesquisa por nome e local, fichas biográficas, vínculos familiares e árvores de ascendência e descendência de até seis gerações.

## Arquivos

- `index.html`: interface e lógica de navegação.
- `data/catalogo-publico.json`: catálogo próprio, sem dependência de outro repositório.
- `sw.js`: cache offline limitado ao escopo do Atlas.

## Dados e privacidade

A base inicial deriva da exportação pública preexistente da pesquisa genealógica de Barbalha. Este recorte inclui 2.999 registros com evidência temporal de óbito ou nascimento anterior a 1916, sem indicação de pessoa viva; foram excluídos os demais registros e suas referências. Os 892 pares familiares são identificados por cônjuges ou pais registrados neste recorte. A ausência de uma pessoa não indica que ela esteja viva. O GEDCOM mestre e informações de identificação de registros reservados não integram este repositório.

Para atualizar: produza e revise a exportação pública a partir do GEDCOM privado; preserve os identificadores e substitua o catálogo JSON somente depois de uma auditoria de privacidade e vínculos. Não envie o GEDCOM mestre ao repositório público.

## Publicação

GitHub Pages: branch main, pasta atlas-das-linhagens. Também compatível com Cloudflare Pages como site estático. A primeira visita online permite armazenar a interface e o catálogo para leitura offline.

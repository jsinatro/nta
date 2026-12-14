# Arquitetura do NTA

## Separação de responsabilidades

O NTA mantém um catálogo institucional e quatro aplicações independentes, com endereço, marca, interface e documentação próprios. O retorno ao catálogo é uma ação explícita do botão NTA. O código de tema e de cabeçalho compartilhado é infraestrutura visual, não um motor genealógico comum.

| Camada | Componentes atuais |
|---|---|
| Catálogo | index.html, logo.svg |
| Apresentação | HTML/CSS por aplicativo; interface.js no Atlas |
| Genealogia | parser GEDCOM, editor e modelos próprios de cada aplicativo |
| Persistência | IndexedDB do Atlas e do Crivo; exportações locais dos demais aplicativos |
| Serviços autenticados (piloto) | Worker, D1, R2; pasta comercial |

Os módulos não são totalmente desacoplados: o Atlas ainda concentra parte do motor gráfico no HTML, e a Constelação utiliza a demonstração do Atlas. O Crivo possui motor GEDCOM independente, grafo biológico separado do grafo relacional, transações reversíveis e interface de revisão. O Prisma legado permanece autocontido. Não mova ou renomeie pastas, recursos ou escopos de cache sem uma migração testada.

## Crivo

O Crivo substitui o Prisma no catálogo da versão 0.1. A rota anterior continua disponível durante a homologação. O Crivo não importa nem publica dados automaticamente; o GEDCOM revisado é exportado localmente e pode ser importado no Atlas. Veja [arquitetura, limites e roadmap](../crivo-genealogico/README.md).

## Integração com portais genealógicos

A integração pública do Atlas no Endogamia Barbalhense é mantida em outro repositório. O portal usa um recorte público autorizado, não o GEDCOM mestre. O motor de visitante é uma edição adaptada, não uma dependência remota que receba automaticamente cada atualização do Atlas particular.

Ao incorporar o Atlas em outros sites, mantenha a interface visual desacoplada dos dados e regras de relações. A projeção de pessoas usa identificadores, nomes, datas, sexo registrado e vínculos de pais, filhos e cônjuges; valide os campos e a reciprocidade antes de renderizar. Nunca exponha dados privados para depois escondê-los via CSS ou JavaScript. Não inclua módulos de edição, armazenamento particular ou nuvem em uma edição visitante. Não alegue existir uma API pública ou pacote de motor independente: essa extração ainda não foi concluída.

## Entrega

GitHub Pages publica as demonstrações. O build comercial copia ativos permitidos para um diretório dist separado e o Worker controla a sessão e licença. A configuração real do Cloudflare, o banco e os objetos privados ficam fora do repositório. O código está preparado, mas ainda não foi implantado e homologado.

## Compatibilidade

Conservar URLs e identificadores DOM utilizados pelos módulos. Alterações de arquivos com cache exigem atualização de versão do service worker do Atlas. Testar modo claro/escuro, tela móvel, navegação, GEDCOM, fonte e recuperação de backup. Não alterar scripts incorporados do Prisma sem recalcular os hashes de CSP.

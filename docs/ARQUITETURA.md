# Arquitetura do NTA

## Separação de responsabilidades

O NTA mantém um catálogo institucional com cinco aplicações próprias independentes — Atlas, Crivo, Nexo, Linhara e Constelação Genealógica — com endereço, marca, interface e documentação próprios. O retorno ao catálogo é uma ação explícita do botão NTA. O código de tema e de cabeçalho compartilhado é infraestrutura visual, não um motor genealógico comum.

| Camada | Componentes atuais |
|---|---|
| Catálogo | index.html, logo.svg |
| Apresentação | HTML/CSS por aplicativo; interface.js no Atlas |
| Genealogia | parser GEDCOM do Crivo compartilhado com Nexo e usado na validação da transferência ao Atlas; editor e modelos próprios |
| Persistência | IndexedDB do Atlas, Crivo e caixa temporária Atlas–Nexo; exportações locais dos demais aplicativos |
| Serviços autenticados (piloto) | Worker, D1, R2; pasta comercial |

A Constelação Genealógica retorna ao catálogo e preserva sua rota, identidade independente, separação da mesa e GEDCOM e privacidade local; permanece fora do piloto comercial histórico. O Atlas ainda concentra parte do motor gráfico no HTML. O Crivo possui motor GEDCOM independente, grafo biológico separado do grafo relacional, transações reversíveis e interface de revisão. O Prisma legado permanece autocontido. Não mova ou renomeie pastas, recursos ou escopos de cache sem uma migração testada.

## Crivo

O Crivo substitui o Prisma no catálogo da versão 0.1. A rota anterior continua disponível durante a homologação. O Crivo não importa nem publica dados automaticamente; o GEDCOM revisado é exportado localmente. Pendências exportadas em JSON são selecionadas no Atlas sem alterar os fatos da árvore. Veja [arquitetura, limites e roadmap](../crivo-genealogico/README.md).

## Fluxos entre os quatro aplicativos integrados e o Linhara

- **Atlas:** referência mestre privada; cria pessoas, dá manutenção a dados, fontes e vínculos.
- **Crivo:** audita uma cópia; transfere pendências selecionadas por arquivo JSON, sem modificar fatos.
- **Nexo:** recebe uma cópia por transferência local explícita, simula a expansão e volta ao Atlas com confirmação, hash e controle de revisão.
- **FStoGEDCOM (externo):** guia e assistente de instalação do GetMyAncestors; intercâmbio exclusivamente por GEDCOM local, sem login, chave de API ou sincronização no NTA. O Ponte foi descontinuado e sua URL preservada.

- **Linhara:** aplicação pessoal autocontida com versões online e portátil, motores integrados localmente, armazenamento e backups próprios. Intercâmbio por arquivos GEDCOM/JSON revisados; não integra o motor público do Atlas, nem usa sincronização ou API FamilySearch.

O piloto comercial permanece restrito aos quatro produtos anteriores, protege as rotas e isola armazenamento local por conta. O código compartilhado do Crivo é servido apenas às licenças que dele dependem, sem abrir acesso à interface de outro produto. O piloto não foi implantado por esta atualização.

## Integração com portais genealógicos

A integração pública do Atlas no Endogamia Barbalhense é mantida em outro repositório. O portal usa um recorte público autorizado, não o GEDCOM mestre. O motor de visitante é uma edição adaptada, não uma dependência remota que receba automaticamente cada atualização do Atlas particular.

Ao incorporar o Atlas em outros sites, mantenha a interface visual desacoplada dos dados e regras de relações. A projeção de pessoas usa identificadores, nomes, datas, sexo registrado e vínculos de pais, filhos e cônjuges; valide os campos e a reciprocidade antes de renderizar. Nunca exponha dados privados para depois escondê-los via CSS ou JavaScript. Não inclua módulos de edição, armazenamento particular ou nuvem em uma edição visitante. Não alegue existir uma API pública ou pacote de motor independente: essa extração ainda não foi concluída.

## Entrega

GitHub Pages publica as demonstrações. O build comercial copia ativos permitidos para um diretório dist separado e o Worker controla a sessão e licença. A configuração real do Cloudflare, o banco e os objetos privados ficam fora do repositório. O código está preparado, mas ainda não foi implantado e homologado.

## Compatibilidade

Conservar URLs e identificadores DOM utilizados pelos módulos. Alterações de arquivos com cache exigem atualização de versão do service worker do Atlas. Testar modo claro/escuro, tela móvel, navegação, GEDCOM, fonte e recuperação de backup. Não alterar scripts incorporados do Prisma sem recalcular os hashes de CSP.

## Acesso público e apoio

O catálogo também é publicado em https://www.endogamiabarbalhense.com.br/nta/. Essa página é somente uma porta de entrada, sem GEDCOMs; aplicações mantêm seus endereços e sua origem de armazenamento. As contribuições por Pix são opcionais e não possuem integração de pagamento. O motor público do Endogamia permanece independente.

<div align="center">
  <img src="logo.svg" width="72" alt="NTA">
  <h1>NTA — Núcleo de Tecnologia Ancestral</h1>
  <p>Aplicativos independentes para pesquisa, preservação e organização genealógica.</p>
  <a href="https://www.endogamiabarbalhense.com.br/nta/">Abrir catálogo de ferramentas</a>
</div>

## Aplicativos

| Aplicativo | Finalidade | Acesso e documentação |
|---|---|---|
| <img src="atlas-das-linhagens/atlas-logo.svg" width="28" alt=""> **Atlas** | Árvore particular, fichas, ascendência, descendência, leque, editor GEDCOM, fontes e auditoria. | [Abrir](https://jsinatro.github.io/nta/atlas-das-linhagens/) · [Manual](atlas-das-linhagens/README.md) |
| <img src="crivo-genealogico/crivo-logo.svg" width="28" alt=""> **Crivo** | Auditoria, saneamento, endogamia, comparação de identidades e fusões explícitas. | [Abrir](https://jsinatro.github.io/nta/crivo-genealogico/) · [Manual](crivo-genealogico/README.md) |
| <img src="nexo-genealogico/nexo-logo.svg" width="28" alt=""> **Nexo** | Incorporação de GEDCOMs, comparação de identidades, mesclagem autorizada, validação e relatórios. | [Abrir](https://jsinatro.github.io/nta/nexo-genealogico/) · [Manual](nexo-genealogico/README.md) |
| **FStoGEDCOM (externo)** | Obtenção opcional de GEDCOM via GetMyAncestors, GPL-3.0-or-later; não é aplicativo próprio do NTA. | [Guia e assistente](https://jsinatro.github.io/nta/fstogedcom/) · [Projeto original](https://github.com/Linekio/getmyancestors) |
| <img src="linhara/linhara-logo.svg" width="28" alt=""> **Linhara** | Árvore pessoal local-first, modos Básico e Genealogista, raiz, investigação, fontes, auditoria e mesclagem revisável. | [Abrir](https://jsinatro.github.io/nta/linhara/) · [HTML portátil](https://jsinatro.github.io/nta/linhara/Linhara_1.1_Offline.html) · [Pacote Windows/Linux](https://jsinatro.github.io/nta/linhara/Linhara_1.1_Windows_Linux.zip) · [Manual](linhara/README.md) |
| **Constelação Genealógica** | Mesa de representação familiar local e mapa GEDCOM; não é ferramenta diagnóstica. | [Abrir](https://jsinatro.github.io/nta/constelacao-genealogica/) · [Manual](constelacao-genealogica/README.md) |

O catálogo público do NTA reúne cinco aplicativos próprios: Atlas, Crivo, Nexo, Linhara e Constelação Genealógica; e um guia de instalação opcional do FStoGEDCOM (projeto externo). O NTA é gratuito, independente e não requer conta do FamilySearch. O piloto comercial permanece como acervo histórico, não como requisito de uso. O NTA é o catálogo e o repositório comum, não a marca dos aplicativos. Cada aplicativo possui identidade própria e um botão NTA para retornar ao catálogo. Os nomes técnicos das pastas e as URLs antigas são preservados.

## Compatibilidade e autonomia

A Constelação Genealógica retornou ao catálogo público, mantendo autonomia de seu ambiente simbólico e documental, privacidade local e endereço histórico. O Prisma permanece uma rota legada, substituída pelo Crivo.

## Organização

```text
nta/
├── index.html                     # Catálogo NTA
├── logo.svg                       # Marca institucional NTA
├── nta-header.css / .js           # Cabeçalho e navegação compartilhados
├── nta-theme.js                   # Preferência de tema
├── atlas-das-linhagens/           # Atlas: interface, motor e armazenamento
├── crivo-genealogico/             # Crivo: auditoria em seis módulos
├── nexo-genealogico/              # Nexo: consolidação de novos ramos
├── prisma-genealogico/            # Acervo de compatibilidade (não é aplicativo do catálogo)
├── fstogedcom/                    # Guia de ferramenta externa e assistente opcional
├── ponte-genealogica/             # Ponte arquivado: endereço preservado
├── linhara/                      # Linhara: aplicação offline e distribuição portátil
├── constelacao-genealogica/       # Mesa de representação local, independente
├── comercial/                     # Piloto Cloudflare: contas e serviços
│   └── migrations/                # Esquema D1
├── examples/                      # Exemplos públicos
├── endogamia-barbalhense/          # Redirecionamentos históricos
└── docs/                          # Arquitetura e manutenção
```

## Executar localmente

Clone o repositório ou baixe uma cópia. Na raiz, execute:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Abra http://127.0.0.1:8000/ no navegador. Não use este servidor de desenvolvimento para expor arquivos à internet. O Crivo funciona localmente a partir de sua pasta completa. O Prisma legado permanece disponível durante a homologação. O Ponte foi descontinuado; a importação de GEDCOM independe da origem do arquivo.

## Situação do projeto

- Linhara v1.1 (homologação): versão online local-first e HTML portátil autocontido, pacote Windows/Linux, raiz salva em backup e modos Básico/Genealogista. Sem serviço de sincronização ou conta; sem alteração no Atlas, Ponte ou portal Endogamia.

- Nexo v0.2: consolidação GEDCOM com entrega revisável à árvore mestre no Atlas, preservando o fluxo independente.
- Crivo v0.6: auditoria em seis módulos, edição reversível, catálogo geográfico/histórico e transferência de pendências para o Atlas.

- Demonstrações: publicadas via GitHub Pages; não são o serviço comercial autenticado.
- Atlas v39: ficha contextual, correção revisável de vínculos, editor local com IndexedDB, histórico, fontes, documentos e importação revisável de pendências do Crivo e incorporação segura de ramos do Nexo; cache offline disponível após carregamento bem-sucedido.
- Cloudflare: código piloto de contas, licenças, armazenamento e sincronização; implantação e homologação pendentes.
- FStoGEDCOM: ferramenta externa opcional, sem API/credenciais no NTA. O assistente obtém GetMyAncestors 1.2.0 diretamente no PyPI; login real, autorização externa e execução nativa Windows ainda não homologados.
- Endogamia Barbalhense: projeto independente, com edição pública do Atlas sob regras próprias de privacidade.

## Documentação

- [Arquitetura e integração](docs/ARQUITETURA.md)
- [Guia de manutenção](CONTRIBUTING.md)
- [Segurança e privacidade](SECURITY.md)
- [Implantação comercial](comercial/README.md)
- [Registro de mudanças recentes](CHANGELOG.md)

## Dados e licença

Nunca inclua GEDCOMs privados, dados de clientes, sessões de revisão, fotografias pessoais, senhas ou tokens em commits, issues, releases ou exemplos. O código original do NTA é gratuito e disponibilizado sob MIT (consulte LICENSE), exceto componentes de terceiros, que mantêm as suas próprias licenças. Dados familiares, fotografias, marcas e materiais de terceiros não são licenciados por esse arquivo. O catálogo não cobra por funções nem exige doação.

## Proletários de todos os arquivos, uni-vos… por um café ☕

O NTA é gratuito, sem paywall e sem patrão: quem pode, contribui; quem não pode, usa igual. Se a ferramenta te salvou de horas folheando livro paroquial, socializa aí o preço de um cafezinho pelo Pix **aojotronasi@gmail.com**. A revolução agradece — e o pesquisador também, que café não nasce em árvore genealógica.

# NTA — Núcleo de Telemetria Ancestral

**Observatório genealógico para análise, exploração e auditoria de arquivos GEDCOM.**

[**Acessar o NTA online**](https://jsinatro.github.io/nta/) · [Endogamia Barbalhense](https://jsinatro.github.io/endogamiabarbalhense/)

O NTA transforma registros genealógicos em indicadores, gráficos e instrumentos de pesquisa capazes de apoiar a preservação da memória familiar e a revisão documental. A aplicação funciona diretamente no navegador, sem exigir instalação ou cadastro.

## Recursos

| Módulo | Finalidade |
| --- | --- |
| Visão geral | Panorama do acervo, indicadores e gráficos genealógicos. |
| Auditoria de dados | Identificação de possíveis inconsistências, registros incompletos e referências problemáticas, com filtros e exportação CSV. |
| Demografia | Distribuição de nascimentos, óbitos, longevidade e outros indicadores populacionais. |
| Onomástica | Frequência, distribuição temporal e pesquisa de sobrenomes; exportação CSV. |
| Geografia e migração | Análise de localidades, deslocamentos registrados e sugestões de padronização; exportação CSV. |
| Explorador de indivíduos | Pesquisa por nome ou identificador GEDCOM, ficha, relações familiares, ancestralidade, eventos, fontes e notas. |

A interface oferece temas claro e escuro, com diferenciação visual dos sexos registrados na árvore de ancestralidade.

## Como utilizar

1. Abra [jsinatro.github.io/nta](https://jsinatro.github.io/nta/).
2. Selecione um dos três exemplos GEDCOM. Dom Pedro II (família imperial brasileira) é o padrão; Os Simpsons e a genealogia de Jesus segundo Mateus 1 estão disponíveis no mesmo seletor.
3. Para analisar seu acervo, clique em **Importar GEDCOM** e escolha **Selecionar arquivo local** ou **Importar por link (URL)**. Também é possível arrastar um arquivo `.ged` ou `.gedcom` para a página.
4. Navegue pelos módulos e exporte os relatórios disponíveis, quando desejar.

Compatibilidade prevista: GEDCOM 5.5, 5.5.1 e 7.0, com leitura de arquivos UTF-8 e ISO-8859-1. Os alertas são indícios para revisão humana, não correções automáticas nem comprovação de vínculos familiares.

### Importação por link

Cole um endereço HTTPS direto para um GEDCOM, como [o exemplo histórico de Dom Pedro II](https://jsinatro.github.io/nta/examples/dom-pedro-ii.ged). URLs de arquivos do GitHub (visualização `blob`) são convertidas em links `raw`. O servidor de origem deve permitir a leitura pelo navegador (CORS); links de compartilhamento que abrem páginas de login, visualizadores ou que exigem cookies podem não funcionar. Nesses casos, baixe o arquivo e importe-o localmente. O limite para importação remota é 100 MB.

### Uso offline

Baixe o [arquivo HTML](https://raw.githubusercontent.com/jsinatro/nta/main/index.html), salve-o como `index.html` e abra-o em um navegador moderno. A versão autocontida inclui scripts, estilos e base demonstrativa, sem dependências externas.

## Privacidade e segurança

- O processamento do GEDCOM ocorre localmente no navegador; o arquivo não é enviado a um servidor. Na importação por URL, o navegador baixa o arquivo diretamente do servidor informado, sem intermediários, sem cookies de autenticação e sem registrar o endereço no armazenamento local. Não publique GEDCOMs privados apenas para usar um link.
- As demonstrações incorporadas são recortes públicos históricos (Dom Pedro II), ficcionais (Os Simpsons) e religiosos (Mateus 1). Não contêm dados privados de pessoas vivas. Não são genealogias exaustivas nem comprovação histórica de vínculos religiosos.
- Os relatórios CSV são gerados localmente. Eles podem conter informações pessoais: guarde-os e compartilhe-os com cuidado.
- Evite publicar arquivos GEDCOM reais no repositório, especialmente quando contiverem dados de pessoas vivas.

## Tecnologia

HTML, CSS e JavaScript em um único arquivo autocontido. Gráficos SVG, leitura local de arquivos e exportação CSV. Hospedagem estática pelo GitHub Pages.

## Desenvolvimento e colaboração

Para testar mudanças, abra `index.html` localmente em um navegador. Confira a importação GEDCOM, a seleção dos três exemplos, a navegação pelos seis módulos, os relatórios e os temas antes de publicar. Sugestões e relatos de erros podem ser registrados nas [Issues](https://github.com/jsinatro/nta/issues), sem incluir dados pessoais de terceiros.

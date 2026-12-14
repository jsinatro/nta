# Atlas — plano modular do ambiente genealógico (NTA)

Revisão inicial: 12/12/2026. Base de trabalho: Atlas v26, revisão `d256b329e9488699cdf40411c62b5fcaa1dc44bb`. Esta é a evolução de um sistema existente, não uma substituição.

## Referências funcionais

- [Gramps 6.0 — manual oficial](https://www.gramps-project.org/wiki/index.php/Gramps_6.0_Wiki_Manual): organização relacional de pessoas, famílias, eventos, lugares, fontes, citações, repositórios, mídias e notas.
- [Gramps — categorias](https://www.gramps-project.org/wiki/index.php/Gramps_6.0_Wiki_Manual_-_Categories), [ferramentas](https://www.gramps-project.org/wiki/index.php/Gramps_6.0_Wiki_Manual_-_Tools): diferentes perspectivas sobre a mesma árvore, relações múltiplas e relatórios.
- [Releases oficiais do Gramps](https://github.com/gramps-project/gramps/releases): na consulta, 6.0.8 estável e 6.1.0-beta2 experimental; não depender do beta nem de autenticação FamilySearch.
- [FamilySearch — organização da ficha](https://articles.familysearch.org/hc/en-us/articles/57871329544987-What-is-included-on-the-Person-page-in-Family-Tree) e [navegação desktop e celular](https://articles.familysearch.org/hc/en-us/articles/57871237174299-How-do-I-view-the-person-page-in-Family-Tree): separar fatos, família, evidência, memórias, pesquisa e cronologia. O FamilySearch é serviço web continuamente atualizado, não um aplicativo com uma versão única estável comparável ao Gramps.

Adotar organização, fluxos e conceitos; não copiar visual, textos, código, identidade ou telas. O Atlas mantém logo, paleta, tipografia e controles de navegação próprios.

## Inventário do estado inicial (v26)

| Módulo | Existente |
|---|---|
| Coleções e preservação | Importação/exportação GEDCOM, IndexedDB, histórico de 15 revisões, múltiplas coleções, backup completo com anexos, cache offline. |
| Edição | Cadastro e dados vitais, vínculos familiares, fatos, notas, fontes, citações, mídia, duplicatas e auditoria. |
| Visualização | Ascendência, descendência e leque; zoom, pan, tela cheia, expansão, navegação por pessoa. Ficha e cronologia básica. |
| Identidade | Identificadores GEDCOM, FamilySearch opcional, Atlas permanente e IDs públicos preservados. |
| Integração | Publicador local com prévia, revisão, Git sem força, recorte público, fotos e biografias; edição visitante separada. |
| Ausências | Central de módulos, plano de pesquisa, biografia privada editável, biblioteca geral de mídia, índice de eventos e lugares, parentescos múltiplos, relatórios próprios, geografia normalizada, genograma, coeficientes e gestão avançada de pesquisa. |

## Entrega v27 — Central genealógica

- Nova Central com as 14 seções pedidas (Árvore abre o motor original). Modos simples e avançado na mesma coleção, modo persistido localmente, navegação responsiva.
- Painel com contagens e atalhos; catálogos pesquisáveis e paginados para pessoas, famílias, eventos, lugares, fontes, citações, mídias, biografias e pendências.
- Ficha com identificações, nomes alternativos adicionais, associações documentadas, retrato local, plano de pesquisa e biografia particular editável.
- Famílias: editar o evento de casamento preservando fontes e filhos; análise de parentesco entre cônjuges a partir da família.
- Galeria particular: reutilização de referência OBJE, sem copiar binários, retrato principal, acesso à galeria pública separado. Documentos podem usar a biblioteca de fontes já existente.
- Pesquisa: tarefa por pessoa, situação, tipo, hipótese/observação, onde pesquisar, link. Notas que mencionam Crivo ou pendências aparecem como texto original, não são convertidas automaticamente.
- Endogamia: caminhos ancestrais limitados a 12 gerações, repetições, cobertura por geração, ancestrais comuns, pares de caminhos independentes, graus documentais, CSV dos costados. Não calcula coeficientes genéticos. Relações explicitamente não biológicas ficam fora, origem ambígua é interrompida e origem única sem PEDI conta como hipótese documental.
- Relatórios CSV privados: pessoas, eventos, tarefas, costados e raízes documentais; frequência de sobrenomes delimitados pelo GEDCOM. Raiz documental não equivale a fundador biológico.
- Compatibilidade com o gerador v3 do portal: REFN do livro, FamilySearch em NOTE privado, IDs públicos existentes, SEO a partir do catálogo filtrado e remoções gerenciadas pelo gerador oficial sob confirmação.
- Não altera o site visitante, seu motor, identidade visual, fontes de dados nem os registros publicados. Nenhum GEDCOM real utilizado em testes.

## Arquitetura

- GEDCOM mestre privado continua fonte genealógica. O modelo de edição existente é usado para mudanças e histórico; extensão `_ATASK` guarda tarefa individual, `_ABIO` biografia particular, `_APORTRAIT` referência ao objeto local e `_ATYPE` contexto opcional de nome alternativo. Esses campos não entram automaticamente no catálogo público. Usar GEDCOM exportado e backup de mídia como fonte de preservação; outros editores podem não conservar extensões personalizadas.
- `studio-model.js`: índices e operações de edição; preserva os registros não envolvidos, não faz chamadas externas. `studio-ui.js` e `studio.css`: Central, sem substituir os gráficos. Cache de índices por revisão ativa; listas paginadas e cálculo com limites para computadores modestos.
- O navegador armazena a coleção no mesmo IndexedDB original. A edição privada no GitHub Pages não constitui servidor de banco de dados nem área autenticada; somente dados daquele navegador são exibidos. O Publicador local em 127.0.0.1 mantém o fluxo privado e confirma o Git; a edição visitante nunca recebe os arquivos do administrador.
- A exportação GEDCOM não substitui o backup completo de mídia; a publicação não sobrescreve o mestre. SEO produzido só com a projeção pública autorizada; destinos limitados e revisados.

## Evolução por módulos

| Fase | Objetivo e critérios de aceite |
|---|---|
| 1 — Central e fluxo básico (v27) | Organizar as seções, manter edição/visualizações, tornar pesquisa e mídia utilizáveis, iniciar análises de endogamia. Teste com demo e fixture; regressão Publicador. |
| 2 — Perfil e base documental | Registro normalizado de eventos compartilhados, lugares e hierarquia, repositórios editáveis, associação e edição de todos os tipos de evento, citações específicas, categorias/marcadores, filtros e listas salvas, edição de dados contraditórios sem perder evidências. Testar GEDCOM 5.5.1/7 e conservação de campos desconhecidos. |
| 3 — Pesquisa e preservação | Importação explícita e revisável de relatórios Crivo (definir esquema e versionar), pesquisa por pessoa, status e justificativas; backups automáticos locais rotativos configuráveis, histórico com filtros e exportação, atualização simplificada do aplicativo. Não automatizar alterações genealógicas sem revisão. |
| 4 — Visualizações | Pedigree dedicado, genograma, configuração de costados, parentesco visual, cronologia familiar, mapa de deslocamentos com coordenadas/documentação, rede familiar. Preservar controles do motor original, sexo e IDs dos ancestrais repetidos; testar toque, zoom e telas pequenas. |
| 5 — Endogamia avançada | Coeficientes de parentesco/endogamia para genealogias acíclicas e vínculos biológicos definidos, fórmulas verificadas com fixtures de pedigree, sinalizar dados faltantes, estimativas versus valores exatos; análise de casamentos consanguíneos em lote e redes, famílias fundadoras com critérios explícitos. Nunca confundir repetição documental com probabilidade genética. |
| 6 — Publicação e distribuição | Assistente orientado por etapas, publicações independentes, prévia campo a campo, revisão de privacidade de conteúdo livre/mídia e páginas SEO, perfis de destinos configuráveis, atalhos desktop, verificação de autenticação, recuperação em conflitos e testes de paridade visitante. Sem credenciais no navegador e sem GEDCOM privado no GitHub. |

## Aceite e verificação

- Testes JS: `node atlas-das-linhagens/tests/studio.test.cjs` e `node atlas-das-linhagens/tests/studio-ui.test.cjs`. Fixture fictícia: conservação de notas e citações, identidade do livro e FS em NOTE, parentesco repetido e ciclos, adoção, mídia compartilhada, tarefa e biografia, casamento, paginação/contrato DOM.
- Publicador: `python3 atlas-das-linhagens/publicador/test_publicador.py --portal-tools /caminho/da/copia-do-portal` (repositório Git temporário e fictício, não publica dados reais).
- Sintaxe JS e manifesto do service worker. Teste DOM simulado não equivale à homologação visual em Firefox/Chromium ou celular real; essa etapa permanece explícita.
- Executar regressões, comparar arquivos modificados e não atualizar a edição visitante sem solicitação independente. Nenhum dado privado, token ou credencial deve entrar no repositório.

## Entrega v28 — Base documental conectada

- Cadastro de eventos individuais e familiares na Central e na ficha; edição específica de data, lugar, classificação, descrição e citações, com confirmação para registrar uma segunda versão de fatos vitais.
- Eventos coletivos (residência, censo, migrações e eventos personalizados) compartilhados explicitamente entre indivíduos. Cada participante mantém uma projeção GEDCOM convencional e as próprias citações e notas. O identificador privado `_AEVENT` liga os registros; edição coletiva exige confirmação. Não são mesclados eventos semelhantes automaticamente.
- Lugares independentes `_APLACE`, hierarquia, coordenadas opcionais e vínculos explícitos; a representação textual PLAC é mantida para interoperabilidade. Renomear um cadastro atualiza somente os eventos vinculados; lugares textuais importados não são unificados por semelhança. Ciclos e alterações que possam comprometer metadados originais são bloqueados.
- Repositórios documentais REPO editáveis, associados a fontes com código de chamada CALN. Citação diretamente no evento selecionado, sem duplicar a fonte.
- Marcadores individuais privados `_ATAG` e um filtro de pessoas salvo por coleção no navegador.
- Operações preservam campos subordinados não editados; a interface legada direciona fatos ao editor novo e impede edição avulsa de eventos vinculados. Extensões Atlas podem não ser preservadas por outros programas.
- Testes com GEDCOM 5.5.1/7: eventos coletivos, hierarquia, ciclos, citações, repositórios, marcadores, preservação de campos desconhecidos e regressão da Central. Regressão do Publicador com recorte público verifica que os identificadores e metadados documentais privados não aparecem no catálogo. O site visitante não foi alterado.
- Em aberto na fase documental: edição estruturada de endereços compostos e notas multilinha nos novos cadastros, gestão de versões contraditórias em interface comparativa, listas salvas múltiplas e filtros combinados, desvinculação/gestão completa dos grupos compartilhados, documentação completa das extensões GEDCOM 7. A fase seguinte priorizará Crivo e preservação.

## Entrega v29 — Pesquisa e preservação

- Importação revisável de pendências Crivo/Prisma com prévia, escolha humana da pessoa, filtros e seleção individual. Não importa correções nem substitui GEDCOM. Status investigado vira Em andamento, não conclusão.
- O contrato de intercâmbio futuro [Crivo → Atlas v1](CRIVO-ATLAS-INTERCAMBIO.md) está documentado; a sessão real do Prisma `NTA-REVIEW-2` é suportada. O Crivo ainda não consta publicado no NTA nesta revisão; o exportador deverá implementar o contrato.
- Origem e deduplicação de tarefas importadas por chave SHA-256 privada. O novo campo `_AIMPORT` permanece após edição e não entra no recorte público.
- Checkpoints automáticos privados, por padrão a cada 5 revisões ou 24 horas quando houver edição; frequência ajustável (1/5/10), retenção (2/3/5) e teto de 180 MB por coleção. Banco IndexedDB separado com metadados leves, cópia do GEDCOM, original e anexos locais; sem histórico incluído no pacote. Falha de checkpoint não perde a edição gravada; aviso na tela de checkpoints. Restauração cria outra árvore, não sobrescreve a atual.
- Histórico filtrável por descrição/revisão, exportação CSV e consulta por alterações no registro individual (não inclui alterações independentes de famílias). Mantém as 15 versões anteriores. Backups externos ainda devem ser baixados manualmente; a cópia automática não protege contra limpeza do navegador. Não envia dados à nuvem.
- Testes de normalização, identificação, deduplicação, preservação e rotação; regressão do Publicador com novos dados privados e testes existentes. Próxima fase prioriza visualizações complementares.

## Entrega v30 — Visualizações complementares

- Nova seção Visualizações disponível também no modo simples e na ficha. A árvore original permanece intacta.
- Pedigree de 2 a 7 gerações, numeração de Ahnentafel (2n pai, 2n+1 mãe), lacunas explícitas e identificação de ocorrências repetidas pelo ID GEDCOM. Origem selecionada segundo a mesma política documental da análise anterior; vínculos não biológicos explícitos e ambiguidades não são tratados como ascendência. Ciclos interrompidos e papéis contraditórios sinalizados.
- Costados numerados por geração, exportáveis em CSV; genograma documental organizado por núcleos e níveis, identificando registro familiar e sexo sem inferir tipo de vínculo. Controles de zoom, rolagem nativa e tela cheia nos gráficos.
- Cronologia individual e familiar com datas incertas separadas; datas do mesmo ano não têm prioridade presumida. Mapa esquemático offline de coordenadas vinculadas a lugares cadastrados, sem geocodificação automática, sem mapa-base cartográfico e sem inferência de itinerários. Eventos sem coordenadas explicitados.
- Caminhos de parentesco independentes visualizados a partir da análise documental existente, com limites explícitos (50 ancestrais, até 4 exemplos por ancestral).
- Próxima etapa: redes familiares conectadas, mapa-base geográfico offline e análise consanguínea em lote, com coeficientes somente quando os dados permitirem. Nenhuma mudança no site visitante.

## Entrega v31 — Endogamia avançada

- Nova seção Endogamia nos modos simples e avançado e atalhos na ficha e na família. Comparação individual ou entre duas pessoas, análise de uniões em lote, candidatos a famílias fundadoras e rede bipartida de pessoas e famílias.
- Coeficiente de parentesco φ: probabilidade esperada de identidade por descendência de dois alelos, um de cada pessoa. Coeficiente F: φ dos dois progenitores. Recursão tabular em ordem topológica: φ(i,j) = (φ(pai,j)+φ(mãe,j))/2; φ(i,i) = (1+φ(pai,mãe))/2. Fonte metodológica: [Efficient computation of the kinship coefficients, Bioinformatics 35(6)](https://academic.oup.com/bioinformatics/article/35/6/1002/5085372). Não é análise de DNA nem estimativa clínica.
- Todos os valores são condicionais à genealogia registrada e à hipótese de fundadores desconhecidos independentes e não endogâmicos. Um progenitor ausente é tratado como fundador independente não identificado; F individual só é exibido com dois progenitores. Zero não certifica ausência de parentesco. A opção de considerar famílias de origem únicas sem PEDI biológico é inicialmente desmarcada; sua ativação é explícita e os resultados afetados são sinalizados. Adoções e vínculos não biológicos não são ascendência genética. Origens inválidas/contestadas, múltiplas origens possíveis e ciclos bloqueiam resultados dependentes.
- Matriz triangular até 2500 indivíduos (aprox. 25 MB em Float64); comparação usa apenas o fecho ancestral dos selecionados. Análise em lote limitada à árvore de até 2500 pessoas, com indicação de resultados não calculáveis e percentagem de uniões com φ positivo entre as calculáveis. Não confundir com prevalência populacional. Exportações CSV de comparação, uniões, F individual e fronteira ancestral.
- Candidatos a fundadores: fronteira de ascendentes sem progenitores biológicos registrados no grafo documental; família candidata quando ambos os seus membros estão nessa fronteira e há filho no ramo analisado. Não é identificação de fundadores históricos. Rede documental interativa até 3 saltos familiares e 100 nós, sem duplicação de IDs, com zoom e tela cheia.
- Testes de relações pai/filho, irmãos, meios-irmãos, primos, transmissão de endogamia, lacunas, adoções, vínculos contestados, ciclos e limites; testes DOM dos módulos e regressão do Publicador. Nenhum dado privado é transmitido. Cartografia de base offline e refinamento da rede continuam em evolução.

## Entrega v32 — Publicação seletiva

- Lotes independentes de biografias e fotos/vínculos, seleção individual ou coletiva, atualização opcional da árvore. Rascunhos não selecionados são preservados; a limpeza após confirmação usa apenas os UIDs do lote enviado.
- Limites do servidor refletidos na interface, bloqueio de lotes vazios e aviso de itens que exigem atualização da árvore. Mudanças no acervo, rascunhos ou seleção invalidam a confirmação.
- Revisão explícita da exposição pública e confirmação separada de remoções. Nenhuma mudança na geração de dados públicos, no serviço Python ou no portal visitante. Publicação continua restrita à edição local autenticada pelo serviço.

## Entrega v33 — Instalação e diagnóstico

- Instalador local sem privilégios administrativos: atalho do menu de aplicativos e área de trabalho opcional (XDG). Mantém a mesma origem local, sem mudar banco ou acervo. Não substitui atalhos de outros aplicativos.
- Atualizador da cópia NTA separado do portal, valida remoto e branch e permite somente fast-forward quando não há alterações/commits locais.
- Diagnóstico no menu do Publicador antes de importar GEDCOM: identidade Git, destino, arquivos pendentes, Pillow e divergências. Consulta online explícita apenas faz fetch; não verifica permissão de push. API local autenticada, sem dados pessoais no relatório.
- Falha de fetch após criação de commit retorna estado pendente, permitindo repetir na mesma sessão. A seleção não esconde o botão de recuperação. Recuperação persistente após reinício continua prevista para uma etapa futura.
- Testes de atalhos, atualização sem destruição, diagnóstico em repositório sintético e falha de rede simulada; regressões de privacidade e módulos JS. Não altera a edição visitante e não instala nada no computador do usuário remotamente.

## Entrega v34 — Administração e recuperação

- O painel Administração funciona independentemente da importação de um GEDCOM. Apresenta diagnóstico e estado da publicação; a recuperação exige confirmação explícita e nunca começa na abertura do serviço.
- Antes do commit, registra atomicamente em diretório privado (fora do portal) o SHA da árvore Git aprovada e o commit-pai. Retoma somente se HEAD tem exatamente a árvore prevista e o único pai autorizado, a cópia está limpa e o destino oficial continua válido. Confirma o remoto por fetch, sem force push. Um registro inválido, ausência de commit, alteração posterior ou divergência remota bloqueia o envio; nada é descartado.
- Registra apenas metadados Git, sem GEDCOM ou imagens, com permissões restritas. O estado é removido após envio confirmado. A recuperação feita pelo painel preserva rascunhos do navegador; o usuário deve revisar e remover os já publicados antes de outro envio.
- Compatibilidade com gerador SEO do blog: HTML de artigos e RSS em caminhos públicos estritos; não autoriza arquivos-fonte Markdown, credenciais ou GEDCOM. Teste com artigo fictício.
- Teste de falha de rede após commit, reinício, bloqueio de commit diferente, retomada explícita e confirmação no remoto fictício. Testes com ferramentas atuais do portal, sem dados reais.
- Crivo v0.5 integrado ao catálogo NTA (Prisma legado continua acessível), com testes dos módulos editorial, geográfico, identidade, interface e auditoria executados. Não houve alteração na edição visitante do Atlas.

# Crivo — auditoria genealógica NTA

**Versão 0.5 · catálogo geográfico e histórico local**. Estação independente de saneamento GEDCOM, sem rede, sem API paga e sem fusão automática. Substitui o Prisma no catálogo; a rota antiga do Prisma permanece disponível como legado durante a homologação. Nenhum dado GEDCOM privado é incorporado ao código.

## Uso

Abra `index.html` com os arquivos desta pasta no mesmo diretório, ou sirva a raiz NTA por HTTP local. Escolha um GEDCOM UTF-8 5.5.1 ou 7.0. A demonstração é totalmente fictícia. Abra um módulo e tome decisões em lotes configuráveis (sete por padrão). Leia as evidências e a ficha, indique o documento consultado e visualize as alterações antes de confirmar. Uma fusão exige seleção de registro principal, justificativa, simulação sem novos problemas estruturais e confirmação adicional.

### Catálogo de lugares (v0.5)

Acesse **Catálogo de lugares** após importar o GEDCOM; toda análise roda localmente.

- Índice por grafia literal de PLAC, com ocorrências, datas verbatim, IDs, contextos, referências de fontes, coordenadas e níveis territoriais. Filtros por pesquisa, variantes, contextos distintos, coordenadas e hierarquias incompletas. Lista territorial por país, estado e município registrado ou sugerido.
- FORM local ou do cabeçalho prevalece. Campos vazios são preservados; sem FORM os níveis brasileiros reconhecidos são hipóteses de posição. Normalização de abreviações de UF e nomes de estados, inclusive separadores de escrita (por exemplo Barbalha / Ceara). Não infere município por sítio/igreja. Amazonas sem país explícito permanece como registrado.
- Variantes gráficas por comparação normalizada; mesmos nomes locais com contextos diferentes são alertas de possível homonímia, não correspondências verificadas. Não associa automaticamente localidades geográficas.
- Comparação das coordenadas válidas existentes, incluindo latitudes/longitudes assinadas e orientadas, por distância de grande círculo. Alerta conservador se algum par estiver a mais de 10 km; grupos com mais de 256 pontos distintos ficam limitados à comparação com primeiro ponto e exigem revisão individual. Não é prova de erro, identidade ou fronteira. Não geocodifica nem consulta mapa remoto.
- Classificação local reversível: histórico, variante confirmada, homônimo distinto, grafia preferida, a conferir. Tipo (sítio/fazenda/distrito/paróquia etc.), grafia de referência, período documentado, referência e justificativa. Nome histórico não é substituído pela classificação. Metadados persistem na sessão JSON e relatório, são exportáveis também no catálogo JSON e incluem grafias antigas sem ocorrências atuais; não são inseridos como extensões no GEDCOM.
- Correção por ocorrências selecionadas de uma mesma grafia: simular e confirmar. Preserva nome anterior em nota, MAP, fontes e demais subestruturas. Bloqueia lote com FORM diferentes ou coordenadas distantes, e bloqueia alteração de cardinalidade quando FORM está declarado. O histórico incorpora a operação inteira e permite desfazer/refazer.
- O catálogo é derivado do acervo, não uma base de municípios e limites históricos autenticada. Referência para pesquisa humana: [IBGE — Divisão Territorial Brasileira](https://www.ibge.gov.br/geociencias/organizacao-do-territorio/estrutura-territorial/23701-divisao-territorialbrasileira). [GEDCOM PLAC/FORM](https://gedcom.io/terms/v7/PLAC).

### Editor genealógico (v0.4)

Acesse **Editar registro** na estação de revisão ou no cartão da pessoa/família. Pesquise nome, ID GEDCOM ou FamilySearch. As operações independem da existência de alertas e não marcam casos como resolvidos automaticamente.

- Nomes: editar NAME, GIVN, SURN, NPFX, NSFX, NICK e TYPE; adicionar variantes sem remover os outros nomes. Valores anteriores em nota e histórico. Não preencher sobrenome ausente por inferência.
- Filiações: classificar natureza e estado documental (comprovada, duvidosa, refutada), adicionar vínculo recíproco a família existente ou transferir filho. Vínculo novo sem comprovação entra como duvidoso. Para socioafetivo, GEDCOM 7 usa PEDI OTHER e PHRASE; GEDCOM 5.5.1 usa extensão local _CRIVO_PEDI, sem alegar natureza biológica. O grafo não presume origem biológica para vínculos duvidosos, refutados ou socioafetivos. Vinculações com evidências próprias exigem revisão antes de transferência.
- Associações documentais: ASSO/RELA (5.5.1), ASSO/ROLE (7.0), com pessoa existente, papel e justificativa. Não interpreta menções como novas pessoas. Edição de ASSO diretamente no indivíduo; associações subordinadas a eventos e extensões não são alteradas por este editor.
- Citações: transferir ou copiar uma citação inteira entre indivíduos, famílias, nomes e eventos permitidos. Mantém seu ID de fonte, PAGE, QUAY, DATA, textos, referências e extensões, ajustando nível hierárquico na serialização. Contexto de destino selecionado pelo usuário. A operação não funde fontes.
- Eventos: consolidar duas ocorrências do mesmo tipo no mesmo registro. Selecionar explicitamente DATE/PLAC/TYPE divergentes, incorporar citações/notas/mídias compatíveis e bloquear subestruturas conflitantes em vez de perder dados. Não une nascimento e batismo, óbito e sepultamento. Não compara todos os tipos de subestrutura ainda.
- Pistas de parentesco: registros FAMC subordinados a eventos que apontam famílias existentes sem filiação individual são sinalizados. Não identifica parentes a partir de nome isolado.
- Simulação obrigatória, justificativa, comparação integral, confirmação e histórico reversível. Validação estrutural e recodificação de níveis quando uma citação muda de contexto; validador integral de esquema ainda não implementado.

### Inteligência genealógica (v0.3)

- Classificações contextuais (hipóteses, não diagnóstico): irmãos homônimos, possíveis gêmeos, reaproveitamento de nome após óbito, ascendente/descendente, divergências de identidade, identificador coincidente e possível duplicidade contextual. Pais em comum nunca bastam para recomendar fusão. A simulação e confirmação continuam obrigatórias.
- Nomes registrados com TYPE, NICK, NPFX, NSFX, GIVN, SURN e notas; o sistema não presume nome de casada/nascimento por grafia. Busca de variantes por componentes em vínculos familiares concretos, além de ALIA explícito.
- Comparação de citações pelo identificador da fonte, PAGE e contexto de evento; exibe textos e QUAY original. Fonte/página igual não identifica a pessoa e não representa necessariamente evidência independente. QUAY não é reavaliado pelo aplicativo.
- Menções literais a padrinhos, madrinhas, testemunhas, sacerdotes, declarantes e outros papéis em textos/notas, com contexto. ASSO/RELA/ROLE registrados são exibidos. Nenhuma pessoa ou parentesco é criado a partir da menção.
- Onde pesquisar: lacunas individuais, pistas de batismo/casamento/óbito, localidades da pessoa e dos parentes separadas, fontes próprias e familiares com localizadores e IDs FamilySearch presentes no arquivo.
- Datas numéricas ambíguas são excluídas de inferências cronológicas e gemelaridade até revisão. Até três caminhos de ascendência por lado exibidos na comparação; os limites de profundidade permanecem.
- A chave de casos anteriores foi conservada para comparações já existentes. Novos alertas podem aparecer; decisões anteriores não são automaticamente revogadas.
- Limites: sem verificação externa de documentos, sem identificação automática do nome contido em transcrições, sem inferir papéis ou mudança de estado civil. O escore é heurístico, nunca uma probabilidade.

### Revisão em grupos (v0.2)

Nos módulos Eventos e Lugares, selecione **Grupos idênticos**. Cada grupo é definido pelo mesmo campo, valor original e sugestão exata. Examine os registros vinculados e aprove explicitamente a decisão; ela é uma única transação reversível. Não há fusão em lote. Datas numéricas ambíguas (dia e mês até 12, diferentes) não podem ser corrigidas em lote; locais incompletos sem sugestão permanecem como estão. Ao padronizar coordenadas `LATI` e `LONG` assinadas, não alteramos magnitude, precisão ou o lugar; apenas a representação direcional. Coordenadas fora dos limites geográficos não são ajustadas por suposição. A posição continua sujeita à conferência documental.

Há filtros de prioridade e busca por nome, ID GEDCOM e identificador FamilySearch, além de um painel independente de falhas estruturais e investigações adiadas. As comparações de fontes exibem onde o documento é citado, página, contexto, qualidade e transcrição. Fontes com metadados documentais incompatíveis e indivíduos com óbito/batismo incompatível são bloqueados na fusão.

As decisões históricas de sessões 0.1 permanecem no histórico; alguns achados antigos de data/local podem reaparecer porque agora a chave de revisão identifica o valor original exato. A reavaliação evita que uma decisão sobre um conteúdo diferente seja reaplicada inadvertidamente.

Use **Salvar sessão JSON** para backup portátil. **Retomar sessão local** usa IndexedDB; o armazenamento pode ser removido pelo navegador. O GEDCOM original permanece na sessão e pode ser baixado. Os relatórios e sessões contêm informações privadas: não publique em repositórios ou sites. O relatório JSON inclui os achados, decisões e antes/depois. A exportação saneada exige zero alertas estruturais detectados; a exportação original permanece disponível.

## Prisma: análise e arquitetura

O Prisma existente (v2.0) é um HTML autocontido com análise, demografia, onomástica, geografia, editor, histórico e sessões. A detecção original de duplicidade usa nome e proximidade temporal; sua central não realiza fusões. O Crivo aproveita seus princípios de revisão assistida, processamento local e preservação dos registros, mas separa a arquitetura:

- `engine.js`: árvore sintática GEDCOM, índices de registro, grafo familiar, regras, simulação e edição conservadora. Exportação por registros, sem reconstruir o GEDCOM a partir de uma projeção reduzida.
- `app.js`: interface, fila, decisões, histórico por registros afetados, antes/depois, IndexedDB, importação e exportação.
- `index.html`, `style.css`, `crivo-logo.svg`: identidade e interface próprias, tema NTA compartilhado por preferência local.
- `tests/test.js`: testes executáveis sem dependências de terceiros. Dados fictícios e teste privado opcional.

### Regras da primeira versão

| Módulo | Implementação |
| --- | --- |
| Pessoas | nomes e variantes, IDs FS, nome incompleto, componentes divergentes, nomes próximos com vínculo comum, gêmeos potenciais, incompatibilidades de sexo/data/local, evidências e contraindicações. |
| Parentescos | ponteiros, reciprocidade, família de origem múltipla, PEDI/STAT, isolados, ciclo, colapso de pedigree e vínculo com família existente. |
| Famílias | mesmas pessoas em uniões diferentes, registro incompleto, ancestrais compartilhados e simulação de fusão. |
| Eventos | datas gregorianas, qualificadores, datas impossíveis, eventos repetidos, nascimento/óbito/batismo/sepultamento, idades parentais, casamento, intervalos reduzidos. |
| Lugares | UF explícita e país, espaços, hierarquia parcial, coordenadas inválidas; sem inferências geográficas não comprovadas. |
| Fontes | registros de referência semelhantes, citações por página, transcrições, ASSO/RELA e menção textual de papéis; consolidação explícita. |

A fila não é uma lista de erros confirmados. As decisões de manter separados, investigar, ignorar e corrigir ficam registradas. Casos resolvidos não reaparecem no filtro pendente; operações podem gerar novos achados. O progresso mede decisões registradas, não a qualidade do acervo. A tela individual fornece caminhos de pesquisa com base em eventos, parentes e fontes.

### Endogamia

Grafo relacional e grafo biológico são separados: PEDI BIRTH tem prioridade; vínculos adotivos/foster/sealing e origens com status contraditório não entram no cálculo biológico. Uma origem não explícita única é presumida apenas no modelo analítico e contabilizada como incerta. Origens concorrentes são excluídas do cálculo. A busca de caminhos é limitada a 6–8 gerações/4.096 caminhos. O colapso de pedigree significa um ancestral real reutilizado, não identidade duplicada.

A coancestria (φ) e F são calculados por matriz tabular de parentesco aditivo nos ancestrais relevantes (até 1.800 registros): A(i,j) = (A(pai,j)+A(mãe,j))/2 e A(i,i) = 1 + A(pai,mãe)/2. φ(i,j)=A(i,j)/2; F(i)=A(i,i)-1. Fundadores desconhecidos são tratados como não aparentados; o resultado é condicional e pode subestimar parentesco ausente. A interface mostra a quantidade de posições parentais desconhecidas e origens presumidas. Caminhos não são prova de identidade nem de vínculo genético real.

### Enviar pendências ao Atlas (v0.6)

1. Abra a árvore GEDCOM no Crivo; revise os casos normalmente.
2. Clique em **Enviar pendências ao Atlas**. Escolha um módulo ou todos, e se deseja incluir casos informativos. Casos resolvidos e ignorados não são exportados; pendentes e adiados são exportados.
3. Baixe o lote JSON (até 500 ocorrências por arquivo). O relatório completo de auditoria continua disponível separadamente.
4. No Atlas, vá a **Central → Pesquisas pendentes → Importar pendências Crivo / Prisma**. Confirme os vínculos individuais ou selecione o lote de correspondências por ID permanente e nome. Casos de família, fonte ou envolvendo várias pessoas podem ser vinculados manualmente.
5. Confirme a importação. Somente tarefas de pesquisa são criadas, sem alterar datas, fontes, pessoas ou relações. Reimportar o mesmo caso para a mesma pessoa não duplica a tarefa.

O formato privado `NTA-CRIVO-PENDENCIAS` v1 é aceito pelo Atlas v36. Os arquivos são locais e não são enviados à rede. Para incorporar correções efetivamente feitas no GEDCOM, use a exportação GEDCOM validada em separado; não equivale a importar tarefas.

### Segurança e Atlas

A simulação de fusão não altera o documento original: compara o grafo antes/depois, bloqueia ciclos, novos ponteiros quebrados, duplicação de papéis, filiações divergentes, sexo incompatível, datas de nascimento incompatíveis e casamentos sucessivos. Redireciona referências GEDCOM ao ID principal e conserva IDs anteriores em REFN/NOTEs e histórico. Nomes alternativos e citações são preservados. Divergências estruturais não resolvidas são bloqueadas; informações contraditórias em campos editáveis podem ser transferidas para nota com justificativa. A auditoria é conservadora, não um validador completo do esquema de todas as extensões.

O Atlas segue utilizando seu próprio parser e editor; nenhum módulo do Atlas ou do portal é alterado. A exportação do Crivo mantém o formato GEDCOM original, IDs não fundidos, subestruturas desconhecidas, fontes, notas, mídia (referências, não arquivos físicos) e vínculos. Biografias contidas em notas/campos são preservadas; arquivos de biografia/foto externos não são transferidos pelo GEDCOM. A compatibilidade foi testada com o parser real do Atlas. O Crivo não publica o acervo.

Especificações: [FamilySearch GEDCOM 5.5.1 e 7](https://gedcom.io/specs/). Referência de método de parentesco: [fastrel — kinship and relationship matrices](https://cran.r-project.org/web/packages/fastrel/fastrel.pdf).

## Roadmap

1. **Base funcional (entregue)** — parser preservador, seis módulos, grafo, assistente, simulação, decisões, exportação e testes.
2. **Revisão em grupos (entregue na v0.2)** — agrupamento seguro de datas, lugares e coordenadas; simulações e histórico reversíveis; filtro de prioridade; citações reversas; testes de transição do estado da interface em DOM simulado. Homologação visual em navegador desktop/mobile continua pendente (executável headless indisponível).
3. **Inteligência contextual (v0.3) e editor genealógico (v0.4)** — nomes, vínculos, associações, citações e consolidação conservadora de eventos; resta aprofundar atribuição de menções e identificação de parentes por documentação indireta.
4. **Catálogo geográfico e histórico (v0.5)** — catálogo derivado do acervo, classificação histórica documentada, variantes, homônimos, coordenadas, correções seletivas. Futuro: importação de gazetteer externo oficial e documentações históricas; sem geocodificação automática.
5. **Homologação GEDCOM e Atlas** — validador integral de esquema, GEDCOM 7 avançado, encodings legados, arquivos GEDZIP, regressão de IDs e arquivos anexos, integração de catálogo comercial e offline cache.

## Testes

```sh
node crivo-genealogico/tests/test.js
node crivo-genealogico/tests/interface-state.js
node crivo-genealogico/tests/identity.js
node crivo-genealogico/tests/editorial.js
node crivo-genealogico/tests/geography.js
node crivo-genealogico/tests/test.js /caminho/privado/arvore.ged /caminho/parser_atlas.js
```

O teste privado lê o arquivo, compara projeções se um parser Atlas exportado como CommonJS for informado e imprime somente contagens. Nenhum arquivo privado é incluído nos testes versionados.


### Arquivo offline único

Execute `python3 crivo-genealogico/build-offline.py Crivo_0.5_Offline.html` para reunir código e logotipo com CSP de hashes. O HTML resultante não contém nenhum GEDCOM privado.

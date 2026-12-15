# Atlas — publicação segura e manutenção do ecossistema

- Fotos/biografias independentes da árvore por padrão; atualização exclusiva da árvore disponível na Administração.
- O Publicador bloqueia regressões de identidades do mestre e não substitui o catálogo em lotes editoriais; retiradas intencionais de pessoas ainda identificadas exigem revisão exclusiva e quantidade confirmada no servidor.
- Corrigidos os testes do catálogo atual e a inclusão dos estilos compartilhados no build histórico.

# NTA — Apoio ao desenvolvimento

- Identidade editorial do apoio voluntário modernizada no catálogo, aplicativos web, Linhara portátil e pacotes. Sem alteração de valores, motores ou armazenamento.

# NTA — Acesso público e apoio voluntário

- Catálogo simplificado para iniciantes, com Linhara em destaque e Constelação Genealógica reintegrada.
- Apoio voluntário por Pix em todos os aplicativos ativos; sem integração de pagamento, cadastro ou bloqueio de funções.
- Portáteis Linhara e pacotes Windows/Linux recebem apenas a apresentação do apoio, sem mudanças em motores ou armazenamento.
- Código original do NTA sob licença MIT; dependências, marcas e dados não são relicenciados.
- Entrada pública no Endogamia (/nta/), preservando URLs operacionais e o motor de visitante.

# NTA — Obter GEDCOM (FStoGEDCOM externo)

- Substituição do Ponte no catálogo por um guia independente do FStoGEDCOM. Endereço anterior preservado como aviso de descontinuação; código anterior preservado no histórico do Git.
- Assistente opcional Windows/Linux, instalação externa em venv, cache temporário por sessão e conferência GEDCOM local. Nenhum login ou chave recebidos pelo NTA.
- Links no Linhara 1.1 web e 1.2 web; versões portáteis, motor Atlas, Nexo, Crivo e portal Endogamia preservados.
- Login real, autorização da integração externa e execução nativa Windows ainda pendentes; o ZIP não contém Python nem o software externo.

# NTA — Linhara v1.1 (homologação)

- Inclusão do Linhara como quinto aplicativo do catálogo público; modos Básico e Genealogista, pessoa-raiz e painel de investigação.
- Aplicação local-first, HTML portátil autocontido e ZIP Windows/Linux com atalho opcional. Backups e dados do usuário permanecem locais; demonstração exclusivamente fictícia.
- 62 verificações de lógica e 7 verificações privadas de integridade em cópia de GEDCOM, sem incluir dados privados nos artefatos. Testes gráficos reais e execução do instalador Windows pendentes.
- O catálogo oferece abertura no navegador e links diretos para os dois arquivos de distribuição. Piloto comercial, Atlas, Crivo, Nexo, Ponte, Constelação, rotas históricas e portal Endogamia Barbalhense inalterados.

# NTA — Atlas v39

- Edição direta de nome e sexo com formulários específicos; acesso à edição da pessoa central pelo mapa da árvore.
- Correção de vínculos por núcleo familiar, previsão de impacto, consentimento e proteção contra remoção de detalhes documentais.
- Ponte, Crivo, Nexo e Constelação permanecem inalterados.

# NTA — Quatro aplicativos, Atlas v38

- Catálogo público com exatamente Atlas, Crivo, Nexo e Ponte, guia de fluxo por finalidade e acesso facilitado à auditoria e expansão na Central do Atlas.
- Constelação Genealógica independente: sem cartão NTA, marca, preferência de tema ou dependências externas ao seu diretório; endereço histórico e formatos de sessão preservados.
- Piloto comercial alinhado aos quatro produtos; build e dependências compartilhadas restritos, isolamento de checkpoints, Crivo e transferência Atlas–Nexo por conta. Migração de esquema preserva registros legados; não implantada.
- Ponte e portal Endogamia Barbalhense inalterados.

# Atlas v37 + Nexo v0.2 — Expansão reversível da árvore

- Transferência local explícita Atlas → Nexo → Atlas no mesmo navegador, com fila temporária, hash SHA-256, controle de revisão e confirmação separada na árvore mestre.
- Retorno validado estruturalmente; preservação de IDs mestres, dados privados estruturados, original, mídias e histórico. Bloqueio se outra aba ou edição alterar o mestre.
- Marcações de hipóteses de filiação mantidas na ficha e excluídas da ascendência/descendência principal e do cálculo biológico.
- Fluxos tradicionais de GEDCOM e sessões Nexo preservados; teste real do motor Nexo e ciclo simulado de gravação e segurança. Sem alteração do Crivo, Ponte, Constelação ou portal Endogamia.

# Atlas v36 + Crivo v0.6 — Integração da pesquisa

- Exportação de pendências a revisar e adiadas no formato privado NTA, em lotes de até 500 casos; relatório integral e GEDCOM continuam independentes.
- Prévia Atlas com identificação indexada, seleção em lote restrita a ID Atlas/FamilySearch único e nome coincidente, pessoas relacionadas e revisão manual dos casos ambíguos.
- Importação idempotente por pessoa e caso; mantém fatos, documentos, relações, notas e histórico. Teste ponta a ponta com o exportador real do Crivo.
- Nexo, Ponte, Constelação e portal Endogamia não alterados.

# Atlas v35 — Ficha intuitiva e edição contextual

- Dados pessoais, nascimento, batismo, óbito e sepultamento com edição no próprio cartão; todas as versões vitais continuam separadas.
- Nomes em campos naturais; datas em português com conversão explícita para GEDCOM. Datas e nomes legados intocados permanecem como estavam.
- Famílias agrupadas, inclusão de parentes (inclusive irmão na família escolhida), edição de casamento e busca contextual de homônimos; vínculos existentes não são substituídos.
- Cadastro de fonte e citação do evento numa única transação. Mantém os editores, validações, backups e histórico de coleção.
- Um modo de trabalho (Familiar/Genealogista) e uma preferência de apresentação (Abas/Contínua), sem modificar os dados. Cache offline atualizado.
- Escopo restrito ao Atlas particular. Portal Endogamia Barbalhense, Nexo, Crivo, Ponte e Constelação não foram alterados.

# Atlas v34 — Administração e recuperação

## Nexo 0.1 — consolidação de linhagens

- Assistente local de nove etapas, parser e validação compartilhados com o Crivo, revisão explícita de pessoas e famílias, simulação, mapa de IDs, exportação e sessões reversíveis.
- Demonstração sintética e testes de preservação e integridade. Nova entrada no catálogo, sem alteração dos módulos Atlas e Crivo.

- Painel administrativo local, diagnóstico e retomada explícita após reiniciar.
- Registro privado da árvore Git aprovada e do commit-pai; bloqueia mudanças locais inesperadas.
- Compatibilidade com páginas públicas e RSS gerados pelo novo blog do Endogamia.
- Crivo v0.5 disponível no catálogo NTA; Prisma legado preservado.

# Atlas v33 — Instalação e diagnóstico

- Atalho Linux para o Atlas Administrador, com atualização segura da cópia NTA.
- Diagnóstico local e consulta opcional ao GitHub, sem publicação.
- Falhas de consulta após o commit mantêm a opção de repetir envio na mesma sessão.

# Atlas v32 — Publicação seletiva

- Seleção independente de biografias e fotos/vínculos por lote; rascunhos não selecionados preservados.
- Prévia invalidada quando a seleção muda; confirmação explícita de privacidade e de remoções públicas.
- Mantém o serviço local, a lista de destinos autorizados e o portal visitante intactos.

# Atlas v31 — Endogamia avançada

- Comparação de coeficientes φ e F, análise de uniões em lote, candidatos a fundadores e rede familiar documental.
- Premissas explícitas, bloqueios por inconsistência e exportações CSV privadas.

# Atlas v30 — Visualizações complementares

- Pedigree com posições numeradas, costados em CSV, genograma documental, cronologia individual/familiar, mapa esquemático offline de eventos e caminhos visuais de parentesco.
- Preserva a árvore original e o fluxo de publicação.

# Atlas v29 — Pesquisa e preservação

- Importação revisável de pendências Crivo v1 e sessões privadas Prisma, sem aplicar correções.
- Prévia, seleção por pessoa, justificativas e deduplicação de tarefas.
- Checkpoints automáticos rotativos locais, configuração, download e restauração como nova árvore.
- Histórico filtrável, CSV e consulta por registro individual.
- Contrato de intercâmbio em docs/CRIVO-ATLAS-INTERCAMBIO.md e regressão de privacidade do Publicador.

# Atlas v28 — Base documental conectada

- Eventos individuais e familiares editáveis, com citações específicas e compartilhamento explícito de eventos coletivos.
- Cadastro independente de lugares, hierarquia geográfica, coordenadas opcionais e vínculo a eventos.
- Repositórios documentais e códigos de chamada vinculados às fontes.
- Marcadores privados e filtro de pessoas salvo por coleção.
- Regressão da Central e do Publicador, preservando GEDCOM mestre, dados privados e edição visitante.

# Atlas v27 — Central genealógica

- Central de 14 módulos, modos simples e avançado, índices de pesquisa e navegação integrada.
- Planos de pesquisa, notas Crivo, biografia particular, retratos, mídias reutilizáveis, edição de casamento, nomes e associações.
- Ancestrais repetidos, caminhos independentes de parentesco, costados CSV e relatórios.
- Compatibilidade Publicador com numeração do livro, FamilySearch em nota privada e SEO do portal.
- Plano modular em docs/ATLAS-EVOLUCAO.md; edição visitante preservada.

# Atlas Publicador — v26 (identidade independente)

- ID Atlas permanente no GEDCOM para novos registros e para pessoas sem identificação FamilySearch válida.
- FamilySearch opcional; preserva IDs públicos e vínculos existentes.
- Exportação do GEDCOM mestre atualizado no publicador. Bloqueio de identificadores duplicados e conflitantes.

# Atlas Publicador — v25 (Galeria)

- Galeria no menu do publicador, com busca, miniaturas e pessoas vinculadas.
- Envio de nova fotografia pela ficha e vínculo de fotos já publicadas sem duplicar o arquivo.
- Prévia de vínculos, proteção de privacidade e indicação de atualização da árvore para pessoa ainda não publicada.

# Atlas Publicador — v24 (piloto local)

- Publicação local do Endogamia: GEDCOM público, rascunhos de biografias e fotografias, prévia e confirmação explícita.
- IDs FamilySearch editáveis na ficha, com bloqueio de duplicação; sem alterações ao portal visitante.
- Serviço local de publicação com proteção de origem, backup privado e Git sem envio forçado.

# Histórico de mudanças

## Atlas v23 — Fundo neutro da árvore

- Área gráfica sem grade pontilhada, com cinza quase branco no tema claro e grafite no escuro.
- Controles flutuantes da V22 incorporados à edição pública do Endogamia em atualização separada; catálogo e motor preservados.

## Atlas v22 — Navegação dentro do mapa

- Ascendência, Descendência, Leque e gerações em controles flutuantes sobre o mapa.
- Voltar, tela cheia e abrir ramos também junto ao gráfico; zoom permanece no canto direito.
- Ajuste inicial do enquadramento e do painel de detalhes do leque para evitar os controles; cache offline atualizado.
- Motor genealógico, dados, integração pública e outros aplicativos preservados.

## Identidade dos aplicativos e documentação — Atlas v21

- NTA permanece catálogo institucional; cada ferramenta possui marca e favicon próprios.
- Botão NTA retorna ao catálogo; no build comercial, retorna ao portal autenticado.
- Documentação principal e por diretório revisada; adicionado guia de arquitetura, manutenção e segurança.
- URLs, dados, motores e comportamento funcional preservados.

## Atlas v20

Interface centrada na ficha, menus contextuais, tema independente do modo Clássico/Completo.

## Atlas v19

Código de sincronização opcional por conta, armazenamento R2 e controle de conflitos. Implantação comercial pendente.

## Atlas v18

Biblioteca documental, fontes reutilizáveis e citações por evento, pessoa e família.

## Atlas v17–v16

Auditoria genealógica integrada e fusão conservadora de duplicatas.

## Atlas v15–v13

Zoom pelo scroll, gráficos padronizados, leque temático, nome Atlas e marca exclusiva.

O histórico de commits registra os detalhes e versões anteriores. A lista é um resumo, não uma certificação de funcionamento em produção.

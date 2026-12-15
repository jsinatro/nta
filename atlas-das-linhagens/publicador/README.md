# Atlas Publicador — piloto Endogamia Barbalhense

O Atlas trabalha com o GEDCOM mestre local. Só o recorte público confirmado, biografias e fotos autorizadas vão ao GitHub. O Atlas Visitante e o visual do portal não são modificados.

## Instalação (Linux)

É necessário Python 3.10+, Git, Pillow para fotos (o mesmo utilizado pelo atualizador anterior), uma cópia oficial em `~/endogamia-oficial`, e a identidade/autenticação Git já configuradas nela.

Se o NTA ainda não está no computador:

    git clone https://github.com/jsinatro/nta.git ~/nta

Se já estiver, atualize-o:

    git -C ~/nta pull --ff-only origin main

Abra `~/nta/atlas-das-linhagens/publicador/INICIAR.sh` (executar) ou, no terminal, uma única vez:

    sh ~/nta/atlas-das-linhagens/publicador/INICIAR.sh

Uma janela do navegador abre o Atlas local em http://127.0.0.1:8769/atlas-das-linhagens/. Mantenha o serviço aberto durante o trabalho. Para uma pasta diferente, use `--repo /caminho/da/copia`. A edição web pública não oferece acesso ao serviço.

## Atalho e atualização simplificada (v33)

Depois de obter a v33, instale o atalho uma única vez (sem sudo):

    sh ~/nta/atlas-das-linhagens/publicador/INSTALAR.sh --desktop

Sem `--desktop`, instala somente no menu de aplicativos. Procure **Atlas — Administrador**. Para outro local da cópia oficial, adicione `--repo /caminho/da/copia`. O atalho inicia o serviço privado no endereço já utilizado pelo Atlas, preservando o armazenamento do navegador. Mantenha o terminal aberto enquanto trabalha; depois feche-o para encerrar o serviço.

Para atualizar a aplicação NTA (não o portal), feche o Publicador e execute:

    sh ~/nta/atlas-das-linhagens/publicador/ATUALIZAR.sh

O atualizador valida a raiz Git, o remoto oficial e a branch main. Só aceita fast-forward de uma cópia limpa, sem commits exclusivos locais. Não usa reset, não remove arquivos, não envia commits e não atualiza a cópia do Endogamia.

No menu local do Atlas, **Administração** identifica destino, arquivos pendentes, identidade de autor/committer, disponibilidade da biblioteca de imagens e sincronização. **Consultar GitHub** atualiza apenas referências Git para confirmar a situação; não publica nem mescla alterações. A consulta não confirma permissão de escrita, e o diagnóstico local utiliza referências possivelmente desatualizadas. Se a identidade faltar, configure dados seus na cópia oficial:

    git -C ~/endogamia-oficial config user.name "Seu Nome"
    git -C ~/endogamia-oficial config user.email "seu-email"

Se faltar Pillow, instale `python3-pil` pelo gerenciador de pacotes Linux. Nenhum destes passos envia o GEDCOM. Se o serviço não iniciar porque o portal está ausente ou inválido, revise a mensagem no terminal.

## Uso diário

1. Abra o Atlas Publicador e importe o GEDCOM mestre (não o catálogo público ou exemplo). O acervo deste endereço permanece no navegador local; uma importação inicial é necessária mesmo que já haja acervo na edição web.
2. Na ficha, **Editar** modifica os dados GEDCOM. O campo FamilySearch é opcional e deve conter somente um ID confirmado. O Atlas grava automaticamente um identificador permanente nos novos registros e preenche os faltantes quando você abre a Galeria, a biografia ou a publicação. IDs públicos antigos são preservados, mesmo quando um ID FamilySearch é posteriormente adicionado a uma pessoa com ID Atlas. Nunca altere manualmente o campo interno `_ATLASID`.
3. Clique no próprio retrato para **enquadrar a foto de perfil** ou enviar outra fotografia. Clique sobre o rosto, arraste o quadro, ajuste o zoom e confira a prévia circular. A imagem integral fica na galeria; apenas uma derivação quadrada de 512 × 512 é usada no perfil. Uma foto de grupo vinculada a várias pessoas pode ter um enquadramento independente para cada perfil. Na aba **Fotos** de cada pessoa, você pode ampliar imagens, adicionar outras fotografias, definir e enquadrar uma fotografia já publicada como foto de perfil ou vincular uma imagem da galeria geral. As fotos anteriores são preservadas; todas as publicadas aparecem no mesmo acervo geral, sem cópias desnecessárias. Use JPG, PNG ou WebP (até 10 MB, 30 megapixels); o servidor otimiza em WebP e remove EXIF. A galeria pública é exclusiva de falecidos elegíveis e é proibido divulgar pessoas protegidas nas imagens ou nas legendas. Para biografias, use **Biografia do portal**. Tudo permanece em rascunho até a confirmação.
4. **Publicar fotos / biografias**: por padrão, inclui somente os rascunhos selecionados (até 100 biografias e 20 fotos/vínculos por lote; os demais permanecem salvos). A árvore começa desmarcada. Marque-a apenas para atualizar deliberadamente a árvore. Revise a listagem, as fotos e os dados antes de confirmar a publicação. Na incorporação de GEDCOM, **Revisar e publicar árvore** continua exclusivo para a árvore.
5. Confirme a revisão de privacidade do conteúdo e, se a prévia indicar remoções da árvore pública, digite a quantidade de retiradas na prévia exclusiva da árvore. Alterações de seleção, rascunhos, revisão ou opção da árvore exigem nova prévia. Confirme somente quando estiver satisfeito. Depois do envio, a atualização do GitHub Pages pode demorar alguns minutos.

O GEDCOM mestre não fica no repositório público. O Atlas salva o acervo e mantém histórico local; use **Baixar GEDCOM mestre atualizado** no publicador depois de cadastrar pessoas ou atribuir IDs. O arquivo baixado segue o padrão `engodamia-barbalhense-AAAA-MM-DD_HH-mm-ss.ged` (horário de Brasília), tanto no Publicador quanto na exportação corrente do Atlas local. Backups históricos mantêm os próprios nomes. Passe a utilizar essa versão como mestre para não perder as identificações. Não reimporte uma versão anterior sem os IDs Atlas. Cada confirmação guarda também uma cópia privada do GEDCOM em `~/.local/share/atlas-publicador/privado/` (permissões restritas; jamais dentro do portal). Rascunhos ficam no navegador, vinculados ao acervo. Limpar os dados do navegador apaga rascunhos.

O serviço bloqueia atualizações da árvore que retirariam identidades ausentes do GEDCOM mestre. Corrija o mestre em vez de autorizar uma regressão. Retiradas de pessoas ainda identificadas, mas não elegíveis, exigem uma publicação exclusiva da árvore e confirmação específica; o catálogo não é substituído em lotes apenas editoriais. Rascunhos permanecem intactos. A prévia bloqueia identificadores duplicados, conflitantes ou inválidos e remoções que deixariam fotos/biografias publicadas órfãs. O serviço não descarta alterações Git existentes nem usa envio forçado. Se o commit foi criado e o envio falhou, use **Repetir envio** na mesma sessão ou **Administração → Recuperar envio** após reabrir o serviço. A v34 mantém um registro privado da árvore Git autorizada e do commit-pai em `~/.local/share/atlas-publicador/envios/`; não guarda o GEDCOM nesse registro. Nenhuma recuperação envia automaticamente. Se a cópia mudou, o commit não foi criado ou o remoto divergiu, será necessário revisar a cópia oficial sem descartar dados. A recuperação pelo painel preserva os rascunhos: retire apenas aqueles já publicados antes de gerar nova prévia (evite duplicar fotos). O piloto não resolve conflitos automaticamente.

Não faça upload de GEDCOM mestre ao GitHub, não exponha o serviço local na rede e só publique conteúdo com autorização. Este piloto não modifica o portal nem substitui o atualizador anterior até homologação.

## Compatibilidade com o portal atual

O Publicador v27 reconhece IDs permanentes pelo campo REFN do livro e por identificadores Atlas/FamilySearch já existentes (inclusive notas FamilySearch do mestre privado). Mantém o gerador de privacidade do portal; quando houver gerador SEO oficial, inclui os arquivos públicos gerados a partir do catálogo filtrado na prévia e no commit, sem ler o GEDCOM bruto para o SEO. Biografias e tarefas particulares da Central não são publicadas automaticamente.

## Administração rápida (Atlas local)

O objetivo é manter a edição tão simples quanto uma ficha genealógica familiar, sem operar o Git manualmente. O painel **Administrar site** aparece apenas quando o Publicador local autentica a sessão no endereço de loopback.

- **Corrigir pessoa:** busque nome, ano, local, ID GEDCOM ou ID FamilySearch. Confirme a pessoa pelos dados e parentes apresentados; edite nome, nascimento ou falecimento diretamente. Eventos compartilhados e locais documentais usam o editor completo, preservando suas fontes. A ficha completa e os vínculos permanecem acessíveis.
- **Adicionar família:** escolha cadastrar/vincular um familiar a uma pessoa existente ou importar um único GEDCOM complementar. O mestre é a revisão ativa, sem novo upload do oficial. O Nexo encontra correspondências por IDs FamilySearch explícitos e únicos. A prévia lista todas as correspondências e os novos registros; escolha a conexão e confirme a revisão. Não há união baseada somente em nomes. Datas completas de casamento em português e no formato GEDCOM são comparadas sem alterar a grafia dos documentos. Ramos sem vínculo ativo com a conexão, identidades ambíguas, novas múltiplas famílias de origem, fontes ambíguas e ciclos bloqueiam a incorporação rápida. O Nexo avançado segue disponível para decisões documentais complexas.
- **Publicar alterações:** abre o lote editorial, com a árvore desmarcada por padrão; use o botão **Publicar árvore** para uma atualização exclusiva da árvore. Confira as contagens, fichas novas/removidas e as diferenças dos dados públicos, inclusive datas e parentescos. Confirme explicitamente; o serviço existente faz o backup privado e envia somente os arquivos públicos autorizados. O botão original **Publicar site** mantém todas as opções editoriais.

Nenhum registro vivo ou sem evidência de óbito passa para o catálogo público. Pessoas protegidas continuam privadas. O modo rápido não representa uma confirmação documental de parentesco. Não substitui o Crivo nem a validação de documentos. A implantação local exige a cópia oficial do portal e autenticação Git configurada. Atualize pelo script **ATUALIZAR.sh** antes do primeiro uso.

### Testes do modo rápido

`node --test atlas-das-linhagens/tests/admin-model.test.cjs nexo-genealogico/tests/batch.test.js` verifica correspondências, barreiras de qualidade e datas de casamento. `python3 atlas-das-linhagens/publicador/test_admin.py` verifica a prévia pública e o acesso estrito aos arquivos de código compartilhados. O teste de interface em navegador usa exclusivamente o fixture fictício local: com o Publicador real fechado, abra `python3 atlas-das-linhagens/tests/admin-fixture.py` e execute `node atlas-das-linhagens/tests/admin-browser.cjs` (Playwright e Chromium instalados); nunca aponta para o portal de produção.

### Relatórios e PDFs privados

No Publicador local, abra o GEDCOM mestre e use **Administrar site → Relatórios e PDFs** ou **Relatórios / PDF** na ficha. Escolha álbum, ficha, ascendência, descendência ou revisão da pessoa. Defina as gerações e marque vivos/sem óbito somente para uma cópia privada autorizada. Registros com RESN continuam excluídos; filiações concorrentes, duvidosas e não recíprocas não são expandidas.

**Gerar PDF A4** prepara um documento nativo em retrato, com brasão do portal, cabeçalho, rodapé e numeração em todas as páginas. Na ascendência, os ancestrais ficam acima da pessoa de referência; na descendência, filhos e netos ficam abaixo. Cada caixa dos diagramas apresenta nascimento e óbito com datas completas (dia/mês/ano) e locais quando registrados; datas parciais, aproximadas e lacunas são preservadas, sem inventar informações. A mesma base e as mesmas opções geram o mesmo PDF pelo motor local, sem montagem manual. Famílias extensas são distribuídas em painéis sucessivos. Use **Visualizar PDF** ou **Baixar PDF**, sem diálogo de impressão. A opção de colaboração inclui duas páginas com campos de formulário PDF preenchíveis (AcroForm), também adequadas para imprimir e preencher à mão. O destinatário pode preencher no leitor de PDF, salvar uma cópia (de preferência o PDF inteiro) e devolver pelo mesmo canal; nenhuma resposta é enviada automaticamente, e toda correção deve ser conferida antes de editar o mestre. Envie documentos ou fotografias separadamente. O PDF usa referências locais R001 etc., não os IDs do GEDCOM.

A geração ocorre no navegador local, sem rede, sem alterar nem publicar o GEDCOM. Fontes incorporadas: subconjuntos renomeados EB Relatorio (Liberation, licença SIL OFL 1.1). Para caracteres fora de WinAnsi ou registros excepcionalmente extensos, o Atlas oferece uma prévia HTML em retrato para impressão alternativa; esta não inclui campos digitais nem garante a mesma paginação.

**Buscar conexão familiar** (no painel Administrar site): gera uma ficha A4 de três páginas, preenchível, sem precisar cadastrar o destinatário nem abrir o GEDCOM. O padrão é genérico: deixe o nome em branco para reutilizar o modelo Em busca das suas raízes; se desejar, informe um nome. Solicita os nomes dos pais e avós em uma árvore ascendente, datas e lugares, outros familiares, pistas e documentos. O destinatário devolve o PDF preenchido pelo mesmo canal. Nenhuma conexão é criada até conferência manual.

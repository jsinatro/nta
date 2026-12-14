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
3. Use **Biografia do portal** (carrega a biografia atual) ou **Galeria do portal** para salvar rascunhos locais. Na Galeria, escolha **Enviar nova fotografia** (JPG, PNG ou WebP) ou localize uma foto já publicada e clique em **Vincular a [pessoa]**. A imagem existente é reaproveitada, sem duplicação; a legenda e o crédito permanecem. A opção de foto de grupo altera a classificação para todos os vínculos. Novas fotos recebem otimização WebP e metadados EXIF não são publicados. A Galeria também pode ser aberta pelo menu principal; o vínculo é feito com a pessoa selecionada.
4. **Publicar site**: selecione os rascunhos que devem entrar no lote (até 100 biografias e 20 fotos/vínculos; os demais permanecem salvos). Selecione ou desmarque todos quando necessário. Marque a atualização da árvore se a pessoa ainda não está no portal (a Galeria indica essa situação), ou desmarque para publicar apenas fotos/vínculos/biografias; revise os rascunhos, gere a prévia e confira os totais e os conteúdos. Examine remoções, nomes e dados de terceiros antes de confirmar.
5. Confirme a revisão de privacidade do conteúdo e, se a prévia indicar remoções da árvore pública, confirme-as separadamente. Alterações de seleção, rascunhos, revisão ou opção da árvore exigem nova prévia. Confirme somente quando estiver satisfeito. Depois do envio, a atualização do GitHub Pages pode demorar alguns minutos.

O GEDCOM mestre não fica no repositório público. O Atlas salva o acervo e mantém histórico local; use **Baixar GEDCOM mestre atualizado** no publicador depois de cadastrar pessoas ou atribuir IDs. Passe a utilizar essa versão como mestre para não perder as identificações. Não reimporte uma versão anterior sem os IDs Atlas. Cada confirmação guarda também uma cópia privada do GEDCOM em `~/.local/share/atlas-publicador/privado/` (permissões restritas; jamais dentro do portal). Rascunhos ficam no navegador, vinculados ao acervo. Limpar os dados do navegador apaga rascunhos.

A prévia bloqueia identificadores duplicados, conflitantes ou inválidos e remoções que deixariam fotos/biografias publicadas órfãs. O serviço não descarta alterações Git existentes nem usa envio forçado. Se o commit foi criado e o envio falhou, use **Repetir envio** na mesma sessão ou **Administração → Recuperar envio** após reabrir o serviço. A v34 mantém um registro privado da árvore Git autorizada e do commit-pai em `~/.local/share/atlas-publicador/envios/`; não guarda o GEDCOM nesse registro. Nenhuma recuperação envia automaticamente. Se a cópia mudou, o commit não foi criado ou o remoto divergiu, será necessário revisar a cópia oficial sem descartar dados. A recuperação pelo painel preserva os rascunhos: retire apenas aqueles já publicados antes de gerar nova prévia (evite duplicar fotos). O piloto não resolve conflitos automaticamente.

Não faça upload de GEDCOM mestre ao GitHub, não exponha o serviço local na rede e só publique conteúdo com autorização. Este piloto não modifica o portal nem substitui o atualizador anterior até homologação.

## Compatibilidade com o portal atual

O Publicador v27 reconhece IDs permanentes pelo campo REFN do livro e por identificadores Atlas/FamilySearch já existentes (inclusive notas FamilySearch do mestre privado). Mantém o gerador de privacidade do portal; quando houver gerador SEO oficial, inclui os arquivos públicos gerados a partir do catálogo filtrado na prévia e no commit, sem ler o GEDCOM bruto para o SEO. Biografias e tarefas particulares da Central não são publicadas automaticamente.

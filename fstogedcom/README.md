# Obter GEDCOM — FStoGEDCOM (externo)

[Abrir guia](https://jsinatro.github.io/nta/fstogedcom/) · [GetMyAncestors original](https://github.com/Linekio/getmyancestors) · [PyPI 1.2.0](https://pypi.org/project/getmyancestors/1.2.0/)

O NTA não usa a API do FamilySearch. O FStoGEDCOM é externo e opcional. O assistente do NTA cria um ambiente virtual isolado, instala a versão indicada diretamente do PyPI após confirmação e abre a interface original, sem manipular credenciais. O ZIP contém somente o assistente e suas instruções; não inclui Python, o binário do programa externo nem suas dependências.

## Windows / Linux
Extraia `FStoGEDCOM_NTA_Assistente_1.0.zip`. Windows: dê dois cliques em `ABRIR_FSTOGEDCOM.cmd`; Linux: execute `bash ABRIR_FSTOGEDCOM.sh`. Requer Python 3.10+, Tkinter e venv (3.12 recomendado). Leia LEIA-ME.txt. Instalação e exportação externa necessitam de internet. Não há distribuição EXE assinada.

## Autenticação e limites
A revisão preliminar do código upstream (commit `3864e0de55f1d0946c36ac8b794effb10cf37f5b`) identificou autenticação própria, redirecionamento de terceiro, logs e opção de persistir senha no cache. O usuário não deve habilitar Save Password. O assistente usa pasta temporária nova por execução e remove-a no encerramento normal, mantendo os resultados na pasta escolhida pelo usuário. Interrupções podem deixar resíduos. O login real, conformidade da integração externa e execução Windows não foram homologados; a importação local do NTA não depende disso. O projeto não é certificado pelo NTA ou FamilySearch.

## Validação local
A página confere estrutura básica do arquivo, cabeçalho, trailer, registros, níveis, identificadores e referências selecionadas. É uma triagem, não certificação GEDCOM ou prova histórica. Não armazena ou envia o arquivo, usa CSP com connect-src 'none'. A importação ocorre manualmente no Linhara ou outro aplicativo.

## Créditos
GetMyAncestors/FStoGEDCOM: Giulio Genovese, Linekio e colaboradores. [GPL-3.0 ou posterior](https://github.com/Linekio/getmyancestors/blob/master/LICENSE). O código do aplicativo não é redistribuído neste ZIP. O guia, validador e assistente próprios do NTA estão sob MIT (LICENSE.assistente), sem alterar licenças de terceiros ou do restante do repositório.

## Testes
`node tests/fstogedcom.test.cjs` na raiz do repositório. Verificações GEDCOM fictícias, teste simulado do subprocesso e isolamento de cache, sintaxe Bash e integridade ZIP concluídos. Login real e instalação nativa Windows pendentes.

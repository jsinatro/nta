# Constelação Genealógica — edição consultório v6

Mesa de representação espacial independente e mapa documental GEDCOM. [Abrir aplicativo](https://jsinatro.github.io/nta/constelacao-genealogica/?v=6).

## Mesa do constelador

- Duplo clique (ou duplo toque) no campo vazio abre inserção posicionada. Enter cria o representante. A barra Inserir abre o mesmo formulário no centro.
- Selecione e arraste o token ou sua alça de rotação. Q/E ou Shift+setas giram 5°; botões −45°/+45° giram por incremento. Setas movem, +/− redimensiona, Delete/Backspace remove. Roda do mouse amplia o campo. Ctrl+Z e Ctrl+Y (ou Ctrl+Shift+Z) desfazem/refazem ações; dentro dos campos de texto, os atalhos nativos do editor permanecem ativos.
- Direção do olhar, estado simbólico deitado e três tipos de ligação. O óbito documental importado é distinto do estado simbólico deitado.
- Modo cliente: campo em tela cheia com toolbar de inserção, histórico, etapa e saída; formulários e anotações não aparecem.
- Até 50 etapas com miniaturas e restauração reversível via histórico. Exportação SVG somente visual; JSON v2 contém a sessão completa e aceita arquivos v1 (ligações antigas ficam sem classificação).
- Recuperação local de emergência por alterações/gestos; o banner oferece restauração ou descarte explícito. Nova mesa elimina a recuperação da sessão anterior após confirmação. Alterações de outra aba suspendem a gravação automática nesta aba.

## Mapa GEDCOM

- Abra um arquivo local e explore o recorte familiar (até 120 pessoas). O botão **Enviar para a Mesa do Constelador** copia nome, sexo registrado, identificador e indicação de óbito; não modifica nem transfere o GEDCOM inteiro.
- Destaques opcionais no recorte visível: mesmo prenome em gerações diferentes (normalização de acentos; gerações relativas ao centro), óbito com idade abaixo do limite selecionado (18, 30 ou 40 anos; padrão 30), incluindo intervalos conservadores com ano ou mês/ano ou pessoa falecida sem filhos registrados, coincidência de dia/mês em nascimentos e/ou óbitos de pessoas distintas. Datas aproximadas ou de outros calendários não entram nos cálculos; coincidências exigem datas completas. Pessoas adicionadas fora do recorte não entram nas comparações cruzadas. A ausência de filhos no arquivo não prova ausência de descendência.
- A ficha lista os motivos e ocorrências documentais. Essas coincidências não constituem diagnóstico, evidência de trauma, destino ou causalidade psicológica.

## Privacidade

Nada da mesa, das notas ou do GEDCOM é enviado para servidores. A cópia automática fica em localStorage, **sem criptografia própria**. Use um dispositivo privado, de preferência códigos em vez de identificadores reais, exporte o JSON se necessário e encerre iniciando uma mesa limpa. O SVG e o JSON podem conter dados pessoais. Não são backups criptografados. O mapa mantém o GEDCOM original somente para leitura; arranjos são exportados separadamente. O projeto é independente e não integra os quatro aplicativos NTA.

## Arquivos e testes

`session-model.js`: validação, geometria, migração JSON e histórico. `facilitador.js`: mesa, captura e recuperação. `model.js` e `app.js`: GEDCOM somente leitura, padrões documentais e mapa. `facilitador.css`: workspace e modo cliente. Execute `node tests/session.test.cjs` e `node tests/patterns.test.cjs`.

# Nexo — Consolidador genealógico de GEDCOM

**0.1 · primeira versão funcional, em homologação.** O Nexo expande uma árvore mestre com um novo arquivo GEDCOM. Não é um serviço de armazenamento nem uma concatenação de arquivos. Nenhuma identidade é fundida por pontuação automaticamente.

## Operação

1. Importe o mestre e o complementar; examine contagens e versão.
2. Busque o ancestral nos dois arquivos (nome, ID local ou FamilySearch), leia as evidências e autorize sua identidade com justificativa. Selecione o recorte: arquivo completo, ascendência, descendência ou vizinhança familiar com limite de profundidade.
3. Revise sugestões de identidade em blocos (7 por padrão). Candidatos sem decisão impedem o avanço. Sem candidatos, um indivíduo é inicialmente proposto como novo. É possível conferir a ficha inteira e indicar manualmente um ID mestre.
4. Confirme que famílias sugeridas representam a mesma relação, não apenas o mesmo casal. Mantenha uniões sucessivas separadas.
5. Examine divergências. A alternativa documental não apaga o registro prioritário.
6. Simule a expansão. As prévias identificam pessoas existentes, novas e hipóteses; mostram até três gerações.
7. Valide a estrutura e confirme a nova cópia. Erros de IDs, referências, reciprocidade ou ciclos bloqueiam a exportação.
8. Exporte GEDCOM, CSV, relatório, divergências e sessão JSON. Abra o GEDCOM diretamente no Atlas ou Crivo.
9. Para incorporar outro ramo, use o resultado como mestre da próxima rodada. Salve as sessões/relatórios; os originais e relatórios anteriores permanecem na sessão acumulada.

Use **Salvar sessão JSON** antes de fechar a página; **Retomar sessão JSON** carrega arquivos e decisões; **Desfazer/Refazer** trabalha sobre decisões e recorte da rodada ativa. Os arquivos de origem são mantidos em memória, com os bytes originais para backup, e nunca são sobrescritos. Não há gravação automática de dados genealógicos no navegador. A confirmação precisa ser refeita após retomar uma sessão.

## Arquitetura

| Módulo | Responsabilidade |
|---|---|
| `../crivo-genealogico/engine.js` | Parser hierárquico GEDCOM, renderização, índices, modelo de relações, datas, validação, regras conservadoras de origem biológica. Reutilização direta, sem alterar o Crivo. |
| `engine.js` | Perfil local, índices por nomes e FS, comparação contextual, recorte em grafo, revisão familiar, alocação global e redirecionamento de IDs, transação simulada e relatórios. |
| `app.js` | Assistente de nove etapas, decisões justificadas, visualização, histórico reversível e exportação. |
| `index.html`, `style.css`, `nexo-logo.svg` | Interface NTA autônoma, responsiva, dois temas e logo próprio. |
| `../nta-theme.js` | Preferência de tema compartilhada com o catálogo. |
| `tests/` | Casos sintéticos, testes do motor, contrato de interface e roteiro para navegador real. |

A simulação sempre reconstrói o resultado a partir dos dois originais e das decisões; a posição do HEAD e TRLR fica sob controle do mestre. Todos os novos identificadores são alocados antes de reescrever referências. Registros documentais só são deduplicados quando o conteúdo integral coincide (exceto mídias com caminhos potencialmente relativos). A mesma URL não basta. Citações, páginas, transcrições e registros personalizados permanecem associados às suas estruturas.

### Identidade e endogamia

- IDs externos, variantes, datas, localidades, nomes de parentes, relações confirmadas e localizadores com transcrição são evidências para ordenar sugestões, não probabilidades de identidade.
- Identidades conflitantes, datas disjuntas, homônimos, irmãos de mesmo nome, possíveis gêmeos e reutilização de nomes exigem atenção.
- Uma aprovação explícita alimenta a busca dos vizinhos do grafo. Ancestrais compartilhados não são copiados em cada caminho e um mesmo ID mestre não pode receber duas pessoas complementares na mesma rodada.
- Novas filiações alternativas ou que partem de agrupamento artificial recebem uma marca de pesquisa, sem serem computadas como origem biológica pelo modelo compartilhado do Crivo. A validação de ciclos considera todos os vínculos, inclusive hipóteses.
- O Nexo não prova biologicamente a filiação nem calcula coeficientes de endogamia. O Crivo é responsável por auditoria e cálculo.

### Extensões de preservação

- `_NEXO_ALT` (alternativa): conserva o tag e valor original no payload e a subestrutura inteira nos descendentes, incluindo fontes remapeadas. Uma nota indica a divergência no registro, quando possível.
- `_NEXO_PESQUISA` (agrupamento): sinalização por heurística de nome coletivo; requer confirmação humana.
- `_NEXO_STATUS` (status) e `_CRIVO_PEDI`: sinalizam filiação nova não comprovada ou pesquisa, impedindo o tratamento biológico no modelo do Crivo.

GEDCOM 7: os mapeamentos `HEAD.SCHMA.TAG` são reunidos quando compatíveis; colisões semânticas de esquema bloqueiam a operação. O Nexo documenta suas extensões novas no esquema. Referência: [especificação oficial GEDCOM 7](https://gedcom.io/specifications/FamilySearchGEDCOMv7.html). Os arquivos devem ter a **mesma versão** (5.5.1 ou 7.0); não se faz migração automática de formatos. A saída é UTF-8. A versão 0.1 tem validação estrutural, não validação exaustiva de todos os requisitos de conformidade GEDCOM.

## Privacidade

A aplicação funciona no navegador, com CSP bloqueando conexões de rede. Não usa FamilySearch API, CDN, IA, telemetria ou servidor de processamento. Sessões, backups e relatórios têm conteúdo pessoal; mantenha-os privados. A demonstração é inteiramente inventada. Nunca publique GEDCOMs privados, nomes reais de testes, logs diagnósticos privados ou sessões neste repositório.

## Testes

Na raiz do NTA:
```bash
node --test nexo-genealogico/tests/engine.test.js nexo-genealogico/tests/interface-state.js
node --test crivo-genealogico/tests/*.js
python3 -m http.server 8765 --bind 127.0.0.1
```

Roteiro de navegador real (Playwright e Chromium instalados separadamente):
```bash
NEXO_URL=http://127.0.0.1:8765/nexo-genealogico/ node nexo-genealogico/tests/browser.test.js
```

O teste do contrato DOM não equivale à homologação visual. A demonstração pública foi percorrida em navegador real até a etapa de exportação, com validação estrutural aprovada. A homologação ampla de arquivos reais na interface continua em andamento. Os arquivos reais de referência foram utilizados somente em simulações privadas, não como dados de demonstração, nem como evidência de que correspondências históricas foram aprovadas por um genealogista.

## Desenvolvimento incremental

| Fase | Entrega |
|---|---|
| 1 — Fundação | Parser compartilhado, estatísticas, decisão explícita, IDs, preservação documental e validação. **Implementada**. |
| 2 — Fluxo completo | Nove etapas, recortes, visualização de prévia, sessão, histórico, relatórios e catálogo. **Implementação inicial funcional**. |
| 3 — Homologação | Testes com árvores grandes, navegador real, auditoria do GEDCOM exportado no Atlas e Crivo, refinamento de identidade/endogamia e famílias complexas. **Em andamento**. |
| 4 — Recursos avançados | Revisão em lote explicitamente selecionada, duplicatas internas do mestre (delegadas ao Crivo na 0.1), pesquisa manual avançada, comparação visual expandida, checkpoint local opcional, importação de GEDZIP e mídias binárias, melhor tratamento de versões distintas e conformidade integral. **Planejados**. |

A v0.1 não substitui a verificação documental humana. O Nexo conserva referências de mídia, não copia arquivos de imagem externos. Identidades e fatos que exigem revisão permanecem sinalizados.


### Integração local com Atlas v37 (Nexo 0.2)

O Atlas pode preparar uma cópia do mestre para o Nexo, sem exportação e reimportação manual desse arquivo. Abra o Nexo no mesmo navegador/origem, clique em **Usar árvore enviada pelo Atlas**, e importe o ramo complementar normalmente. Após a validação, use **Entregar resultado ao Atlas**. O Atlas confere a revisão, a identidade da coleção e o hash da cópia recebida antes da autorização final. Nenhuma árvore é gravada pelo Nexo diretamente; o Atlas guarda sua versão anterior e anexos. Se a árvore mudou, reinicie a mesclagem a partir da revisão atual. O resultado também pode ser exportado em GEDCOM como antes.

A troca usa uma caixa local temporária (24 horas de validade; remoção quando encerrada ou consultada após expirar). Não há envio de dados por rede. Arquivos de sessão e relatórios são privados. A integração não requer credenciais, nem altera o mecanismo de mesclagem ou os relatórios existentes.


## Modo simples (0.3) — conexão em lote

Abra `simples.html` pelo botão **Modo simples**. Selecione um mestre
e vários complementos. Os arquivos permanecem locais; o processamento usa
um Web Worker e a exportação é uma nova cópia.

- Fusão de pessoas por um identificador FamilySearch explícito e único
  em cada origem (`_FSFTID`, `_FSID`, REFN tipado ou nota integral
  `FamilySearch ID: ...`, inclusive nota compartilhada do Gramps).
- Indivíduos com IDs distintos, múltiplos IDs ou sexo incompatível não
  são fundidos automaticamente. Homônimos continuam separados.
- Famílias: ID familiar coincidente, com papéis compatíveis; na ausência
  de um ID, casal já identificado e filho ou data de união coincidente,
  sem candidatos concorrentes.
- Identificadores do mestre são mantidos; novos XREFs são gerados sem
  colisão. Eventos divergentes são registrados como alternativas.
- Fontes com XREF reutilizado ficam preservadas como candidatos, sem
  atribuir o documento errado às citações. O relatório permite revisão.
- Vínculos complementares que participam de um ciclo são suspensos,
  com as referências originais mantidas em extensões documentais.
  Ciclo remanescente no mestre ou erro estrutural bloqueia exportação.
- O relatório JSON privado guarda o mapa de IDs, decisões e pendências.
  Nenhum GEDCOM real integra os testes públicos.

O modo avançado continua disponível para fusões manuais, recortes e
integração Atlas. O modo simples aceita GEDCOM 5.5 ou 5.5.1 UTF-8
da mesma versão; não publica dados nem substitui o mestre automaticamente.

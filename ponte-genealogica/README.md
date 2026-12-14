# Projeto arquivado

O Ponte foi descontinuado. O NTA indica o [guia FStoGEDCOM](../fstogedcom/) como opção de obtenção de GEDCOM externa, sem API própria. A página original e sua documentação estão preservadas no [histórico anterior à migração](https://github.com/jsinatro/nta/tree/edc50612744a48924d5eb2f4386d3bc4fff65373/ponte-genealogica). O texto abaixo é histórico; não representa uma integração em produção.

# <img src="ponte-logo.svg" width="40" alt=""> Ponte Genealógica

Conversor independente de ascendência FamilySearch em GEDCOM 5.5.1, sem servidor próprio. A demonstração usa exclusivamente dados fictícios, inclusive IDs fictícios. Não é uma ferramenta oficial do FamilySearch.

## Método assistido (disponível sem App Key)

A página principal permite preparar/copiar o ID pessoal, abrir a ficha oficial do FamilySearch, acessar o [RootsMagic Essentials gratuito](https://www.rootsmagic.com/rootsmagic/essentials) (Windows/macOS), e seguir o [tutorial oficial de exportação](https://www.rootsmagic.com/familysearch/download-tree). O usuário entra em sua conta exclusivamente pelo login oficial aberto pelo aplicativo compatível. Depois baixa um GEDCOM pelo RootsMagic, seleciona a cópia local no Ponte para conferência estrutural e abre o Linhara. O Ponte não invoca, controla ou automatiza o RootsMagic, não compartilha credenciais com ele e não transforma o GEDCOM recebido. A conferência identifica HEAD/TRLR, INDI/FAM, versão, charset declarado e IDs duplicados; não constitui auditoria genealógica nem garante a origem. O arquivo permanece intacto; os dados não saem do navegador.

O FamilySearch confirma que a [exportação direta foi descontinuada](https://www.familysearch.org/innovate/export). A integração própria precisa de aprovação, inclusive conforme a [política de aprovação](https://developers.familysearch.org/main/docs/app-approval-considerations). O código existente está mantido para autenticação futura. Não utilizar APIs privadas, credenciais de outros aplicativos ou mecanismos de extração não autorizados.

## Ativação oficial

1. Solicite uma chave de aplicativo em https://developers.familysearch.org/ (Get Started). A liberação em produção depende do programa de compatibilidade e avaliação da FamilySearch. Verifique os critérios antes de solicitar; a aprovação não é garantida.
2. Cadastre a URI de retorno exata: **https://jsinatro.github.io/nta/ponte-genealogica/**, sem parâmetros, no ambiente desejado (Beta ou Production).
3. Cadastre o Client ID público no arquivo `config.js` e selecione o ambiente. Não insira senha, token ou client secret. Para testes, use a configuração de desenvolvedor da página com uma chave própria previamente autorizada.
4. Valide o fluxo OAuth 2 Authorization Code + PKCE (S256), concessão de acesso, CORS da API e do endpoint de token, consulta de ID e ascendência no Beta, depois em produção quando autorizado.

Links: [Getting Started](https://developers.familysearch.org/main/docs/getting-started), [OAuth](https://developers.familysearch.org/main/docs/authorization-code-flow), [Read Ancestry](https://developers.familysearch.org/main/reference/readancestry), [App Approval](https://developers.familysearch.org/main/docs/app-approval-considerations).

## Funcionamento

A consulta é de leitura e limitada a 1–8 gerações de ascendentes. A API usa a numeração Ahnentafel/Sosa para representar a ascendência. A exportação deduplica IDs, preserva lacunas, cria referências FAMC/FAMS e FAM coerentes, preserva nomes alternativos e fatos disponíveis (nascimento, óbito, batismo, sepultamento, residência e outros fatos mapeados). Não pressupõe casamento nem inventa parentes. A saída pode ser importada no Atlas ou no Prisma.

Pessoas vivas ou sem óbito confirmado são anonimizadas por padrão; com opção explícita, os dados que a conta está autorizada a consultar podem ser incluídos. Nenhum token ou GEDCOM é mantido em armazenamento permanente; apenas o verificador OAuth e o estado ficam temporariamente na sessão para validar o retorno. A saída não inclui imagens, ordenanças, todas as fontes, descendentes ou todas as famílias alternativas.

**Estado:** conversor e demonstração disponíveis. A exportação assistida e demonstração estão disponíveis; o login direto permanece desativado para o público. O ID e opções de gerações escolhidos antes do login são preservados temporariamente na sessão OAuth. O login real não foi validado, pois ainda não há App Key autorizada. A compatibilidade do token/CORS e da operação contra a API real precisa ser verificada antes de divulgar o login como ativo.

## Estrutura

- `index.html` e `style.css`: interface.
- `assistido.js`: guia, cópia do ID e verificação local do GEDCOM.
- `assistido.test.cjs` e `oauth.test.cjs`: 18 testes de inspeção e OAuth simulado; não são teste de API real.
- `app.js`: sessão, OAuth, consulta e exportação.
- `gedcom.js`: conversão de ascendência.
- `config.js`: configuração pública; nunca inserir segredos.
- `ponte-logo.svg`: marca exclusiva.

[Abrir Ponte](https://jsinatro.github.io/nta/ponte-genealogica/) · [Catálogo NTA](https://jsinatro.github.io/nta/)

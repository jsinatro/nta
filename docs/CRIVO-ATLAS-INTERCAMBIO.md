# Intercâmbio privado Crivo → Atlas (v1)

O Atlas v36 e o Crivo v0.6 usam este contrato para transferir pendências, não correções. O Crivo exporta casos ainda abertos ou adiados em lotes de até 500; casos informativos são opcionais. O relatório integral e o GEDCOM corrigido continuam separados. O Atlas também lê o formato de sessão existente do Prisma (`NTA-REVIEW-2`), usando somente `working` para identificar pessoas e `decisions` para recuperar decisões e justificativas. Nunca importa `history`, `redo` ou a árvore revisada como substituta.

## Formato JSON

```json
{
  "format": "NTA-CRIVO-PENDENCIAS",
  "version": 1,
  "findings": [
    {
      "id": "audit-uuid-pendente-1",
      "person": {
        "id": "I1",
        "name": "Pessoa Fictícia",
        "atlas": "",
        "fs": "",
        "book": ""
      },
      "title": "Nascimento a confirmar",
      "type": "Contradição",
      "status": "deferred",
      "description": "Duas datas diferentes foram registradas.",
      "reason": "Aguardar consulta ao livro de batismos.",
      "where": "Arquivo paroquial",
      "link": "",
      "priority": "Atenção"
    }
  ]
}
```

- IDs de pendência são únicos, estáveis e não devem ser reutilizados para outra investigação. O exportador atual usa um ID por caso, derivado de SHA-256 da chave do caso. Casos com uma pessoa diretamente envolvida atribuem `person`; quando há várias ou nenhuma, deixam o destino em aberto. `related` (até 20 referências pessoais) lista candidatos/contexto, nunca vínculos automáticos.
- `format`, `version`, `findings` e, em cada item, `id`, `title` e `status` são obrigatórios. `person` pode ser omitido para atribuição humana; campos textuais opcionais são strings. `when` é a data da decisão (até 100 caracteres); `person.ambiguous` e `related[].ambiguous` são indicadores booleanos opcionais de conflito interno. Usar `pending`, `deferred` ou `investigated`. Investigada não significa resolvida.
- Limites: 80 MB por arquivo local, até 2.000 itens. ID 200 caracteres, título 180, tipo 100, descrição 3.400, justificativa 1.800, lugar de pesquisa 2.000, link 1.500, prioridade 100. Identificadores pessoais até 160, nome 300, FamilySearch 40.
- O Atlas sugere uma pessoa por identificadores permanentes informados e concordantes (Atlas, FamilySearch, livro), ou ID GEDCOM e nome correspondentes; a escolha final sempre exige confirmação humana. Referências ambíguas ou de família exigem escolha manual de indivíduo. Seleção em lote exige ID Atlas/FamilySearch único e nome coincidente; ID GEDCOM e nome ou REFN isolado apenas sugerem, não selecionam automaticamente.
- Importação em uma única revisão local, com chave SHA-256 privada `_AIMPORT` em cada tarefa `_ATASK`. Reimportar o mesmo item na mesma pessoa não duplica nem sobrescreve uma tarefa já editada. O usuário pode editar status, justificativa e local de pesquisa após a importação.
- Não há API externa, publicação, compartilhamento automático nem envio de dados. O arquivo de intercâmbio contém informações privadas, assim como o GEDCOM mestre.

## Uso no Atlas

No Crivo: Enviar pendências ao Atlas → escolher escopo e lote → Baixar pendências (.json). No Atlas: Central → Pesquisas pendentes → Importar pendências Crivo / Prisma → selecionar relatório → Gerar prévia → confirmar destino e selecionar itens → Confirmar importação das selecionadas.

Para sessões Prisma, além dos identificadores, o Atlas compara o registro individual completo (desconsiderando tarefas importadas). Divergências exigem seleção manual; é possível baixar as pendências sem destino identificado. Importações feitas pelo importador intermediário anterior também são reconhecidas quando título e justificativa originais ainda coincidem.

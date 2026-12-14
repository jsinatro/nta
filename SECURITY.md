# Segurança e privacidade

## Reportar vulnerabilidade

Utilize o canal privado do mantenedor ou a área Security / Report a vulnerability do GitHub, caso esteja habilitada. Se não houver canal privado disponível, abra uma issue solicitando contato, sem publicar detalhes exploráveis ou dados pessoais. Não envie GEDCOMs, tokens, senhas ou dados de clientes.

## Limites de segurança

- Demonstrações públicas: somente dados fictícios ou exemplos históricos autorizados.
- Atlas local: IndexedDB e backups não são criptografia de ponta a ponta. Não utilize um perfil de navegador compartilhado para dados particulares.
- Edição comercial: código piloto com autenticação, autorização e R2 privado; a operação real, exclusão remota, recuperação de conta e auditoria independente precisam ser homologadas antes da venda.
- Ponte: descontinuado. FStoGEDCOM é externo; o NTA não recebe credenciais nem usa chave FamilySearch. A revisão upstream identificou cache opcional de senha e redirecionamento externo; não habilite o salvamento de senha. Login real e autorização externa ainda não verificados. Não compartilhe logs.
- Constelação: arquivos de sessão exportados podem conter dados pessoais; trate-os com confidencialidade.

A edição de visitante de qualquer portal precisa filtrar o catálogo antes da publicação. O GEDCOM mestre e os dados protegidos não devem estar em GitHub Pages, mesmo ocultos visualmente. Se dados sensíveis forem publicados acidentalmente, trate como incidente; remover apenas o arquivo da versão atual não elimina o histórico nem caches.

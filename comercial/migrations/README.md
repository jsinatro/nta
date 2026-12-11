# Migrações D1

`0001_init.sql` define contas, licenças, sessões, limites, auditoria e metadados de backups. Os objetos genealógicos ficam no R2 privado. Aplique migrações sequencialmente conforme `../README.md`, testando em ambiente separado antes da produção. Não edite retroativamente uma migração aplicada; crie uma nova. Não adicione credenciais nem bancos exportados.

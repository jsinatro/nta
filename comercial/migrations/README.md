# Migrações D1

`0001_init.sql` define contas, licenças, sessões, limites, auditoria e metadados de backups. Os objetos genealógicos ficam no R2 privado. Aplique migrações sequencialmente conforme `../README.md`, testando em ambiente separado antes da produção. Não edite retroativamente uma migração aplicada; crie uma nova. Não adicione credenciais nem bancos exportados.


`0002_catalogo_quatro.sql` amplia o esquema para Crivo e Nexo e copia integralmente os registros de licença anteriores. Prisma e Constelação são chaves históricas, não produtos comercializados pelo catálogo atual. Nenhuma licença é concedida ou convertida automaticamente. A interface gerencia apenas Atlas, Crivo, Nexo e Ponte; mantenha o histórico para eventual conciliação. A migração deve ser testada em cópia antes da implantação — não foi aplicada a banco remoto.

# NTA — edição comercial (piloto)
Código público; implantação comercial independente. Nenhum dado real, senha, ID de produção ou token no GitHub.

## Implantação
Em uma máquina com Node.js 22+, clone o repositório, entre em comercial e execute:
```sh
npx wrangler login
npx wrangler d1 create nta-comercial
npx wrangler r2 bucket create nta-acervos-privados
cp wrangler.toml.example wrangler.toml
```
Substitua o ID fictício pelo database_id retornado. Não habilite acesso público ao bucket R2.
```sh
node build.mjs
npx wrangler d1 migrations apply nta-comercial --remote
node bootstrap-admin.mjs seu-email@example.com > admin.sql
npx wrangler d1 execute nta-comercial --remote --file admin.sql
npx wrangler deploy
```
A senha temporária é exibida no terminal. Guarde-a com segurança, troque-a no primeiro acesso e remova admin.sql após a execução. Use um domínio exclusivo da edição comercial, separado do GitHub Pages. Avalie CPU e custos (PBKDF2 pode exigir Workers Paid), configure proteção de tráfego, backups operacionais e testes com duas contas.

## Modelo
- Pagamento único registrado manualmente; licenças por ferramenta ou todas as quatro (Atlas, Crivo, Nexo e Ponte), sem expiração.
- Sessões de sete dias com cookie HttpOnly, Secure, SameSite=Lax; token aleatório armazenado como hash. Senhas PBKDF2 SHA-256, 600 mil iterações, sal aleatório; troca obrigatória de senha temporária.
- Autorização no Worker antes de servir ferramentas; cache offline comercial desativado. O código permanece público no GitHub, portanto a licença controla a hospedagem e serviços, não as cópias independentes.
- Cofre R2: cinco arquivos de até 20 MB por conta Atlas. Upload manual e download; não é sincronização automática.
- Atlas, checkpoints, Crivo e transferência Atlas–Nexo usam IndexedDB separado por ID de conta, mas sem criptografia local. Não use perfis de navegador compartilhados para dados pessoais; logout não apaga o armazenamento local.
- O backup na nuvem não tem criptografia ponta a ponta; o operador da plataforma tem capacidade técnica de acesso. Necessários termos, política de privacidade, gestão de consentimento/base legal e mecanismos de exclusão e exportação.
- Ponte depende de App Key oficial do FamilySearch. Custos operacionais e continuidade da hospedagem devem ser informados ao cliente.

## Antes de cobrar
Teste login, troca de senha, acesso direto a ferramenta, revogação, acesso cruzado entre usuários, upload/download e concorrência. Revise segurança, recuperação de conta, proteção de dados, orçamento e procedimento de incidentes. Este é um piloto, não produção homologada.

## Atlas — sincronização opcional (v19)
- Somente a edição comercial autenticada exibe Nuvem. GitHub Pages não envia acervos.
- Cinco posições fixas por conta, separadas do cofre manual; pacote máximo de 20 MiB incluindo base64 do GEDCOM atual, original e anexos. O tamanho real útil é menor. O histórico de 15 revisões continua apenas no dispositivo.
- Opt-in explícito: enviar uma árvore local a uma posição vazia ou abrir uma árvore da nuvem. A árvore aberta e vinculada sincroniza após gravação local, ao retornar à aba/conexão e a cada minuto enquanto visível. Navegador fechado não sincroniza.
- Escritas R2 condicionais (If-Match / If-None-Match) impedem substituição concorrente. Conflito interrompe o envio; abrir a versão remota como nova cópia preserva a anterior localmente. Não há fusão automática. Desvincular não exclui dados remotos. Exclusão remota e gestão de retenção ainda precisam de implementação antes de produção.
- O Worker verifica licença, sessão e identidade da conta em todas as requisições de sincronização; limite de 120 tentativas de escrita em 15 minutos. Navegadores devem oferecer Web Locks. Estado de vínculo local não é criptografado; mantenha backups independentes. Teste concorrência real e falha de rede antes de habilitar para clientes.

## Organização dos arquivos

- `portal.html`, `portal.js`, `portal.css`: área do cliente e painel administrativo.
- `worker.mjs`: roteamento autenticado, licenças, sessões, backups e sincronização.
- `worker.test.mjs`: testes simulados do controle de acesso.
- `build.mjs`: preparação dos ativos dos quatro aplicativos (exclui Constelação e Prisma legado); o botão NTA retorna ao portal autenticado.
- `bootstrap-admin.mjs`: geração local da conta inicial.
- `wrangler.toml.example`: configuração sem identificadores reais.
- `migrations/`: migrações D1.

Não confunda o piloto com um ambiente homologado. O catálogo público permanece independente. A licença jurídica do código, a política de privacidade, o direito de exclusão e a revisão de segurança precisam ser definidos antes da comercialização.

O catálogo e o build comerciais foram alinhados aos quatro aplicativos. As licenças históricas permanecem registradas pela migração 0002, sem conversão ou concessão automática. A Constelação é independente; não é servida neste piloto. Nenhuma implantação ou migração remota foi realizada.

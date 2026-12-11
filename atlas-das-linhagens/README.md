# Atlas das Linhagens

Ferramenta genealógica independente dentro do NTA. Exploração de fichas, árvores de ascendência e descendência, leque Sosa de até oito gerações, zoom, pan e tela cheia.

## Coleções

- A base inicial é `data/exemplo.ged`, com 63 personagens inteiramente fictícios e 31 famílias.
- **Importar arquivo GEDCOM** abre um arquivo do computador, sem enviá-lo a um servidor.
- **Importar link** aceita URLs HTTP/HTTPS diretas para GEDCOMs disponíveis ao navegador (CORS). Links de arquivos GitHub públicos são convertidos para URLs raw quando possível.
- **Exportar GEDCOM** baixa os bytes originais da coleção ativa, preservando inclusive campos, notas e fontes não utilizados na visualização.
- **Voltar à demonstração** restaura a coleção fictícia.

Arquivos UTF-8 e UTF-16 são aceitos. A coleção carregada permanece na memória da sessão; não é armazenada no servidor, nem publicada no NTA. A ferramenta independente permite visualizar inclusive pessoas vivas do GEDCOM importado. O portal Endogamia possui política pública distinta.

A interface e a demonstração podem funcionar offline após a primeira visita. Não envie GEDCOMs privados ao GitHub público.

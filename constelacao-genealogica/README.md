# <img src="constelacao-logo.svg" width="40" alt=""> Constelação Genealógica

Mesa de representação espacial independente, destinada a facilitadores, com um mapa documental GEDCOM separado. [Abrir aplicativo](https://jsinatro.github.io/nta/constelacao-genealogica/).

## Uso

- **Mesa do constelador:** crie representantes, ajuste posições, tamanho, cor e orientação, desenhe vínculos simbólicos, faça notas e registre etapas. Importe nomes de um GEDCOM apenas se necessário.
- **Mapa GEDCOM:** explore relações registradas em uma coleção, com layouts e controles de profundidade, zoom e arraste.
- Exporte a mesa em JSON para retomar a sessão ou SVG para obter uma imagem vetorial.

## Arquivos

| Arquivo | Função |
|---|---|
| `index.html`, `style.css` | Interface e mapa |
| `model.js` | Modelo genealógico |
| `app.js` | Navegação e visualização GEDCOM |
| `facilitador.js`, `facilitador.css` | Mesa de representação e exportação |
| `constelacao-logo.svg` | Marca exclusiva |

Projeto autônomo, fora dos quatro aplicativos NTA. A demonstração fictícia, tema e cabeçalho são próprios e locais à pasta. O endereço histórico foi preservado; os formatos antigos de sessão e mapa continuam aceitos.

## Privacidade e limites

Processamento local, sem autosalvamento ou envio automático. Salve as sessões antes de fechar a página. JSON e SVG podem conter informações particulares e não são criptografados. Obtenha consentimento e mantenha-os protegidos. Símbolos, posições e interpretações não estabelecem fatos genealógicos, diagnósticos nem causas psicológicas.

Para desenvolvimento, sirva esta pasta por HTTP local; teste ambas as abas, exportação/importação e temas.

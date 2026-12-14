#!/usr/bin/env bash
set -euo pipefail
umask 077
here="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
printf '%s\n' 'FStoGEDCOM / GetMyAncestors - projeto externo, GPL-3.0 ou posterior.' 'O assistente instala o pacote do PyPI em ambiente isolado.' 'Nao informe sua senha ao NTA. Nao marque Save Password no aplicativo.' 'Login real e autorizacao do aplicativo externo ainda nao verificados.'
read -rp 'Deseja instalar ou abrir o programa externo? [s/N] ' answer
[[ "$answer" =~ ^[sS]$ ]] || exit 0
if ! command -v python3 >/dev/null || ! python3 -c 'import sys, tkinter, venv; assert sys.version_info >= (3,10)' ; then
  printf '%s\n' 'Python 3.10+, Tkinter e venv sao necessarios. No Mint/Debian/Ubuntu: sudo apt install python3 python3-venv python3-tk' 'Depois execute novamente este arquivo.'
  exit 1
fi
base="${XDG_DATA_HOME:-$HOME/.local/share}/nta/fstogedcom"
venv="$base/venv-1.2.0"
mkdir -p -- "$base"
if [[ ! -x "$venv/bin/python" ]]; then python3 -m venv "$venv"; fi
py="$venv/bin/python"
if ! "$py" -c "from importlib.metadata import version; assert version('getmyancestors') == '1.2.0'" >/dev/null 2>&1; then
  "$py" -m pip --isolated install --index-url https://pypi.org/simple "getmyancestors==1.2.0"
fi
"$py" -m pip check
"$py" "$here/abrir_fstogedcom.py"

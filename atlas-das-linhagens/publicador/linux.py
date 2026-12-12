#!/usr/bin/env python3
"""Instala atalhos locais e atualiza apenas a cópia NTA, nunca o portal."""
import argparse
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
NTA = HERE.parent.parent
MARKER = 'X-NTA-Atlas-Managed=true'
REMOTE = re.compile(r'(?:https://github\.com/|git@github\.com:|ssh://git@github\.com/)jsinatro/nta(?:\.git)?/?', re.I)


def git(*args):
    return subprocess.check_output(['git', '-C', str(NTA), *args], text=True,
                                   stderr=subprocess.DEVNULL, timeout=120,
                                   env={**os.environ, 'GIT_TERMINAL_PROMPT': '0'}).strip()


def verify():
    if Path(git('rev-parse', '--show-toplevel')).resolve() != NTA:
        raise ValueError('A pasta NTA não é a raiz de um repositório Git.')
    if not REMOTE.fullmatch(git('remote', 'get-url', 'origin')):
        raise ValueError('O remoto origin não é jsinatro/nta.')
    if git('branch', '--show-current') != 'main':
        raise ValueError('A cópia NTA precisa estar na branch main.')


def update():
    verify()
    if git('status', '--porcelain', '--untracked-files=all'):
        raise ValueError('A cópia NTA possui alterações locais. Nada foi descartado.')
    git('fetch', 'origin', 'main')
    ahead, behind = map(int, git('rev-list', '--left-right', '--count', 'HEAD...origin/main').split())
    if ahead:
        raise ValueError('A cópia NTA tem commits locais. Nenhuma atualização foi aplicada.')
    if behind:
        git('merge', '--ff-only', 'origin/main')
    print('Atlas atualizado.' if behind else 'Atlas já está atualizado.')
    print('Feche o Publicador e abra novamente pelo atalho. Seu acervo local não foi alterado.')


def desktop_arg(arg):
    # Exec has a desktop-entry escaping pass followed by argument parsing.
    value = str(arg)
    if any(c in value for c in '\n\r\x00'):
        raise ValueError('Caminho incompatível com atalhos.')
    value = value.replace('%', '%%')
    value = ''.join('\\' + c if c in '\\"$`' else c for c in value)
    return '"' + value.replace('\\', '\\\\') + '"'


def entry(repo):
    command = ' '.join(desktop_arg(p) for p in (sys.executable, HERE/'linux.py', 'start', '--repo', repo))
    icon = str(HERE.parent/'atlas-logo.svg').replace('\\', '\\\\')
    if '\n' in icon or '\r' in icon:
        raise ValueError('Caminho incompatível com atalhos.')
    return '\n'.join(['[Desktop Entry]', 'Type=Application', 'Name=Atlas — Administrador',
                      'Comment=Gerencie seu acervo genealógico local', 'Exec='+command,
                      'Icon='+icon, 'Terminal=true', 'Categories=Office;Education;',
                      MARKER, ''])


def write_entry(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.is_symlink():
        raise ValueError('Atalho existente é um link; não foi substituído.')
    if path.exists():
        if not path.is_file() or MARKER not in path.read_text(encoding='utf-8').splitlines():
            raise ValueError('Já existe um atalho não gerenciado pelo Atlas: '+str(path))
    fd, tmp = tempfile.mkstemp(prefix='.atlas-', dir=path.parent)
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as f:
            f.write(content)
        os.chmod(tmp, 0o755)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)


def install(repo, desktop=False):
    if sys.version_info < (3, 10) or not shutil.which('git'):
        raise ValueError('É necessário Python 3.10+ e Git.')
    verify()
    if not repo.is_dir():
        raise ValueError('Pasta do portal não encontrada. Use --repo com o caminho da cópia oficial.')
    # Verify the portal without importing its Python modules or modifying it.
    remote = subprocess.check_output(['git','-C',str(repo),'remote','get-url','origin'], text=True, stderr=subprocess.DEVNULL).strip()
    if not re.fullmatch(r'(?:https://github\.com/|git@github\.com:|ssh://git@github\.com/)jsinatro/endogamiabarbalhense(?:\.git)?/?', remote, re.I):
        raise ValueError('A pasta escolhida não é a cópia oficial do Endogamia.')
    content = entry(repo)
    data = Path(os.environ.get('XDG_DATA_HOME') or Path.home()/'.local/share')
    write_entry(data/'applications/nta-atlas-administrador.desktop', content)
    print('Atalho instalado no menu de aplicativos: Atlas — Administrador.')
    if desktop:
        if not shutil.which('xdg-user-dir'):
            raise ValueError('Atalho do menu instalado. xdg-user-dir indisponível para a área de trabalho.')
        folder = Path(subprocess.check_output(['xdg-user-dir','DESKTOP'], text=True).strip())
        if not folder.is_absolute() or not folder.is_dir() or folder.resolve() == Path.home().resolve():
            raise ValueError('Atalho do menu instalado. Área de trabalho não localizada.')
        write_entry(folder/'nta-atlas-administrador.desktop', content)
        print('Atalho adicional criado na área de trabalho.')
    try:
        import PIL.Image
    except ImportError:
        print('Aviso: instale python3-pil para poder adicionar fotografias.')


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('action', choices=['install','update','start'])
    p.add_argument('--repo', type=Path, default=Path.home()/'endogamia-oficial')
    p.add_argument('--desktop', action='store_true')
    args = p.parse_args()
    try:
        if args.action == 'install':
            install(args.repo.resolve(), args.desktop)
        elif args.action == 'update':
            update()
        else:
            return subprocess.call([sys.executable, str(HERE/'server.py'), '--repo', str(args.repo.resolve())])
    except (ValueError, OSError, subprocess.SubprocessError) as e:
        print(str(e) if isinstance(e, ValueError) else 'Falha ao verificar ou atualizar. Confira o Git e a conexão.', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    result = main()
    if result and len(sys.argv) > 1 and sys.argv[1] == 'start' and sys.stdin.isatty():
        input('Pressione Enter para fechar.')
    sys.exit(result)

#!/usr/bin/env python3
"""Atlas Publicador: serviço local para o portal Endogamia Barbalhense."""
import argparse
import base64
import hashlib
import importlib
import io
import json
import mimetypes
import os
import re
import secrets
import subprocess
import sys
import threading
import tempfile
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
PORT = 8769
MAX_BODY = 80 * 1024 * 1024
CAT = 'data/catalogo-publico.json'
BIO = 'biografias.md'
INDEX = 'galeria/indice.json'
ALLOWED = re.compile(r'(?:data/catalogo-publico\.json|biografias\.md|galeria/indice\.json|galeria/[A-Za-z0-9-]+\.webp)')
ID = re.compile(r'(?:0|[A-Z0-9]+-[A-Z0-9]+|EB-(?:[0-9]+(?:-[A-Z0-9]+)*|EXT-[0-9]+))')
ORIGIN = f'http://127.0.0.1:{PORT}'
SEO_ALLOWED = re.compile(r'(?:sitemap\.xml|seo-manifest\.json|metodologia\.html|blog/rss\.xml|(?:blog/[a-z0-9-]+|pessoas/[A-Za-z0-9-]+|familias/[a-z0-9-]+|tag/[a-z0-9-]+|[a-z0-9-]+)/index\.html)')
PHOTO = re.compile(r'[A-Za-z0-9-]+\.webp')
PORTRAIT = re.compile(r'retrato-[A-Z0-9-]+\.webp')
STATIC = re.compile(r'(?:index\.html|[a-zA-Z0-9-]+\.(?:js|css|svg)|data/exemplo\.ged)')
# Fixed public-code paths only; no arbitrary filesystem access, source trees, or private GEDCOMs.
NTA_ROOT = ROOT.parent
SHARED_STATIC = frozenset({
    '/crivo-genealogico/engine.js', '/nta-nexo-transfer.js', '/nta-theme.js',
    '/nta-support.css', '/nta-return.css',
    '/nexo-genealogico/index.html', '/nexo-genealogico/simples.html',
    '/nexo-genealogico/style.css', '/nexo-genealogico/batch.css',
    '/nexo-genealogico/nexo-logo.svg', '/nexo-genealogico/engine.js',
    '/nexo-genealogico/app.js', '/nexo-genealogico/batch.js',
    '/nexo-genealogico/batch-ui.js', '/nexo-genealogico/batch-worker.js',
})



def dump(obj):
    return json.dumps(obj, ensure_ascii=False, indent=2).encode('utf-8')


def crop_portrait(data, crop):
    """Validate normalized coordinates, then derive a square without changing the source."""
    import math
    from PIL import Image, ImageOps
    if not isinstance(crop, dict) or set(crop) != {'x', 'y', 'w', 'h'} or any(
            type(v) not in (int, float) or not 0 <= v <= 1 or not math.isfinite(v) for v in crop.values()):
        raise ValueError('Enquadramento do retrato inválido.')
    x, y, w, h = (crop[k] for k in ('x', 'y', 'w', 'h'))
    if not (0 <= x <= 1 and 0 <= y <= 1 and 0 < w <= 1 and 0 < h <= 1
            and x+w <= 1.000001 and y+h <= 1.000001):
        raise ValueError('Enquadramento fora da fotografia.')
    Image.MAX_IMAGE_PIXELS = 30_000_000
    with Image.open(io.BytesIO(data)) as raw:
        if raw.format not in ('JPEG', 'PNG', 'WEBP') or raw.width*raw.height > 30_000_000:
            raise ValueError('Fotografia inválida.')
        im = ImageOps.exif_transpose(raw).convert('RGB')
        ww, hh = im.size
        side_x, side_y = w*ww, h*hh
        if min(side_x,side_y) < 2 or abs(side_x-side_y) > max(2, max(side_x,side_y)*.02):
            raise ValueError('O retrato deve ter um enquadramento quadrado.')
        side = min(side_x,side_y)
        left = min(max(0,(x+w/2)*ww-side/2),ww-side)
        top = min(max(0,(y+h/2)*hh-side/2),hh-side)
        square = im.resize((512,512), Image.Resampling.LANCZOS, box=(left,top,left+side,top+side))
        out = io.BytesIO()
        square.save(out,'WEBP',quality=88,method=5)
        return out.getvalue()


def public_tree_diff(previous, current):
    """Return only fields already eligible in a public catalogue, never the GEDCOM."""
    old, new = previous.get('individuals', {}), current.get('individuals', {})
    fields = {'name': 'Nome', 'sex': 'Sexo', 'birthDate': 'Nascimento', 'deathDate': 'Falecimento',
              'birthPlace': 'Local de nascimento', 'deathPlace': 'Local de falecimento',
              'fatherId': 'Pai', 'motherId': 'Mãe', 'spouseIds': 'Cônjuges',
              'childrenIds': 'Filhos', 'alternateNames': 'Nomes alternativos'}
    def render(catalog, key, value):
        if key in ('fatherId', 'motherId', 'spouseIds', 'childrenIds'):
            values = value if isinstance(value, list) else [value]
            return '; '.join(catalog.get(i, {}).get('name', '') for i in values if i in catalog)
        if isinstance(value, list):
            return '; '.join(str(x) for x in value)
        return str(value) if value is not None else ''
    added = [{'id': i, 'name': new[i]['name']} for i in sorted(new.keys() - old.keys())]
    removed = [{'id': i, 'name': old[i]['name']} for i in sorted(old.keys() - new.keys())]
    modified = []
    for i in sorted(old.keys() & new.keys()):
        changes = []
        for key, label in fields.items():
            if old[i].get(key) != new[i].get(key):
                changes.append({'field': label, 'before': render(old, key, old[i].get(key)),
                                'after': render(new, key, new[i].get(key))})
        if changes:
            modified.append({'id': i, 'name': new[i]['name'], 'changes': changes})
    return {'added': added, 'removed': removed, 'modified': modified}


def decode(value, limit):
    if not isinstance(value, str) or len(value) > (limit * 4 // 3 + 8):
        raise ValueError('Arquivo maior que o limite permitido.')
    try:
        data = base64.b64decode(value, validate=True)
    except Exception:
        raise ValueError('Arquivo inválido.') from None
    if not data or len(data) > limit:
        raise ValueError('Arquivo vazio ou maior que o limite permitido.')
    return data


class Publisher:
    def __init__(self, repo, state_dir=None):
        self.repo = Path(repo).resolve()
        self.lock = threading.Lock()
        self.plan = None
        self.state_dir = Path(state_dir or Path.home() / '.local/share/atlas-publicador/envios')
        self.journal = self.state_dir / (hashlib.sha256(os.fsencode(self.repo)).hexdigest() + '.json')
        self.verify()
        sys.path.insert(0, str(self.repo))
        sys.dont_write_bytecode = True
        self.up = importlib.import_module('atualizar')
        self.gen = importlib.import_module('gerar_catalogo')

    @property
    def pending(self):
        # Only metadata, never GEDCOM, names, drafts, credentials or images.
        if self.state_dir.resolve().is_relative_to(self.repo):
            raise ValueError('O registro de recuperação deve ficar fora do portal.')
        if self.journal.is_symlink():
            raise ValueError('Registro de recuperação inválido; nenhum envio será feito.')
        try:
            with self.journal.open('r', encoding='utf-8') as f:
                data = json.load(f)
        except FileNotFoundError:
            return None
        except (OSError, ValueError):
            raise ValueError('Registro de recuperação ilegível; nenhum envio será feito.') from None
        if (not isinstance(data, dict) or set(data) != {'version','parent','tree'} or data['version'] != 1
                or any(not isinstance(data[k], str) or not re.fullmatch(r'[0-9a-f]{40,64}', data[k]) for k in ('parent','tree'))):
            raise ValueError('Registro de recuperação inválido; nenhum envio será feito.')
        return data

    def save_pending(self, parent, tree):
        if self.pending:
            raise ValueError('Existe publicação pendente. Resolva-a antes de iniciar outra.')
        self.state_dir.mkdir(parents=True, exist_ok=True, mode=0o700)
        self.state_dir.chmod(0o700)
        fd, tmp = tempfile.mkstemp(dir=self.state_dir, prefix='.envio-')
        try:
            with os.fdopen(fd, 'w', encoding='utf-8') as f:
                json.dump({'version': 1, 'parent': parent, 'tree': tree}, f)
                f.flush()
                os.fsync(f.fileno())
            # Exclusive installation: never replace another authorization.
            os.link(tmp, self.journal)
            self.sync_journal_dir()
        finally:
            os.unlink(tmp)

    def sync_journal_dir(self):
        fd = os.open(self.state_dir, os.O_RDONLY | os.O_DIRECTORY)
        try:
            os.fsync(fd)
        finally:
            os.close(fd)

    def authorized_commit(self, pending):
        head = self.git('rev-parse', 'HEAD')
        if head == pending['parent']:
            raise ValueError('O commit autorizado ainda não foi criado. Revise os arquivos locais; nenhum envio foi feito.')
        if (self.git('rev-list', '--parents', '-n', '1', head).split() != [head, pending['parent']]
                or self.git('rev-parse', head + '^{tree}') != pending['tree']):
            raise ValueError('A cópia local mudou desde a autorização. Nenhum outro commit será enviado.')
        files = self.git('diff', '--name-only', pending['parent'], head).splitlines()
        if not files or any(not (ALLOWED.fullmatch(p) or SEO_ALLOWED.fullmatch(p)) for p in files):
            raise ValueError('O commit contém arquivos não autorizados.')
        return head, len(files)

    def recovery(self):
        try:
            pending = self.pending
            if not pending:
                return {'state':'none'}
            self.verify()
            self.clean()
            commit, count = self.authorized_commit(pending)
            return {'state':'ready', 'commit':commit, 'files':count}
        except (ValueError, OSError) as e:
            return {'state':'blocked', 'message':str(e)}

    def git(self, *args):
        try:
            p = subprocess.run(['git', '-C', str(self.repo), *args], text=True,
                               capture_output=True, check=True, timeout=90,
                               env={**os.environ, 'GIT_TERMINAL_PROMPT': '0'})
            return p.stdout.strip()
        except subprocess.CalledProcessError as e:
            # Avoid leaking credentials embedded in a remote error.
            raise ValueError(f'Git: falha em {args[0]}. Confira conexão, identidade e autenticação na cópia oficial.') from e
        except subprocess.TimeoutExpired as e:
            raise ValueError('Git demorou para responder. Confira conexão e tente novamente.') from e

    def verify(self):
        for command in [('remote', 'get-url', 'origin'), ('remote', 'get-url', '--push', 'origin')]:
            if not re.fullmatch(r'(?:https://github\.com/|git@github\.com:|ssh://git@github\.com/)jsinatro/endogamiabarbalhense(?:\.git)?/?', self.git(*command), re.I):
                raise ValueError('A pasta escolhida não é a cópia oficial do Endogamia.')
        if self.git('branch', '--show-current') != 'main':
            raise ValueError('A cópia oficial precisa estar na branch main.')
        if Path(self.git('rev-parse', '--show-toplevel')).resolve() != self.repo:
            raise ValueError('Selecione a raiz da cópia oficial.')

    def clean(self):
        if self.git('status', '--porcelain', '--untracked-files=all'):
            raise ValueError('Há alterações locais pendentes no portal. Nenhum arquivo foi descartado.')

    def status(self, req):
        """Read-only checks; an explicit online check fetches refs, never merges."""
        checks = []
        def check(label, fn, success, failure):
            try:
                value = fn()
                checks.append({'label': label, 'ok': True, 'message': success})
                return True
            except (ValueError, OSError, ImportError):
                checks.append({'label': label, 'ok': False, 'message': failure})
                return False
        verified = check('Destino oficial', self.verify,
                         'Endogamia Barbalhense · branch main.',
                         'Confirme a pasta, o remoto origin e a branch main.')
        check('Arquivos locais', self.clean, 'Nenhuma alteração pendente.',
              'Há alterações locais ou o Git não conseguiu verificar. Preserve e revise os arquivos antes de publicar.')
        def identity():
            self.git('var', 'GIT_AUTHOR_IDENT')
            self.git('var', 'GIT_COMMITTER_IDENT')
        check('Identidade Git', identity, 'Nome e e-mail configurados para commits.',
              'Configure user.name e user.email nesta cópia oficial. Não é necessário publicar ou alterar o GEDCOM.')
        def pillow():
            import PIL.Image
        check('Fotografias', pillow, 'Biblioteca de imagens disponível.',
              'Instale o pacote python3-pil (necessário para novas fotografias).')
        online = req.get('online') is True
        fetched = False
        ahead = behind = None
        if verified:
            if online:
                fetched = check('Conexão com GitHub', lambda: self.git('fetch', 'origin', 'main'),
                                'Consulta ao remoto concluída; envio ainda não testado.',
                                'Não foi possível consultar o remoto. Verifique conexão e acesso.')
            try:
                ahead, behind = map(int, self.git('rev-list', '--left-right', '--count', 'HEAD...origin/main').split())
                if ahead:
                    msg = f'{ahead} commit(s) local(is) e {behind} remoto(s) pendente(s). Não será feito envio forçado.'
                elif behind:
                    msg = f'{behind} atualização(ões) remota(s). O Publicador poderá sincronizar sem substituir alterações locais.'
                else:
                    msg = 'Sem divergências conhecidas.'
                if not fetched:
                    msg += ' Referência local; consulte o GitHub para confirmar.'
                checks.append({'label': 'Sincronização', 'ok': ahead == 0, 'message': msg})
            except (ValueError, OSError):
                checks.append({'label': 'Sincronização', 'ok': False, 'message': 'Não foi possível comparar com origin/main.'})
        recovery = self.recovery()
        return {'checks': checks, 'online': fetched, 'pending': recovery['state'] != 'none',
                'recovery': recovery, 'ahead': ahead, 'behind': behind}

    def sync(self):
        self.verify()
        self.clean()
        self.git('var', 'GIT_AUTHOR_IDENT')
        self.git('var', 'GIT_COMMITTER_IDENT')
        self.git('fetch', 'origin', 'main')
        ahead, behind = map(int, self.git('rev-list', '--left-right', '--count', 'HEAD...origin/main').split())
        if ahead:
            raise ValueError('Há commits locais pendentes. Resolva-os antes de criar outra publicação.')
        if behind:
            self.git('merge', '--ff-only', 'origin/main')
        return self.git('rev-parse', 'HEAD')

    def path(self, name):
        if not (ALLOWED.fullmatch(name) or SEO_ALLOWED.fullmatch(name)):
            raise ValueError('Arquivo público não autorizado.')
        p = self.repo / name
        if p.is_symlink() or any(q.is_symlink() for q in p.parents if q != self.repo and q.is_relative_to(self.repo)) or not p.resolve().is_relative_to(self.repo):
            raise ValueError('Destino público inválido.')
        return p

    def read(self, name):
        return self.path(name).read_text(encoding='utf-8')

    def person(self, req):
        ident = req.get('id', '')
        if not isinstance(ident, str) or not ID.fullmatch(ident):
            raise ValueError('Identificador de pessoa inválido.')
        catalog = json.loads(self.read(CAT))
        ident = catalog.get('legacyIds', {}).get(ident, ident)
        return {'id': ident, 'biography': self.up.get_bio(self.read(BIO), ident)}

    def gallery(self, req):
        index = json.loads(self.read(INDEX))
        catalog = json.loads(self.read(CAT))
        aliases = catalog.get('legacyIds', {})
        people = catalog.get('individuals', {})
        result = []
        for item in index:
            filename = item.get('file', '')
            if not isinstance(filename, str) or not PHOTO.fullmatch(filename) or not self.path('galeria/' + filename).is_file():
                continue
            ids = [str(i) for i in item.get('ids', [])]
            canonical = [aliases.get(i, i) for i in ids]
            result.append({
                'file': filename, 'ids': canonical, 'title': item.get('title', ''),
                'caption': item.get('caption', ''), 'credit': item.get('credit', ''),
                'portrait': item.get('portrait') is not False,
                'portraits': {aliases.get(str(i),str(i)): v for i,v in item.get('portraits',{}).items()
                              if aliases.get(str(i),str(i)) in canonical and aliases.get(str(i),str(i)) in people
                              and isinstance(v,dict) and isinstance(v.get('file'),str) and PORTRAIT.fullmatch(v['file'])
                              and self.path('galeria/'+v['file']).is_file()},
                'people': [people.get(i, {}).get('name', i) for i in canonical]
            })
        ident = req.get('id', '')
        ident = aliases.get(ident, ident)
        return {'photos': result, 'personId': ident, 'personPublished': ident in people}

    def gallery_photo(self, filename):
        if not PHOTO.fullmatch(filename):
            raise ValueError('Fotografia inválida.')
        index = json.loads(self.read(INDEX))
        if not any(x.get('file') == filename or (PORTRAIT.fullmatch(filename) and any(isinstance(v,dict) and v.get('file') == filename for v in x.get('portraits',{}).values())) for x in index):
            raise ValueError('Esta fotografia não está na galeria.')
        return self.path('galeria/' + filename).read_bytes()

    def preview(self, req):
        self.plan = None
        if self.pending:
            raise ValueError('Existe envio pendente. Use Repetir envio antes de preparar outra atualização.')
        head = self.sync()
        # The local clone may have just fast-forwarded to the new catalog generator.
        importlib.invalidate_caches()
        self.gen = importlib.reload(self.gen)
        if 'blog_editorial' in sys.modules:
            importlib.reload(sys.modules['blog_editorial'])
        if 'gerar_seo' in sys.modules:
            importlib.reload(sys.modules['gerar_seo'])
        self.up = importlib.reload(self.up)
        if getattr(self.gen, 'IDENTITY_VERSION', 0) < 2:
            raise ValueError('A cópia oficial ainda não contém a atualização de IDs Atlas. Atualize o portal e tente novamente.')
        raw = decode(req.get('gedcom'), 25 * 1024 * 1024)
        source = raw.decode('utf-8-sig')
        records = self.gen.records(source)
        if not records or records[0][1] != 'HEAD' or records[-1][1] != 'TRLR':
            raise ValueError('GEDCOM incompleto. Importe o arquivo mestre novamente.')
        previous = json.loads(self.read(CAT))
        try:
            db = self.gen.build(source, previous)
        except self.gen.PublicIdentityError as e:
            raise ValueError(f'{e}\n{e.report()}') from None
        bios = self.read(BIO)
        gallery = json.loads(self.read(INDEX))
        summary = self.up.catalog_preview(previous, db, bios, gallery)
        # Media-only publication never replaces the public projection. The active
        # GEDCOM is still required to validate the privacy of each selected person.
        update = req.get('updateTree') is True
        if update and summary['orphaned']:
            raise ValueError('A atualização retiraria pessoas com conteúdo publicado. Revise os vínculos:\n' +
                             '\n'.join(f'{i} — {k}' for i, k in summary['orphaned']))
        warning = ''
        if summary['removed']:
            if update:
                check = getattr(self.up, 'missing_master_ids', None)
                if not callable(check):
                    raise ValueError('Atualize a cópia oficial do portal para validar retiradas de registros.')
                missing = check(previous, db, source)
                if missing:
                    raise ValueError(f"Publicação da árvore bloqueada: a prévia retiraria {summary['removed']} registro(s); {len(missing)} deles não estão identificados neste GEDCOM mestre. Importe a versão atualizada. Para publicar só fotos ou biografias, desmarque a árvore e gere outra prévia. Os rascunhos permanecem salvos.")
            else:
                warning = f'O GEDCOM atual produziria {summary["removed"]} retirada(s) se a árvore fosse atualizada. A árvore pública e seus vínculos serão preservados neste lote; revise o mestre antes de atualizar a árvore.'
        people = db['individuals'] if update else previous['individuals']
        eligible = db['individuals']
        public_aliases = (db if update else previous).get('legacyIds', {})
        drafts = req.get('bios', [])
        photos = req.get('photos', [])
        if not isinstance(drafts, list) or not isinstance(photos, list) or len(drafts) > 100 or len(photos) > 20:
            raise ValueError('Muitos rascunhos. Publique em lotes menores.')
        if update and summary['removed'] and (drafts or photos):
            raise ValueError('Retiradas de registros exigem uma publicação exclusiva da árvore. Desmarque a árvore para publicar somente o conteúdo editorial.')
        changes = {}
        items = []
        if update and (summary['added'] or summary['removed'] or summary['modified'] or
                       previous.get('legacyIds') != db.get('legacyIds') or
                       any(previous['individuals'][k].get('gedcomId') != db['individuals'][k].get('gedcomId')
                           for k in previous['individuals'].keys() & db['individuals'].keys()) or
                       summary['families_old'] != summary['families_new']):
            changes[CAT] = json.dumps(db, ensure_ascii=False, separators=(',', ':')).encode()
        def target(item):
            ident = item.get('id', '')
            if isinstance(ident, str):
                ident = public_aliases.get(ident, db.get('legacyIds', {}).get(ident, ident))
            if isinstance(ident, str) and ident in eligible and ident not in people and not update:
                raise ValueError(f'Pessoa {ident} ainda não está no portal. Marque Atualizar a árvore pública e gere outra prévia.')
            if not isinstance(ident, str) or not ID.fullmatch(ident) or ident not in people or ident not in eligible:
                raise ValueError(f'Pessoa {ident} não elegível no recorte público selecionado. Revise a identificação e a privacidade.')
            return ident
        for item in drafts:
            ident = target(item)
            body = item.get('text', '')
            if not isinstance(body, str) or not body.strip() or len(body) > 50000:
                raise ValueError('Biografia vazia ou muito longa.')
            current = self.up.get_bio(bios, ident)
            if body.strip() != current and item.get('base') != current:
                raise ValueError(f'A biografia de {ident} mudou no portal desde a edição. Revise o texto atual antes de publicar.')
            bios = self.up.upsert_bio(bios, ident, body)
            items.append(f'Biografia — {people[ident]["name"]}')
        if drafts and bios != self.read(BIO):
            changes[BIO] = bios.encode()
        gallery_changed = False
        def clear_crop(ident):
            nonlocal gallery_changed
            aliases = public_aliases
            for g in gallery:
                mapping = g.get('portraits', {})
                for k in list(mapping):
                    if aliases.get(str(k),str(k)) == ident:
                        del mapping[k]
                        gallery_changed = True
                if not mapping:
                    g.pop('portraits', None)
        def assign_crop(photo, ident, crop, data):
            nonlocal gallery_changed
            cropped = crop_portrait(data, crop)
            dest = 'retrato-' + ident + '.webp'
            metadata = {'file':dest,'crop':crop}
            destpath = self.path('galeria/'+dest)
            # A repeated save of the identical crop must not create a no-op commit.
            if photo.get('portraits', {}).get(ident) == metadata and destpath.is_file() and destpath.read_bytes() == cropped and 'galeria/'+dest not in changes:
                return
            clear_crop(ident)
            photo.setdefault('portraits', {})[ident] = metadata
            changes['galeria/'+dest] = cropped
            gallery_changed = True
            items.append(f'Enquadramento do retrato — {people[ident]["name"]} (fotografia integral preservada)')
        for item in photos:
            ident = target(item)
            if 'portraitCrop' in item and item.get('makePrimary') is not True:
                raise ValueError('O enquadramento exige uma foto de perfil.')
            if 'existing' in item:
                filename = item['existing']
                if not isinstance(filename, str) or not PHOTO.fullmatch(filename) or 'data' in item:
                    raise ValueError('Vínculo de fotografia inválido.')
                matches = [x for x in gallery if x.get('file') == filename]
                if len(matches) != 1 or not self.path('galeria/' + filename).is_file():
                    raise ValueError('A fotografia selecionada não está mais disponível na galeria. Escolha outra.')
                photo = matches[0]
                ids = photo.get('ids', [])
                aliases = public_aliases
                canonical = {aliases.get(str(i), str(i)) for i in ids}
                if item.get('makePrimary') is True:
                    if 'portraitCrop' in item:
                        if ident not in canonical or item.get('group') is True:
                            raise ValueError('Vincule a fotografia à pessoa antes de enquadrar o perfil.')
                        assign_crop(photo, ident, item['portraitCrop'], self.path('galeria/'+filename).read_bytes())
                        continue
                    if canonical != {ident} or item.get('group') is True:
                        raise ValueError('Somente uma fotografia individual já vinculada pode ser definida como foto de perfil.')
                    clear_crop(ident)
                    if photo.get('portrait') is not True or gallery[0] is not photo:
                        photo['portrait'] = True
                        gallery.remove(photo)
                        gallery.insert(0, photo)
                        gallery_changed = True
                        items.append(f'Foto de perfil — {people[ident]["name"]} (arquivo existente preservado)')
                    continue
                if ident not in canonical:
                    photo['ids'] = ids + [ident]
                    gallery_changed = True
                    items.append(f'Vincular fotografia existente — {filename} → {people[ident]["name"]}')
                    if item.get('group') is True and photo.get('portrait') is True:
                        photo['portrait'] = False
                continue
            from PIL import Image, ImageOps
            Image.MAX_IMAGE_PIXELS = 30_000_000
            data = decode(item.get('data'), 10 * 1024 * 1024)
            with Image.open(io.BytesIO(data)) as im:
                if im.format not in ('JPEG', 'PNG', 'WEBP') or im.width * im.height > 30_000_000:
                    raise ValueError('Use foto JPG, PNG ou WebP de até 30 megapixels.')
                im = ImageOps.exif_transpose(im).convert('RGB')
                im.thumbnail((1600, 1600))
                buf = io.BytesIO()
                im.save(buf, 'WEBP', quality=85, method=5)
            prefix = f'{ident}--{self.up.slug(people[ident]["name"])}'
            filename = prefix + '.webp'
            n = 2
            while self.path('galeria/' + filename).exists() or any(x['file'] == filename for x in gallery):
                filename = f'{prefix}-{n}.webp'
                n += 1
            def info(key):
                value = item.get(key, '')
                if not isinstance(value, str) or len(value) > 1000:
                    raise ValueError('Legenda ou crédito excede o limite.')
                return value.strip()
            changes['galeria/' + filename] = buf.getvalue()
            primary = item.get('makePrimary') is True
            if primary and (item.get('portrait') is not True or item.get('group') is True):
                raise ValueError('A foto principal deve ser um retrato individual.')
            entry = dict(file=filename, ids=[ident], title=people[ident]['name'],
                         caption=info('caption'), credit=info('credit'), portrait=item.get('portrait') is True)
            if primary:
                if 'portraitCrop' in item:
                    # Use the oriented original before WebP downsizing for the sharpest face.
                    assign_crop(entry, ident, item['portraitCrop'], data)
                else:
                    clear_crop(ident)
                gallery.insert(0, entry)
            else:
                gallery.append(entry)
            items.append(f'{"Foto de perfil" if primary else "Fotografia"} — {people[ident]["name"]}')
            gallery_changed = True
        if gallery_changed:
            changes[INDEX] = dump(gallery)
        if not changes:
            return {'unchanged': True, 'message': 'Não há alterações públicas para publicar.'}
        # New portal revisions generate static, indexable pages in addition to the catalogue.
        # Derive these exclusively from the public projection selected for this publication.
        if callable(getattr(self.up, 'seo_changes', None)):
            seo = self.up.seo_changes(db if update else previous, bios, gallery, self.repo)
            if seo:
                for path, content in seo.items():
                    name = Path(path).relative_to(self.repo).as_posix()
                    if not SEO_ALLOWED.fullmatch(name) or name in changes:
                        raise ValueError('O gerador retornou um destino SEO não autorizado.')
                    self.path(name)
                    if content is None and not re.fullmatch(r'(?:pessoas/[A-Za-z0-9-]+|(?:josefa-alves-de-sousa|reinaldo-severino-de-sousa|severo-de-sousa-lima-mestre-sousa))/index\.html', name):
                        raise ValueError('O gerador solicitou exclusão de um arquivo não autorizado.')
                    changes[name] = content
                items.append(f'{len(seo)} página(s)/índice(s) públicos gerados com os dados autorizados.')
        plan_id = secrets.token_urlsafe(32)
        self.plan = (plan_id, time.monotonic(), head, changes, raw, summary['removed'] if update else 0)
        return {'plan': plan_id, 'tree': update, 'summary': summary, 'publicDiff': public_tree_diff(previous, db) if update else None, 'masterWarning': warning, 'items': items, 'files': sorted(changes)}

    def publish(self, req):
        plan = self.plan
        if not plan or req.get('plan') != plan[0] or time.monotonic() - plan[1] > 1800:
            raise ValueError('Prévia expirada. Gere outra prévia.')
        _, _, head, changes, raw, removals = plan
        if removals and (type(req.get('confirmedRemovals')) is not int or req['confirmedRemovals'] != removals):
            raise ValueError('Confirme explicitamente a quantidade de registros a retirar na prévia exclusiva da árvore.')
        if self.sync() != head:
            self.plan = None
            raise ValueError('O portal mudou desde a prévia. Revise novamente.')
        # Private backup outside the public clone; never stage the GEDCOM.
        backup = Path.home() / '.local/share/atlas-publicador/privado'
        if backup.resolve().is_relative_to(self.repo):
            raise ValueError('A pasta privada não pode estar dentro do portal.')
        backup.mkdir(parents=True, exist_ok=True, mode=0o700)
        backup.chmod(0o700)
        dest = backup / (hashlib.sha256(raw).hexdigest() + '.ged')
        if not dest.exists():
            fd = os.open(dest, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
            with os.fdopen(fd, 'wb') as f:
                f.write(raw)
        self.plan = None
        for name, content in changes.items():
            path = self.path(name)
            if content is None:
                path.unlink(missing_ok=True)
            else:
                self.up.write_atomic(path, content)
        self.git('add', '--', *changes)
        staged = set(self.git('diff', '--cached', '--name-only').splitlines())
        if not staged or not staged.issubset(changes):
            raise ValueError('Arquivos pendentes inesperados. Envio interrompido; alterações locais preservadas.')
        # Record the exact staged tree before committing, including crash recovery.
        self.save_pending(head, self.git('write-tree'))
        self.git('commit', '-m', 'Atualiza acervo pelo Atlas Publicador')
        return self.retry()

    def retry(self):
        pending = self.pending
        if not pending:
            raise ValueError('Não há envio pendente.')
        self.verify()
        self.clean()
        commit, _ = self.authorized_commit(pending)
        parent = pending['parent']
        try:
            self.git('fetch', 'origin', 'main')
        except ValueError:
            return {'pending': True, 'message': 'Commit salvo localmente; não foi possível consultar o GitHub. Use Recuperar envio no painel administrativo.'}
        remote = self.git('rev-parse', 'origin/main')
        if remote not in (parent, commit):
            raise ValueError('O portal recebeu outra atualização. Não será feito envio forçado.')
        if remote != commit:
            try:
                self.git('push', 'origin', f'{commit}:refs/heads/main')
            except ValueError:
                return {'pending': True, 'message': 'Commit salvo localmente; envio não confirmado. Use Recuperar envio no painel administrativo.'}
        self.journal.unlink()
        self.sync_journal_dir()
        return {'published': True, 'commit': commit, 'message': 'Enviado ao GitHub. O portal pode levar alguns minutos para atualizar.'}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def reply(self, status, payload, kind='application/json; charset=utf-8'):
        if not isinstance(payload, bytes):
            payload = dump(payload)
        self.send_response(status)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(payload)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
        self.send_header('Content-Security-Policy', "frame-ancestors 'none'; connect-src 'self'; form-action 'self'; object-src 'none'")
        self.end_headers()
        self.wfile.write(payload)

    def valid_host(self):
        return self.headers.get('Host') == f'127.0.0.1:{PORT}'

    def do_GET(self):
        if not self.valid_host():
            return self.reply(403, {'error': 'Endereço não autorizado.'})
        p = urlsplit(self.path).path
        if p == '/api/session':
            if self.headers.get('Sec-Fetch-Site') not in (None, 'same-origin'):
                return self.reply(403, {'error': 'Origem não autorizada.'})
            return self.reply(200, {'token': self.server.token})
        if p.startswith('/api/gallery-image/'):
            if self.headers.get('Sec-Fetch-Site') not in (None, 'same-origin'):
                return self.reply(403, {'error': 'Origem não autorizada.'})
            try:
                with self.server.app.lock:
                    data = self.server.app.gallery_photo(p.removeprefix('/api/gallery-image/'))
                return self.reply(200, data, 'image/webp')
            except (ValueError, OSError):
                return self.reply(404, {'error': 'Fotografia não encontrada.'})
        if p in ('/atlas-das-linhagens/', '/nexo-genealogico/'):
            p += 'index.html'
        name = p.removeprefix('/atlas-das-linhagens/')
        if p in SHARED_STATIC:
            base = NTA_ROOT
            path = base / p.lstrip('/')
        elif p.startswith('/atlas-das-linhagens/') and STATIC.fullmatch(name):
            base = ROOT
            path = base / name
        else:
            return self.reply(404, {'error': 'Página não encontrada.'})
        if not path.is_file() or not path.resolve().is_relative_to(base):
            return self.reply(404, {'error': 'Página não encontrada.'})
        self.reply(200, path.read_bytes(), mimetypes.guess_type(path)[0] or 'application/octet-stream')

    def do_POST(self):
        if not self.valid_host() or self.headers.get('Origin') != ORIGIN or not secrets.compare_digest(self.headers.get('X-Atlas-Token', ''), self.server.token):
            return self.reply(403, {'error': 'Sessão local inválida. Reabra o Atlas Publicador.'})
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= MAX_BODY or self.headers.get_content_type() != 'application/json':
                raise ValueError('Solicitação inválida ou grande demais.')
            req = json.loads(self.rfile.read(size))
            if not isinstance(req, dict):
                raise ValueError('Solicitação inválida.')
            app = self.server.app
            with app.lock:
                action = {'/api/person': app.person, '/api/gallery': app.gallery, '/api/preview': app.preview, '/api/publish': app.publish,
                          '/api/retry': lambda _: app.retry(), '/api/status': app.status}.get(self.path)
                if not action:
                    return self.reply(404, {'error': 'Ação desconhecida.'})
                result = action(req)
            self.reply(200, result)
        except (ValueError, OSError, ImportError) as e:
            self.reply(400, {'error': str(e)})
        except Exception:
            self.reply(500, {'error': 'Não foi possível concluir. Seus rascunhos permanecem no Atlas.'})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', type=Path, default=Path.home() / 'endogamia-oficial')
    parser.add_argument('--no-browser', action='store_true')
    args = parser.parse_args()
    try:
        app = Publisher(args.repo)
        server = ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
    except (ValueError, OSError, ImportError) as e:
        sys.exit(str(e))
    server.app, server.token = app, secrets.token_urlsafe(32)
    url = ORIGIN + '/atlas-das-linhagens/'
    print('Atlas Publicador disponível em ' + url, flush=True)
    if not args.no_browser:
        threading.Thread(target=webbrowser.open, args=(url,), daemon=True).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == '__main__':
    main()

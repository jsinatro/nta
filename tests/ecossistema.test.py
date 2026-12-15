"""Regression checks: current public NTA catalogue, standalone Constelação and historical commercial build.
Run: python3 tests/ecossistema.test.py (offline; builds only commercial/dist).
"""
from pathlib import Path
from html.parser import HTMLParser
import sqlite3
import subprocess
import unittest

ROOT = Path(__file__).resolve().parents[1]
COMMERCIAL_APPS = ['atlas-das-linhagens', 'crivo-genealogico', 'nexo-genealogico', 'ponte-genealogica']
PUBLIC_CARDS = ['atlas-das-linhagens', 'crivo-genealogico', 'nexo-genealogico', 'fstogedcom', 'constelacao-genealogica']

class Page(HTMLParser):
    def __init__(self, file):
        super().__init__()
        self.cards, self.resources, self.href = [], [], []
        self.feed(file.read_text(encoding='utf-8'))
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'a':
            self.href.append(a.get('href', ''))
            if 'tool' in a.get('class', '').split():
                self.cards.append(a['href'])
        v = a.get('src') or a.get('href')
        if v and tag in ('script', 'link', 'img'):
            self.resources.append(v)

class Ecosystem(unittest.TestCase):
    def test_catalog(self):
        p = Page(ROOT / 'index.html')
        self.assertEqual([x.split('/')[1] for x in p.cards], PUBLIC_CARDS)
        self.assertFalse(any('ponte-genealogica' in x or 'prisma-genealogico' in x for x in p.cards))
        self.assertIn('./linhara/', p.href)
        self.assertIn('./linhara/v1.2/', p.href)

    def test_standalone(self):
        d = ROOT / 'constelacao-genealogica'
        p = Page(d / 'index.html')
        self.assertTrue(all(not x.startswith('../') for x in p.resources + p.href))
        for x in p.resources:
            self.assertTrue((d / x.split('?')[0]).exists(), x)
        scripts = (d / 'app.js').read_text() + (d / 'facilitador.js').read_text()
        self.assertNotIn('atlas-das-linhagens/', scripts)
        self.assertTrue((d / 'data/exemplo.ged').is_file())
        self.assertIn('CONSTELACAO-DEMO', (d / 'data/exemplo.ged').read_text())
        self.assertIn('constelacao-theme-v1', (d / 'theme.js').read_text())

    def test_commercial_build(self):
        subprocess.run(['node', str(ROOT / 'comercial/build.mjs')], check=True)
        out = ROOT / 'comercial/dist'
        self.assertEqual(sorted(x.name for x in out.iterdir() if x.is_dir()), sorted(COMMERCIAL_APPS))
        self.assertFalse((out / 'atlas-das-linhagens/sw.js').exists())
        for name in ['atlas-das-linhagens/workspace.js', 'atlas-das-linhagens/preserve.js',
                     'crivo-genealogico/app.js', 'nta-nexo-transfer.js']:
            self.assertIn('window.NTAAccountScope()', (out / name).read_text())
        for app in COMMERCIAL_APPS:
            p = Page(out / app / 'index.html')
            for v in p.resources:
                if not v.startswith(('data:', 'http:', 'https:')):
                    self.assertTrue((out / app / v.split('?')[0]).resolve().is_file(), (app, v))

    def test_legacy_grants_preserved(self):
        d = ROOT / 'comercial/migrations'
        with sqlite3.connect(':memory:') as con:
            con.executescript((d / '0001_init.sql').read_text())
            con.execute("INSERT INTO users(id,email,name,password_hash,role,created_at) VALUES('test','test@example.invalid','Test','none','customer',1)")
            for key in ('atlas', 'prisma', 'ponte', 'constelacao'):
                con.execute('INSERT INTO grants VALUES(?,?,?,?)', ('test', key, 42, 'historic'))
            prior = con.execute('SELECT * FROM grants ORDER BY tool').fetchall()
            con.executescript((d / '0002_catalogo_quatro.sql').read_text())
            self.assertEqual(con.execute('SELECT * FROM grants ORDER BY tool').fetchall(), prior)
            for key in ('crivo', 'nexo'):
                con.execute('INSERT INTO grants VALUES(?,?,?,?)', ('test', key, 43, 'new'))
            self.assertEqual(con.execute('SELECT count(*) FROM grants').fetchone()[0], 6)

if __name__ == '__main__':
    unittest.main()

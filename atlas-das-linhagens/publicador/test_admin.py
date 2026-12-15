"""Tests the exact static route allowlist and public-only before/after information."""
import json
import threading
import unittest
from http.server import ThreadingHTTPServer
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from server import Handler, public_tree_diff, PORT, ROOT

class TestAdmin(unittest.TestCase):
    def test_diff(self):
        old={'individuals':{'0':{'name':'José fictício','birthDate':'1900'},'F1':{'name':'Outra fictícia'}}}
        new={'individuals':{'0':{'name':'José fictício','birthDate':'1901','fatherId':'F2','note':'PRIVATE'},'F2':{'name':'Pai fictício'}}}
        delta=public_tree_diff(old,new)
        self.assertEqual(delta['added'],[{'id':'F2','name':'Pai fictício'}])
        self.assertEqual(delta['removed'],[{'id':'F1','name':'Outra fictícia'}])
        self.assertEqual(delta['modified'][0]['changes'],[{'field':'Nascimento','before':'1900','after':'1901'},{'field':'Pai','before':'','after':'Pai fictício'}])
        self.assertNotIn('PRIVATE',json.dumps(delta))
    def test_routes(self):
        server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
        worker=threading.Thread(target=server.serve_forever,daemon=True);worker.start()
        def get(path, host=f'127.0.0.1:{PORT}'):
            req=Request('http://127.0.0.1:'+str(server.server_port)+path,headers={'Host':host})
            try:
                with urlopen(req,timeout=3) as res:return res.status,res.read()
            except HTTPError as e:return e.code,e.read()
        try:
            for path in ['/atlas-das-linhagens/admin.js','/atlas-das-linhagens/admin-model.js','/atlas-das-linhagens/admin.css','/atlas-das-linhagens/reports-model.js','/atlas-das-linhagens/reports-ui.js','/atlas-das-linhagens/reports-brand.js','/atlas-das-linhagens/reports-pdf.js','/nexo-genealogico/','/nexo-genealogico/batch.js','/crivo-genealogico/engine.js','/nta-nexo-transfer.js']:
                self.assertEqual(get(path)[0],200,path)
            for path in ['/atlas-das-linhagens/publicador/server.py','/atlas-das-linhagens/data/catalogo-publico.json','/nexo-genealogico/tests/batch.test.js','/nta-nexo-transfer.js/../README.md','/README.md']:
                self.assertEqual(get(path)[0],404,path)
            self.assertEqual(get('/atlas-das-linhagens/admin.js','wrong.example')[0],403)
        finally:
            server.shutdown();server.server_close();worker.join()
if __name__=='__main__':unittest.main()

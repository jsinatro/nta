import sys,threading
from pathlib import Path
sys.path.insert(0,str((Path(__file__).resolve().parent.parent/'publicador')))
from server import Handler,ThreadingHTTPServer
class Mock:
    lock=threading.Lock()
    def person(self,req):return {}
    def gallery(self,req):return {}
    def retry(self):raise ValueError('Sem envio pendente')
    def status(self,req):return {'pending':False,'checks':[]}
    def preview(self,req):
        import base64
        private=base64.b64decode(req['gedcom']).decode()
        assert '2 DATE 1901' in private
        assert 'João /Fictício/' in private
        assert req['updateTree'] and not req['bios'] and not req['photos']
        return {'plan':'fake-preview','tree':True,'summary':{'old':1,'new':2,'added':1,'modified':1,'removed':0,'families_old':0,'families_new':1},'publicDiff':{'added':[{'id':'X','name':'João Fictício'}],'removed':[],'modified':[{'id':'0','name':'José Fictício','changes':[{'field':'Nascimento','before':'1900','after':'1901'}]}]},'items':[],'files':['data/catalogo-publico.json']}
    def publish(self,req):
        assert req['plan']=='fake-preview';return {'published':True,'message':'Publicação fictícia concluída.','commit':'0123456789abcdef'}
server=ThreadingHTTPServer(('127.0.0.1',8769),Handler);server.token='test-local-only';server.app=Mock()
server.serve_forever()

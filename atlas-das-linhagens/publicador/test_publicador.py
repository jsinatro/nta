"""Integration test with synthetic people and a local bare Git remote.

Run: python3 test_publicador.py --portal-tools /path/to/official/clone
Only copies two Python modules; creates and destroys a temporary fictitious portal.
"""
import argparse
import base64
import io
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch
from server import Publisher, CAT, BIO, INDEX

TOOLS = None
GED = """0 HEAD
1 CHAR UTF-8
0 @I1@ INDI
1 NAME Pessoa /Fictícia/
1 _FSFTID KZJS-B46
1 _ATAG MARCADOR_PRIVADO_TESTE
1 _ATASK AUDITORIA_PRIVADA_TESTE
2 _TITLE CONTRADICAO_PRIVADA_TESTE
2 NOTE JUSTIFICATIVA_PRIVADA_TESTE
2 _AIMPORT aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
1 RESI
2 DATE 1910
2 PLAC Barbalha
3 _APLACE @NTAP1@
2 _AEVENT GRUPO_PRIVADO_TESTE
1 DEAT Y
0 @I2@ INDI
1 NAME Outra /Fictícia/
1 _FSFTID ABCD-123
1 DEAT Y
0 @I3@ INDI
1 NAME Pessoa /Protegida/
1 _FSFTID ABCD-456
1 _LIVING Y
0 @NTAP1@ _APLACE
1 NAME LUGAR_PRIVADO_TESTE
1 _LAT -7.31
1 _LON -39.31
0 @NTAR1@ REPO
1 NAME REPOSITORIO_PRIVADO_TESTE
0 TRLR
"""

class LocalPublisher(Publisher):
    def verify(self):
        assert self.repo.name == 'portal-test'

def git(repo, *args):
    return subprocess.check_output(['git','-C',str(repo),*args], text=True, stderr=subprocess.DEVNULL).strip()

def encode(data):
    return base64.b64encode(data).decode()

class Test(unittest.TestCase):
    def test_full_flow(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp); repo = base/'portal-test'; remote = base/'remote.git'; home = base/'private'
            home.mkdir()
            git(base,'init','--bare',str(remote))
            git(base,'init','-b','main',str(repo))
            git(repo,'config','user.name','Test')
            git(repo,'config','user.email','test@example.invalid')
            for f in ('atualizar.py','gerar_catalogo.py','gerar_seo.py','seo-template.html','blog_editorial.py','editor_blog.py'):
                if (TOOLS/f).is_file(): shutil.copy(TOOLS/f,repo/f)
            (repo/'data').mkdir(); (repo/'galeria').mkdir()
            if (repo/'blog_editorial.py').exists():
                posts=repo/'blog/posts';posts.mkdir(parents=True)
                (posts/'teste.md').write_text('---\ntitle: Artigo fictício\ndescription: Texto de teste\ncategory: História de Barbalha\ndate: 2020-01-01\n---\nArtigo público fictício.\n')
            (repo/CAT).write_text(json.dumps({'individuals':{},'meta':{},'legacyIds':{}}))
            (repo/BIO).write_text('# Teste\n')
            (repo/INDEX).write_text('[]')
            git(repo,'add','.');git(repo,'commit','-m','fixture');git(repo,'remote','add','origin',str(remote));git(repo,'push','-u','origin','main')
            app=LocalPublisher(repo, home / "envios")
            initial_head = git(repo,'rev-parse','HEAD')
            status = app.status({})
            self.assertTrue(all(x['ok'] for x in status['checks']))
            self.assertFalse(status['online'])
            self.assertEqual((status['ahead'],status['behind']),(0,0))
            self.assertTrue(app.status({'online':True})['online'])
            self.assertEqual(git(repo,'rev-parse','HEAD'),initial_head)
            original_git = app.git
            with patch.object(app,'git',side_effect=lambda *a: (_ for _ in ()).throw(ValueError('identity missing')) if a[0]=='var' else original_git(*a)):
                self.assertFalse(next(x['ok'] for x in app.status({})['checks'] if x['label']=='Identidade Git'))
            from PIL import Image
            pic=io.BytesIO();Image.new('RGB',(50,50),'blue').save(pic,'PNG')
            raw=encode(GED.encode())
            request={'gedcom':raw,'updateTree':True,'bios':[{'id':'ABCD-123','text':'Biografia fictícia.','base':''}],
                     'photos':[{'id':'ABCD-123','data':encode(pic.getvalue()),'caption':'Teste','credit':'Teste','portrait':True}]}
            invalid={**request,'gedcom':encode(GED.replace('1 _FSFTID ABCD-123\n','').encode())}
            with self.assertRaisesRegex(ValueError,'identificação pendente'):
                app.preview(invalid)
            with self.assertRaisesRegex(ValueError,'não elegível'):
                app.preview({**request,'bios':[{'id':'ABCD-456','text':'Privado','base':''}]})
            result=app.preview(request);self.assertEqual(result['summary']['new'],2)
            self.assertEqual(git(repo,'status','--porcelain'),'')
            with self.assertRaisesRegex(ValueError,'expirada'):
                app.publish({'plan':'wrong'})
            # Simulate a network failure after the approved commit, then restart.
            def failed_fetch(*args):
                if args[0] == 'fetch' and git(repo,'rev-parse','HEAD') != initial_head:
                    raise ValueError('simulated unavailable network')
                return original_git(*args)
            with patch('pathlib.Path.home',return_value=home), patch.object(app,'git',side_effect=failed_fetch):
                sent=app.publish({'plan':result['plan']})
            self.assertTrue(sent['pending'])
            pending_commit=git(repo,'rev-parse','HEAD')
            self.assertEqual(git(repo,'rev-parse','origin/main'),initial_head)
            self.assertTrue(app.journal.is_file())
            self.assertEqual(app.journal.stat().st_mode & 0o777,0o600)
            self.assertEqual(set(json.loads(app.journal.read_text())),{'version','parent','tree'})
            app=LocalPublisher(repo, home / "envios")
            self.assertEqual(app.recovery()['state'],'ready')
            # Restart does not push; only explicit recovery does.
            self.assertEqual(git(repo,'rev-parse','origin/main'),initial_head)
            with self.assertRaisesRegex(ValueError,'pendente'):
                app.preview(request)
            # Dirty or corrupted journal blocks recovery rather than guessing.
            (repo/'local.txt').write_text('untouched')
            self.assertEqual(app.recovery()['state'],'blocked')
            with self.assertRaisesRegex(ValueError,'pendentes'):
                app.retry()
            (repo/'local.txt').unlink()
            journal_bytes=app.journal.read_bytes()
            app.journal.write_text('{}')
            self.assertEqual(app.recovery()['state'],'blocked')
            with self.assertRaisesRegex(ValueError,'inválido'):
                app.retry()
            app.journal.write_bytes(journal_bytes)
            # Extra local commit is detected and never sent.
            git(repo,'commit','--allow-empty','-m','unapproved')
            self.assertEqual(app.recovery()['state'],'blocked')
            with self.assertRaisesRegex(ValueError,'mudou'):
                app.retry()
            git(repo,'reset','--hard',pending_commit)  # synthetic fixture only
            self.assertEqual(app.recovery()['state'],'ready')
            sent=app.retry()
            self.assertFalse(app.journal.exists())
            self.assertTrue(sent['published'])
            self.assertEqual(set(json.loads((repo/CAT).read_text())['individuals']),{'0','ABCD-123'})
            self.assertIn('Biografia fictícia.',(repo/BIO).read_text())
            for token in ('MARCADOR_PRIVADO_TESTE','AUDITORIA_PRIVADA_TESTE','CONTRADICAO_PRIVADA_TESTE','JUSTIFICATIVA_PRIVADA_TESTE','aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa','GRUPO_PRIVADO_TESTE','LUGAR_PRIVADO_TESTE','REPOSITORIO_PRIVADO_TESTE','NTAP1','NTAR1'):
                self.assertNotIn(token,(repo/CAT).read_text())
            self.assertEqual(len(json.loads((repo/INDEX).read_text())),1)
            files=git(repo,'ls-tree','-r','--name-only','HEAD').splitlines()
            self.assertFalse(any(x.endswith('.ged') for x in files))
            self.assertEqual(len(list(home.rglob('*.ged'))),1)
            if (repo/'blog_editorial.py').exists():
                self.assertIn('blog/rss.xml',files)
                self.assertIn('blog/teste/index.html',files)
                self.assertIn('Artigo público fictício.', (repo/'blog/teste/index.html').read_text())
            self.assertEqual(git(repo,'rev-parse','HEAD'),git(repo,'rev-parse','origin/main'))
            # Reuse the published file for a second (new) person, without copying the picture.
            photo = json.loads((repo/INDEX).read_text())[0]
            filename = photo['file']
            before = (repo/'galeria'/filename).read_bytes()
            self.assertEqual(app.gallery({'id':'ABCD-123'})['photos'][0]['file'],filename)
            self.assertEqual(app.gallery_photo(filename),before)
            self.assertFalse(app.gallery({'id':'ABCD-789'})['personPublished'])
            with self.assertRaises(ValueError):
                app.gallery_photo('../private.ged')
            extra = GED.replace('0 TRLR','0 @I4@ INDI\n1 NAME Novo /Fictício/\n1 _FSFTID ABCD-789\n1 DEAT Y\n0 TRLR')
            link = {'id':'ABCD-789','existing':filename}
            newraw = encode(extra.encode())
            with self.assertRaisesRegex(ValueError,'ainda não está no portal'):
                app.preview({'gedcom':newraw,'updateTree':False,'photos':[link]})
            newplan=app.preview({'gedcom':newraw,'updateTree':True,'photos':[link]})
            self.assertTrue({CAT,INDEX}.issubset(newplan['files']))
            self.assertFalse(any(f.endswith('.webp') for f in newplan['files']))
            with patch('pathlib.Path.home',return_value=home):
                self.assertTrue(app.publish({'plan':newplan['plan']})['published'])
            updated=json.loads((repo/INDEX).read_text())
            self.assertEqual(len(updated),1)
            self.assertEqual(updated[0]['ids'],['ABCD-123','ABCD-789'])
            self.assertEqual(updated[0]['credit'],photo['credit'])
            self.assertEqual(updated[0]['portrait'],photo['portrait'])
            self.assertEqual((repo/'galeria'/filename).read_bytes(),before)
            self.assertEqual(len(list((repo/'galeria').glob('*.webp'))),1)
            self.assertTrue(app.preview({'gedcom':newraw,'updateTree':False,'photos':[link]})['unchanged'])
            with self.assertRaisesRegex(ValueError,'não elegível'):
                app.preview({'gedcom':newraw,'updateTree':True,'photos':[{'id':'ABCD-456','existing':filename}]})
            with self.assertRaisesRegex(ValueError,'inválido'):
                app.preview({'gedcom':newraw,'updateTree':True,'photos':[{'id':'ABCD-789','existing':'../private.ged'}]})
            root_link=app.preview({'gedcom':newraw,'updateTree':False,'photos':[{'id':'0','existing':filename}]})
            self.assertIn(INDEX,root_link['files'])
            self.assertNotIn(CAT,root_link['files'])
            raw = newraw
            # Photo/biography-only publication must not touch the public tree.
            second=app.preview({'gedcom':raw,'updateTree':False,'bios':[{'id':'ABCD-123','text':'Nova versão fictícia.','base':'Biografia fictícia.'}]})
            self.assertIn(BIO,second['files'])
            self.assertNotIn(CAT,second['files'])
            self.assertEqual(app.person({'id':'ABCD-123'})['biography'],'Biografia fictícia.')
            # A new deceased relative without FamilySearch publishes using its own permanent Atlas ID.
            aid = 'ATLAS-' + 'AB12' * 8
            extra_atlas = extra.replace('0 TRLR','0 @I5@ INDI\n1 NAME Parente /Fictício/\n1 _ATLASID '+aid+'\n1 DEAT Y\n0 TRLR')
            atlas_raw = encode(extra_atlas.encode())
            atlas_plan = app.preview({'gedcom':atlas_raw,'updateTree':True,'photos':[{'id':aid,'existing':filename}]})
            self.assertTrue({CAT,INDEX}.issubset(atlas_plan['files']))
            with patch('pathlib.Path.home',return_value=home):
                self.assertTrue(app.publish({'plan':atlas_plan['plan']})['published'])
            published = json.loads((repo/CAT).read_text())
            self.assertEqual(published['individuals'][aid]['familySearchId'],'')
            self.assertIn(aid,json.loads((repo/INDEX).read_text())[0]['ids'])
            # Renumber GEDCOM record and add an FS ID; public canonical ID and photo link survive.
            after = extra_atlas.replace('@I5@','@I999@').replace('1 _ATLASID '+aid,'1 _ATLASID '+aid+'\n1 _FSFTID ZZZZ-999')
            after_plan = app.preview({'gedcom':encode(after.encode()),'updateTree':True,'bios':[{'id':aid,'text':'Texto fictício','base':''}]})
            self.assertEqual(after_plan['summary']['added'],0)
            self.assertEqual(after_plan['summary']['removed'],0)
            with patch('pathlib.Path.home',return_value=home):
                self.assertTrue(app.publish({'plan':after_plan['plan']})['published'])
            db = json.loads((repo/CAT).read_text())
            self.assertEqual(db['individuals'][aid]['gedcomId'],'I999')
            if app.gen.IDENTITY_VERSION >= 3:
                self.assertNotIn('ZZZZ-999',db['legacyIds'])
                self.assertEqual(db['individuals'][aid]['familySearchId'],'')
            else:
                self.assertEqual(db['legacyIds']['ZZZZ-999'],aid)
            self.assertEqual(app.person({'id':aid})['biography'],'Texto fictício')
            # Numbered book records can be targeted using multi-component public IDs.
            if app.gen.IDENTITY_VERSION >= 3:
                book='EB-1-A-2'
                numbered=after.replace('0 TRLR','0 @I6@ INDI\n1 NAME Nova /Fictícia/\n1 REFN 1.A.2\n1 NOTE FamilySearch ID: YYYY-111\n1 DEAT Y\n0 TRLR')
                bp=app.preview({'gedcom':encode(numbered.encode()),'updateTree':True,'photos':[{'id':book,'existing':filename}]})
                self.assertIn(INDEX,bp['files'])
                projection=app.gen.build(numbered,db)
                self.assertIn(book,projection['individuals'])
                self.assertNotIn('YYYY-111',json.dumps(projection))
                self.assertNotIn('YYYY-111',str(app.plan[3]))
                self.assertIn('sitemap.xml',git(repo,'ls-tree','-r','--name-only','HEAD'))

            self.assertIn(aid,json.loads((repo/INDEX).read_text())[0]['ids'])
            # The old FamilySearch key is preserved when adding an Atlas UUID to an existing public record.
            old_aid = 'ATLAS-' + 'CDEF' * 8
            migrate = after.replace('1 _FSFTID ABCD-123','1 _FSFTID ABCD-123\n1 _ATLASID '+old_aid)
            migrated = app.gen.build(migrate, db)
            self.assertIn('ABCD-123',migrated['individuals'])
            if app.gen.IDENTITY_VERSION >= 3:
                self.assertNotIn(old_aid,migrated['legacyIds'])
            else:
                self.assertEqual(migrated['legacyIds'][old_aid],'ABCD-123')
            # Two records claiming the same Atlas or FS ID cannot be published.
            dup=after.replace('1 _FSFTID ABCD-789','1 _FSFTID ABCD-789\n1 _ATLASID '+aid)
            with self.assertRaisesRegex(ValueError,'duplicado|diferentes'):
                app.gen.build(dup,db)
            # A protected record with a UUID still stays out of the public catalog.
            private=after.replace('1 _LIVING Y','1 _LIVING Y\n1 _ATLASID ATLAS-'+'FFFF'*8)
            self.assertNotIn('ATLAS-'+'FFFF'*8,app.gen.build(private,db)['individuals'])
            if app.gen.IDENTITY_VERSION >= 3:
                with self.assertRaisesRegex(ValueError,'retiraria'):
                    app.preview({'gedcom':encode(after.replace('1 _ATLASID '+aid+'\n','').encode()),'updateTree':True})
            else:
                with self.assertRaisesRegex(ValueError,'permanente ausente'):
                    app.gen.build(after.replace('1 _ATLASID '+aid+'\n',''),db)
            # Personal album and portrait use the same general gallery index.
            photo_raw = encode(after.encode())
            album = {'id':'ABCD-123','data':encode(pic.getvalue()),'caption':'Álbum','credit':'Acervo','portrait':False}
            new_portrait = {**album,'caption':'Novo retrato','portrait':True,'makePrimary':True}
            batch = app.preview({'gedcom':photo_raw,'updateTree':False,'photos':[album,new_portrait]})
            self.assertIn(INDEX,batch['files'])
            self.assertNotIn(CAT,batch['files'])
            with patch('pathlib.Path.home',return_value=home):
                self.assertTrue(app.publish({'plan':batch['plan']})['published'])
            gallery = json.loads((repo/INDEX).read_text())
            self.assertEqual(len(gallery),3)
            self.assertEqual(gallery[0]['caption'],'Novo retrato')
            self.assertTrue(gallery[0]['portrait'])
            self.assertEqual((repo/'galeria'/filename).read_bytes(),before)
            albumfile = next(x['file'] for x in gallery if x['caption']=='Álbum')
            albumdata = (repo/'galeria'/albumfile).read_bytes()
            old_profile = gallery[0]['file']
            # A shared image cannot become one person's primary portrait.
            with self.assertRaisesRegex(ValueError,'fotografia individual'):
                app.preview({'gedcom':photo_raw,'updateTree':False,'photos':[{'id':'ABCD-123','existing':filename,'makePrimary':True}]})
            # Promoting a published album photo changes only the index, not image files.
            promote = {'id':'ABCD-123','existing':albumfile,'makePrimary':True}
            change = app.preview({'gedcom':photo_raw,'updateTree':False,'photos':[promote]})
            self.assertIn(INDEX,change['files'])
            self.assertFalse(any(f.endswith('.webp') for f in change['files']))
            with patch('pathlib.Path.home',return_value=home):
                self.assertTrue(app.publish({'plan':change['plan']})['published'])
            gallery = json.loads((repo/INDEX).read_text())
            self.assertEqual(len(gallery),3)
            self.assertEqual(gallery[0]['file'],albumfile)
            self.assertTrue(gallery[0]['portrait'])
            self.assertIn(old_profile,[x['file'] for x in gallery])
            self.assertEqual((repo/'galeria'/albumfile).read_bytes(),albumdata)
            self.assertTrue(app.preview({'gedcom':photo_raw,'updateTree':False,'photos':[promote]})['unchanged'])
            self.assertEqual(len(app.gallery({'id':'ABCD-123'})['photos']),3)
            with self.assertRaisesRegex(ValueError,'não elegível'):
                app.preview({'gedcom':photo_raw,'updateTree':False,'photos':[{**new_portrait,'id':'ABCD-456'}]})
            # Crop a shared archive photo separately for two people: the original remains byte-exact.
            crop = {'x':.2,'y':.1,'w':.5,'h':.5}
            other_crop = {'x':.4,'y':.4,'w':.4,'h':.4}
            edits = [{'id':'ABCD-123','existing':filename,'makePrimary':True,'portraitCrop':crop},
                     {'id':'ABCD-789','existing':filename,'makePrimary':True,'portraitCrop':other_crop}]
            for bad in ({'x':.9,'y':.1,'w':.5,'h':.5},{'x':.1,'y':.1,'w':.7,'h':.2},{'x':True,'y':0,'w':.5,'h':.5}):
                with self.assertRaisesRegex(ValueError,'Enquadramento|retrato'):
                    app.preview({'gedcom':photo_raw,'updateTree':False,'photos':[{**edits[0],'portraitCrop':bad}]})
            with self.assertRaisesRegex(ValueError,'não elegível'):
                app.preview({'gedcom':photo_raw,'updateTree':False,'photos':[{**edits[0],'id':'ABCD-456'}]})
            change=app.preview({'gedcom':photo_raw,'updateTree':False,'photos':edits})
            self.assertIn('galeria/retrato-ABCD-123.webp',change['files'])
            self.assertIn('galeria/retrato-ABCD-789.webp',change['files'])
            self.assertNotIn('galeria/'+filename,change['files'])
            self.assertNotIn(CAT,change['files'])
            with patch('pathlib.Path.home',return_value=home):
                self.assertTrue(app.publish({'plan':change['plan']})['published'])
            gallery=json.loads((repo/INDEX).read_text())
            self.assertEqual(len(gallery),3)
            shared=next(g for g in gallery if g['file']==filename)
            self.assertEqual(shared['portraits']['ABCD-123']['crop'],crop)
            self.assertEqual(shared['portraits']['ABCD-789']['crop'],other_crop)
            self.assertEqual((repo/'galeria'/filename).read_bytes(),before)
            self.assertEqual(Image.open(io.BytesIO(app.gallery_photo('retrato-ABCD-123.webp'))).size,(512,512))
            self.assertEqual(app.gallery({'id':'ABCD-123'})['photos'][-1]['portraits']['ABCD-123']['crop'],crop)
            # A new tall photo retains its original dimensions; only the derived portrait is square.
            tall=io.BytesIO();im=Image.new('RGB',(100,200),'blue');im.paste('red',(20,20,60,60));im.save(tall,'PNG')
            new={**new_portrait,'data':encode(tall.getvalue()),'caption':'Foto vertical','portraitCrop':{'x':.2,'y':.1,'w':.4,'h':.2}}
            plan=app.preview({'gedcom':photo_raw,'updateTree':False,'photos':[new]})
            with patch('pathlib.Path.home',return_value=home):
                self.assertTrue(app.publish({'plan':plan['plan']})['published'])
            gallery=json.loads((repo/INDEX).read_text())
            self.assertEqual(len(gallery),4)
            with Image.open(repo/'galeria'/gallery[0]['file']) as original:
                self.assertEqual(original.size,(100,200))
            self.assertNotIn('ABCD-123',next(g for g in gallery if g['file']==filename)['portraits'])
            self.assertIn('ABCD-789',next(g for g in gallery if g['file']==filename)['portraits'])
            with Image.open(repo/'galeria'/'retrato-ABCD-123.webp') as face:
                self.assertEqual(face.size,(512,512))
                self.assertGreater(face.getpixel((256,256))[0],240)
            self.assertEqual((repo/'galeria'/filename).read_bytes(),before)
            # Regressions: an earlier GEDCOM cannot remove a newer public branch,
            # but an editorial batch against that older master must retain the live tree.
            newer = base64.b64decode(photo_raw).decode().replace('0 TRLR',
                '0 @I909@ INDI\n1 NAME Linhagem /Fictícia/\n1 REFN EXT.909\n1 DEAT Y\n0 TRLR')
            newer_raw = encode(newer.encode())
            expansion = app.preview({'gedcom':newer_raw,'updateTree':True})
            with patch('pathlib.Path.home',return_value=home):
                self.assertTrue(app.publish({'plan':expansion['plan']})['published'])
            fixed_catalog = (repo/CAT).read_bytes()
            fixed_head = git(repo,'rev-parse','HEAD')
            with self.assertRaisesRegex(ValueError,r'1 registro\(s\).*não estão identificados'):
                app.preview({'gedcom':photo_raw,'updateTree':True})
            self.assertIsNone(app.plan)
            self.assertEqual(git(repo,'rev-parse','HEAD'),fixed_head)
            self.assertEqual((repo/CAT).read_bytes(),fixed_catalog)
            old_bio = app.person({'id':'0'})['biography']
            editorial = app.preview({'gedcom':photo_raw,'updateTree':False,
                'bios':[{'id':'0','text':'Texto editorial fictício.','base':old_bio}]})
            self.assertFalse(editorial['tree'])
            self.assertIn('1 retirada',editorial['masterWarning'])
            self.assertNotIn(CAT,editorial['files'])
            self.assertIsNone(editorial['publicDiff'])
            with patch('pathlib.Path.home',return_value=home):
                self.assertTrue(app.publish({'plan':editorial['plan']})['published'])
            self.assertEqual((repo/CAT).read_bytes(),fixed_catalog)
            # A deliberate privacy withdrawal retains its permanent ID in the private master.
            protected = encode(newer.replace('1 REFN EXT.909\n1 DEAT Y',
                '1 REFN EXT.909\n1 DEAT Y\n1 _LIVING Y').encode())
            with self.assertRaisesRegex(ValueError,'publicação exclusiva'):
                app.preview({'gedcom':protected,'updateTree':True,
                    'bios':[{'id':'0','text':'Outra versão fictícia','base':'Texto editorial fictício.'}]})
            withdrawal = app.preview({'gedcom':protected,'updateTree':True})
            self.assertEqual(withdrawal['summary']['removed'],1)
            with self.assertRaisesRegex(ValueError,'quantidade'):
                app.publish({'plan':withdrawal['plan']})
            with self.assertRaisesRegex(ValueError,'quantidade'):
                app.publish({'plan':withdrawal['plan'],'confirmedRemovals':2})
            self.assertEqual((repo/CAT).read_bytes(),fixed_catalog)
            with patch('pathlib.Path.home',return_value=home):
                self.assertTrue(app.publish({'plan':withdrawal['plan'],'confirmedRemovals':1})['published'])
            self.assertNotIn('EB-EXT-909',json.loads((repo/CAT).read_text())['individuals'])
            # Block catalog orphan, dirty workspace and wrong destination.
            with self.assertRaisesRegex(ValueError,'retiraria'):
                app.preview({'gedcom':encode(GED.replace('1 DEAT Y\n0 @I3@','1 _LIVING Y\n0 @I3@').encode()),'updateTree':True})
            (repo/'pending.txt').write_text('not staged')
            self.assertFalse(next(x['ok'] for x in app.status({})['checks'] if x['label']=='Arquivos locais'))
            with self.assertRaisesRegex(ValueError,'pendentes'):
                app.preview(request)
            with self.assertRaisesRegex(ValueError,'não é a cópia'):
                Publisher(repo)

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--portal-tools',type=Path,required=True)
    args=parser.parse_args();TOOLS=args.portal_tools.resolve()
    unittest.main(argv=[__file__])

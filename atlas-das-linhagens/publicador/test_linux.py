"""Testa o instalador sem tocar no computador real ou no GitHub."""
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import linux


class TestLinux(unittest.TestCase):
    def test_entry(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)/'applications/atlas.desktop'
            content = linux.entry(Path('/home/teste/Minha árvore'))
            self.assertIn('"/home/teste/Minha árvore"', content)
            self.assertIn(linux.MARKER, content)
            self.assertIn('100%%', linux.desktop_arg('100%'))
            linux.write_entry(p, content)
            linux.write_entry(p, content)
            self.assertEqual(p.read_text(), content)
            p.write_text('Outro aplicativo')
            with self.assertRaises(ValueError):
                linux.write_entry(p, content)
            self.assertEqual(p.read_text(), 'Outro aplicativo')

    def test_update(self):
        for dirty, ahead, behind, blocked in [('M local',0,1,True),('',1,0,True),('',1,1,True),('',0,1,False),('',0,0,False)]:
            calls = []
            def git(*args):
                calls.append(args)
                return {'status': dirty, 'rev-list': f'{ahead} {behind}'}.get(args[0], '')
            with patch.object(linux,'verify'), patch.object(linux,'git',side_effect=git):
                if blocked:
                    with self.assertRaises(ValueError):
                        linux.update()
                else:
                    linux.update()
            self.assertEqual(('merge','--ff-only','origin/main') in calls, not blocked and behind > 0)
            self.assertFalse(any(c[0] in ('reset','push','clean') for c in calls))


if __name__ == '__main__':
    unittest.main()

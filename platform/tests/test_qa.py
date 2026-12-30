import unittest
from tools.guard import reasons
from tools.media import captions
from tools.inventory import packet


class QA(unittest.TestCase):
    def test_captions(self):
        text='1\n00:00:00,000 --> 00:00:01,000\n甲\n\n2\n00:00:04,000 --> 00:00:05,000\n乙'
        script='甲\n[随堂题后停顿 3 秒，随后接解析。]\n乙'
        self.assertEqual(captions(text,script,5000)['errors'],[])
        for bad in (text.replace('乙','丙'),text.replace('04,','00,'),text.replace('04,','03,'),
                    text.replace('04,','06,'),text.replace('2\n','4\n')):
            self.assertTrue(captions(bad,script)['errors'])
        self.assertTrue(captions(text,script,4999)['errors'])

    def test_guard(self):
        self.assertFalse(list(reasons('platform/a.md',b'hello')))
        for path,b in [('a.mp4',b''),('a.md',b'\0'),('topics.json',b'[]'),
                       ('a.md',b'x'*(512*1024+1)),('private/a.md',b'x'),
                       ('a.md',b'https://drive.'+b'google.com/private')]:
            self.assertTrue(list(reasons(path,b)))

    def test_lint_does_not_confuse_missing_packets_with_pass(self):
        self.assertIn('五课标题',packet('## 数据缺失')['flags'])

    def test_ledger_contains_no_approvals(self):
        from tools.ledger import rows, FIELDS
        from pathlib import Path
        import json
        d=json.loads((Path(__file__).resolve().parents[1]/'inventory.json').read_text())
        ledger=list(rows(d,'chinese','B01'))
        self.assertEqual(len(ledger),5)
        self.assertTrue(all(len(row)==len(FIELDS) and not any(row[6:]) for row in ledger))
        with self.assertRaises(ValueError):
            list(rows(d,'english','B49'))

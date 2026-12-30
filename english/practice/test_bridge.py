"""Run locally with unittest. Set ENGLISH_PROTOTYPE_DIR for the real, isolated UI test."""
import copy
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

import bridge


def fixture():
    """Synthetic schema fixture. No examples from any external question bank."""
    rows = bridge.new_questions()
    extra = dict(rows[0], knowledgePointId='be_negative', variantGroupId='be_negative_order')
    templates = rows + [extra]
    questions = [
        dict(templates[i % len(templates)], id=f'sample-{i}', prompt=f'Fixture {i}')
        for i in range(68)
    ]
    return dict(schemaVersion=1, metadata=dict(unitId='u1', testNote='private'), questions=questions)


class BridgeTests(unittest.TestCase):
    def test_new_only(self):
        result = subprocess.run([sys.executable, '-B', bridge.__file__], check=True, capture_output=True)
        data = json.loads(result.stdout)
        self.assertEqual(data['metadata']['roundSize'], 9)
        self.assertEqual([q['id'] for q in data['questions']], list(bridge.LINKS))
        self.assertEqual(data['metadata']['initialQuestionIds'], list(bridge.LINKS))
        unit = next(u for u in json.loads(bridge.COURSE.read_text(encoding='utf8')
                    .split('window.ENGLISH = ')[1].strip().removesuffix(';')) if u['id'] == 'B04')
        for raw, q in zip([unit['diagnosis'], *unit['levels'], *unit['exam']], data['questions']):
            self.assertEqual(q['prompt'], raw['prompt'])
            self.assertEqual(q['answerId'], 'AB'[raw['answer']])
            for j, choice in enumerate(q['options']):
                self.assertEqual(choice['text'], raw['options'][j])
                self.assertEqual(choice['explanation'], raw['why'] if j == raw['answer'] else raw['trap'])

    def test_merge_and_references(self):
        base = fixture()
        original = copy.deepcopy(base)
        data = bridge.bank(base)
        self.assertEqual(base, original)
        self.assertEqual(data['questions'][:68], original['questions'])
        self.assertEqual(len(data['questions']), 77)
        self.assertNotIn('testNote', data['metadata'])
        self.assertEqual(data['metadata']['roundSize'], 10)
        by_id = {q['id']: q for q in data['questions']}
        self.assertEqual(len(by_id), 77)
        self.assertEqual(by_id['B04-L2']['variantGroupId'], 'be_plural_head')
        self.assertEqual(by_id['B04-T1']['variantGroupId'], 'be_pronoun_agreement')
        for q in data['questions'][-9:]:
            self.assertTrue(q['variantQuestionIds'])
            for ref in q['variantQuestionIds']:
                self.assertNotEqual(ref, q['id'])
                for key in ('knowledgePointId', 'variantGroupId'):
                    self.assertEqual(q[key], by_id[ref][key])

    def test_reject_unsupported_inputs(self):
        for patch in ({'id': 'B04-T3'}, {'id': 'sample-1'}, {'answerId': '?'},
                      {'variantQuestionIds': ['unknown']}, {'unitId': 'other'},
                      {'prompt': bridge.new_questions()[2]['prompt']}, {'options': []}):
            with self.subTest(field=next(iter(patch))):
                base = fixture()
                base['questions'][0].update(patch)
                with self.assertRaises(ValueError):
                    bridge.bank(base)
        with self.assertRaises(ValueError):
            bridge.bank({'questions': []})
        base = fixture()
        for q in base['questions']:
            q['variantGroupId'] = 'other'
        with self.assertRaises(ValueError):
            bridge.bank(base)

    def test_files_are_local_and_exclusive(self):
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            src = folder / 'base.json'
            src.write_text(json.dumps(fixture()), encoding='utf8')
            before = src.read_bytes()
            out = folder / 'out.json'
            bridge.main(['--base', str(src), '-o', str(out)])
            self.assertEqual(len(json.loads(out.read_text(encoding='utf8'))['questions']), 77)
            if os.name == 'posix':
                self.assertEqual(out.stat().st_mode & 0o077, 0)
            with self.assertRaises(FileExistsError):
                bridge.write_new(src, 'x')
            with self.assertRaises(FileExistsError):
                bridge.write_new(out, 'x')
            repo = folder / 'tree'
            repo.mkdir()
            (repo / '.git').touch()
            with self.assertRaises(ValueError):
                bridge.write_new(repo / 'bad.json', 'x')
            if os.name == 'posix':
                link = folder / 'link'
                link.symlink_to(repo, target_is_directory=True)
                with self.assertRaises(ValueError):
                    bridge.write_new(link / 'bad.json', 'x')
                alias = folder / 'alias'
                alias.symlink_to(src)
                with self.assertRaises(FileExistsError):
                    bridge.write_new(alias, 'x')
            self.assertFalse((repo / 'bad.json').exists())
            self.assertEqual(before, src.read_bytes())
            result = subprocess.run([sys.executable, '-B', bridge.__file__, '--base', str(src)], capture_output=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual(result.stdout, b'')


@unittest.skipUnless(os.getenv('ENGLISH_PROTOTYPE_DIR'), '缺外置原型，跳过真实界面验证')
class PrototypeTests(unittest.TestCase):
    def test_live_import_and_two_rounds(self):
        from playwright.sync_api import sync_playwright

        root = Path(os.environ['ENGLISH_PROTOTYPE_DIR'])
        src = root / 'question-bank.example.json'
        before = src.read_bytes()
        with TemporaryDirectory() as tmp:
            exported = Path(tmp) / 'practice.json'
            bridge.main(['--base', str(src), '-o', str(exported)])
            merged = json.loads(exported.read_text(encoding='utf8'))
        self.assertEqual(src.read_bytes(), before)
        self.assertTrue(merged['questions'][:68] == json.loads(before)['questions'])
        question_map = {q['id']: q for q in merged['questions']}
        self.assertEqual(len(question_map), 77)
        # No service, no network and no persistent browser profile. Only these three
        # authorised static assets can be loaded. The bank is pasted into the import UI.
        files = {'index.html': 'text/html', 'app.js': 'application/javascript', 'styles.css': 'text/css'}
        origin = 'http://prototype.test/'

        def serve(route):
            path = route.request.url.removeprefix(origin)
            if path not in files:
                return route.abort()
            route.fulfill(body=(root / path).read_bytes(), content_type=files[path] + '; charset=utf-8')

        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),
                                         headless=True)
            page = browser.new_page(viewport={'width': 390, 'height': 844}, service_workers='block')
            page.route('**/*', serve)
            page.set_default_timeout(6000)
            page.goto(origin + 'index.html')

            def session():
                return page.evaluate("JSON.parse(localStorage.getItem('grade7-english-practice-v2')).session")

            page.click('#open-import')
            for data, count in ((bridge.bank(), 9), (merged, 77)):
                page.fill('#json-input', json.dumps(data, ensure_ascii=False))
                page.click('#validate-import')
                self.assertIn(f'校验通过：{count} 道题', page.inner_text('#import-message'))
            page.click('#close-import')
            page.click('#start-practice')
            first = [item['id'] for item in session()['sequence']]
            self.assertEqual(first, merged['metadata']['initialQuestionIds'])
            self.assertEqual(first[:9], list(bridge.LINKS))
            for number in (1, 2):
                for i in range(10):
                    state = session()
                    self.assertEqual((state['round'], state['position']), (number, i))
                    q = question_map[state['sequence'][i]['id']]
                    choice = next(o for o in q['options'] if (o['id'] == q['answerId']) == (number == 2))
                    page.click(f'.option-button[data-option-id="{choice["id"]}"]')
                    page.click('#submit-answer')
                    self.assertTrue(page.is_visible('#feedback'))
                    page.click('#submit-answer')
                if number == 1:
                    state = session()
                    self.assertEqual(state['stage'], 'plan')
                    second = state['sequence']
                    self.assertEqual(len({item['id'] for item in second}), 10)
                    self.assertEqual({item['fromQuestionId'] for item in second}, set(first))
                    for item in second:
                        self.assertNotIn(item['id'], first)
                        self.assertEqual(item['reason'], 'wrong_variant')
                        for key in ('knowledgePointId', 'variantGroupId'):
                            self.assertEqual(question_map[item['id']][key], question_map[item['fromQuestionId']][key])
                    page.click('#start-next-round')
            final = session()
            self.assertTrue(final['finished'])
            self.assertEqual(len(final['answers']), 20)
            self.assertEqual(sum(x['correct'] for x in final['answers'].values()), 10)
            self.assertTrue(page.is_visible('#result-view'))
            browser.close()


if __name__ == '__main__':
    unittest.main()

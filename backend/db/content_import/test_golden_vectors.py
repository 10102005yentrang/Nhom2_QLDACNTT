"""Golden vector dùng chung cho importer (Python) và backend (JavaScript); nội dung tự viết.

Phía Python kiểm ở file này. Phía JavaScript: backend/test/stage5-golden.test.js đọc cùng file JSON,
gửi "input"/"value" như bài làm của học sinh và so với "expected" do importer lưu vào answer_key.
Đổi hàm norm/encode hoặc thêm ca: sửa JSON rồi chạy "python test_golden_vectors.py --write" để
sinh lại mọi "expected", xem lại diff trước khi lưu.
"""
import json, sys, unittest
from pathlib import Path
from import_content import Invalid, encode, norm

PATH = Path(__file__).with_name('golden_vectors.json')


def attempt(function, *args):
    """Giá trị chuẩn hóa, hoặc None khi importer từ chối."""
    try:
        return function(*args)
    except Invalid:
        return None


def expected(section, item):
    if section in ('text', 'text_not_equal'):
        return attempt(norm, item['input'])
    if section == 'id_sets':
        inp = {'type': 'MULTI_CHOICE', 'choices': [{'id': x} for x in item['choices']], 'min_selected': 1}
        result = attempt(encode, 'UNORDERED_ID_SET', item['value'], inp)
    else:
        inp = {'type': 'MULTI_FIELD', 'fields': [{'id': x} for x in item['fields']]}
        result = attempt(encode, 'NORMALIZED_FIELDS', item['value'], inp)
    return result and result[0]


class TestGoldenVectors(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(PATH.read_text(encoding='utf-8'))

    def test_expected_matches_importer(self):
        for section, items in self.data['vectors'].items():
            for item in items:
                with self.subTest(section=section, name=item['name']):
                    self.assertEqual(item['expected'], expected(section, item))

    def test_not_equal_pairs(self):
        # "other" là đáp án đã chuẩn hóa mà "input" KHÔNG được khớp.
        for item in self.data['vectors']['text_not_equal']:
            with self.subTest(name=item['name']):
                self.assertEqual(item['other'], norm(item['other']))
                self.assertNotEqual(item['other'], item['expected'])

    def test_names_unique(self):
        for section, items in self.data['vectors'].items():
            self.assertEqual(len({x['name'] for x in items}), len(items), section)


def write():
    data = json.loads(PATH.read_text(encoding='utf-8'))
    for section, items in data['vectors'].items():
        for item in items:
            item['expected'] = expected(section, item)
    # ensure_ascii: ký tự vô hình và dấu tổ hợp phải nhìn thấy được trong diff.
    PATH.write_text(dump(data), encoding='utf-8', newline='\n')


def dump(data):
    lines = ['{', f'  "about": {json.dumps(data["about"])},', '  "vectors": {']
    sections = list(data['vectors'].items())
    for index, (section, items) in enumerate(sections):
        lines.append(f'    "{section}": [')
        lines += [f'      {json.dumps(x)}' + (',' if i < len(items) - 1 else '') for i, x in enumerate(items)]
        lines.append('    ]' + (',' if index < len(sections) - 1 else ''))
    return '\n'.join([*lines, '  }', '}', ''])


if __name__ == '__main__':
    if '--write' in sys.argv:
        write()
    else:
        unittest.main()

"""Nhận tập sách từ tên thư mục trong kho audio. Tên file tự đặt."""
import tempfile, unicodedata, unittest, zipfile
from pathlib import Path

from resource_review import archive_inventory, folder_volume


def inventory(names, tracks=('V1-TR02', 'V2-TR02')):
    content = {'resources': [dict(media_code=code, media_type='AUDIO', track_code=code) for code in tracks]}
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder) / 'test.zip'
        with zipfile.ZipFile(path, 'w') as z:
            for name in names: z.writestr(name, b'synthetic')
        report = archive_inventory(path, content)
    return {x['media_code']: (sorted(x['candidate_members']), x['status']) for x in report['tracks']}


class TestFolderVolume(unittest.TestCase):
    def test_same_track_number_in_two_volumes(self):
        found = inventory(['Audio/HK1/Track 02.mp3', 'Audio/HK2/Track 02.mp3'])
        self.assertEqual(found['V1-TR02'], (['Audio/HK1/Track 02.mp3'], 'CANDIDATE_ONLY'))
        self.assertEqual(found['V2-TR02'], (['Audio/HK2/Track 02.mp3'], 'CANDIDATE_ONLY'))

    def test_vietnamese_folder_in_both_unicode_forms(self):
        for form in ('NFC', 'NFD'):
            with self.subTest(form=form):
                one, two = (unicodedata.normalize(form, f'Tập {n}/02.mp3') for n in (1, 2))
                self.assertEqual(inventory([one, two]), {'V1-TR02': ([one], 'CANDIDATE_ONLY'), 'V2-TR02': ([two], 'CANDIDATE_ONLY')})

    def test_unknown_or_contradictory_volume_stays_a_candidate(self):
        for name in ('Track 02.mp3', 'Audio/Track 02.mp3', 'HK1/Tap 2/Track 02.mp3'):
            with self.subTest(name=name):
                self.assertEqual(inventory([name]), {code: ([name], 'CANDIDATE_ONLY') for code in ('V1-TR02', 'V2-TR02')})

    def test_only_the_other_volume(self):
        self.assertEqual(inventory(['HK2/Track 02.mp3'], ['V1-TR02']), {'V1-TR02': ([], 'UNRESOLVED')})

    def test_folder_names(self):
        cases = {
            'hk1/a.mp3': 1, 'HK_02/a.mp3': 2, 'TẬP 1/a.mp3': 1, 'tap-2/x/a.mp3': 2, 'HK1/Tập 1/a.mp3': 1,
            'HK1/HK2/a.mp3': None, 'HK12/a.mp3': None, 'HK3/a.mp3': None, 'Bài tập 1/a.mp3': None, 'HK1.mp3': None, 'x/Tập 2.mp3': None, 'Unit 2/a.mp3': None,
        }
        for name, volume in cases.items():
            with self.subTest(name=name): self.assertEqual(folder_volume(name), volume)


if __name__ == '__main__':
    unittest.main(verbosity=2)

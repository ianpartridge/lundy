import hashlib
import json
from pathlib import Path
import struct
import unittest

import numpy as np


class AerialCoverage(unittest.TestCase):
    def test_pyramid(self):
        root = Path('public/terrain/aerial')
        manifest = json.loads((root/'manifest.json').read_text())
        self.assertEqual(manifest['grid'],json.loads((root.parent/'manifest.json').read_text())['file'])
        for key,name in manifest['tiles'].items():
            with self.subTest(tile=key):
                data = (root/name).read_bytes()
                self.assertEqual(name,key+'-'+hashlib.sha256(data).hexdigest()[:12]+'.ktx2')
                self.assertEqual(data[:12],b'\xabKTX 20\xbb\r\n\x1a\n')
                self.assertEqual(struct.unpack_from('<II',data,20),(1024,1024))
                self.assertEqual(struct.unpack_from('<I',data,40)[0],11)
        island = root.parent/'island'
        for patch in json.loads((island/'manifest.json').read_text())['tiles']:
            heights = np.fromfile(island/patch['file'],'<i2').reshape(patch['height'],patch['width'])
            for row in range(0,patch['height']-1,96):
                for col in range(0,patch['width']-1,96):
                    if heights[row:row+97,col:col+97].max() < -120:
                        continue
                    for level in range(6):
                        x = (patch['col']*4+col)//(96<<level)
                        y = (patch['row']*4+row)//(96<<level)
                        key = f'{level}-{x}-{y}'
                        self.assertTrue(key in manifest['tiles'],key)

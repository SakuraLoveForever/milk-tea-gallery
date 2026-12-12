"""The acceptance server exposes dist only and honors GitHub Pages-like base paths."""

import socket
import unittest
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import urlopen

from run import static_server


class StaticServerTests(unittest.TestCase):
    def test_subpath_and_shutdown(self):
        with static_server('/milk-tea-gallery/') as base:
            port = urlsplit(base).port
            with urlopen(base) as response:
                self.assertEqual(response.status, 200)
                self.assertIn('一口好心情', response.read().decode('utf8'))
            with urlopen(base + 'data.mjs') as response:
                self.assertIn(response.headers.get_content_type(), ['text/javascript', 'application/javascript'])
            origin = base.removesuffix('milk-tea-gallery/')
            for url in [origin, origin + 'sources/tencent-ratings-2026-12-03.json', base + '../sources/tencent-ratings-2026-12-03.json', base + 'README.md']:
                with self.assertRaises(HTTPError) as error:
                    urlopen(url)
                self.assertEqual(error.exception.code, 404)
                error.exception.close()
        with socket.socket() as connection:
            self.assertNotEqual(connection.connect_ex(('127.0.0.1', port)), 0)

    def test_root_mount(self):
        with static_server('/') as base:
            with urlopen(base + 'data.json') as response:
                self.assertEqual(response.status, 200)


if __name__ == '__main__':
    unittest.main()

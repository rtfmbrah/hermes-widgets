import importlib.util
import unittest
from urllib.parse import urlparse
from pathlib import Path


SCRIPT = Path(__file__).resolve().parents[1] / 'skills/hermes-widget-library/scripts/check-widget.py'
SPEC = importlib.util.spec_from_file_location('check_widget', SCRIPT)
CHECK = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CHECK)


class WidgetNetworkTests(unittest.TestCase):
    def test_allowed_hosts_are_opt_in_and_exact(self):
        urls = [
            'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/1/1/1',
            'https://photon.komoot.io/api/',
            'https://nominatim.openstreetmap.org/search?q=clinic',
            'https://routing.openstreetmap.de/route',
            'https://api.transitous.org/api/v1/plan',
        ]
        data = {'innerWidth': 960, 'external': urls, 'external_initial': urls[:1]}
        offline, _ = CHECK.summarize_view('desktop', data, 450, 600)
        self.assertIn('external HTTP resources', offline[0])
        online, notes = CHECK.summarize_view('desktop', data, 450, 600, allow_network=True)
        self.assertEqual([], online)
        for url in urls:
            self.assertIn(urlparse(url).hostname, notes[0])
        for host in ('server.arcgisonline.com.example.com', 'basemaps.cartocdn.com', 'nominatim.openstreetmap.org.example.com', 'tile.openstreetmap.org'):
            with self.subTest(host=host):
                data['external'] = [*urls, f'https://{host}/request']
                online, _ = CHECK.summarize_view('desktop', data, 450, 600, allow_network=True)
                self.assertIn(host, online[0])

    def test_only_basemap_requests_are_allowed_before_interaction(self):
        urls = ['https://server.arcgisonline.com/tile', 'https://nominatim.openstreetmap.org/search?q=clinic']
        data = {'innerWidth': 960, 'external': urls, 'external_initial': urls}
        failures, _ = CHECK.summarize_view('desktop', data, 450, 600, allow_network=True)
        self.assertIn('nominatim.openstreetmap.org', failures[0])

    def test_external_code_and_style_are_still_rejected(self):
        for html in (
            '<script src=https://server.arcgisonline.com/script.js></script>',
            '<link rel=stylesheet href="//server.arcgisonline.com/style.css">',
            '<style>@import "https://server.arcgisonline.com/style.css";</style>',
            '<style>@import url(//server.arcgisonline.com/style.css);</style>',
            '<style>@import url(https://fonts.googleapis.com/css);</style>',
        ):
            with self.subTest(html=html):
                self.assertTrue(CHECK.lint_built_html(html))

if __name__ == '__main__':
    unittest.main()
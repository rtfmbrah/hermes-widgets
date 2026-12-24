import importlib.util
import unittest
from pathlib import Path


SCRIPT = Path(__file__).resolve().parents[1] / 'skills/hermes-widget-library/scripts/check-widget.py'
SPEC = importlib.util.spec_from_file_location('check_widget', SCRIPT)
CHECK = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CHECK)


class WidgetNetworkTests(unittest.TestCase):
    def test_allowed_hosts_are_opt_in_and_exact(self):
        urls = ['https://tile.openstreetmap.org/1/1/1.png', 'http://nominatim.openstreetmap.org/search']
        data = {'innerWidth': 960, 'external': urls}
        offline, _ = CHECK.summarize_view('desktop', data, 450, 600)
        self.assertIn('external HTTP resources', offline[0])
        online, notes = CHECK.summarize_view('desktop', data, 450, 600, allow_network=True)
        self.assertEqual([], online)
        self.assertIn('tile.openstreetmap.org', notes[0])
        data['external'].append('https://tile.openstreetmap.org.example.com/image')
        online, _ = CHECK.summarize_view('desktop', data, 450, 600, allow_network=True)
        self.assertIn('tile.openstreetmap.org.example.com', online[0])

    def test_external_code_and_style_are_still_rejected(self):
        for html in (
            '<script src=https://tile.openstreetmap.org/script.js></script>',
            '<link rel=stylesheet href="//tile.openstreetmap.org/style.css">',
            '<style>@import "https://tile.openstreetmap.org/style.css";</style>',
            '<style>@import url(//tile.openstreetmap.org/style.css);</style>',
            '<style>@import url(https://fonts.googleapis.com/css);</style>',
        ):
            with self.subTest(html=html):
                self.assertTrue(CHECK.lint_built_html(html))

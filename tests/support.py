"""Shared local configuration. Individual browser tests still work against port 4173."""

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = os.environ.get('TEA_GALLERY_BASE_URL', 'http://127.0.0.1:4173/').rstrip('/') + '/'
E = Path(os.environ.get('TEA_GALLERY_EVIDENCE', ROOT / 'evidence')).resolve()
E.mkdir(parents=True, exist_ok=True)
BROWSER = os.environ.get('TEA_GALLERY_BROWSER', 'C:/Program Files/Google/Chrome/Application/chrome.exe')


def launch_browser(playwright):
    return playwright.chromium.launch(executable_path=BROWSER, headless=True)

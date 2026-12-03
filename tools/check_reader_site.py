#!/usr/bin/env python3
"""Check reader-facing navigation and docket counts against the source records."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
from collections import Counter
import json
import re

ROOT = Path(__file__).resolve().parents[1]

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.ids = []
        self.links = []
        self.feed(path.read_text(encoding='utf-8'))
    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        if 'id' in data:
            self.ids.append(data['id'])
        for key in ('href', 'src'):
            if key in data:
                self.links.append(data[key])

pages = [ROOT / 'index.html', ROOT / 'dockets/index.html', ROOT / 'methods/index.html', ROOT / 'actions/index.html']
pages += sorted((ROOT / 'dockets').glob('*/index.html'))
pages += sorted((ROOT / 'briefings').glob('*/*/index.html'))
pages += sorted((ROOT / 'monitors').glob('**/index.html'))
cache = {}
def parsed(path):
    if path not in cache:
        cache[path] = Page(path)
    return cache[path]

for page in pages:
    tree = parsed(page)
    duplicates = [key for key, n in Counter(tree.ids).items() if n > 1]
    assert not duplicates, f'{page}: duplicate IDs: {duplicates}'
    for link in tree.links:
        url = urlsplit(link)
        if url.scheme or url.netloc or link.startswith('//'):
            continue
        target = (ROOT / url.path.lstrip('/')) if url.path.startswith('/') else (page.parent / url.path if url.path else page)
        if target.is_dir():
            target = target / 'index.html'
        assert target.exists(), f'{page}: missing {link}'
        if url.fragment and target.suffix.lower() in ('.html', '.htm'):
            assert unquote(url.fragment) in parsed(target).ids, f'{page}: missing anchor {link}'

catalog = (ROOT / 'dockets/index.html').read_text(encoding='utf-8')
records = {p.parent.name: json.loads(p.read_text(encoding='utf-8')) for p in (ROOT / 'dockets').glob('*/docket-summary.json')}
cards = re.findall(r'<article\b[^>]*\bdata-docket\b.*?</article>', catalog, re.S)
assert len(cards) == len(records), f'{len(cards)} catalog cards for {len(records)} docket records'
seen = set()
for card in cards:
    match = re.search(r'href="/dockets/([^/]+)/"', card)
    assert match, 'Docket card has no stable docket link'
    slug = match.group(1)
    assert slug in records and slug not in seen, f'Unknown or repeated docket: {slug}'
    seen.add(slug)
    for count in re.findall(r'>(\d+) claims<', card):
        assert int(count) == len(records[slug]['claims']), f'{slug}: stale card count'
assert seen == set(records), 'Some docket records are absent from the catalog'
total = sum(len(record['claims']) for record in records.values())
assert re.search(rf'<dd>\s*{total}\s+public claim records\s*</dd>', catalog), 'Docket catalog claim total is stale'
home = (ROOT / 'index.html').read_text(encoding='utf-8')
for card in re.findall(r'<article\b.*?</article>', home, re.S):
    match = re.search(r'href="/dockets/([^/]+)/"', card)
    if match and match.group(1) in records:
        for count in re.findall(r'>(\d+) claims<', card):
            assert int(count) == len(records[match.group(1)]['claims']), f'{match.group(1)}: stale homepage count'
print(f'PASS: links and IDs in {len(pages)} pages; {len(cards)} dockets and {total} claims agree with JSON records.')

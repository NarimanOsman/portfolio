"""List the translatable strings in templates/ the way Django sees them (msgids).

Windows has no gettext `xgettext`, so `makemessages` can't run; this mirrors it for the
tags this project uses: {% translate "..." %} and {% blocktranslate [trimmed] %}...{% endblocktranslate %}.

Usage:  python scripts/extract_strings.py            -> prints JSON list of msgids
        python scripts/extract_strings.py --missing  -> msgids with no French or Arabic translation
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

TRANSLATE = re.compile(r"""{%\s*(?:translate|trans)\s+("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')(?:\s+as\s+\w+)?\s*%}""")
BLOCK = re.compile(r"{%\s*(?:blocktranslate|blocktrans)(?P<args>[^%]*)%}(?P<body>.*?){%\s*(?:endblocktranslate|endblocktrans)\s*%}", re.S)


def block_msgid(args, body):
    msgid = body.replace('%', '%%')
    msgid = re.sub(r'{{\s*(\w+)\s*}}', r'%(\1)s', msgid)
    if 'trimmed' in args.split():
        msgid = re.sub(r'\s*\n\s*', ' ', msgid.strip())
    return msgid


def extract():
    seen, order = set(), []
    for path in sorted((ROOT / 'templates').glob('*.html')):
        src = path.read_text(encoding='utf-8')
        found = []
        for m in TRANSLATE.finditer(src):
            lit = m.group(1)[1:-1].replace('\\"', '"').replace("\\'", "'")
            found.append((m.start(), lit.replace('%', '%%')))
        for m in BLOCK.finditer(src):
            found.append((m.start(), block_msgid(m.group('args'), m.group('body'))))
        for _, msgid in sorted(found):
            if msgid not in seen:
                seen.add(msgid)
                order.append(msgid)
    return order


def po_msgids(lang):
    po = ROOT / 'locale' / lang / 'LC_MESSAGES' / 'django.po'
    if not po.exists():
        return set()
    sys.path.insert(0, str(ROOT / 'scripts'))
    from compile_translations import parse_po
    return {k for k, v in parse_po(po).items() if k and v}


if __name__ == '__main__':
    ids = extract()
    if '--missing' in sys.argv:
        for lang in ('fr', 'ar'):
            have = po_msgids(lang)
            missing = [i for i in ids if i not in have]
            print(f'{lang}: {len(missing)} missing of {len(ids)}')
            for i in missing:
                print('   ', i[:100])
    else:
        print(json.dumps(ids, ensure_ascii=False, indent=0))

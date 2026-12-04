"""Compile locale/*/LC_MESSAGES/django.po into django.mo without GNU gettext.

Django's `compilemessages` needs the gettext `msgfmt` tool, which Windows
doesn't have. This does the same job for the simple .po files in this project.

Usage:  python scripts/compile_translations.py
Commit the resulting .mo files: Vercel serves them as-is.
"""
import ast
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def parse_po(path):
    messages, msgid, msgstr, section, fuzzy = {}, None, None, None, False

    def flush():
        if msgid is not None and msgstr is not None and not fuzzy:
            if msgid == '' or msgstr != '':
                messages[msgid] = msgstr

    for raw in path.read_text(encoding='utf-8').splitlines():
        line = raw.strip()
        if line.startswith('#,') and 'fuzzy' in line:
            fuzzy = True
        elif line.startswith('msgid '):
            flush()
            msgid, msgstr, section = ast.literal_eval(line[6:]), None, 'id'
        elif line.startswith('msgstr '):
            msgstr, section = ast.literal_eval(line[7:]), 'str'
        elif line.startswith('"'):
            if section == 'id':
                msgid += ast.literal_eval(line)
            elif section == 'str':
                msgstr += ast.literal_eval(line)
        elif not line:
            flush()
            msgid = msgstr = section = None
            fuzzy = False
    flush()
    return messages


def write_mo(messages, path):
    keys = sorted(messages)
    ids = [k.encode('utf-8') for k in keys]
    strs = [messages[k].encode('utf-8') for k in keys]
    n = len(keys)
    header_size = 7 * 4
    ids_table = header_size
    strs_table = ids_table + n * 8
    data_start = strs_table + n * 8

    offsets, blob = [], b''
    for s in ids:
        offsets.append((len(s), data_start + len(blob)))
        blob += s + b'\0'
    str_offsets = []
    for s in strs:
        str_offsets.append((len(s), data_start + len(blob)))
        blob += s + b'\0'

    out = struct.pack('<7I', 0x950412DE, 0, n, ids_table, strs_table, 0, 0)
    out += b''.join(struct.pack('<2I', *o) for o in offsets)
    out += b''.join(struct.pack('<2I', *o) for o in str_offsets)
    out += blob
    path.write_bytes(out)


if __name__ == '__main__':
    for po in sorted((ROOT / 'locale').glob('*/LC_MESSAGES/*.po')):
        msgs = parse_po(po)
        write_mo(msgs, po.with_suffix('.mo'))
        print(f'{po.relative_to(ROOT)}: {len(msgs) - (1 if "" in msgs else 0)} messages')

# Footnotes of the WHO IPC minimum-requirements tools (secondary and tertiary), read from the PDF text.
import re
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # amr-tools-compendium-src
TEXT = os.environ.get('AMR_TEXT', os.path.join(ROOT, 'sources', 'text'))  # pdftotext output (checks/make_text.py)
def footnotes(path):
    lines = open(path, encoding='utf-8').read().split('\n')
    notes, cur = {}, None
    for ln in lines:
        s = ln.strip()
        m = re.match(r'^(\d{1,2}) (\S.*)$', s)
        if m and (cur is None or int(m.group(1)) == cur + 1 or int(m.group(1)) not in notes) and not re.match(r'^\d{1,2} (of|beds|meters|users)\b', s):
            n = int(m.group(1))
            if n not in notes and (cur is None or n > cur):
                cur = n; notes[n] = m.group(2); continue
        if cur is not None:
            if not s or s.startswith('ASSESSMENT TOOL') or s.startswith('Assessment tool on') or re.fullmatch(r'\d+', s) or s in ('Question', 'Yes/No', 'Comments') or s.startswith('Core component') or re.match(r'^\d+\. ', s):
                cur_done = True; cur = cur if False else cur; 
                notes.setdefault('_end', set()).add(cur); cur_closed = cur; cur = cur  # keep number for ordering
                continue
            if cur not in notes.get('_end', set()):
                notes[cur] += ' ' + s
    notes.pop('_end', None)
    return {k: re.sub(r'\s+', ' ', v).replace('- ', '-').strip() for k, v in notes.items()}
if __name__ == '__main__':
    for f in ['WHO_IPC_MR_Tool_Secondary_2023', 'WHO_IPC_MR_Tool_Tertiary_2023']:
        fn = footnotes(os.path.join(TEXT, f + '.txt'))
        print('=====', f, sorted(fn))
        for k in sorted(fn): print(k, '|', fn[k][:230])

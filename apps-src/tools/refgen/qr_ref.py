# Reference QR codes from the python-qrcode library (pip install qrcode): python3 -I tools/refgen/qr_ref.py > tests/ref/qr.json
# Each text at every mask, byte mode, level M, in the smallest version that holds it. A row of the pattern is a hexadecimal number.
# The segno library is no reference here: it adds a byte of zeros before the filling, which readers ignore.
import json, sys
from importlib.metadata import version
import qrcode
from qrcode.util import QRData, MODE_8BIT_BYTE
BASE = 'https://dr-abhishekpanda-cm.app/research-app/#/test?c='
TEXTS = ['A', 'Hello, world!', 'https://example.org', BASE + '0A2K9QXP4D7M', BASE + 'ZZZZZZZZZZZ0&min=45', 'x' * 62, 'x' * 63, 'y' * 84, 'y' * 85, 'z' * 107, 'q' * 123, 'w' * 153, 'v' * 181, 'u' * 213, 'ସୁନ୍ଦରଗଡ଼ ₹ 85']
out = []
for t in TEXTS:
    for m in range(8):
        q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, mask_pattern=m, border=0)
        q.add_data(QRData(t.encode('utf-8'), mode=MODE_8BIT_BYTE))
        q.make(fit=True)
        out.append({'text': t, 'version': q.version, 'mask': m, 'rows': [format(int(''.join('1' if c else '0' for c in row), 2), 'x') for row in q.get_matrix()]})
json.dump({'source': 'python-qrcode ' + version('qrcode'), 'cases': out}, sys.stdout, ensure_ascii=False, separators=(',', ':'))

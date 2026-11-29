import sys
# Decode text whose glyphs are shifted by -29 code points (common in PDFs with subset fonts)
def dec(s):
    out=[]
    for ch in s:
        o=ord(ch)
        if 0x21 <= o <= 0x5d:   # shifted printable range
            out.append(chr(o+29))
        else:
            out.append(ch)
    return ''.join(out)
path, a, b = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
lines=open(path,encoding='utf-8',errors='replace').read().split('\n')[a-1:b]
for l in lines:
    if l.strip():
        print(dec(l))

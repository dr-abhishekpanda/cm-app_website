# Makes the text files the fidelity checks read, from the publishers' PDFs, with poppler's pdftotext.
# Usage: AMR_SOURCES=<folder with the PDFs> AMR_TEXT=<output folder> python3 checks/make_text.py
# Defaults: sources/ and sources/text/ inside amr-tools-compendium-src (both ignored by git).
import os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SOURCES = os.environ.get('AMR_SOURCES', os.path.join(ROOT, 'sources'))
TEXT = os.environ.get('AMR_TEXT', os.path.join(ROOT, 'sources', 'text'))

# Name the checks use -> (PDF file name, style)
# style 'a' (check_ipcaf.py, check_others.py): NAME.txt from pdftotext -layout, NAME_raw.txt from plain pdftotext
# style 'b' (the other checks): NAME.txt from plain pdftotext, NAME.layout.txt from pdftotext -layout
FILES = {
    'WHO_IPCAF_2018_UWmirror': ('WHO_IPCAF_2018_UWmirror.pdf', 'a'),
    'WHO_IPC_MR_Tool_Primary_2023': ('WHO_IPC_MR_Tool_Primary_2023.pdf', 'a'),
    'WHO_AMS_Toolkit_LMIC_2019': ('WHO_AMS_Toolkit_LMIC_2019.pdf', 'a'),
    'WHO_SSC_Implementation_Manual_2009': ('WHO_SSC_Implementation_Manual_2009.pdf', 'a'),
    'UKHSA_SSTF_Prescriber_Checklist_2023': ('UKHSA_SSTF_Prescriber_Checklist_2023.pdf', 'a'),
    'AHRQ_Four_Moments_2019': ('AHRQ_Four_Moments_2019.pdf', 'a'),
    'NCDC_amr19': ('NCDC_amr19.pdf', 'a'),
    'WHO_IPC_MR_Tool_Secondary_2023': ('WHO_IPC_MR_Tool_Secondary_2023.pdf', 'b'),
    'WHO_IPC_MR_Tool_Tertiary_2023': ('WHO_IPC_MR_Tool_Tertiary_2023.pdf', 'b'),
    'UKHSA_IVOS_Decision_Aid_Adults': ('UKHSA_IVOS_Decision_Aid_Adults.pdf', 'b'),
    'UKHSA_IVOS_Decision_Aid_Paediatrics': ('UKHSA_IVOS_Decision_Aid_Paediatrics.pdf', 'b'),
    'Global-Stewardship-Tool-508': ('Global-Stewardship-Tool-508.pdf', 'b'),
    'Global-Stewardship-Tool-Scoring-Guide-508': ('Global-Stewardship-Tool-Scoring-Guide-508.pdf', 'b'),
    'Core-Elements-Outpatient-Appendix-B-508': ('Core-Elements-Outpatient-Appendix-B-508.pdf', 'b'),
    'TrACSS_cover_letter_introduction_and_questionnaire_10.0_2026_EN': ('TrACSS_cover_letter_introduction_and_questionnaire_10.0_2026_EN.pdf', 'b'),
    'pulcini': ('Developing-core-elements-and-checklist-items-for-g.pdf', 'b'),
}

def find(name):
    for dp, _, fs in os.walk(SOURCES):
        if name in fs: return os.path.join(dp, name)

def run(args, out):
    subprocess.run(['pdftotext', '-q'] + args + [out[0], out[1]], check=True)

os.makedirs(TEXT, exist_ok=True)
missing = []
for name, (pdf, style) in FILES.items():
    p = find(pdf)
    if not p: missing.append(pdf); continue
    if style == 'a':
        run(['-layout'], (p, os.path.join(TEXT, name + '.txt')))
        run([], (p, os.path.join(TEXT, name + '_raw.txt')))
    else:
        run([], (p, os.path.join(TEXT, name + '.txt')))
        run(['-layout'], (p, os.path.join(TEXT, name + '.layout.txt')))
print('wrote', len(FILES) - len(missing), 'of', len(FILES), 'into', TEXT)
if missing: print('not found in', SOURCES + ':', ', '.join(missing)); sys.exit(1)

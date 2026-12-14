# 형용사 비교급·최상급 (직접 정리한 규칙) — build.py 에서 불러 써요.
import re
IRR = {'shy': ('shyer', 'shyest'), 'good': ('better', 'best'), 'bad': ('worse', 'worst'), 'little': ('less', 'least'), 'ill': ('worse', 'worst'), 'far': ('farther', 'farthest')}
ER = set('''new great long old big high young small large nice late low short easy clear fine strong hot cool fast poor simple safe deep dark cold funny
fair quick clean heavy wide rich sweet sick fat slow sad fresh smart weird healthy wild proud lucky rare tough busy dry mad flat cheap warm soft cute
quiet strange tiny bright tight dirty calm wet broad loud tall rough sharp thin loose thick hungry plain odd ugly smooth narrow silly steady lonely rude
strict gentle clever shy mild pale neat steep sour noisy windy cloudy tidy crisp keen happy kind wise brave full hard true free dull
shallow friendly lovely angry scary sunny crazy pretty easy empty green weak lazy bold fancy unhappy thirsty lively spicy pure brief'''.split())
NONE = set('''other first right last best same used better own next second left public national general united whole working single lost wrong
human international political available final former current main military dead alone medical original worth official central chief economic
involved related born entire financial foreign legal daily missing married specific double western female previous additional extra annual civil
worst commercial latest senior supposed closed male worse broken primary northern religious royal southern digital separate prime eastern fellow
cultural nuclear electric initial joint industrial environmental fixed domestic historical minimum native illegal scientific internal equal urban
fake corporate mixed false opposite giant medium unable maximum academic weekly pregnant electronic absolute unknown ultimate immediate musical
equivalent visual junior temporary everyday naked comic spiritual subsequent asleep automatic instant ethnic wooden underground disabled frozen
outer artificial outdoor homeless consecutive awake abstract indoor unemployed okay alright perfect amazing awesome huge massive enormous vast
fantastic terrific excellent incredible unbelievable outstanding extraordinary impossible unique alive blind dead super due ready able favorite
black white red blue brown pink grey yellow purple former regional upper raw following major minor spare nearby blank inevitable ideal definite classic correct complete actual mental physical local social mobile particular various possible sorry glad likely certain sure real dear injured unconscious elderly slight sufficient'''.split())
def er(a):
    if a.endswith('e'): return a + 'r', a + 'st'
    if re.search(r'[^aeiou]y$', a): return a[:-1] + 'ier', a[:-1] + 'iest'
    if re.search(r'(^|[^aeiou])[aeiou][bdgmnpt]$', a) and len(a) <= 4: return a + a[-1] + 'er', a + a[-1] + 'est'
    return a + 'er', a + 'est'
def forms(a):
    """(비교급, 최상급, 종류) 종류: irr / er / more / none"""
    if a in IRR: return IRR[a] + ('irr',)
    if a in NONE: return '', '', 'none'
    if a in ER: return er(a) + ('er',)
    return 'more ' + a, 'most ' + a, 'more'

"""Read public GitHub metadata for one fixed comparison. Python 3, no credentials."""
import json
from urllib.request import Request, urlopen
from urllib.parse import urlparse
import sys, hashlib
ROOT='https://api.github.com/repos/w3c/wcag/'
HEAD='dd51f160220cf525757524799268fdffeae27611'
MERGE='d9b6a2ec409c93be48cc8bc222b7fb9496de36fe'
def get(route):
    req=Request(ROOT+route,headers={'Accept':'application/vnd.github+json','User-Agent':'public-file-comparison'})
    with urlopen(req, timeout=20) as res:
        if urlparse(res.url).hostname!='api.github.com' or 'rel="next"' in res.headers.get('Link',''):
            sys.exit('Incomplete response. Stop before comparison.')
        return json.load(res)
def raw(sha,path,blob):
    from urllib.parse import quote
    link='https://raw.githubusercontent.com/w3c/wcag/'+sha+'/'+quote(path,safe='/')
    with urlopen(Request(link,headers={'Accept-Encoding':'identity'}),timeout=15) as res:
        if urlparse(res.url).hostname!='raw.githubusercontent.com':sys.exit('Unexpected raw host.')
        data=res.read(4000001)
    if len(data)>4000000:sys.exit('File too large for this check.')
    if hashlib.sha1(b'blob '+str(len(data)).encode()+bytes([0])+data).hexdigest()!=blob:
        sys.exit('File and Git object differ.')
    return data
def tree(sha):
    obj=get('git/trees/'+sha+'?recursive=1')
    if obj['truncated']:sys.exit('Incomplete tree.')
    return {f['path']:f for f in obj['tree'] if f['type']=='blob'}
pr=get('pulls/5317')
if pr['head']['sha']!=HEAD or pr['merge_commit_sha']!=MERGE or not pr['merged_at']:
    sys.exit('Unexpected PR snapshot. Check the revision.')
reviews=get('pulls/5317/reviews?per_page=100')
approvals=[dict(id=r['id'],submitted_at=r['submitted_at']) for r in reviews if r['state']=='APPROVED' and r['commit_id']==HEAD]
files=get('pulls/5317/files?per_page=100')
if len(files)!=pr['changed_files'] or not approvals:sys.exit('Missing files or review metadata.')
a,b=tree(HEAD),tree(MERGE)
pairs=[]
for f in files:
    p=f['filename']
    x,y=a.get(p,{}).get('sha'),b.get(p,{}).get('sha')
    if not x or not y:sys.exit('Missing file in one of the revisions.')
    left,right=raw(HEAD,p,x),raw(MERGE,p,y)
    pairs.append(dict(path=p,review_revision_blob=x,merge_revision_blob=y,
        review_sha256=hashlib.sha256(left).hexdigest(),merge_sha256=hashlib.sha256(right).hexdigest(),
        result='same' if left==right else 'different'))
print(json.dumps(dict(pr=pr['html_url'],review_revision=HEAD,merge_revision=MERGE,merged_at=pr['merged_at'],approvals=approvals,matching_files=sum(row['result']=='same' for row in pairs),files=pairs),indent=2))

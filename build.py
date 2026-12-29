"""Build the fifth-player finder. Requires Python 3.10+. No credentials in output."""
import os,json,re,html,shutil,sys,unicodedata
from datetime import date,datetime,timezone,timedelta
from pathlib import Path
from urllib.request import Request,build_opener,HTTPRedirectHandler
from urllib.error import URLError, HTTPError
from urllib.parse import urlparse
ROOT=Path(__file__).resolve().parent
OUT=ROOT/'dist'
CACHE=ROOT/'snapshot.json'
SLUG='gaming-pc-best-general-2'
SOURCE='https://www.genrank.com/ko-kr/q/'+SLUG
API='https://www.genrank.com/api/v2/questions/'+SLUG
CAT=json.loads((ROOT/'catalog.json').read_text())
def norm(s):return re.sub(r'[^a-z0-9가-힣]','',unicodedata.normalize('NFKC',s).lower())
LOOK={norm(a):k for k,v in CAT.items() for a in v['aliases']}
class NoRedirect(HTTPRedirectHandler):
 def redirect_request(self,*a,**kw):return None
def get(part,token):
 req=Request(API+part,headers={'Authorization':'Bearer '+token,'Accept':'application/json'})
 with build_opener(NoRedirect()).open(req,timeout=12) as r:
  return json.load(r)
def unpack(history,results,baseline=None):
 # Accept only cross-model ranking points, never ranks within one generated answer.
 if any(p['question']['slug']!=SLUG for p in (history,results)):raise ValueError('question mismatch')
 names={e['id']:e['name'] for e in history['entities']}
 by={}
 for p in history['points']:
  r=p.get('rank')
  if p.get('model_id') is not None or type(r)!=int or not (1<=r<=13):continue
  key=LOOK.get(norm(names[p['entity_id']]))
  d=by.setdefault(p['week_start'],{})
  if r in d and d[r]!=key:raise ValueError('conflicting ranks')
  d[r]=key
 weeks=[]
 for day in sorted(by)[-6:]:
  d=by[day]
  if any(not d.get(r) for r in range(1,11)):raise ValueError('unmapped or incomplete top 10')
  n=10
  while n<13 and d.get(n+1):n+=1
  weeks.append(dict(date=day,rows=[d[i+1] for i in range(n)]))
 origin='api'
 if not weeks and baseline and results['week_start']==baseline['weeks'][-1]['date'] and any(
     p.get('model_id') and p['week_start']==results['week_start'] for p in history['points']):
  # Keep publicly verified ranks for exactly this week. Only the model counts
  # and extra candidates are derived from /results in this branch.
  weeks=baseline['weeks']
  origin='hybrid'
 if not weeks or weeks[-1]['date']!=results['week_start']:raise ValueError('stale or per-model-only history')
 # Additional candidates: count distinct successful models which mention a game that week.
 seen={}
 for response in results['responses']:
  if response['status']!='ok' or response.get('week_start',results['week_start'])!=results['week_start']:continue
  for e in response['entities']:
   k=LOOK.get(norm(e['name']))
   if k:seen.setdefault(k,set()).add(response['model_id'])
 if not seen:raise ValueError('no mapped responses')
 return validate(dict(weeks=weeks,origin=origin,mentions={k:len(v) for k,v in seen.items()}))
def validate(data):
 weeks=data['weeks']
 if len(weeks)!=6:raise ValueError('need 6 weeks')
 last=None
 for w in weeks:
  dt=date.fromisoformat(w['date']); rows=w['rows']
  if dt.weekday()!=6 or (last and dt-last!=timedelta(days=7)):raise ValueError('week gap')
  if len(set(rows))!=len(rows) or not 10<=len(rows)<=13 or not set(rows)<=set(CAT):raise ValueError('invalid game list')
  last=dt
 return data
def refresh(old,key,force=False):
 today=datetime.now(timezone(timedelta(hours=9))).date()
 current=today-timedelta(days=(today.weekday()+1)%7)
 if not force and old['origin'] in ('api','hybrid') and date.fromisoformat(old['weeks'][-1]['date'])>=current:return old,''
 if not key:return old,'갱신 키가 없어 저장된 주차를 표시해요.'
 try:
  r=get('/results?language=ko',key)
  if r['week_start']<old['weeks'][-1]['date']:raise ValueError('older')
  fresh=unpack(get('/history?language=ko&weeks=6',key),r,old)
  return fresh,''
 except HTTPError as e:return old,'GenRank HTTP '+str(e.code)+' · 저장된 주차를 표시해요.'
 except (TimeoutError,URLError,OSError):return old,'API 응답이 늦거나 연결되지 않아 이전 자료를 표시해요.'
 except (KeyError,IndexError,ValueError,TypeError,AttributeError):return old,'새 응답이 비어 있거나 정원 또는 통합 순위를 확인할 수 없어 이전 자료를 표시해요.'
def valid(data,n):return [k for k in data[:10] if CAT[k]['cap']>=n]
def write(data,status='',dest=OUT):
 base=os.environ.get('SITE_URL','').rstrip('/')
 if base and (urlparse(base).scheme!='https' or not urlparse(base).netloc):raise ValueError('expected HTTPS URL')
 weeks=data['weeks']; day=weeks[-1]['date']; rows=weeks[-1]['rows']
 origin={'public':'공개 순위 대조본','api':'API 갱신본','hybrid':'공개 순위 · 모델 언급은 API 집계'}[data['origin']]
 pairs=[tuple(len(valid(w['rows'],x)) for x in (4,5)) for w in weeks]
 counts=pairs[-1]; stat=sum(x==counts for x in pairs)
 table=''.join('<tr><td>'+w['date'][5:].replace('-','.')+'</td><td>'+str(a)+'</td><td>'+str(b)+'</td><td>'+', '.join(CAT[k]['label'] for k in valid(w['rows'],5))+'</td></tr>'for w,(a,b) in zip(weeks,pairs))
 js=json.dumps(dict(games=CAT,rows=rows,week=day,hits=data.get('mentions',{}),extras=data.get('extras',{})),ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
 tpl=(ROOT/'template.html').read_text()
 dest.mkdir(parents=True,exist_ok=True)
 for p in dest.glob('*.html'):p.unlink()
 for p in (ROOT/'covers').glob('*.png'):shutil.copy(p,dest/p.name)
 src=(ROOT/'app.js').read_text()
 for n in range(2,11):
  picks=valid(rows,n)
  first=picks[0] if picks else ''
  title=('나도 껴도 돼? · '+str(n)+'명이 함께 할 PC 게임')
  desc=f'{day} 주 친구와 할 PC 게임 상위 10개 중 {n}명이 한 방에 들어가는 게임은 {len(picks)}개. 한 명 더 왔을 때와 보유 게임별 대안을 비교하세요.'
  file='index.html' if n==4 else str(n)+'.html'
  mapping=dict(title=title,desc=desc,N=n,file=file,root=(base+'/' if base else ''),css=(ROOT/'style.css').read_text(),data=js,script=src,source=SOURCE,week=day,origin=origin,alert=html.escape(status),table=table,a=counts[0],b=counts[1],stat=stat,count=len(picks),first=CAT[first]['label'] if first else '전원 가능 후보 없음',list=' · '.join(CAT[k]['label'] for k in picks))
  page=re.sub('@@(\\w+)@@',lambda m:str(mapping[m[1]]),tpl)
  (dest/file).write_text(page)
 (dest/'robots.txt').write_text('User-agent: *\nAllow: /\n')
 if not base:(dest/'sitemap.xml').unlink(missing_ok=True)
 if base:(dest/'sitemap.xml').write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+html.escape(base+'/'+p.name)+'</loc></url>' for p in sorted(dest.glob('*.html')) )+'</urlset>')
if __name__=='__main__':
 data=validate(json.loads(CACHE.read_text()));msg=''
 if '--refresh' in sys.argv:
  data,msg=refresh(data,os.getenv('GENRANK_API_KEY'), '--force' in sys.argv)
  if not msg:
   tmp=CACHE.with_suffix('.tmp');tmp.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n');tmp.replace(CACHE)
 write(data,msg)
 print(data['origin'],data['weeks'][-1]['date'],msg)
 if msg:sys.exit(2)

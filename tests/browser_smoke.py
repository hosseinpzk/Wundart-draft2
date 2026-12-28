from playwright.sync_api import sync_playwright
from pathlib import Path
import os
def main(browser,mode):
 ctx=browser.new_context()
 calls=[]
 user=dict(id=1,firstName='Alice',lastName='Tester',profileType='ARTIST',roles=[{'role':{'name':'ADMIN'}}],subscription={'kind':'LIFETIME'},email='a@example.com',country='Italy',city='Milan',phone='123')
 a=dict(id=11,name='Iris',technique='Oil',status='EVALUATION_ACCEPTED',artist=user,width=50,height=60,weight=200,depth=3,price=420,unitAvailable=1,unitSold=0,createdAt='2026-03-01',mainAttachment={'url':'https://example.com/image.jpg'},evaluation={'id':6,'status':'EVALUATED','estimate':425})
 def serve(route):
  req=route.request
  path=req.url.split('https://test.local/')[-1].split('?')[0]
  if not req.url.startswith('https://test.local/'):return route.abort()
  if path=='js/config.js' and mode:return route.fulfill(content_type='application/javascript',body="window.wundartConfig={api:'/api'};")
  if not path.startswith('api/'):
   if not Path(path).is_file():return route.abort()
   return route.fulfill(path=path)
  k=path[4:]
  calls.append((req.method,k))
  r={'data':[],'totalCount':0}
  if k=='carts/current-cart':r={'rows':[]}
  if k=='auth/me':
   if mode==2 and ('POST','auth/login') not in calls:return route.fulfill(status=401,json={})
   r={'data':user}
  if k=='auth/login':r={'data':{'jwtToken':'sample'}}
  if k in ['users/artists','users']:r={'data':[user]}
  if k=='artworks':r={'data':[a]}
  if k=='carts/preview':r=[a]
  if k=='exhibitions/viewer/list':r=[{'id':8,'title':{'en':'Show'}}]
  if k=='likes' and req.method=='POST':r={'data':{'id':7}}
  if k=='languages/frontend/en':r={}
  if k=='languages':r={'data':[{'id':2,'name':'English','code':'en'}]}
  if k=='calc-shipping':r={'success':True,'data':{'mbeResponse':{'ShippingOptions':{'ShippingOption':[{'GrossShipmentTotalPrice':'45'}]}}}}
  return route.fulfill(json=r)
 ctx.route('**/*',serve)
 p=ctx.new_page();p.set_default_timeout(5000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 def go(path):
  p.goto('https://test.local/'+path)
  p.wait_for_load_state('networkidle')
  if p.locator('[role=alert]').count():errors.append(p.locator('[role=alert]').first.text_content())
  assert not errors, (mode,path,errors)
 if mode==2:
  go('admin.html')
  assert p.url.endswith('login.html') and ('GET','users') not in calls
  p.fill('#l_email','test@example.org');p.fill('#l_pw','examplepassword');p.click('#lbtn');p.wait_for_url('**/account.html')
  assert ('POST','auth/login') in calls
 else:
  for path in sorted(Path('.').glob('*.html')):go(path.name)
 if mode==1:
  for path in ['people','artworks','slides','exhibitions','orders','subscriptions','translations','newsletter','journal','templates','inbox']:go('admin.html#'+path)
  for path in ['studio','evaluations','profile','cv','messages','sales','plan','exhibitions']:go('account.html#'+path)
  go('artwork.html#11');p.click('[data-wish]');p.locator('[data-wish][aria-pressed=true]').first.wait_for();assert ('POST','likes') in calls
  p.click('[data-add]');go('cart.html');p.fill('[name=street]','Via');p.fill('[name=streetNumber]','1');p.fill('[name=zipCode]','10000');p.fill('[name=countryCode]','IT')
  p.click('#shipping button');p.get_by_text('PayPal is not configured.').wait_for()
  assert ('POST','calc-shipping') in calls
 ctx.close()
with sync_playwright() as pl:
 browser=pl.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
 for i in [0,1,2]:main(browser,i);print('done',i,flush=True)
 browser.close()

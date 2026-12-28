// Local integration runner. Production can serve the same static files behind a reverse proxy.
import http from 'node:http';
import https from 'node:https';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

export function createServer({apiOrigin='http://127.0.0.1:3001',paypalClientId=''}={}) {
  const target=new URL(apiOrigin);
  if (!['http:','https:'].includes(target.protocol)) throw Error('Use an HTTP(S) API origin.');
  return http.createServer(async(req,res)=>{
    const {pathname,search}=new URL(req.url,'http://localhost');
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Referrer-Policy','no-referrer');
    const reset=pathname.match(/^\/auth\/password-reset\/([^/]+)$/);
    if(reset) {
      res.writeHead(302,{Location:'/login.html?reset='+encodeURIComponent(decodeURIComponentSafe(reset[1]))});
      return res.end();
    }
    if(pathname.startsWith('/api/')) {
      if(req.headers.origin && req.headers.origin!=='http://'+req.headers.host) {
        res.writeHead(403);return res.end();
      }
      const headers={host:target.host};
      for(const key of ['accept','accept-language','content-type','content-length','cookie','authorization'])
        if(req.headers[key]) headers[key]=req.headers[key];
      const client=target.protocol==='https:'?https:http;
      const upstream=client.request(target,{method:req.method,headers,path:target.pathname.replace(/\/$/,'')+pathname.slice(4)+search},r=>{
        res.writeHead(r.statusCode,{...r.headers,'cache-control':'no-store'});
        r.pipe(res);
      });
      upstream.on('error',()=>{
        if(!res.headersSent) res.writeHead(502,{'Content-Type':'application/json'});
        res.end(JSON.stringify({message:'Wundart backend unavailable. Check API_ORIGIN.'}));
      });
      req.pipe(upstream);return;
    }
    const asset=pathname==='/'?'/index.html':pathname;
    if(asset==='/js/config.js') {
      res.setHeader('Content-Type','text/javascript');
      return res.end('window.wundartConfig = '+JSON.stringify({api:'/api',paypalClientId})+';');
    }
    if(/^\/(?:[a-z]+\.html|js\/[a-z]+\.js|css\/site\.css)$/.test(asset)) {
      try {
        const bytes=await readFile(new URL('.'+asset,import.meta.url));
        res.setHeader('Content-Type',({'html':'text/html','js':'text/javascript','css':'text/css'})[asset.split('.').pop()]+'; charset=utf-8');
        return res.end(bytes);
      } catch {}
    }
    res.writeHead(404);res.end();
  });
}
function decodeURIComponentSafe(value) {
  try {return decodeURIComponent(value);} catch {return '';}
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const port=Number(process.env.PORT||4173);
  createServer({apiOrigin:process.env.API_ORIGIN,paypalClientId:process.env.PAYPAL_CLIENT_ID})
    .listen(port,'127.0.0.1',()=>console.log('Wundart API mode at http://127.0.0.1:'+port));
}

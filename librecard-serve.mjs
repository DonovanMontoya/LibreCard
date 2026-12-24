import {createServer} from 'node:http'
import {createHash} from 'node:crypto'
import {brotliCompressSync,gzipSync} from 'node:zlib'
import {build} from './build.mjs'

export function createEditorServer(){
  const assets=new Map()
  const html=Buffer.from(build(assets))
  const etag='W/"'+createHash('sha256').update(html).digest('hex')+'"'
  const compress=data=>({br:brotliCompressSync(data),gzip:gzipSync(data)})
  const encoded=compress(html)
  for(const asset of assets.values())if(asset.type==='application/json')asset.compressed=compress(asset.data)
  return createServer((req,res)=>{
    const path=req.url.split('?')[0]
    const editor=path==='/'||path==='/index.html'
    const asset=assets.get(path)
    if(!['GET','HEAD'].includes(req.method)||(!editor&&!asset)){
      res.writeHead(404).end()
      return
    }
    const headers={
      'Content-Type':editor?'text/html; charset=utf-8':asset.type,
      'Cache-Control':editor?'private, no-cache':'private, max-age=31536000, immutable',
      'X-Content-Type-Options':'nosniff'
    }
    let data=asset?.data??html
    if(editor){
      headers.ETag=etag
      if(req.headers['if-none-match']===etag){res.writeHead(304,headers).end();return}
    }
    const compressed=editor?encoded:asset.compressed
    if(compressed){
      headers.Vary='Accept-Encoding'
      const accepts=(req.headers['accept-encoding']||'').split(',').map(s=>s.trim())
      const coding=['br','gzip'].find(c=>accepts.includes(c))
      if(coding){
        data=compressed[coding]
        headers['Content-Encoding']=coding
      }
    }
    res.writeHead(200,{...headers,'Content-Length':data.length})
    res.end(req.method==='HEAD'?undefined:data)
  })
}
if(import.meta.main)createEditorServer().listen(Number(process.env.LIBRECARD_PORT||4189),'127.0.0.1')

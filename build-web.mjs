import {mkdirSync,rmSync,writeFileSync} from 'node:fs'
import {dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {build} from './build.mjs'

// Writes the hosted site. The directory layout repeats the public path because
// the Worker route passes the full path through to its static files.
const base='/librecard'
const dist=fileURLToPath(new URL('dist',import.meta.url))
const assets=new Map()
let html=build(assets,base)
const revision=process.env.GITHUB_SHA
if(revision){
  if(!/^[0-9a-f]{40}$/.test(revision))throw Error('Invalid build revision')
  html=html.replace('</head>','<meta name="librecard-revision" content="'+revision+'"></head>')
}
rmSync(dist,{recursive:true,force:true})
function save(url,data){
  mkdirSync(dirname(dist+url),{recursive:true})
  writeFileSync(dist+url,data)
}
save(base+'/index.html',html)
for(const [url,{data}] of assets)save(url,data)
save('/_headers',`${base}/*
  X-Content-Type-Options: nosniff
${base}/assets/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable
`)
console.log('Wrote',assets.size+1,'files to dist'+base)

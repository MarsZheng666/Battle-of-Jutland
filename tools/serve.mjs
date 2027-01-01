import http from 'node:http'
import {spawn}from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath}from 'node:url'
import {pipeline}from 'node:stream'
const base=fileURLToPath(new URL('../',import.meta.url))
const arg=process.argv[2]||'dist'
if(arg!=='dist'&&!/^output\/releases\/v\d+$/.test(arg))throw Error('Expected dist or local release folder')
const root=path.resolve(base,arg)
if(!fs.existsSync(path.join(root,'index.html')))throw Error('Run npm run build before npm start')
const mime={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',csv:'text/csv; charset=utf-8',json:'application/json; charset=utf-8',mp3:'audio/mpeg',svg:'image/svg+xml',ttf:'font/ttf',woff2:'font/woff2',woff:'font/woff',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',ico:'image/x-icon',glb:'model/gltf-binary',bin:'application/octet-stream'}
const port=Number(process.argv[3]||process.env.PORT||1918)
const server=http.createServer((req,res)=>{
 const end=(code,txt='')=>{res.writeHead(code,{'Content-Type':'text/plain; charset=utf-8'});res.end(txt)}
 if(!['GET','HEAD'].includes(req.method))return end(405)
 let url
 try{url=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)}catch{return end(400)}
 if(/[\\:\0]/.test(url)||url.split('/').some(k=>k.startsWith('.')))return end(404)
 const file=path.resolve(root,'.'+(url==='/'?'/index.html':url))
 if(!file.startsWith(root+path.sep))return end(404)
 const ext=path.extname(file).slice(1).toLowerCase()
 fs.stat(file,(err,info)=>{
    if(err||!info.isFile())return end(404,'File not found')
    const etag=`W/"${info.size}-${info.mtimeMs}"`
    if(req.headers['if-none-match']===etag)return end(304)
    const h={'Content-Type':mime[ext]||'application/octet-stream',ETag:etag,'Accept-Ranges':'bytes','Referrer-Policy':'no-referrer',
     'Cache-Control':url.startsWith('/assets/')?'public,max-age=31536000,immutable':'no-cache','X-Content-Type-Options':'nosniff'}
    let start=0,last=info.size-1
    const match=req.headers.range?.match(/^bytes=(\d*)-(\d*)$/)
    if(match){
       start=match[1]?Number(match[1]):Math.max(0,info.size-Number(match[2]))
       if(match[1]&&match[2])last=Math.min(last,+match[2])
       if(start>last||start<0)return end(416)
       h['Content-Range']=`bytes ${start}-${last}/${info.size}`
    }
    h['Content-Length']=String(last-start+1)
    res.writeHead(match?206:200,h)
    if(req.method==='HEAD'||!info.size)return res.end()
    pipeline(fs.createReadStream(file,{start,end:last}),res,()=>{})
 })
})
server.listen(port,'127.0.0.1',()=>{
 const url=`http://127.0.0.1:${server.address().port}/`
 console.log(`Jutland ${arg} → ${url}`)
 if(process.argv[4]==='--open'&&process.platform==='win32'){
    const browser=spawn('explorer.exe',[url],{windowsHide:true,stdio:'ignore'})
    browser.on('error',()=>console.log('Open the address above in a browser.'))
    browser.unref()
 }
})

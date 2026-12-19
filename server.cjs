const http=require('node:http'), fs=require('node:fs'), path=require('node:path')
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp4':'video/mp4','.mp3':'audio/mpeg','.ttf':'font/ttf','.glb':'model/gltf-binary'}
http.createServer((req,res)=>{
 let file
 try{file=path.resolve(__dirname,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(file===__dirname)file=path.join(file,'index.html')}catch{res.writeHead(400).end();return}
 if(!file.startsWith(__dirname+path.sep)){res.writeHead(403).end();return}
 fs.stat(file,(err,stat)=>{
  if(err||!stat.isFile()){res.writeHead(404).end();return}
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream')
  res.setHeader('Accept-Ranges','bytes')
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
  if(range){const start=Number(range[1]),end=Math.min(range[2]?Number(range[2]):stat.size-1,stat.size-1);if(start>end){res.writeHead(416).end();return}res.writeHead(206,{'Content-Range':'bytes '+start+'-'+end+'/'+stat.size,'Content-Length':end-start+1});fs.createReadStream(file,{start,end}).pipe(res)}
  else fs.createReadStream(file).pipe(res)
 })
}).listen(Number(process.env.PORT||18995), '127.0.0.1',()=>console.log('http://127.0.0.1:'+(process.env.PORT||18995)))

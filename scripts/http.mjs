import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import path from 'node:path';
export const MIME={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.avif':'image/avif','.ico':'image/x-icon','.mp4':'video/mp4','.webm':'video/webm','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.pdf':'application/pdf','.xml':'application/xml; charset=utf-8','.txt':'text/plain; charset=utf-8'};
export function securityHeaders(res){res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');res.setHeader('X-Frame-Options','SAMEORIGIN');}
export async function serveStatic(req,res,root,pathname){
  securityHeaders(res);
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
  let decoded;try{decoded=decodeURIComponent(pathname);}catch{res.writeHead(400);res.end();return;}
  const target=path.resolve(root,'.'+decoded);const relative=path.relative(root,target);
  if(relative.startsWith('..')||path.isAbsolute(relative)||decoded.includes('\0')||decoded.includes('\\')){res.writeHead(403);res.end('Forbidden');return;}
  let file=target,stat;try{stat=await fs.stat(file);if(stat.isDirectory()){if(!pathname.endsWith('/')){res.writeHead(301,{Location:pathname+'/'});res.end();return;}file=path.join(file,'index.html');stat=await fs.stat(file);}}catch{try{res.writeHead(404,{'Content-Type':MIME['.html']});res.end(await fs.readFile(path.join(root,'404.html')));}catch{res.writeHead(404);res.end('Not found');}return;}
  if(!stat.isFile()){res.writeHead(404);res.end();return;}
  const headers={'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream','Content-Length':stat.size,'Cache-Control':'no-cache','Accept-Ranges':'bytes'};
  let start=0,end=stat.size-1,status=200;
  if(req.headers.range){const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);if(!match){res.writeHead(416,{'Content-Range':`bytes */${stat.size}`});res.end();return;}if(match[1]){start=Number(match[1]);if(match[2])end=Number(match[2]);}else if(match[2])start=Math.max(0,stat.size-Number(match[2]));else start=NaN;
    end=Math.min(end,stat.size-1);if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start<0||start>=stat.size){res.writeHead(416,{'Content-Range':`bytes */${stat.size}`});res.end();return;}status=206;headers['Content-Range']=`bytes ${start}-${end}/${stat.size}`;headers['Content-Length']=end-start+1;
  }
  res.writeHead(status,headers);if(req.method==='HEAD'||!stat.size){res.end();return;}
  try{await pipeline(createReadStream(file,{start,end}),res);}catch{res.destroy();}
}
export function sendJSON(res,data,status=200){securityHeaders(res);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
export async function readJSON(req,limit=2*1024*1024){let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>limit)throw new Error('请求内容过大。');chunks.push(chunk);}try{return JSON.parse(Buffer.concat(chunks).toString());}catch{throw new Error('JSON 格式不正确。');}}

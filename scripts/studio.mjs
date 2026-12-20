import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawn} from 'node:child_process';
import Busboy from 'busboy';
import {ROOT,json,read,loadSite,listContent,parseContent,serializeContent,renderMarkdown,validateProfile,safeSlug} from '../src/lib.mjs';
import {build} from './build.mjs';
import {gitStatus,publish} from './publish.mjs';
import {readJSON,sendJSON,serveStatic} from './http.mjs';
import {createStudioAuth} from './studio-auth.mjs';

const token=crypto.randomBytes(32).toString('hex');
const port=Number(process.env.STUDIO_PORT||4310);
const origin=`http://127.0.0.1:${port}`;
const studioAuth=createStudioAuth({token,port});
const dist=path.join(ROOT,'dist');
let publishing=false,writeQueue=Promise.resolve(),buildQueue=Promise.resolve();
const exclusive=fn=>{const next=writeQueue.then(fn);writeQueue=next.catch(()=>{});return next;};
async function atomicWrite(file,text){const temp=file+'.'+crypto.randomBytes(5).toString('hex')+'.tmp';await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(temp,text);try{await fs.rename(temp,file);}catch(error){await fs.rm(temp,{force:true});throw error;}}
async function assertNoSymlink(file){const relative=path.relative(ROOT,file);if(relative.startsWith('..')||path.isAbsolute(relative))throw new Error('文件路径超出项目目录。');let current=ROOT;for(const part of relative.split(path.sep)){current=path.join(current,part);try{if((await fs.lstat(current)).isSymbolicLink())throw new Error('不允许通过符号链接写入文件。');}catch(error){if(error.code!=='ENOENT')throw error;}}}
function auth(req){studioAuth.authorize(req);}
const extensions=new Set(['.jpg','.jpeg','.png','.webp','.gif','.avif','.mp4','.webm','.mp3','.wav','.ogg','.pdf']);
function fileSignature(buffer,ext){const ascii=(start,len)=>buffer.toString('ascii',start,start+len);if(buffer.length<12)return false;switch(ext){case'.png':return buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));case'.jpg':case'.jpeg':return buffer[0]===255&&buffer[1]===216&&buffer[2]===255;case'.gif':return ascii(0,3)==='GIF';case'.webp':return ascii(0,4)==='RIFF'&&ascii(8,4)==='WEBP';case'.avif':return ascii(4,4)==='ftyp'&&/avif|avis/.test(ascii(8,24));case'.mp4':return ascii(4,4)==='ftyp';case'.webm':return buffer.subarray(0,4).equals(Buffer.from([26,69,223,163]));case'.mp3':return ascii(0,3)==='ID3'||buffer[0]===255&&(buffer[1]&224)===224;case'.wav':return ascii(0,4)==='RIFF'&&ascii(8,4)==='WAVE';case'.ogg':return ascii(0,4)==='OggS';case'.pdf':return ascii(0,5)==='%PDF-';default:return false;}}
async function upload(req){return new Promise((resolve,reject)=>{let parser;try{parser=Busboy({headers:req.headers,limits:{files:1,fileSize:25*1024*1024,fields:0,parts:2}});}catch{reject(new Error('请使用文件上传表单。'));return;}let candidate=null,error=null;
  parser.on('file',(field,stream,info)=>{const ext=path.extname(info.filename).toLowerCase();if(!extensions.has(ext)){error=new Error('不支持此文件类型，请选择图片、视频、音频或 PDF。');stream.resume();return;}const chunks=[];let truncated=false;stream.on('data',chunk=>chunks.push(chunk));stream.on('limit',()=>truncated=true);stream.on('error',reject);stream.on('end',()=>{if(truncated)error=new Error('单个文件不能超过 25 MB。较大的视频建议使用外部链接。');else candidate={buffer:Buffer.concat(chunks),ext,name:info.filename};});});
  parser.on('filesLimit',()=>error=new Error('每次请选择一个文件。'));parser.on('fieldsLimit',()=>error=new Error('上传请求不能包含额外字段。'));parser.on('partsLimit',()=>error=new Error('上传内容超出限制。'));parser.on('error',reject);req.on('aborted',()=>reject(new Error('上传中断。')));parser.on('close',async()=>{try{if(error)throw error;if(!candidate)throw new Error('没有收到文件。');const{buffer,ext,name}=candidate;if(!fileSignature(buffer,ext))throw new Error('文件内容与扩展名不匹配，或文件格式无法识别。');const filename=`${new Date().toISOString().slice(0,10)}-${crypto.randomBytes(8).toString('hex')}${ext}`;const target=path.join(ROOT,'public','media',filename);await assertNoSymlink(target);await fs.writeFile(target,buffer,{flag:'wx'});resolve({url:'/media/'+filename,name,size:buffer.length,kind:['.mp4','.webm'].includes(ext)?'video':['.mp3','.wav','.ogg'].includes(ext)?'audio':ext==='.pdf'?'file':'image'});}catch(e){reject(e);}});req.pipe(parser);
});}
async function contentData(kind,slug){const base=kind==='blog'?`content/blog/${slug}.md`:`content/projects/${slug}/index.md`;const result=parseContent(await read(base),kind);if(kind==='projects')for(const tab of ['docs','cases']){try{result[tab]=await read(`content/projects/${slug}/${tab}.md`);}catch(e){if(e.code!=='ENOENT')throw e;result[tab]='';}}return{...result,slug};}
async function api(req,res,url){
  try{auth(req);}catch(error){sendJSON(res,{error:error.message},403);return;}
  if(url.pathname==='/api/session'&&req.method==='POST'){studioAuth.establish(res,req.headers['x-studio-token']);sendJSON(res,{ok:true});return;}
  if(url.pathname==='/api/bootstrap'&&req.method==='GET'){const site=await loadSite({drafts:true});sendJSON(res,{config:site.config,profile:site.profile,blog:site.blog.map(({slug,meta})=>({slug,meta})),projects:site.projects.map(({slug,meta})=>({slug,meta})),publishing});return;}
  if(url.pathname==='/api/status'&&req.method==='GET'){sendJSON(res,{...await gitStatus(),publishing});return;}
  if(url.pathname==='/api/media'&&req.method==='GET'){const dir=path.join(ROOT,'public','media'),files=await fs.readdir(dir,{withFileTypes:true});const items=[];for(const file of files){if(!file.isFile()||file.name.startsWith('.'))continue;const stat=await fs.stat(path.join(dir,file.name));items.push({name:file.name,url:'/media/'+file.name,size:stat.size,modified:stat.mtime.toISOString()});}sendJSON(res,items.sort((a,b)=>b.modified.localeCompare(a.modified)));return;}
  if(!['GET','POST','DELETE'].includes(req.method)){sendJSON(res,{error:'不支持的请求方法。'},405);return;}
  if(req.method!=='GET'&&publishing){sendJSON(res,{error:'正在发布，请等待发布完成后再保存内容。'},409);return;}
  if(url.pathname==='/api/profile'&&req.method==='POST'){const data=validateProfile(await readJSON(req));await exclusive(async()=>{const target=path.join(ROOT,'content','profile.json');await assertNoSymlink(target);await atomicWrite(target,JSON.stringify(data,null,2)+'\n');});sendJSON(res,{ok:true});return;}
  const contentRoute=/^\/api\/content\/(blog|projects)\/([^/]+)$/.exec(url.pathname);
  if(contentRoute){const kind=contentRoute[1],slug=safeSlug(decodeURIComponent(contentRoute[2]));const base=kind==='blog'?path.join(ROOT,'content','blog',slug+'.md'):path.join(ROOT,'content','projects',slug);await assertNoSymlink(base);
    if(req.method==='GET'){sendJSON(res,await contentData(kind,slug));return;}
    if(req.method==='POST'){const data=await readJSON(req);if(typeof data.body!=='string')throw new Error('正文需要是文字。');const raw=serializeContent(data.meta,data.body,kind);if(kind==='projects'&&(['docs','cases'].some(key=>typeof data[key]!=='string')))throw new Error('技术文档和案例需要是文字。');
      await exclusive(async()=>{const target=kind==='blog'?base:path.join(base,'index.md');if(data.create){try{await fs.access(target);throw new Error('这个 URL 标识已经存在，请换一个。');}catch(error){if(error.code!=='ENOENT')throw error;}}if(kind==='projects'){await assertNoSymlink(path.join(base,'docs.md'));await assertNoSymlink(path.join(base,'cases.md'));await atomicWrite(path.join(base,'docs.md'),data.docs);await atomicWrite(path.join(base,'cases.md'),data.cases);}await atomicWrite(target,raw);});sendJSON(res,{ok:true,slug});return;}
    if(req.method==='DELETE'){await exclusive(async()=>{if(kind==='blog')await fs.unlink(base);else{const files=await fs.readdir(base);if(files.some(file=>!['index.md','docs.md','cases.md'].includes(file)))throw new Error('项目目录中还有其他文件，请先手动整理后再删除。');for(const file of files){await assertNoSymlink(path.join(base,file));await fs.unlink(path.join(base,file));}await fs.rmdir(base);}});sendJSON(res,{ok:true});return;}
  }
  if(url.pathname==='/api/render'&&req.method==='POST'){const{markdown}=await readJSON(req);if(typeof markdown!=='string')throw new Error('正文需要是文字。');sendJSON(res,renderMarkdown(markdown));return;}
  if(url.pathname==='/api/upload'&&req.method==='POST'){const result=await upload(req);sendJSON(res,result);return;}
  if(url.pathname==='/api/build'&&req.method==='POST'){buildQueue=buildQueue.catch(()=>{}).then(()=>build());const result=await buildQueue;sendJSON(res,{ok:true,pages:result.pages,url:origin+'/'});return;}
  if(url.pathname==='/api/publish'&&req.method==='POST'){
    publishing=true;
    try{const data=await readJSON(req);if(data.message!=null&&typeof data.message!=='string')throw new Error('提交说明需要是文字。');const logs=[];await writeQueue;const result=await publish({message:data.message,onProgress:line=>{logs.push(line);console.log(line);}});sendJSON(res,{...result,logs});}finally{publishing=false;}return;
  }
  sendJSON(res,{error:'没有找到这个管理接口。'},404);
}
await build();
const server=http.createServer(async(req,res)=>{
  try{
    if(req.headers.host!==`127.0.0.1:${port}`){sendJSON(res,{error:'只允许通过本地地址访问。'},403);return;}
    const url=new URL(req.url,origin);
    if(url.pathname==='/studio/login'){
      if(req.method!=='GET'){sendJSON(res,{error:'不支持的请求方法。'},405);return;}
      try{studioAuth.establish(res,url.searchParams.get('token'));res.writeHead(303,{Location:'/studio/'});res.end();}
      catch{res.writeHead(303,{Location:'/studio/?login=expired','Cache-Control':'no-store','Referrer-Policy':'no-referrer'});res.end();}
      return;
    }
    if(url.pathname.startsWith('/api/')){await api(req,res,url);return;}
    if(url.pathname.startsWith('/studio/')){res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' https: http: data:; media-src 'self' https: http:; style-src 'self'; script-src 'self'; frame-src https://www.youtube.com https://www.youtube-nocookie.com https://player.bilibili.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");await serveStatic(req,res,path.join(ROOT,'tools'),url.pathname.slice('/studio'.length));return;}
    if(url.pathname.startsWith('/media/')){await serveStatic(req,res,path.join(ROOT,'public'),url.pathname);return;}
    await serveStatic(req,res,dist,url.pathname);
  }catch(error){console.error(error.message);if(!res.headersSent)sendJSON(res,{error:error.message},error.code==='ENOENT'?404:400);else res.destroy();}
});
server.on('error',error=>{console.error(error.code==='EADDRINUSE'?`端口 ${port} 已占用。请关闭已有管理页，或设置 STUDIO_PORT 后重试。`:error.message);process.exitCode=1;});
server.listen(port,'127.0.0.1',async()=>{try{await atomicWrite(path.join(ROOT,'.local','studio-session.json'),JSON.stringify({root:ROOT,port,token}));}catch(error){console.error('无法保存本地启动信息。',error.message);}const url=origin+'/studio/login?token='+token;console.log(`\nMursung Studio\n${url}\n\nWebsite preview → ${origin}/\nKeep this terminal open. Press Ctrl+C to stop.\n`);if(!process.env.STUDIO_NO_OPEN){const command=process.platform==='win32'?['rundll32.exe',['url.dll,FileProtocolHandler',url]]:process.platform==='darwin'?['open',[url]]:['xdg-open',[url]];const child=spawn(command[0],command[1],{detached:true,windowsHide:true,stdio:'ignore'});child.on('error',()=>{});child.unref();}});

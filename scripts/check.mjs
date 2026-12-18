import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ROOT,loadSite,renderMarkdown,safeURL} from '../src/lib.mjs';
export async function checkContent(){
  const site=await loadSite({drafts:true});const errors=[];
  const media=async(url,label)=>{if(!url||!url.startsWith('/'))return;try{safeURL(url);await fs.access(path.join(ROOT,'public',decodeURIComponent(url).split(/[?#]/)[0]));}catch{errors.push(`${label} 引用了不存在或无效的文件 ${url}`);}};
  await media(site.profile.avatar,'头像');await media(site.profile.resumeFile,'PDF 简历');
  for(const [kind,items]of[['blog',site.blog],['projects',site.projects]])for(const item of items){await media(item.meta.cover,`${kind}/${item.slug} 封面`);for(const body of [item.body,item.docs||'',item.cases||'']){const {html}=renderMarkdown(body);for(const match of html.matchAll(/(?:src|poster)="([^"]+)"/g)){await media(match[1],`${kind}/${item.slug}`);}}}
  if(errors.length)throw new Error(errors.join('\n'));
  return {posts:site.blog.length,projects:site.projects.length};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){try{const result=await checkContent();console.log(`Content valid · ${result.posts} articles · ${result.projects} projects (including drafts)`);}catch(error){console.error(error.message);process.exitCode=1;}}

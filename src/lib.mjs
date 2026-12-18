import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { Marked } from 'marked';
import sanitizeHtml from 'sanitize-html';
import hljs from 'highlight.js';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const read = p => fs.readFile(path.join(ROOT, p), 'utf8');
export const json = async p => JSON.parse(await read(p));
export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const slugOK = slug => typeof slug === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(slug);
export function safeSlug(slug) { if (!slugOK(slug)) throw new Error('URL 标识只能包含小写字母、数字和短横线，长度为 1–80。'); return slug; }
export function safeURL(value, { local = true, email = false } = {}) {
  if (!value) return '';
  if (typeof value !== 'string' || /[\u0000-\u0020\\]/.test(value)) throw new Error('链接包含无效字符。');
  if (local && /^\/(?!\/)/.test(value)) {
    let decoded;try { decoded=decodeURIComponent(value); } catch { throw new Error('链接编码无效。'); }
    if(decoded.split(/[/?#]/).includes('..') || /[\\\u0000]/.test(decoded)) throw new Error('本地链接不能包含上级目录。');
    return value;
  }
  const u = new URL(value);
  if (!['https:', 'http:', ...(email ? ['mailto:'] : [])].includes(u.protocol) || u.username || u.password) throw new Error('链接需要使用 HTTP 或 HTTPS。');
  return value;
}
const stringKeys = ['name','headline','bio','location','email','avatar','about','resumeFile'];
export function validateProfile(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('个人资料格式不正确。');
  const p = {};
  for (const key of stringKeys) { if (data[key] != null && typeof data[key] !== 'string') throw new Error(`资料字段 ${key} 需要是文字。`); p[key]=(data[key]||'').trim(); }
  if (p.email && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(p.email)) throw new Error('请填写有效的邮箱地址。');
  for (const key of ['avatar','resumeFile']) if (p[key]) safeURL(p[key]);
  p.available = data.available === true;
  p.skills = data.skills || [];
  if (!Array.isArray(p.skills) || p.skills.some(s=>typeof s!=='string')) throw new Error('技能应为文字列表。');
  const schemas = {socials:['label','url'],education:['title','organization','start','end','description'],experience:['title','organization','start','end','description'],awards:['title','organization','date','description','url']};
  for (const [key,fields] of Object.entries(schemas)) {
    if (data[key] != null && !Array.isArray(data[key])) throw new Error(`${key} 需要是列表。`);
    p[key]=(data[key]||[]).map(item=>{
      if(!item||typeof item!=='object')throw new Error(`${key} 中包含无效项目。`);
      const clean={};for(const f of fields){if(item[f]!=null&&typeof item[f]!=='string')throw new Error(`${f} 需要是文字。`);clean[f]=(item[f]||'').trim();}
      if(clean.url)safeURL(clean.url,{email:true});
      return clean;
    }).filter(item=>Object.values(item).some(Boolean));
    if(p[key].some(item=>key==='socials'?(!item.label||!item.url):!item.title))throw new Error(`${key} 中每一项都需要${key==='socials'?'名称和链接':'名称'}。`);
  }
  return p;
}
export function validateMeta(data, kind='blog') {
  if(!data || typeof data!=='object'||Array.isArray(data))throw new Error('文章元数据需要是对象。');
  const fields=['title','description','date','category','cover',...(kind==='projects'?['repository','demo','status']:[])];
  const out={};
  for(const key of fields){if(data[key]!=null && typeof data[key]!=='string')throw new Error(`${key} 需要使用文字，日期请加引号。`);out[key]=(data[key]||'').trim();}
  if(!out.title)throw new Error('请填写标题。');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(out.date)||Number.isNaN(Date.parse(out.date))||new Date(out.date).toISOString().slice(0,10)!==out.date)throw new Error('日期需要是有效的 YYYY-MM-DD。');
  if(data.draft!=null&&typeof data.draft!=='boolean')throw new Error('draft 需要是 true 或 false。');
  if(data.featured!=null&&typeof data.featured!=='boolean')throw new Error('featured 需要是 true 或 false。');
  out.draft=data.draft===true;out.featured=data.featured===true;
  out.tags=data.tags||[];
  if(!Array.isArray(out.tags)||out.tags.some(t=>typeof t!=='string'))throw new Error('标签需要是文字列表。');
  for(const key of ['cover','repository','demo'])if(out[key])safeURL(out[key],{local:key==='cover'});
  return out;
}
export function parseContent(raw, kind='blog') {
  const result=matter(raw);return {meta:validateMeta(result.data,kind),body:result.content.trim()};
}
export function serializeContent(meta,body,kind='blog'){return matter.stringify(body.trim()+'\n',validateMeta(meta,kind));}
const strip = html => sanitizeHtml(html,{allowedTags:[],allowedAttributes:{}}).replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#39;/g,"'").replace(/&quot;/g,'"');
export function renderMarkdown(markdown='') {
  const toc=[],ids=new Map();
  const parser=new Marked({gfm:true,breaks:false,renderer:{
    heading({tokens,depth}) {
      const inline=this.parser.parseInline(tokens);const text=strip(inline);const base=text.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu,'').trim().replace(/\s+/g,'-')||'section';
      const count=ids.get(base)||0;ids.set(base,count+1);const id=base+(count?'-'+count:'');const level=Math.max(2,depth);if(level<=3)toc.push({id,text,level});return `<h${level} id="${esc(id)}">${inline}</h${level}>`;
    },
    code({text,lang}) {const language=(lang||'text').split(/\s/)[0];const code=hljs.getLanguage(language)?hljs.highlight(text,{language,ignoreIllegals:true}).value:esc(text);return `<pre data-language="${esc(language)}"><code class="hljs language-${esc(language.replace(/[^\w-]/g,''))}">${code}</code></pre>`;}
  }});
  const allowedHosts=['www.youtube.com','www.youtube-nocookie.com','player.bilibili.com'];
  const html=sanitizeHtml(parser.parse(markdown),{
    allowedTags:[...sanitizeHtml.defaults.allowedTags,'img','video','audio','source','iframe','figure','figcaption','input'],
    allowedAttributes:{...sanitizeHtml.defaults.allowedAttributes,a:['href','title','target','rel','download'],img:['src','alt','title','width','height','loading','decoding'],video:['src','controls','playsinline','preload','poster','width','height','loop','muted'],audio:['src','controls','preload','loop','muted'],source:['src','type'],iframe:['src','title','allow','allowfullscreen','loading','sandbox','referrerpolicy'],h2:['id'],h3:['id'],h4:['id'],h5:['id'],h6:['id'],pre:['data-language'],code:['class'],span:['class'],input:['type','checked','disabled'],th:['align'],td:['align']},
    allowedSchemes:['http','https','mailto'],allowedIframeHostnames:allowedHosts,
    allowProtocolRelative:false,
    transformTags:{
      a(tagName,attribs){return{tagName,attribs:{...attribs,...(attribs.target==='_blank'?{rel:'noopener noreferrer'}:{})}};},
      img(tagName,attribs){return{tagName,attribs:{...attribs,loading:'lazy',decoding:'async'}};},
      video(tagName,attribs){return{tagName,attribs:{...attribs,controls:'',playsinline:'',preload:'metadata'}};},
      audio(tagName,attribs){return{tagName,attribs:{...attribs,controls:'',preload:'metadata'}};},
      input(tagName,attribs){return{tagName,attribs:{type:'checkbox',disabled:'',...(Object.hasOwn(attribs,'checked')?{checked:''}:{})}};},
      iframe(tagName,attribs){try{const u=new URL(attribs.src);if(u.protocol!=='https:'||!allowedHosts.includes(u.hostname))throw Error();return{tagName,attribs:{...attribs,loading:'lazy',sandbox:'allow-scripts allow-same-origin allow-presentation',referrerpolicy:'strict-origin-when-cross-origin'}};}catch{return{tagName:'span',attribs:{}};}}
    }
  });
  return{html,toc,text:strip(html).replace(/\s+/g,' ').trim(),minutes:Math.max(1,Math.ceil(markdown.length/650))};
}
export async function listContent(kind,{drafts=false}={}) {
  if(!['blog','projects'].includes(kind))throw new Error('未知内容类型。');
  const dir=path.join(ROOT,'content',kind);const entries=await fs.readdir(dir,{withFileTypes:true});const list=[];
  for(const entry of entries){if(kind==='blog'&&(!entry.isFile()||!entry.name.endsWith('.md')))continue;if(kind==='projects'&&!entry.isDirectory())continue;
    const slug=safeSlug(kind==='blog'?entry.name.slice(0,-3):entry.name);const base=kind==='blog'?`content/blog/${slug}.md`:`content/projects/${slug}/index.md`;
    let parsed;try{parsed=parseContent(await read(base),kind);}catch(error){throw new Error(`${base} · ${error.message}`);}
    if(!drafts&&parsed.meta.draft)continue;
    const item={slug,...parsed,...renderMarkdown(parsed.body),url:`/${kind}/${slug}/`};
    if(kind==='projects'){for(const tab of ['docs','cases']){try{item[tab]=await read(`content/projects/${slug}/${tab}.md`);}catch(e){if(e.code!=='ENOENT')throw e;item[tab]='';}}}
    list.push(item);
  }
  return list.sort((a,b)=>b.meta.date.localeCompare(a.meta.date)||a.meta.title.localeCompare(b.meta.title,'zh-CN'));
}
export async function loadSite({drafts=false}={}) {
  const [config,raw,blog,projects]=await Promise.all([json('site.config.json'),json('content/profile.json'),listContent('blog',{drafts}),listContent('projects',{drafts})]);
  safeURL(config.url,{local:false});safeURL(config.repository,{local:false});
  if(!/^[a-zA-Z0-9._/-]+$/.test(config.publishBranch)||config.publishBranch.startsWith('-')||config.publishBranch.includes('..'))throw new Error('发布分支格式无效。');
  return {config,profile:validateProfile(raw),blog,projects};
}
export const dateLabel = value => value ? value.replaceAll('-','.') : '';

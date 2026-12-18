import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ROOT,loadSite,esc,renderMarkdown} from '../src/lib.mjs';
import {home,projectsPage,blogPage,postPage,projectPage,resumePage,awardsPage,aboutPage,notFound} from '../src/templates.mjs';
import {checkContent} from './check.mjs';

export async function build({outDir=path.join(ROOT,'dist')}={}) {
  await checkContent();
  const site=await loadSite();
  const outputs=new Map();
  function add(url,html){outputs.set(url==='/'?'index.html':url.endsWith('/')?url.slice(1)+'index.html':url.slice(1),html);}
  add('/',home(site));add('/projects/',projectsPage(site));add('/blog/',blogPage(site));add('/resume/',resumePage(site));add('/awards/',awardsPage(site));add('/about/',aboutPage(site));add('/404.html',notFound(site));
  const search=[];
  for(const post of site.blog){add(post.url,postPage(site,post));search.push({title:post.meta.title,url:post.url,description:post.meta.description,tags:post.meta.tags,type:'博客文章',text:post.text});}
  for(const project of site.projects){add(project.url,projectPage(site,project));search.push({title:project.meta.title,url:project.url,description:project.meta.description,tags:project.meta.tags,type:'个人项目',text:project.text});for(const tab of ['docs','cases']){add(project.url+tab+'/',projectPage(site,project,tab));search.push({title:project.meta.title+' · '+(tab==='docs'?'技术文档':'案例展示'),url:project.url+tab+'/',description:project.meta.description,tags:project.meta.tags,type:tab==='docs'?'技术文档':'案例展示',text:renderMarkdown(project[tab]).text});}}
  const absolute=url=>new URL(url,site.config.url).href;
  const urls=[...outputs.keys()].filter(p=>p!=='404.html').map(p=>absolute(p==='index.html'?'/':'/'+p.replace(/index\.html$/,'')));
  outputs.set('search.json',JSON.stringify(search));
  outputs.set('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(url=>`<url><loc>${esc(url)}</loc></url>`).join('')}</urlset>`);
  outputs.set('robots.txt',`User-agent: *\nAllow: /\nDisallow: /studio/\nSitemap: ${absolute('/sitemap.xml')}\n`);
  outputs.set('.nojekyll','');
  outputs.set('rss.xml',`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${esc(site.config.title)}</title><link>${esc(site.config.url)}</link><description>${esc(site.config.description)}</description><language>zh-cn</language><atom:link href="${esc(absolute('/rss.xml'))}" rel="self" type="application/rss+xml"/>${site.blog.map(p=>`<item><title>${esc(p.meta.title)}</title><link>${esc(absolute(p.url))}</link><guid isPermaLink="true">${esc(absolute(p.url))}</guid><pubDate>${new Date(p.meta.date+'T00:00:00Z').toUTCString()}</pubDate><description>${esc(p.meta.description)}</description>${p.meta.tags.map(t=>`<category>${esc(t)}</category>`).join('')}</item>`).join('')}</channel></rss>`);
  const resolved=path.resolve(outDir),relative=path.relative(ROOT,resolved);
  if(!relative||relative.startsWith('..')||path.isAbsolute(relative)||!['dist','.local'].includes(relative.split(path.sep)[0]))throw new Error('构建目录必须位于项目内的 dist 或 .local 中。');
  await fs.rm(resolved,{recursive:true,force:true});await fs.mkdir(path.join(resolved,'assets'),{recursive:true});
  await fs.cp(path.join(ROOT,'public'),resolved,{recursive:true});
  for(const [file,content] of outputs){const output=path.join(resolved,file);await fs.mkdir(path.dirname(output),{recursive:true});await fs.writeFile(output,content);}
  for(const [source,target] of [['src/styles/site.css','site.css'],['src/client/site.js','site.js'],['src/client/theme.js','theme.js']])await fs.copyFile(path.join(ROOT,source),path.join(resolved,'assets',target));
  return {pages:[...outputs.keys()].filter(p=>p.endsWith('.html')).length,posts:site.blog.length,projects:site.projects.length,outDir:resolved,site};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){try{const result=await build();console.log(`Built ${result.pages} pages · ${result.posts} articles · ${result.projects} projects → dist/`);}catch(error){console.error(error.message);process.exitCode=1;}}

const $=(s,root=document)=>root.querySelector(s);
const $$=(s,root=document)=>[...root.querySelectorAll(s)];
let toastTimer;
function toast(text){const el=$('#toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3000);}
const theme=$('.theme-toggle');
function themeState(){theme?.setAttribute('aria-pressed',String(document.documentElement.dataset.theme==='dark'));theme?.setAttribute('aria-label',document.documentElement.dataset.theme==='dark'?'切换为浅色模式':'切换为深色模式');}
themeState();theme?.addEventListener('click',()=>{const value=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=value;try{localStorage.setItem('mursung-theme',value);}catch{}themeState();});
const menu=$('.menu-toggle'),sidebar=$('.sidebar'),scrim=$('.sidebar-scrim');
function closeMenu(){sidebar.classList.remove('open');scrim.hidden=true;menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','展开导航');}
menu?.addEventListener('click',()=>{const open=sidebar.classList.toggle('open');scrim.hidden=!open;menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'关闭导航':'展开导航');if(open)$('a',sidebar).focus();});
scrim?.addEventListener('click',closeMenu);
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&sidebar.classList.contains('open')){closeMenu();menu.focus();}});
document.addEventListener('focusin',event=>{if(sidebar.classList.contains('open')&&!sidebar.contains(event.target)&&event.target!==menu)closeMenu();});
window.matchMedia('(min-width: 801px)').addEventListener('change',closeMenu);
$$('[data-print]').forEach(button=>button.addEventListener('click',()=>window.print()));
const items=$$('[data-item]');let filter='all';
function updateList(){let count=0;const query=($('#list-search')?.value||'').toLocaleLowerCase().trim();for(const item of items){const visible=(filter==='all'||(item.dataset.tags||'').split(' ').includes(filter))&&(!query||(item.dataset.text||'').toLocaleLowerCase().includes(query));item.hidden=!visible;if(visible)count++;}const output=$('[data-filter-count]');if(output)output.textContent=`${count} ${$('[data-collection]')?.dataset.collection==='文章'?'篇文章':'个项目'}`;const noResults=$('.no-results');if(noResults)noResults.hidden=count>0;}
$$('[data-filter]').forEach(button=>button.addEventListener('click',()=>{filter=button.dataset.filter;$$('[data-filter]').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button));});updateList();}));
$('#list-search')?.addEventListener('input',updateList);
const searchDialog=$('#search-dialog'),searchInput=$('#global-search'),searchResults=$('#search-results');let index=null,indexPromise=null,lastSearchTrigger=null;
function textElement(tag,cls,text){const element=document.createElement(tag);if(cls)element.className=cls;element.textContent=text;return element;}
async function loadIndex(){if(index)return index;if(!indexPromise)indexPromise=fetch('/search.json').then(response=>{if(!response.ok)throw Error();return response.json();}).then(data=>(index=data)).catch(error=>{indexPromise=null;throw error;});return indexPromise;}
let searchSequence=0;
async function search(){const sequence=++searchSequence;const query=searchInput.value.trim().toLocaleLowerCase();searchResults.replaceChildren();if(!query){searchResults.append(textElement('p','search-hint','输入关键词，查找文章、项目和技术文档。'));return;}searchResults.append(textElement('p','search-hint','正在查找…'));try{const data=await loadIndex();if(sequence!==searchSequence)return;const tokens=query.split(/\s+/);const results=data.filter(item=>tokens.every(token=>(item.title+' '+item.description+' '+item.text+' '+item.tags.join(' ')).toLocaleLowerCase().includes(token))).sort((a,b)=>Number(b.title.toLocaleLowerCase().includes(query))-Number(a.title.toLocaleLowerCase().includes(query))).slice(0,20);searchResults.replaceChildren();if(!results.length){searchResults.append(textElement('p','search-hint','没有找到相关内容，换个关键词试试。'));return;}for(const item of results){const a=document.createElement('a');a.className='search-result';a.href=item.url;a.append(textElement('small','',item.type),textElement('strong','',item.title),textElement('p','',item.description||item.text.slice(0,90)));searchResults.append(a);}}catch{if(sequence===searchSequence){searchResults.replaceChildren(textElement('p','search-hint','搜索索引暂时不可用，请刷新后重试。'));}}}
function openSearch(trigger){if(searchDialog.open)return;lastSearchTrigger=trigger;searchDialog.showModal();searchInput.focus();loadIndex().catch(()=>{});search();}
$$('[data-open-search]').forEach(button=>button.addEventListener('click',()=>openSearch(button)));
$('[data-close-search]')?.addEventListener('click',()=>searchDialog.close());
searchDialog?.addEventListener('close',()=>lastSearchTrigger?.focus());
searchInput?.addEventListener('input',search);
searchDialog?.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();searchDialog.close();}});
searchInput?.addEventListener('keydown',event=>{if(event.key==='ArrowDown'){$('.search-result',searchResults)?.focus();event.preventDefault();}});
searchResults?.addEventListener('keydown',event=>{const links=$$('.search-result',searchResults),n=links.indexOf(document.activeElement);if(event.key==='ArrowDown'&&n<links.length-1){links[n+1].focus();event.preventDefault();}if(event.key==='ArrowUp'){(n>0?links[n-1]:searchInput).focus();event.preventDefault();}});
document.addEventListener('keydown',event=>{const input=/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)||document.activeElement?.isContentEditable;if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'||event.key==='/'&&!input){event.preventDefault();openSearch($('[data-open-search]'));}});
$$('dialog').forEach(dialog=>dialog.addEventListener('click',event=>{const r=dialog.getBoundingClientRect();if(event.target===dialog&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom))dialog.close();}));
async function copyText(text){if(navigator.clipboard&&window.isSecureContext)return navigator.clipboard.writeText(text);const input=document.createElement('textarea');input.value=text;input.style.cssText='position:fixed;left:-9999px;opacity:0';document.body.append(input);try{input.select();if(!document.execCommand('copy'))throw Error();}finally{input.remove();}}
$$('.prose pre').forEach(pre=>{const button=document.createElement('button');button.type='button';button.className='copy-code';button.textContent='复制代码';button.addEventListener('click',async()=>{try{await copyText($('code',pre).textContent);button.textContent='已复制';setTimeout(()=>button.textContent='复制代码',1800);}catch{toast('复制不可用，请选中代码手动复制。');}});pre.append(button);});
$$('.prose table').forEach(table=>{const wrap=document.createElement('div');wrap.className='table-scroll';table.before(wrap);wrap.append(table);});
const lightbox=$('#lightbox');let lastImage=null;
$$('.prose img').forEach(img=>{img.tabIndex=0;img.setAttribute('role','button');img.setAttribute('aria-label','放大查看 '+(img.alt||'图片'));function open(){lastImage=img;$('img',lightbox).src=img.currentSrc||img.src;$('img',lightbox).alt=img.alt;$('p',lightbox).textContent=img.alt;lightbox.showModal();}img.addEventListener('click',open);img.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();open();}});});
$('[data-close-lightbox]')?.addEventListener('click',()=>lightbox.close());
lightbox?.addEventListener('close',()=>lastImage?.focus());
if('IntersectionObserver'in window){const headings=$$('.prose h2[id],.prose h3[id]');const toc=$$('.toc nav a');const observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){toc.forEach(a=>a.classList.toggle('current',decodeURIComponent(a.hash.slice(1))===entry.target.id));}}},{rootMargin:'-5% 0px -70% 0px'});headings.forEach(h=>observer.observe(h));}

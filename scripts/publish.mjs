import {spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ROOT,json} from '../src/lib.mjs';
import {build} from './build.mjs';
import {checkContent} from './check.mjs';
export function git(args,{input,allowFail=false}={}){return new Promise((resolve,reject)=>{const child=spawn('git',args,{cwd:ROOT,windowsHide:true,env:{...process.env,GIT_TERMINAL_PROMPT:'0'},stdio:['pipe','pipe','pipe']});let stdout='',stderr='';child.stdout.on('data',c=>stdout+=c);child.stderr.on('data',c=>stderr+=c);child.on('error',reject);child.on('close',code=>{if(code&&!allowFail)reject(new Error(stderr.trim()||stdout.trim()||`Git 操作失败 (${code})`));else resolve({stdout:stdout.trim(),stderr:stderr.trim(),code});});if(input)child.stdin.write(input);child.stdin.end();});}
export const publishPaths=['content','public','src','scripts','tools','site.config.json','package.json','package-lock.json','README.md','LICENSE','.github','.gitignore','start-studio.cmd','publish.cmd','index.html'];
export async function gitStatus(){const [config,status,branch,remote]=await Promise.all([json('site.config.json'),git(['status','--porcelain=v1','-uall']),git(['branch','--show-current']),git(['remote','get-url','origin'])]);return{branch:branch.stdout,remote:remote.stdout,publishBranch:config.publishBranch,changes:status.stdout?status.stdout.split('\n'):[],actions:config.repository+'/actions',site:config.url};}
function repoIdentity(url){return url.replace(/^git@github\.com:/,'https://github.com/').replace(/\.git$/,'').replace(/\/$/,'').toLowerCase();}
export async function publish({message,onProgress=()=>{}}={}){
  const config=await json('site.config.json');const status=await gitStatus();
  if(!status.branch)throw new Error('当前处于 detached HEAD，请先切换到本地分支。');
  if(repoIdentity(status.remote)!==repoIdentity(config.repository))throw new Error('origin 与 site.config.json 中的仓库不同，请检查后再发布。');
  if((await git(['diff','--name-only','--diff-filter=U'])).stdout)throw new Error('存在尚未解决的 Git 合并冲突。');
  if((await git(['diff','--cached','--name-only'])).stdout)throw new Error('Git 暂存区中已有改动，请先完成或取消那次暂存，再使用一键发布。');
  onProgress('正在验证内容…');await checkContent();
  onProgress('正在运行自动化测试…');await new Promise((resolve,reject)=>{const child=spawn(process.execPath,['--test','scripts/test/'],{cwd:ROOT,windowsHide:true,stdio:['ignore','pipe','pipe']});let output='';child.stdout.on('data',c=>output+=c);child.stderr.on('data',c=>output+=c);child.on('error',reject);child.on('close',code=>code?reject(new Error(output.slice(-5000))):resolve());});
  onProgress('正在构建静态网站…');await build();
  onProgress('正在检查远端分支…');await git(['fetch','origin',config.publishBranch]);
  const remoteHead=(await git(['rev-parse',`origin/${config.publishBranch}`])).stdout;
  const ancestor=await git(['merge-base','--is-ancestor',remoteHead,'HEAD'],{allowFail:true});
  if(ancestor.code!==0)throw new Error('远端有当前分支未包含的提交。请先拉取并合并远端更新，再重新发布。工具没有覆盖远端内容。');
  const tracked=(await git(['ls-files','--cached','--others','--exclude-standard','-z'])).stdout.split('\0').filter(Boolean);
  const files=tracked.filter(file=>publishPaths.some(base=>file===base||file.startsWith(base+'/')));
  if(files.length){await git(['add','-A','--',...files]);}
  let commit=false;
  if((await git(['diff','--cached','--name-only'])).stdout){onProgress('正在创建 Git 提交…');await git(['commit','-m',message?.trim().slice(0,200)||`Update website ${new Date().toISOString().slice(0,10)}`]);commit=true;}
  onProgress('正在推送到 GitHub…');await git(['push','origin',`HEAD:refs/heads/${config.publishBranch}`]);
  return{ok:true,committed:commit,commit:(await git(['rev-parse','--short','HEAD'])).stdout,site:config.url,actions:config.repository+'/actions',message:'源码已推送，GitHub Pages 部署正在排队。请在 Actions 查看部署结果。'};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){try{console.log(await publish({onProgress:console.log}));}catch(error){console.error(error.message);process.exitCode=1;}}

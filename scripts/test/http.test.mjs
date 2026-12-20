import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {serveStatic} from '../http.mjs';

async function setup(t){
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'mursung-http-test-'));
  const media=Buffer.alloc(4*1024*1024,7);
  await fs.writeFile(path.join(root,'demo.mp4'),media);
  const server=http.createServer((req,res)=>{
    serveStatic(req,res,root,new URL(req.url,'http://localhost').pathname).catch(()=>res.destroy());
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
    const relative=path.relative(os.tmpdir(),root);
    assert(relative.startsWith('mursung-http-test-')&&!relative.includes(path.sep));
    await fs.rm(root,{recursive:true,force:true});
  });
  return{root,media,url:`http://127.0.0.1:${server.address().port}/demo.mp4`};
}

test('Static videos support full reads, HEAD and byte ranges',async t=>{
  const {media,url}=await setup(t);
  const full=await fetch(url);
  assert.equal(full.status,200);
  assert.equal(full.headers.get('content-type'),'video/mp4');
  assert.deepEqual(Buffer.from(await full.arrayBuffer()),media);
  const head=await fetch(url,{method:'HEAD'});
  assert.equal(head.headers.get('content-length'),String(media.length));
  assert.equal((await head.arrayBuffer()).byteLength,0);
  const range=await fetch(url,{headers:{Range:'bytes=10-29'}});
  assert.equal(range.status,206);
  assert.equal(range.headers.get('content-range'),`bytes 10-29/${media.length}`);
  assert.deepEqual(Buffer.from(await range.arrayBuffer()),media.subarray(10,30));
  const invalid=await fetch(url,{headers:{Range:`bytes=${media.length}-`}});
  assert.equal(invalid.status,416);
  await invalid.arrayBuffer();
});

test('Interrupted media requests close file streams before garbage collection',async t=>{
  const {root}=await setup(t);
  const moduleURL=new URL('../http.mjs',import.meta.url).href;
  const script=`
    import http from 'node:http';
    import {setTimeout} from 'node:timers/promises';
    import {serveStatic} from ${JSON.stringify(moduleURL)};
    const server=http.createServer((req,res)=>serveStatic(req,res,${JSON.stringify(root)},'/demo.mp4').catch(()=>res.destroy()));
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const url='http://127.0.0.1:'+server.address().port+'/demo.mp4';
    for(let i=0;i<12;i++){
      await new Promise((resolve,reject)=>{
        const req=http.get(url,res=>res.once('data',()=>{res.destroy();resolve();}));
        req.on('error',reject);
      });
    }
    for(let i=0;i<5;i++){await setTimeout(30);global.gc();}
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  `;
  const result=await new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,['--expose-gc','--input-type=module','-e',script],{
      cwd:path.dirname(fileURLToPath(import.meta.url)),windowsHide:true
    });
    let stderr='';
    child.stderr.on('data',chunk=>stderr+=chunk);
    child.on('error',reject);
    child.on('close',code=>resolve({code,stderr}));
  });
  assert.equal(result.code,0,result.stderr);
  assert.doesNotMatch(result.stderr,/FileHandle|garbage collection|ERR_INVALID_STATE/);
});

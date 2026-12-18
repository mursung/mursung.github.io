import http from 'node:http';
import fs from 'node:fs';
import {build} from './build.mjs';
import {serveStatic} from './http.mjs';
import {ROOT} from '../src/lib.mjs';
import path from 'node:path';
const port=Number(process.env.PORT||4321);let building=false,again=false;
async function rebuild(){if(building){again=true;return;}building=true;try{await build();console.log(`[${new Date().toLocaleTimeString()}] Build complete`);}catch(error){console.error(error.message);}finally{building=false;if(again){again=false;await rebuild();}}}
await rebuild();
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');serveStatic(req,res,path.join(ROOT,'dist'),url.pathname).catch(error=>{console.error(error);if(!res.headersSent)res.writeHead(500);res.end('Preview error');});});
server.listen(port,'127.0.0.1',()=>console.log(`Preview → http://127.0.0.1:${port}\nEdit files and refresh to see changes. Press Ctrl+C to stop.`));
let timer;for(const folder of ['src','content','public'])fs.watch(path.join(ROOT,folder),{recursive:true},()=>{clearTimeout(timer);timer=setTimeout(rebuild,200);});fs.watch(path.join(ROOT,'site.config.json'),()=>rebuild());

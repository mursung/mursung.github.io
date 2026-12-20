import test from 'node:test';
import assert from 'node:assert/strict';
import {createStudioAuth} from '../studio-auth.mjs';

const token='a'.repeat(64),port=4310;
const request=(headers={})=>({headers:{host:`127.0.0.1:${port}`,...headers}});
test('Studio accepts a valid launch token and rejects invalid credentials',()=>{
  const auth=createStudioAuth({token,port});
  assert.doesNotThrow(()=>auth.authorize(request({'x-studio-token':token})));
  for(const value of ['', 'wrong', '中'.repeat(64)])assert.throws(()=>auth.authorize(request({'x-studio-token':value})));
});
test('Studio sets a private same-site cookie usable in another tab',()=>{
  const auth=createStudioAuth({token,port}),headers={};
  auth.establish({setHeader:(key,value)=>headers[key]=value},token);
  const cookie=headers['Set-Cookie'];
  assert.match(cookie,/HttpOnly; SameSite=Strict; Path=\/api\//);
  assert.equal(headers['Cache-Control'],'no-store');
  assert.equal(headers['Referrer-Policy'],'no-referrer');
  assert.doesNotThrow(()=>auth.authorize(request({cookie:cookie.split(';')[0]})));
  assert.throws(()=>createStudioAuth({token,port}).authorize(request({cookie:cookie.split(';')[0]})));
});
test('Studio keeps host, origin and cross-site request protections with cookies',()=>{
  const auth=createStudioAuth({token,port}),headers={};
  auth.establish({setHeader:(key,value)=>headers[key]=value},token);
  const cookie=headers['Set-Cookie'].split(';')[0];
  for(const extra of [{host:'evil.example'},{origin:'https://evil.example'},{'sec-fetch-site':'cross-site'}])assert.throws(()=>auth.authorize(request({cookie,...extra})));
  assert.throws(()=>auth.establish({setHeader(){}},'wrong'));
});

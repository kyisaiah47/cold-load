import {createRequire} from 'module';import fs from 'fs';
const r=createRequire(new URL('./pw/x.js',import.meta.url));const {chromium}=r('playwright-core');
const d=fs.readdirSync(process.env.HOME+'/Library/Caches/ms-playwright').filter(x=>x.startsWith('chromium_headless_shell')).pop();
const find=p=>{for(const f of fs.readdirSync(p,{withFileTypes:true})){const q=p+'/'+f.name;if(f.isDirectory()){const z=find(q);if(z)return z}else if(/^chrome-headless-shell$/.test(f.name))return q}};
const b=await chromium.launch({executablePath:find(process.env.HOME+'/Library/Caches/ms-playwright/'+d)});
const p=await b.newPage({viewport:{width:1920,height:1080}});await p.goto('file://'+new URL('./cover.html',import.meta.url).pathname);await p.waitForTimeout(800);
await p.screenshot({path:new URL('../submit/cover.png',import.meta.url).pathname});await b.close();

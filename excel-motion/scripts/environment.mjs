import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import {cached,acquire,cache,isolated,exe} from './packages.mjs'
import {fallback} from './xlsx-reader.mjs'
const req=createRequire(import.meta.url)
import {host} from './platform.mjs'
const {env}=process
export const info=(...args)=>console.error('[Excel Motion]',...args)
const must=(k,setup)=>cached(k)||(setup?acquire(k):null)
function resolvePkg(k){
 if(isolated)return
 for(const dir of [env.CODEX_NODE_ROOT,path.dirname(process.execPath),path.resolve(path.dirname(process.execPath),'..'),path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node')].filter(Boolean)){
  try{return req.resolve(k,{paths:[dir]})}catch{}
 }
}
export async function excel(setup){
 const file=resolvePkg('@oai/artifact-tool')
 if(file)try{
  const api=await import(pathToFileURL(file).href)
  if(api.FileBlob&&api.SpreadsheetFile){info('Excel · Codex');return api}
 }catch(e){info(e.message)}
 const zip=must('fflate',setup),xml=must('@xmldom/xmldom',setup)
 if(!zip||!xml)throw Error('缺少读表组件，需配置 fflate 与 xmldom')
 info('Excel · 本地备用解析器')
 return fallback(zip,xml)
}
function findTool(tool,setup){
 const key='@'+tool+'-installer/'+host.key
 const locations=isolated?[]:[...host.locations]
 const local=cached(key)
 if(local)locations.push(local)
 function valid(dir){
  if(!dir||!path.isAbsolute(dir))return
  const file=path.join(dir,tool+exe)
  if(!fs.existsSync(file))return
  try{
   const out=execFileSync(file,tool==='ffmpeg'?['-hide_banner','-encoders']:['-version'],{encoding:'utf8',timeout:15000,stdio:['ignore','pipe','pipe']})
   if(tool==='ffmpeg'?!/\blibx264\b/.test(out):!out.includes('ffprobe version'))return
   info(tool,file);return file
  }catch{}
 }
 for(const dir of new Set(locations)){const f=valid(dir);if(f)return f}
 if(setup){const f=valid(acquire(key));if(f)return f}
 throw Error('未找到可用的 '+tool+(tool==='ffmpeg'?'（需 libx264）':''))
}
export function media(setup){
 const result={},errors=[]
 for(const tool of ['ffmpeg','ffprobe'])try{result[tool]=findTool(tool,setup)}catch(e){errors.push(e.message)}
 if(errors.length)throw Error(errors.join('，'))
 return result
}
const privateBrowser=path.join(cache,'browsers')
const privateExe=()=>{
 if(!fs.existsSync(privateBrowser))return
 const folders=fs.readdirSync(privateBrowser).filter(n=>/^chromium_headless_shell-\d+$/.test(n)).sort().reverse()
 for(const f of folders){
  const base=path.join(privateBrowser,f)
  for(const file of host.shells){
   const p=path.join(base,file)
   if(fs.existsSync(p))return p
  }
 }
}
export async function browser(setup){
 let engine
 const api=resolvePkg('playwright')||resolvePkg('playwright-core')
 if(api)try{engine=req(api).chromium}catch{}
 if(!engine){
  const mod=must('playwright-core',setup)
  if(!mod)throw Error('缺少 Playwright，需配置浏览器驱动')
  engine=req(mod).chromium
 }
 const args=host.args
 const attempts=isolated?[]:[...host.channels.map(channel=>({channel})),{}]
 const local=privateExe()
 if(local)attempts.push({executablePath:local})
 let cause=''
 for(const choice of attempts){
  try{
   const b=await engine.launch({...choice,args,timeout:18000})
   info('浏览器',choice.channel||choice.executablePath||'Chromium',b.version());return b
  }catch(e){cause=e.message.split('\n')[0]}
 }
 if(!setup)throw Error('无法启动浏览器，请检查权限或配置独立 Chromium。'+cause)
 if(/EPERM|EACCES|Operation not permitted|permission denied/i.test(cause))throw Error('请允许本地浏览器启动后重试。'+cause)
 const core=acquire('playwright-core')
 info('安装独立 Chromium 至',privateBrowser)
 execFileSync(process.execPath,[path.join(core,'cli.js'),'install','chromium','--only-shell'],{stdio:'inherit',timeout:360000,env:{...env,PLAYWRIGHT_BROWSERS_PATH:privateBrowser,PLAYWRIGHT_SKIP_BROWSER_GC:'1'}})
 const executablePath=privateExe()
 if(!executablePath)throw Error('未发现 Chromium 可执行文件')
 const b=await req(core).chromium.launch({args,executablePath})
 info('独立 Chromium',b.version());return b
}
let fontCSS,fontDir
async function glyphs(p){
 return p.evaluate(()=>{
  const cv=document.createElement('canvas');cv.width=cv.height=64
  const c=cv.getContext('2d')
  function signature(txt){
   c.clearRect(0,0,64,64);c.font='500 42px "PingFang SC",sans-serif'
   c.fillText(txt,2,48)
   return cv.toDataURL()
  }
  return new Set(Array.from('乐迷投票数据',signature)).size===6
 })
}
export async function configureFonts(b,setup){
 const p=await b.newPage()
 try{
  if(!isolated&&await glyphs(p)){info('中文字体 · 系统字形检查通过');return}
  const dir=must('@fontsource-variable/noto-sans-sc',setup)
  if(!dir)throw Error('缺少中文字形，请配置思源黑体')
  fontDir=dir
  fontCSS=fs.readFileSync(path.join(dir,'index.css'),'utf8').replaceAll('./files/', 'https://fonts.excel-motion.invalid/')
  info('加载本地字体')
  await pageFonts(p,'乐迷投票数据')
  if(!await glyphs(p))throw Error('中文字体加载失败')
  info('中文字体 · 专用 Noto Sans SC 字形检查通过')
 }finally{await p.close()}
}
export async function pageFonts(p,scene){
 if(!fontCSS)return
 const source=await p.evaluate(()=>Array.from(document.scripts,s=>s.textContent).join(''))
 const chars=Array.from(new Set((source+JSON.stringify(scene)+'全年月份新增排名占比累计总量涨跌领先票数').match(/[\u3000-\u9fff\uff00-\uffef]/gu))).join('')
 await p.route('https://fonts.excel-motion.invalid/**',route=>{
  const f=new URL(route.request().url()).pathname.slice(1)
  if(!/^[\w-]+\.woff2$/.test(f))return route.abort()
  return route.fulfill({path:path.join(fontDir,'files',f),contentType:'font/woff2',headers:{'Access-Control-Allow-Origin':'*'}})
 })
 await p.addStyleTag({content:fontCSS,timeout:12000})
 await p.evaluate(async chars=>{
  const loaded=await Promise.race([document.fonts.load('500 40px "Noto Sans SC Variable"',chars),new Promise((_,reject)=>setTimeout(()=>reject(Error('加载字体超时')),12000))])
  if(!loaded.length)throw Error('备用字体不存在')
  const proto=CanvasRenderingContext2D.prototype
  const d=Object.getOwnPropertyDescriptor(proto,'font')
  Object.defineProperty(proto,'font',{...d,set(s){
    d.set.call(this,s.replace(/px\s+/, 'px "Noto Sans SC Variable", '))
  }})
 },chars)
}
export function banner(){
 info(process.platform,process.arch,'Node',process.version)
 info('专用缓存',cache)
 if(Number(process.versions.node.split('.')[0])<20)throw Error('需要 Codex 自带 Node 或 Node 20 以上')
}

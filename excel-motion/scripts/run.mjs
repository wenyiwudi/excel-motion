import {suggest} from './suggest.mjs'
import {parseArgs} from 'node:util'
import * as env from './environment.mjs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {existsSync,constants} from 'node:fs'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {read} from './excel.mjs'
import {race,units,sum} from './story.mjs'
import {mix,piles,trend} from './charts.mjs'
const adapters={'01':race,'02':units,'03':mix,'04':piles,'05':trend}
const root=fileURLToPath(new URL('../assets/',import.meta.url))
const config={'01':['01-排名赛跑',41,[1,9,14.5,19,23,26.6,36]],'02':['02-百人图',37,[3,8,13,19,26.4,30,35]],
 '03':['03-构成变化',44,[2,7,11,15,17.5,24,33,42]],
 '04':['04-总量拆解',39.5,[3,8,11.5,17,22,25,30,35]],
 '05':['05-每月新增趋势',36,[3,8,11,16,18.5,23.8,26.8,34]]}
const options=Object.fromEntries(['input','template','unit','title','sheet','year','mode','focus','out','merge'].map(k=>[k,{type:'string'}]))
for (const k of ['check','music','simulated','preview','help','doctor','setup','smoke','recommend','gallery'])options[k]={type:'boolean'}
let tools
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const gethash=f=>execFileSync(tools.ffmpeg,['-v','error','-i',f,'-map','0:a:0','-c','copy','-f','hash','-hash','sha256','-'],{encoding:'utf8'}).trim()
async function display(browser,id,data){
 const p=await browser.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.route(/^https?:/,r=>r.abort())
 await p.addInitScript(d=>{window.motionData=d},data)
 await p.goto(pathToFileURL(path.join(root,id+'.html')).href+'?rec=1')
 check(!errors.length,errors.join('; '))
 const dur=await p.evaluate(async()=>{await window.__scene.ready;return window.__scene.duration})
 check(dur===config[id][1],'模板未能正确加载')
 await env.pageFonts(p,data)
 const sheet=await p.evaluate(async times=>{
  const canvas=document.querySelector('canvas'),o=document.createElement('canvas')
  o.width=270*times.length;o.height=480
  const ctx=o.getContext('2d')
  const text=CanvasRenderingContext2D.prototype.fillText
  const bad=new Set()
  CanvasRenderingContext2D.prototype.fillText=function(str,x,y,...args){
    const w=this.measureText(str).width,left=x-(this.textAlign==='right'?w:this.textAlign==='center'?w/2:0)
    if(this.canvas===canvas&&(left<0||left+w>1080||y<0||y>1920||/NaN|undefined|Infinity/.test(str)))bad.add(String(str))
    return text.call(this,str,x,y,...args)
  }
  for (const [i,t] of times.entries()){
   await window.__scene.seek(t);ctx.drawImage(canvas,i*270,0,270,480)
  }
  CanvasRenderingContext2D.prototype.fillText=text
  if(bad.size)throw Error('文字超出画布或数值异常，请精简类别、单位或标题 '+[...bad].join(' / '))
  return o.toDataURL('image/jpeg',.94).split(',')[1]
 },config[id][2])
 check(!errors.length,errors.join('; '))
 return {p,sheet}
}
async function encode(p,id,dest,brief=false){
 const sec=brief?2:config[id][1],audio=path.join(root,id+'.m4a')
 const ff=spawn(tools.ffmpeg,['-v','error','-n','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-i',audio,'-map','0:v','-map','1:a','-t',String(sec),'-c:v','libx264','-crf','20','-preset','slow','-x264-params','aq-mode=3','-pix_fmt','yuv420p','-c:a','copy','-metadata','artist=UltraMotion · Siyuan Sun (Miles)','-metadata','comment=Excel Motion | Based on UltraMotion by Siyuan Sun (Miles) | MIT | https://github.com/sunsiyuan/ultramotion','-movflags','+faststart',dest],{stdio:['pipe','ignore','inherit']})
 const done=once(ff,'close');done.catch(()=>{})
 let broken
 ff.stdin.on('error',err=>{broken=err})
 try {
  for(let i=0;i<sec*30;i++){
   const jpeg=await p.evaluate(async t=>{await window.__scene.seek(t);return document.querySelector('canvas').toDataURL('image/jpeg',.95).split(',')[1]},i/30)
   if(broken)throw broken
   if(ff.stdin.destroyed)throw Error('视频编码进程退出')
   if(!ff.stdin.write(Buffer.from(jpeg,'base64')))await once(ff.stdin,'drain')
   if(i%300===0)console.log(id,i+'/'+sec*30)
  }
  ff.stdin.end()
  check((await done)[0]===0,'FFmpeg 编码失败')
 }finally{if(ff.exitCode===null)ff.kill()}
 const streams=JSON.parse(execFileSync(tools.ffprobe,['-v','error','-show_streams','-of','json',dest],{encoding:'utf8'})).streams
 const [v,a]=streams
 check(v.codec_name==='h264'&&v.width===1080&&v.height===1920&&v.r_frame_rate==='30/1'&&+v.nb_frames===sec*30&&+v.duration===sec&&a.codec_name==='aac'&&(brief?Math.abs(+a.duration-sec)<.05:+a.duration===sec),'帧数、分辨率或时长校验失败')
 if(!brief)check(gethash(audio)===gethash(dest),'原音轨不匹配')
 execFileSync(tools.ffmpeg,['-v','error','-xerror','-i',dest,'-f','null','-'])
}
async function diagnostic(opt){
 const errors=[]
 let b,api,d,tmp
 try{
  try{
   api=await env.excel(opt.setup)
   d=await read(path.join(root,'example.xlsx'),{mode:'cumulative',music:true,simulated:true,merge:'爵士,古典',focus:'电子'},api)
   check(sum(d.months[11])===1000&&d.year===2026&&sum(d.months[5])===500,'样表解析结果不符')
   env.info('样表通过 · 12 个月、6 类、1,000 票')
  }catch(e){errors.push(e.message)}
  try{tools=env.media(opt.setup)}catch(e){errors.push(e.message)}
  try{b=await env.browser(opt.setup);await env.configureFonts(b,opt.setup)}catch(e){errors.push(e.message)}
  for(const id of Object.keys(config))for(const ext of ['html','m4a'])if(!existsSync(path.join(root,id+'.'+ext)))errors.push('缺少模板 '+id+'.'+ext)
  if(errors.length)throw Error(errors.join('\n')+(opt.setup?'':'\n如缺组件，请使用 --setup 自动配置。'))
  if(opt.setup||opt.smoke){
   tmp=await fs.mkdtemp(path.join(os.tmpdir(),'excel-motion-'))
   const {p}=await display(b,'01',race(d))
   await encode(p,'01',path.join(tmp,'verify.mp4'),true)
   await p.close()
   env.info('测试片通过 · 60 帧，1080×1920，H.264 + AAC，已完整解码')
  }
  env.info('环境检查通过')
 }finally{
  if(b)await b.close()
  if(tmp)await fs.rm(tmp,{recursive:true,force:true})
 }
}
async function run(){
 const {values:opt}=parseArgs({options})
 if(opt.help){console.log('run.mjs --gallery | --input FILE.xlsx --recommend | --doctor | --setup | --smoke | --input FILE.xlsx --template 01|02|03|04|05|auto|both|all|03,04,05 [--mode cumulative|monthly] [--sheet NAME] [--focus NAME] [--merge A,B] [--unit 票] [--year YYYY] [--music] [--title TITLE] [--simulated] --out DIR [--check|--preview]');return}
 if(opt.gallery){console.log(path.join(root,'gallery.html'));return}
 env.banner()
 if(opt.doctor||opt.setup||opt.smoke){
  check([opt.doctor,opt.setup,opt.smoke].filter(Boolean).length===1&&!opt.input,'检测、配置、测试和渲染请分开运行')
  return diagnostic(opt)
 }
 check(opt.input,'请指定 --input 表格.xlsx')
 const api=await env.excel(false)
 const d=await read(opt.input,opt,api)
 const summary={sheet:d.sheet,year:d.year,mode:d.mode,layout:d.notes,genres:d.genres,end:d.months[11],total:sum(d.months[11]),half:sum(d.months[5]),focus:d.genres[0]}
 if(opt.recommend||!opt.template||opt.template==='auto'){
  const choice=suggest(d,adapters)
  console.log(JSON.stringify({...summary,...choice}))
  if(opt.recommend||!opt.template)return
  opt.template=choice.recommended
 }
 const ids=opt.template==='all'?Object.keys(config):opt.template==='both'?['01','02']:(opt.template||'').split(/[,，]/)
 check(opt.input&&ids.every(id=>Object.hasOwn(config,id))&&ids.length===new Set(ids).size,'请指定 --input 表格.xlsx 和 --template 01 至 05 的编号，多选用逗号分隔')
 const scenes=ids.map(id=>[id,adapters[id](d)])
 console.log(JSON.stringify({...summary,scenes:scenes.map(([id,x])=>[id,x.lines||{beats:x.beats,groups:x.edu||x.cats,half:x.oldIn,exact:x.exact,series:x.series,detail:x.detail,compare:x.compare},x.source])}))
 if(opt.check)return
 check(opt.out,'请指定 --out 新目录')
 const target=path.resolve(opt.out)
 await fs.mkdir(target,{recursive:true})
 const extension=opt.preview?'.jpg':'.mp4'
 const outputs=ids.map(id=>path.join(target,config[id][0]+extension))
 for(const f of outputs)check(!existsSync(f),'文件已存在，请指定新的输出目录 '+f)
 if(!opt.preview)tools=env.media(false)
 const browser=await env.browser(false)
 let tmp
 try{
  await env.configureFonts(browser,false)
  tmp=await fs.mkdtemp(path.join(target,'.render-'))
  for(const [id,data] of scenes){
   const {p,sheet}=await display(browser,id,data)
   const file=path.join(tmp,id+extension)
   if(opt.preview)await fs.writeFile(file,Buffer.from(sheet,'base64'))
   else await encode(p,id,file)
   await p.close()
  }
  for(const [i,id] of ids.entries()){
   await fs.copyFile(path.join(tmp,id+extension),outputs[i],constants.COPYFILE_EXCL)
   console.log('OK',outputs[i])
  }
 }finally{
  await browser.close()
  if(tmp)await fs.rm(tmp,{recursive:true,force:true})
 }
}
run().catch(e=>{console.error(e.message);process.exitCode=1})

// Explicit --setup only. Pin archive bytes and never invoke npm hooks.
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import {host} from './platform.mjs'
import path from 'node:path'
import {createHash} from 'node:crypto'
const {env}=process
export const packages=JSON.parse(fs.readFileSync(new URL('./packages.json',import.meta.url),'utf8'))
export const cache=host.cache
export const isolated=env.EXCEL_MOTION_ISOLATE==='1'
export const exe=host.exe
const sys=host.system
const versionFolder=name=>path.join(cache,name.replace(/[\/@]/g,'_')+'-'+packages[name].version)
const sum=file=> 'sha512-'+createHash('sha512').update(fs.readFileSync(file)).digest('base64')
export function cached(name){
 if(!packages[name])return null
 const dir=versionFolder(name)
 if(!fs.existsSync(dir))return null
 try {
  const record=JSON.parse(fs.readFileSync(path.join(dir,'verified.json'),'utf8'))
  if(record.source!==packages[name].hash||!record.files.length)return null
  for(const [f,h] of record.files)if(sum(path.join(dir,'package',f))!==h)return null
  return path.join(dir,'package')
 }catch{return null}
}
function listing(dir,original=dir){
 return fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
  const f=path.join(dir,entry.name)
  if(entry.isDirectory())return listing(f,original)
  if(!entry.isFile())throw Error('意外文件类型 '+entry.name)
  return [[path.relative(original,f),sum(f)]]
 })
}
export function acquire(name){
 const pkg=packages[name]
 if(!pkg)throw Error('当前架构没有预设下载包 '+name)
 const found=cached(name)
 if(found)return found
 const dest=versionFolder(name)
 fs.mkdirSync(cache,{recursive:true,mode:0o700})
 const stage=fs.mkdtempSync(path.join(cache,'install-'))
 try {
  for(const cmd of ['curl','tar'])if(!fs.existsSync(sys(cmd)))throw Error('缺少系统工具 '+sys(cmd))
  const archive=path.join(stage,'source.tgz')
  console.error('下载到专用缓存',name,pkg.version)
  if(!pkg.url.startsWith('https://registry.npmjs.org/'))throw Error('未知下载源')
  execFileSync(sys('curl'),['-q','--proto','=https','--proto-redir','=https','-fsSL','--retry','2','--connect-timeout','15','--max-time','180','-o',archive,pkg.url],{stdio:'inherit',timeout:400000})
  if(sum(archive)!==pkg.hash)throw Error('校验未通过，停止解包 '+name)
  execFileSync(sys('tar'),['-xzf',archive,'-C',stage],{timeout:90000})
  fs.unlinkSync(archive)
  const dir=path.join(stage,'package')
  const manifest=JSON.parse(fs.readFileSync(path.join(dir,'package.json'),'utf8'))
  if(manifest.name!==name||manifest.version!==pkg.version)throw Error('软件包标识不符')
  const binary=name.match(/^@(ffmpeg|ffprobe)-installer\//)?.[1]
  if(binary&&!host.win)fs.chmodSync(path.join(dir,binary+exe),0o755)
  fs.writeFileSync(path.join(stage,'verified.json'),JSON.stringify({source:pkg.hash,files:listing(dir)}))
  if(fs.existsSync(dest)){
   if(cached(name))return path.join(dest,'package')
   fs.renameSync(dest,dest+'.invalid-'+Date.now())
  }
  fs.renameSync(stage,dest)
  return path.join(dest,'package')
 }finally{fs.rmSync(stage,{recursive:true,force:true})}
}

import path from 'node:path'
import os from 'node:os'
export function plan(platform,arch,env,home){
 const win=platform==='win32'
 if(!(win?arch==='x64':platform==='darwin'&&['arm64','x64'].includes(arch))){
  throw Error('当前自动配置支持 Apple 芯片、Intel Mac 和 Windows x64，检测到 '+platform+' '+arch)
 }
 const p=win?path.win32:path.posix
 const local=env.LOCALAPPDATA||p.join(home,'AppData','Local')
 const tools=win?p.join(env.SystemRoot||'C:\\Windows','System32'):'/usr/bin'
 const cacheRoot=env.EXCEL_MOTION_CACHE||(win?p.join(local,'excel-motion','Cache'):p.join(home,'Library','Caches','excel-motion'))
 const targets=win?[p.join(local,'Microsoft','WinGet','Links'),p.join(env.ProgramData||'C:\\ProgramData','chocolatey','bin'),'C:\\ffmpeg\\bin']:['/opt/homebrew/bin','/usr/local/bin','/opt/local/bin']
 const exe=win?'.exe':''
 const key=platform+'-'+arch
 return {key,win,exe,cache:p.resolve(cacheRoot,key),system:name=>p.join(tools,name+exe),
  locations:[...(env.PATH||env.Path||'').split(p.delimiter).map(x=>x.replace(/^"(.*)"$/,'$1')).filter(x=>p.isAbsolute(x)),...targets],
  shells:win?['chrome-headless-shell-win64/chrome-headless-shell.exe','chrome-win/headless_shell.exe']:['chrome-headless-shell-mac-'+arch+'/chrome-headless-shell'],
  channels:win?['chrome','msedge']:['chrome'],
  args:win?[]:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}
}
export const host=plan(process.platform,process.arch,process.env,os.homedir())

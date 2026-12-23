import {normalize} from './layout.mjs'
import {sum} from './story.mjs'
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const cell=v=>String(v??'').trim()
function date(v){
 if(typeof v==='number'&&v>=36526&&v<=109573){
   const d=new Date((v-25569)*86400000)
   return [d.getUTCFullYear(),d.getUTCMonth()+1]
 }
 const m=cell(v).match(/^(?:(\d{4})[-/.年])?\s*(\d{1,2})(?:月|[-/.]\d{1,2}|月\d{1,2}日)?$/)
 return m?[Number(m[1]||0),+m[2]]:[0,0]
}
export async function read(file,opt,api){
 const {FileBlob,SpreadsheetFile}=api
 check(/\.xlsx$/i.test(file),'请使用 .xlsx 工作簿')
 const wb=await SpreadsheetFile.importXlsx(await FileBlob.load(file))
 const {sh,rows,mode,notes}=normalize(wb,opt,date)
 const x=0,y=0,h=rows[0]
 const indexes=[]
 for(let i=x+1;i<h.length;i++){
  const k=cell(h[i])
  check(!/^(?:__proto__|prototype|constructor|\d+)$/.test(k)&&!/[\r\n]/.test(k),'请用简短的文本类别名')
  check([...k].reduce((a,c)=>a+(c.charCodeAt(0)<128?1:2),0)<=7,'类别名“'+k+'”过长，请提供最多 3 个汉字的简称')
  indexes.push(i)
 }
 let genres=indexes.map(i=>cell(h[i]))
 check(genres.length>=2&&genres.length<=10&&new Set(genres).size===genres.length,'需 2 到 10 个不重复的分类列')
 let year=date(rows[y+1][x])[0],months=[]
 if(opt.year)check(/^\d{4}$/.test(opt.year)&&(!year||year===+opt.year),'指定年份和工作簿不一致')
 check(['cumulative','monthly'].includes(mode),'--mode 仅支持 cumulative 或 monthly')
 for(let j=0;j<12;j++){
  const row=rows[y+j+1], [yr,m]=date(row[x])
  check(yr===year&&m===j+1,'月份缺失、重复或顺序错误，应为 '+(j+1)+' 月')
  const vals=indexes.map((i,p)=>{
   const v=row[i],at=m+' 月 '+genres[p]
   check(Number.isSafeInteger(v)&&v>=0,at+' 缺失或格式不对，请填写大于等于 0 的整数')
   const last=j?months[j-1][p]:0
   check(mode==='monthly'||v>=last,at+' 累计值回落。若为当月新增，请确认后使用 --mode monthly')
   return mode==='monthly'?last+v:v
  })
  check(sum(vals)>0&&sum(vals)<=99999999,'首月总量须为正数，每月累计合计须在 8 位以内')
  months.push(vals)
 }
 const end=months.at(-1),focus=opt.focus||genres[end.indexOf(Math.max(...end))]
 check(genres.includes(focus),'未找到重点类别 '+focus)
 const merge=opt.merge?.split(/[,，]/).map(cell)||[]
 if(merge.length)check(genres.length===6&&merge.length===2&&new Set(merge).size===2&&merge.every(k=>genres.includes(k)&&k!==focus),'合并须指定两个不同的非重点类别')
 let sorted=[focus,...genres.filter(k=>k!==focus&&!merge.includes(k)),...merge]
 const idx=sorted.map(k=>genres.indexOf(k))
 const music=opt.music||false,yearLabel=year||Number(opt.year)||null
 const title=opt.title||(music?'乐迷投票':sh.name),unit=opt.unit||(music?'票':'份')
 check(title.length<=20&&unit.length<=2&&!/[\r\n]/.test(title+unit),'请使用简短的标题和单位')
 return {mode,notes,year:yearLabel,months:months.map(r=>idx.map(i=>r[i])),genres:sorted,merge:!!merge.length,unit,title,music,sim:!!opt.simulated,sheet:sh.name}
}

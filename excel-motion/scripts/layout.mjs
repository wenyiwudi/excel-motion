// Normalize only unambiguous month/category grids in memory. Never edit the source.
const text=v=>String(v??'').trim()
const month=/^(月份|日期|年月|时间|月度|month|date)$/i
const group=/^(分类|类别|项目|曲风|产品|品类|品牌|名称|科目|category|genre|item|类别[\/＼\\]月份)$/i
const value=/^(?:(?:月末|截至月末)?累计|当月新增|每月新增|当月|新增|月度)?(?:总数|数值|数量|销量|得票|票数|人数|件数|value|count)?$/i
const total=/^(?:累计总票|当月新增|合计|总计|累计合计|总票数|总数|total)$/i
function need(ok,why){if(!ok)throw Error(why)}
export function numeric(v){
 if(typeof v!=='string')return v
 const s=v.trim()
 return /^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)$/.test(s)?Number(s.replaceAll(',','')):v
}
export function normalize(wb,opt,date){
 const candidates=[]
 for(const sh of wb.worksheets.items){
  if(opt.sheet&&sh.name!==opt.sheet)continue
  const range=sh.getUsedRange(true)
  if(!range)continue
  const rows=range.values,formulas=range.formulas
  for(let y=0;y<rows.length;y++){
   const row=rows[y],labels=row.map(text)
   const t=labels.findIndex(k=>month.test(k)),g=labels.findIndex(k=>group.test(k))
   const cols=labels.flatMap((k,i)=>k?[i]:[])
   const isMonth=v=>{const [,m]=date(v);return m>=1&&m<=12}
   const times=cols.filter(i=>isMonth(row[i]))
   if(times.length>=3&&(g>=0||t>=0||(times.length===12&&times[0]>0&&!text(row[times[0]-1])))){
    const x=g>=0?g:t>=0?t:times[0]-1
    if(times[0]>x)candidates.push({sh,y,x,rows,formulas,kind:'横向月份',times})
   }else if(t>=0&&cols.length>1){
    const others=cols.filter(i=>i!==g&&i!==t)
    const long=g>=0&&others.some(i=>value.test(labels[i]))
    candidates.push({sh,y,x:t,rows,formulas,kind:long?'分类明细':'纵向月份',g,others})
   }
  }
 }
 need(candidates.length===1,candidates.length?'检测到多个表头，请用 --sheet 选定一张工作表，或提供单一数据区域':'找不到月份表头，请使用月份列或 1 至 12 月表头')
 const {sh,y,x,rows,formulas,kind,times,g,others}=candidates[0]
 const h=rows[y]
 const notes=[kind],pool=new Map(),names=[]
 const get=(i,j)=>{
  need(!formulas[i]?.[j],'输入区含公式，请先核算后在副本中转为数值')
  return rows[i][j]
 }
 const remember=k=>{
  need(k&&!names.includes(k),'有空白或重复的类别名 '+k)
  names.push(k)
 }
 const put=(v,k,n)=>{
  const [year,m]=date(v)
  need(m>=1&&m<=12,'月份无法识别，请核对 '+text(v).slice(0,30))
  if(!pool.has(m))pool.set(m,{year,v,items:new Map()})
  const r=pool.get(m)
  need(r.year===year&&!r.items.has(k),m+' 月 '+k+' 有重复记录或多个年份，请先确认汇总规则')
  if(typeof n==='string'&&typeof numeric(n)==='number'&&!notes.includes('数字文本转整数'))notes.push('数字文本转整数')
  r.items.set(k,numeric(n))
 }
 const content=rows.slice(y+1).map((r,i)=>i+y+1).filter(i=>rows[i].some(v=>text(v)))
 const hints=[sh.name,...rows.slice(0,y).flat().map(text).filter(k=>k.length<40)]
 if(kind==='横向月份'){
  need(times.length===12,'横向表需要完整 12 个月')
  need(h.every((v,j)=>j<=x||!text(v)||times.includes(j)||total.test(text(v))),'月份外有未识别的列，请先确认数据区域')
  for(const i of content){
   const k=text(get(i,x))
   if(total.test(k))continue
   remember(k)
   for(const j of times)put(get(y,j),k,get(i,j))
  }
  notes.push('已转置')
 }else if(kind==='分类明细'){
  need(others.length===1,'明细表有多个度量或其他列，请选定月份、类别和一个数值列')
  const j=others[0]
  hints.push(text(h[j]))
  for(const i of content){
   const k=text(get(i,g))
   need(!total.test(k),'明细中含汇总项，请先确认并移除汇总行')
   if(!names.includes(k))remember(k)
   put(get(i,x),k,get(i,j))
  }
  notes.push('已按月展开')
 }else{
  const cols=[]
  for(let j=x+1;j<Math.max(h.length,...content.slice(0,14).map(i=>rows[i].length));j++){
   const k=text(get(y,j))
   if(total.test(k))continue
   if(!k){need(content.every(i=>!text(rows[i][j])),'存在无表头的数据列');continue}
   remember(k);cols.push(j)
  }
  for(const i of content){
   if(/^(?:全年占比|年度占比|合计|总计|全年合计|total)$/i.test(text(rows[i][x])))continue
   cols.forEach((j,n)=>put(get(i,x),names[n],get(i,j)))
  }
 }
 const keys=Array.from(pool.keys())
 const missing=Array.from({length:12},(_,i)=>i+1).filter(m=>!pool.has(m))
 need(!missing.length,'缺少 '+missing.join('、')+' 月的数据，不能用零替代')
 if(keys.some((m,i)=>m!==i+1))notes.push('月份已升序排列')
 const result=[['月份',...names]]
 for(let m=1;m<=12;m++){
  const {v,items}=pool.get(m)
  result.push([v,...names.map(k=>items.get(k))])
 }
 const cumulative=hints.some(s=>/累计|累积|cumulative/i.test(s))
 const monthly=hints.some(s=>/每月新增|当月新增|本月新增|当月销量|月新增|monthly/i.test(s))
 const mode=opt.mode||(cumulative!==monthly?(cumulative?'cumulative':'monthly'):null)
 need(mode,'请确认每个数字是截至月末的累计值，还是当月新增值（--mode cumulative 或 monthly）')
 return {sh,rows:result,mode,notes}
}

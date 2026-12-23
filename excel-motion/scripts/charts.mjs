// Adapters for UltraMotion's china-power, china-wallet and births-china.
import {sum} from './story.mjs'
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const fmt=n=>n.toLocaleString('en-US')
const pct=(a,b)=>a>0&&a/b<.0005?'<0.1%':+(100*a/b).toFixed(1)+'%'
const order=r=>r.map((_,i)=>i).sort((a,b)=>r[b]-r[a])
function facts(d){
 const {genres,months,year,title,music,sim,unit}=d
 const series=months.map(sum),total=series[11],end=months[11]
 const inc=series.map((x,i)=>x-(series[i-1]||0))
 const focus=months.map((r,i)=>r[0]-(months[i-1]?.[0]||0))
 const names=genres.map(k=>music&&['电子','流行','摇滚','爵士','古典'].includes(k)?k+'乐':k)
 const src=(sim?'模拟数据：':'数据：')+(year?year+' ':'')+title
 const stamp=year?year+' 年':''
 const count=x=>fmt(x)+' '+unit
 return {series,total,end,inc,focus,names,src,stamp,count,A:names[0]}
}
export function mix(d){
 const {genres,months,unit,year,music}=d
 check(genres.length>=2&&genres.length<=6,'03 支持 2–6 个类别，请先确认分组')
 const {series,total,end,inc,focus,names,src,stamp,count,A}=facts(d)
 const start=months[0][0],endA=end[0],p=pct(start,series[0]),q=pct(endA,total)
 const leader=m=>names[order(months[m-1])[0]]
 const lead=m=>months[m-1].filter(x=>x===Math.max(...months[m-1])).length===1
 const first=months.findIndex((r,i)=>lead(i+1)&&r[0]===Math.max(...r))+1
 const vote=unit==='票',kind=music?'曲风':'类别',how=vote?'得票':'数量'
 const diff=endA*series[0]-start*total
 const ratio=start?+(endA/start).toFixed(2):null
 const lines=[
  [music?'大家最爱听哪种音乐？':'各类占比如何变化？',stamp+' 1 月至 12 月，按'+kind+'看累计'+how],
  [`3 月，${leader(3)}${lead(3)?'领跑':'并列第一'}`,`截至 3 月底，${leader(3)}占 ${pct(Math.max(...months[2]),series[2])}`],
  ['上半年累计 '+count(series[5]),`其中${A}有 ${count(months[5][0])}，占 ${pct(months[5][0],series[5])}`],
  [`${A}的份额在变化`,`6 月底占 ${pct(months[5][0],series[5])}，8 月底占 ${pct(months[7][0],series[7])}`],
  [first===9?`9 月，${A}首次登顶`:`9 月，${leader(9)}${lead(9)?'排名第一':'并列第一'}`,`截至 9 月底，${A}累计 ${count(months[8][0])}`],
  [`12 月新增 ${count(inc[11])}`,`${A}${vote?'拿到':'新增'} ${count(focus[11])}`+(inc[11]?'，占当月新增的 '+pct(focus[11],inc[11]):'，与上月累计持平')],
  [`${A}的占比${diff>0?'上升了':diff<0?'下降了':'没有变化'}`,`1 月底 ${p}，12 月底 ${q}`],
  [`再看${A}的累计${how}`,start&&ratio>1?`12 月底是 1 月底的 ${ratio} 倍`:`从 ${count(start)} 到 ${count(endA)}`]
 ]
 return {genres,months,unit,year,series,lines,header:d.title+' · 累计'+how,shareLabel:'来自'+A,
  summary:`占比 ${p} → ${q}，累计 ${count(endA)}`,source:src,
  note:'面积先表示累计'+how+'，再切换为各'+kind+'占比。百分比经四舍五入。',
  flag1:`6 月 · ${genres[0]} ${count(months[5][0])}`,flag2:`${genres[0]} +${focus[11]} · 合计 +${count(inc[11])}`}
}
function gcd(a,b){return b?gcd(b,a%b):a}
export function piles(d){
 const {genres,unit,music}=d
 check(genres.length>=3&&genres.length<=9,'04 支持 3–9 个类别，至少需要两个对照类别')
 const {total,end,names,src,stamp,count,A}=facts(d)
 const sorted=order(end).filter(i=>i!==0)
 const other=total-end[0],cats=sorted.map(i=>[genres[i],end[i]])
 const common=end.reduce(gcd)
 let per=Math.ceil(total/500)
 for(let k=per;k<=Math.min(common,per*3);k++)if(common%k===0){per=k;break}
 const N=Math.round(total/per),exact=end.every(x=>x%per===0)
 const pieces=end.map(x=>Math.floor(x/per))
 const byRest=order(end.map(x=>x%per))
 for(let i=0,n=N-sum(pieces);i<n;i++)pieces[byRest[i]]++
 check(pieces.every(x=>x>0),'04 中有类别无法显示为至少一个图标，请先确认是否合并小类')
 const high=order(end)[0],low=order(end)[1],gap=end[high]-end[low]
 const kind=music?'曲风':'类别',vote=unit==='票'
 const headline=stamp+(music?(stamp?'，':'')+'乐迷一共投出':d.title+'合计')
 const beats=[
  [total,headline,genres.length+' 种'+kind+'的全年'+(vote?'总票数':'累计数量')],
  [other,'除'+A+'以外',`其余 ${cats.length} 种${kind}合计占 ${pct(other,total)}`],
  [end[0],A+(vote?'拿到':'全年合计'),`占全年总量的 ${pct(end[0],total)}`],
  ...sorted.slice(0,2).map(i=>[end[i],names[i],`占全年总量的 ${pct(end[i],total)}，全年排名第 ${1+end.filter(x=>x>end[i]).length}`]),
  [null,`${names[high]}和${names[low]}，\n全年相差多少？`,''],
  [gap,gap?'前两名相差':'前两名打平',`${names[high]} ${count(end[high])}，${names[low]} ${count(end[low])}`]
 ].map(([v,line,sub])=>({v,line,sub}))
 return {unit,N,cats,beats,values:[other,end[0]],cnt:[N-pieces[0],pieces[0]],rows:sorted.map(i=>pieces[i]),names:['其他'+kind,genres[0]],
  compare:[high,low].map(i=>({key:genres[i],value:end[i],n:pieces[i]})),exact,
  legend:(exact?'= ':'≈ ')+count(per),source:src+'，全年共 '+count(total)+(exact?'':'。图标按比例取整，数字为实际值。')}
}
export function trend(d){
 const {series,total,inc,focus,src,stamp,count,A}=facts(d),u=d.unit
 const peak=Math.max(...inc),peakM=inc.indexOf(peak)+1
 const diff=(v,w)=>v===w?'持平':(v>w?'多':'少')+' '+count(Math.abs(v-w))
 const sub=(m)=>`${m} 月新增 ${count(inc[m-1])}`
 const b=(text,years)=>({text,years})
 const point=(m,extra)=>b(sub(m)+'\n'+extra,[m])
 const p5=inc[4]>Math.max(...inc.slice(0,4))
 const beats=[
 b(stamp+(d.music?'乐迷投票':d.title)+'\n每个月新增多少？'),
 b('第一季度\n合计新增 '+count(series[2]),[1,2,3]),
 point(5,p5?'高于此前任何一个月':'其中'+A+' '+count(focus[4])),
 b('上半年累计 '+count(series[5])+'\n'+(series[5]*2===total?'正好占全年一半':'占全年总量的 '+pct(series[5],total)),[6]),
 point(8,'与 7 月相比'+diff(inc[7],inc[6])),
 point(10,'其中'+A+' '+count(focus[9])),
 point(11,'与 10 月相比'+diff(inc[10],inc[9])),
 point(12,A+' '+count(focus[11])),
 b(`${peakM} 月新增 ${count(peak)}\n${inc.filter(v=>v===peak).length>1?'并列全年最高':'全年最高'}`,[peakM])]
 const flags=[[3,7.5,9.35],[5,10,13.7],[8,17.6,21],[10,23.4,24.6],[peakM,27.6,36],[12,27.6,36]]
 .filter(([m],i)=>i!==5||peakM!==12)
 .map(([m,at,out],i)=>({y:m,at,out,text:m+' 月 · '+count(inc[m-1]),sub:i===4?'全年最高':undefined,side:m>6?-1:1,dy:i===5?(peakM>=7?-185:-106):i===4?-65:-88}))
 return {series:inc.map((x,i)=>[i+1,x]),detail:focus.map((x,i)=>[i+1,x]),unit:u,beats,flags,peakM,year:d.year,
  header:d.title+' · 每月新增',lineLabel:d.genres[0],source:src+'。柱形为当月新增总量，黑线为'+A+'当月新增。',
  footer:[peak===inc[11]?'12 月达到全年最高值':'12 月比峰值少 '+count(peak-inc[11]),`全年共 ${count(total)}，其中${A} ${count(sum(focus))}`]}
}

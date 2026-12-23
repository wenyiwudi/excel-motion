import {sum} from './story.mjs'
export function suggest(d,adapters){
 const {months,genres}=d
 const leaders=months.map(r=>r.map((v,i)=>v===Math.max(...r)?i:-1).filter(i=>i>=0))
 const solo=leaders.filter(x=>x.length===1).map(x=>x[0])
 const changes=solo.slice(1).filter((v,i)=>v!==solo[i]).length
 const totals=months.map(sum)
 const added=totals.map((v,i)=>v-(totals[i-1]||0))
 const peak=Math.max(...added),peakMonth=added.indexOf(peak)+1
 const share=months.map((r,i)=>100*r[0]/totals[i])
 const spread=Math.max(...share)-Math.min(...share)
 const ratio=Math.round(100*months[11][0]/totals[11])
 const options=[
  ['01',changes?100:18,changes?'月末单独领跑的类别换了 '+changes+' 次，适合看名次反超。':'可逐月对比 '+genres.length+' 个类别的累计排名。'],
  ['03',spread>=10?80:24,genres[0]+'的月末累计占比从最低 '+Math.min(...share).toFixed(1)+'% 到最高 '+Math.max(...share).toFixed(1)+'%。'],
  ['05',peak*12>=totals[11]*1.6?90:26,peakMonth+' 月新增 '+peak+'，'+(added.filter(v=>v===peak).length>1?'并列':'')+'全年最高，可对照重点类别。'],
  ['02',36,'把全年换算成 100 个小人，'+genres[0]+'约占 '+ratio+'%。'],
  ['04',30,'把全年 '+totals[11]+' 拆成 '+genres.length+' 类，再比较前两名。']
 ]
 const available=[],excluded=[]
 for(const [id,weight,reason] of options){
  try{adapters[id](d);available.push({id,weight,reason})}
  catch(e){excluded.push({id,reason:e.message})}
 }
 available.sort((a,b)=>b.weight-a.weight)
 if(!available.length)throw Error(excluded.map(x=>x.reason).join(' / '))
 return {recommended:available[0].id,options:available.map(({id,reason})=>({id,reason})),excluded}
}

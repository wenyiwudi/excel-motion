// Copy and chart inputs only. Layout and timing live in the two HTML templates.
export const sum=a=>a.reduce((s,x)=>s+x,0)
const check=(b,s)=>{if(!b)throw Error(s)}
const fmt=n=>n.toLocaleString('en-US')
const num=['零','一','二','三','四','五','六','七','八','九','十']
const rank=(row,i)=>1+row.filter(v=>v>row[i]).length
const lead=(r,i)=>rank(r,i)===1&&r.filter(v=>v===r[i]).length===1
const order=r=>r.map((_,i)=>i).sort((i,j)=>r[j]-r[i])
const name=(k,m)=>m&&['电子','流行','摇滚','爵士','古典'].includes(k)?k+'乐':k
function base(d){
 const {genres,months,year,unit,music,title,sim}=d
 const names=genres.map(k=>name(k,music)), end=months[11], total=sum(end)
 check(new Set(names).size===names.length,'请使用容易区分的类别简称')
 const src=(sim?'模拟数据：':'数据：')+(year?year+' ':'')+title
 return {names,end,total,src,tail:'全年共 '+fmt(total)+' '+unit}
}
export function race(d){
 const {genres,months,unit:u,music}=d,{names,end,total,src,tail}=base(d)
 const [A,B,C]=names,[jan,,mar,,may,,jul,aug,sep]=months
 const count=(n)=>n+' '+u, vv=u==='票'
 const stat=(r,i=0)=>`${names[i]}${vv?'以':'累计 '}${vv?' ':''}${count(r[i])}排在第${num[rank(r,i)]}`
 const head=(r,m)=>{const i=order(r)[0];return `${m} 月，${names[i]}${lead(r,i)?'领跑':'并列第一'}`}
 const lines=[ [head(jan,1),stat(jan)], [head(mar,3),stat(mar)],
 [head(may,5),`截至 5 月底，${A}累计 ${count(may[0])}`],
 [head(jul,7),stat(jul)], [`8 月的排名变化`,`到 8 月底，${A}累计 ${count(aug[0])}`],
 [head(sep,9),stat(sep)], [head(end,12),`${A}累计 ${count(end[0])}，全年共 ${count(total)}`] ]
 if(jan[0]*2===jan[1]&&lead(jan,1)&&vv)lines[0][1]=`${A}拿到 ${count(jan[0])}，只有${B}的一半`
 if(C&&lead(mar,2)&&!lead(months[1],2))lines[1][0]=`3 月，${C}冲到第一`
 if(C&&may[0]>may[2]&&months[3][0]<months[3][2]){
   lines[2]=[`${A}追上来了`,`到 5 月底，${A}以 ${count(may[0]-may[2])}的优势超过${C}`]
 }
 if(C&&jul[2]>jul[0]&&months[5][2]<months[5][0])lines[3]=[`7 月，${C}又反超了`,`${A}落后${C} ${count(jul[2]-jul[0])}`]
 if(lead(aug,1)&&rank(aug,0)===2&&aug[1]-aug[0]<jul[1]-jul[0])lines[4]=[`${A}紧追${B}`,`到 8 月底，两者只差 ${count(aug[1]-aug[0])}`]
 if(lead(sep,0)&&months.slice(0,8).every(r=>rank(r,0)>1))lines[5][0]=`9 月，${A}首次登顶`
 if(C&&lead(aug,1)&&rank(sep,1)===2&&sep[1]>sep[2])lines[5][1]=`${B}退居第二，领先${C} ${count(sep[1]-sep[2])}`
 if(lead(end,0))lines[6][0]=`${A}以 ${count(end[0])}夺冠`
 if(jan[0]<jan[1]&&end[0]>end[1])lines[6][1]=`年初落后${B} ${count(jan[1]-jan[0])}，年底领先 ${count(end[0]-end[1])}`
 return {...d,lines,pair:genres.slice(1,3),header:A+' · '+(vv?'累计得票':'累计数量'),
 caption:`红：${A}　蓝：${B}　比例为${A}${vv?'票数':''} ÷ ${B}${vv?'票数':''}`+(!jan[1]||!end[1]?'（— 表示无分母）':''),
 source:src+(music?' · '+num[names.length]+'种曲风':'')+'，'+tail}
}
// Round to exactly 100 icons. Bound the first half by both margins so the
// same icon never has contradictory membership when people regroup.
function allocate(a,n,caps=a.map(()=>n)){
 const raw=a.map(x=>x/sum(a)*n)
 const arr=raw.map((x,i)=>Math.min(Math.floor(x),caps[i]))
 while(sum(arr)<n){
   const i=order(raw.map((v,i)=>arr[i]<caps[i]?v-arr[i]:-Infinity))[0]
   check(arr[i]<caps[i],'无法分配百人图分组')
   arr[i]++
 }
 return arr
}
function cols(counts,defaultCols){
 const min=counts.map(n=>Math.ceil(n/13))
 if(min.every((x,i)=>x<=defaultCols[i]))return defaultCols
 const c=min.map(n=>Math.max(2,n))
 while(sum(c)<sum(defaultCols))c[order(counts.map((n,i)=>n/c[i]))[0]]++
 return c
}
const dict=(keys,vals)=>Object.fromEntries(keys.map((k,i)=>[k,vals[i]]))
export function units(d){
 const {names,end,total,src,tail}=base(d),{months,genres,unit:u,music}=d
 const n=names.length
 check(n===5||n===6,'02 保留五行，需要五个类别，或六个类别并明确合并其中两类')
 if(n===6)check(d.merge,'请用 --merge 类别一,类别二 明确第 5 行的合并对象')
 const [A,B,C,F,G,H]=names, last=n===6?genres.slice(4).join('和'):G
 const labels=[A,B,C,F,last],rest='其他'+num[n-2]+'种',first=months[5],h=sum(first),s=total-h
 check(new Set(labels).size===5&&!labels.includes(rest),'百人图分组名重复，请更换简称')
 const collapse=r=>[...r.slice(0,4),sum(r.slice(4))]
 const half=['上半年','下半年'],no=allocate([h,s],100),values=collapse(end),groups=allocate(values,100)
 check(no.every(x=>x>0)&&groups.every(x=>x>0),'上下半年或某组不足 1 个小人，无法可靠显示，请重新分组或用 01')
 const firsts=allocate(collapse(first),no[0],groups),hits=[firsts[0],groups[0]-firsts[0]]
 const halves=[first[0],end[0]-first[0]],diff=halves[1]-halves[0]
 const place=dict(half,no),edu=dict(labels,groups),oldIn=dict(half,hits)
 const keys=[B,rest,A],sizes=[groups[1],100-groups[0]-groups[1],groups[0]],age=dict(keys,sizes)
 const hcols=dict(half,cols(no,[8,4])),gcols=dict(keys,cols(sizes,[3,7,3]))
 const rates=dict(half,half.map((k,i)=>`${k} · ${A} ${Math.round(100*halves[i]/[h,s][i])}%`))
 const exact=values.every((x,i)=>100*x===groups[i]*total)&&h*100===no[0]*total&&halves[0]*100===hits[0]*total
 const per=total/100,vv=u==='票',count=x=>x+' '+u
 const title='用 100 个小人看懂 '+fmt(total)+' '+u
 const legend=(exact?'= '+count(per):'≈ 1%')
 const delta=!diff?'上下半年持平':A+(diff>0?'多了 ':'少了 ')+count(Math.abs(diff))
 const beats=[
 {n:100,unit:'个小人',line:title,sub:exact?'每个小人代表 '+count(per):'每个小人约占 1%，分组按比例取整'},
 {n:no[0],unit:'% 的'+u+'来自上半年',sub:h===s?`上半年和下半年各有 ${count(h)}，正好各占一半`:`上半年 ${count(h)}，下半年 ${count(s)}`},
 {n:groups[0],unit:(vv?'% 投给了':'% 来自')+A,sub:`${A}全年${vv?'拿到':'累计'} ${count(end[0])}，占${vv?'总票数':'总量'}的 ${+(end[0]*100/total).toFixed(1)}%`},
 {line:delta.length<=11?delta:'上下半年对比',sub:`${A}上半年${vv?'拿到':''} ${count(halves[0])}，下半年${vv?'拿到':''} ${count(halves[1])}`},
 {n:groups[4],unit:(vv?'% 投给':'% 来自')+(n===6?genres.slice(4).join(vv?'或':'和'):G),sub:n===6?`${G} ${count(end[4])}，${H} ${count(end[5])}，合计 ${count(values[4])}`:`${G}全年累计 ${count(end[4])}`},
 {n:groups[2],unit:(vv?'% 投给了':'% 来自')+C,sub:lead(months[2],2)&&rank(end,2)>1?`3 月还在榜首的${C}，最终以 ${count(end[2])}排在第${num[rank(end,2)]}`:`${C}全年累计 ${count(end[2])}，排在第${num[rank(end,2)]}`},
 {line:lead(end,0)?A+'拿下第一':'全年排名',sub:order(end).slice(0,3).map(i=>names[i]+' '+count(end[i])).join('，')}]
 const source=src+'，'+tail+'\n'+(exact?'每个小人代表 '+count(per):'各组按比例取整，共 100 个小人')+(n===6?'，'+G+'和'+H+'合并展示':'')
 return {labels,place,age,edu,oldIn,firsts,rest,beats,legend,rates,source,hcols,gcols,exact,cell:Math.min(56,Math.floor(705/Math.ceil(Math.max(...groups)/3)))}
}

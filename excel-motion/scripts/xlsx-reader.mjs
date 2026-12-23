// Narrow, read-only input for older Codex runtimes. No macros, links or formula execution.
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
const req=createRequire(import.meta.url)
export function fallback(zip,xml){
 const {unzipSync}=req(zip),{DOMParser}=req(xml)
 const all=(el,key)=>Array.from(el.getElementsByTagNameNS('*',key))
 const strings=el=>all(el,'t').map(x=>x.textContent).join('')
 function load(file){
  const limit=32*1024*1024
  if(fs.statSync(file).size>limit)throw Error('备用模式仅支持 32 MB 内的工作簿')
  let size=0
  const data=unzipSync(fs.readFileSync(file),{filter:e=>{
   if(!/^xl\/(?:workbook\.xml|_rels\/workbook\.xml.rels|sharedStrings\.xml|worksheets\/[^/]+\.xml)$/.test(e.name))return false
   size+=e.originalSize
   if(size>limit)throw Error('数据区超过备用读取上限，请提供所需数据表')
   return true
  }})
  function doc(k){
   if(!data[k])throw Error('缺少工作簿部件 '+k)
   const raw=new TextDecoder().decode(data[k])
   if(/<!DOCTYPE/i.test(raw))throw Error('不支持包含文档类型声明的 Excel XML')
   return new DOMParser().parseFromString(raw,'application/xml')
  }
  const wb=doc('xl/workbook.xml')
  if(['1','true'].includes(all(wb,'workbookPr')[0]?.getAttribute('date1904')))throw Error('备用读表不支持 1904 日期系统，请改用文本月份')
  const map=new Map(all(doc('xl/_rels/workbook.xml.rels'),'Relationship').filter(e=>e.getAttribute('TargetMode')!=='External').map(e=>[e.getAttribute('Id'),path.posix.resolve('/xl',e.getAttribute('Target')).slice(1)]))
  const shared=data['xl/sharedStrings.xml']?all(doc('xl/sharedStrings.xml'),'si').map(strings):[]
  const items=all(wb,'sheet').map(sh=>({
   name:sh.getAttribute('name'),
   getUsedRange(){
    const id=Array.from(sh.attributes).find(a=>a.localName==='id')?.value
    const values=[],formulas=[]
    let width=0,height=0
    for(const c of all(doc(map.get(id)),'c')){
     const ref=/^([A-Z]+)([1-9]\d*)$/.exec(c.getAttribute('r'))
     if(!ref)throw Error('无法定位表格单元格')
     const y=Number(ref[2])-1,x=[...ref[1]].reduce((n,a)=>26*n+a.charCodeAt(0)-64,0)-1
     const t=c.getAttribute('t'),v=all(c,'v')[0]?.textContent,formula=all(c,'f').length>0
     if(!formula&&t!=='inlineStr'&&(v==null||v===''))continue
     width=Math.max(width,x+1);height=Math.max(height,y+1)
     if(width>512||height>25000||width*height>500000)throw Error('请先提取月度数据区域再使用备用读表')
     values[y]??=[];formulas[y]??=[]
     values[y][x]=t==='s'?shared[Number(v)]:t==='inlineStr'?strings(c):(!t||t==='n')?Number(v):t==='d'?v?.slice(0,10):v
     formulas[y][x]=formula?'=':''
    }
    if(!height)return null
    for(let y=0;y<height;y++){values[y]??=[];formulas[y]??=[]}
    return {values,formulas}
   }
  }))
  return {worksheets:{items}}
 }
 return {FileBlob:{load:x=>x},SpreadsheetFile:{importXlsx:load}}
}

import {detect,untar,restore,volumes,suffix,hint,dzipPasswordByte} from './core.mjs'
const $=id=>document.getElementById(id)
const modal=$('modal'),content=$('content'),list=$('list')
function add(parent,tag,text=''){
 const el=document.createElement(tag)
 el.textContent=text
 parent.append(el)
 return el
}
function button(parent,label,run){
 const b=add(parent,'button',label)
 b.onclick=()=>Promise.resolve().then(run).catch(e=>alert(e.message))
 return b
}
function row(parent){
 const el=add(parent,'div')
 el.className='actions'
 return el
}
let keys='fan yike 1111 yyds kkzn lulu LULU 1234 123 8888 xixi 1212 YuZhe 1314 6666 miao'.split(' ')
try{keys=JSON.parse(localStorage.fanKeys||'null')??keys}catch{}
function save(){
 keys=[...new Set(keys)]
 try{localStorage.fanKeys=JSON.stringify(keys)}catch{alert('浏览器禁止本地存储，本次修改仅在当前页面有效')}
}
function show(name){
 $('title').textContent=name
 content.replaceChildren()
 modal.showModal()
}
$('keys').onclick=function edit(){
 show('密码库 · '+keys.length)
 add(content,'small','密码以明文保存在本机浏览器，请勿使用重要密码。点击已有密码可删除。')
 const bar=row(content),field=add(bar,'input')
 field.type='password'
 field.placeholder='新密码'
 button(bar,'添加',()=>{if(field.value){keys.unshift(field.value);save();edit()}})
 const chips=row(content)
 for(const k of keys)button(chips,k+' ×',()=>{keys=keys.filter(x=>x!==k);save();edit()})
}
let lastKey,pwMode='auto'
async function unlock(run,status){
 let last
 const manual=document.getElementById('manualPw')?.value.trim()
 const pool=pwMode==='direct'?[manual,lastKey]:pwMode==='vault'?[lastKey,...keys]:[manual,lastKey,...keys]
 const candidates=[...new Set(pool.filter(Boolean)),undefined]
 for(const key of candidates){
  try{const r=await run(key);if(key)lastKey=key;return r}catch(e){
   if(!/password|encrypted|密码/i.test(e.message))throw e
   last=e
   status.textContent=key===manual?'手动密码未命中，正在尝试密码库…':'正在尝试密码库…'
  }
 }
 for(;;){
  const key=prompt('密码库未命中，请输入密码。取消可保留本层文件。')
  if(!key)throw last
  try{
   const result=await run(key);lastKey=key
   if(confirm('密码正确，保存到本机密码库？')){keys.unshift(key);save()}
   return result
  }catch(e){if(!/password|encrypted|密码/i.test(e.message))throw e}
 }
}

let aesWasm
async function fastDecrypt(source,e,password,extraByte,bar,i,total,status){
 const aes=e.extraFieldAES
 if(!password||!aes||e.offset==null||![0,8].includes(aes.compressionMethod))throw Error('不支持极速 '+(aes?JSON.stringify([aes.strength,aes.compressionMethod,e.offset]):'no-aes'))
 const strength=aes.strength,saltLen=[0,8,12,16][strength],keyLen=[0,16,24,32][strength]
 if(!saltLen)return null
 const head=new DataView(await source.slice(e.offset,e.offset+30).arrayBuffer())
 const start=e.offset+30+head.getUint16(26,true)+head.getUint16(28,true)
 const salt=new Uint8Array(await source.slice(start,start+saltLen).arrayBuffer())
 const verify=new Uint8Array(await source.slice(start+saltLen,start+saltLen+2).arrayBuffer())
 const raw=extraByte?new Uint8Array([...new TextEncoder().encode(password),extraByte]):new TextEncoder().encode(password)
 const km=await crypto.subtle.importKey('raw',raw,'PBKDF2',false,['deriveBits'])
 const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-1',salt,iterations:1000},km,(keyLen*2+2)*8))
 if(bits[keyLen*2]!==verify[0]||bits[keyLen*2+1]!==verify[1])throw Error('Invalid password')
 if(!aesWasm)aesWasm=await WebAssembly.instantiate(Uint8Array.from(atob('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JiACQR1qLQAAIBlzISUgAkEcai0AACAkcyEkIAJBG2otAAAgLHMhIyACQRpqLQAAIB5zISIgAkEZai0AACApcyEhIAJBGGotAAAgIHMhICACQRdqLQAAIC1zIR8gAkEWai0AACAacyEeIAJBFWotAAAgKnMhHSACQRRqLQAAIBxzIRwgAkETai0AACAucyEbIAJBEmotAAAgL3MhGiACQRFqLQAAICtzIRkgAkEQaiICLQAAIBhzIRggBSAoRw0ACyADICI6AAogAyAhOgAJIAMgIDoACCADICc6AA8gAyAmOgAOIAMgJToADSADICQ6AAwgAyAjOgALIAMgHzoAByADIB46AAYgAyAdOgAFIAMgHDoABCADIBs6AAMgAyAaOgACIAMgGToAASADIBg6AAALAkAgASAETA0AIBZBASAWQQFKGyICQRAgAkEQSBshK0EAIQICQCAWQQRIDQAgK0EccSEgICtBA3EhHEEAIQIDQCAAIAJqIikgKS0AACADIAJqIiQtAABzOgAAIClBAWoiKiAqLQAAICRBAWotAABzOgAAIClBAmoiKiAqLQAAICRBAmotAABzOgAAIClBA2oiKSApLQAAICRBA2otAABzOgAAICAgAkEEaiICRw0ACyAcRQ0BCyArQQNxISkDQCAAIAJqIiQgJC0AACADIAJqLQAAczoAACACQQFqIQIgKUF/aiIpDQALC0EAIQICQANAIANBEGogAmoiKSApLQAAQQFqIik6AAAgKUH/AXEgKUYNASACQQ9JISkgAkEBaiECICkNAAsLIABBEGohACAWQXBqIRYgBEEQaiIEIAFIDQALCwsLiQIBAEGAwAALgAJjfHd78mtvxTABZyv+16t2yoLJffpZR/Ct1KKvnKRywLf9kyY2P/fMNKXl8XHYMRUExyPDGJYFmgcSgOLrJ7J1CYMsGhtuWqBSO9azKeMvhFPRAO0g/LFbasu+OUpMWM/Q76r7Q00zhUX5An9QPJ+oUaNAj5KdOPW8ttohEP/z0s0ME+xfl0QXxKd+PWRdGXNggU/cIiqQiEbuuBTeXgvb4DI6CkkGJFzC06xikZXkeefIN22N1U6pbFb06mV6rgi6eCUuHKa0xujddB9LvYuKcD61ZkgD9g5hNVe5hsEdnuH4mBFp2Y6Umx6H6c5VKN+MoYkNv+ZCaEGZLQ+wVLsWAEIEbmFtZQAJCGFlcy53YXNtARACAAZzZXRrZXkBBWNyeXB0BxIBAA9fX3N0YWNrX3BvaW50ZXIJCgEABy5yb2RhdGEAZwlwcm9kdWNlcnMBDHByb2Nlc3NlZC1ieQEMVWJ1bnR1IGNsYW5nQDIzLjEuOCAoKysyMDI2MTIwMTA3NDAyNSswN2QxZWVkNzgzZjMtMX5leHAxfjIwMjYxMjAxMTk0MDM2LjEwNCkAlAEPdGFyZ2V0X2ZlYXR1cmVzCCsLYnVsay1tZW1vcnkrD2J1bGstbWVtb3J5LW9wdCsWY2FsbC1pbmRpcmVjdC1vdmVybG9uZysKbXVsdGl2YWx1ZSsPbXV0YWJsZS1nbG9iYWxzKxNub250cmFwcGluZy1mcHRvaW50Kw9yZWZlcmVuY2UtdHlwZXMrCHNpZ24tZXh0'),c=>c.charCodeAt(0))).then(r=>r.instance.exports)
 const {memory,setkey,crypt}=aesWasm
 const ctLen=e.compressedSize-saltLen-2-10,chunk=8*1024*1024,base=65536
 const need=base+chunk,have=memory.buffer.byteLength
 if(have<need)memory.grow(Math.ceil((need-have)/65536))
 let mem=new Uint8Array(memory.buffer);mem.set(bits.slice(0,keyLen),0);setkey(0,keyLen)
 status.textContent='极速解密中…';const parts=[]
 for(let off=0;off<ctLen;off+=chunk){
  const n=Math.min(chunk,ctLen-off)
  mem=new Uint8Array(memory.buffer)
  mem.set(new Uint8Array(await source.slice(start+saltLen+2+off,start+saltLen+2+off+n).arrayBuffer()),base)
  crypt(base,n,off/16)
  parts.push(new Uint8Array(memory.buffer,base,n).slice())
  bar.value=(i+(off+n)/ctLen)/total
 }
 let blob=new Blob(parts)
 if(aes.compressionMethod===8)blob=await new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob()
 return blob
}
let loading
async function openZip(file){
 if(!loading)loading=new Promise((resolve,reject)=>{
  const script=add(document.head,'script')
  script.crossOrigin='anonymous'
  script.onload=resolve
  script.onerror=()=>{loading=null;reject(Error('ZIP 库加载失败，请联网重试'))}
  script.src=new URL('./zip-full.min.js',import.meta.url)
 })
 await loading
 const reader=new zip.ZipReader(new zip.BlobReader(file))
 return {reader,entries:(await reader.getEntries()).filter(e=>!e.directory)}
}
function wasm(file,type,password,bar){
 return new Promise((resolve,reject)=>{
  const w=new Worker(new URL('./unpack.mjs',import.meta.url),{type:'module'})
  w.onerror=e=>{w.terminate();reject(Error(e.message||'WASM 加载失败'))}
  w.onmessage=({data})=>{
   if(data.progress){bar.value=data.progress;return}
   w.terminate()
   if(data.error)reject(Error(data.error))
   else resolve(data.files)
  }
  w.postMessage({file,type,password})
 })
}
const urls=[],gallery=[]
function url(f){const u=URL.createObjectURL(f);urls.push(u);return u}
function download(parent,file,name){
 const a=add(parent,'a','下载')
 a.href=url(file)
 a.download=name.split('/').pop()
 return a
}
let queue=Promise.resolve(),busy=0
function schedule(job){
 busy++
 $('clear').disabled=true
 queue=queue.then(job).catch(e=>alert(e.message)).finally(()=>{$('clear').disabled=!!(--busy)})
}
$('clear').onclick=()=>{
 urls.forEach(u=>URL.revokeObjectURL(u))
 urls.length=gallery.length=0
 list.replaceChildren()
 $('clear').hidden=true
}
async function batch(files,depth=1,paused=false){
 $('clear').hidden=false
 for(const group of volumes(files)){
  const {name,broken,files:parts}=group
  if(broken){add(list,'article',name+' · 分卷缺失或重复，请从第 1 卷开始一次选齐');continue}
  const file=parts.length===1?parts[0]:new Blob(parts)
  const card=add(list,'article')
  const heading=add(card,'b')
  add(heading,'span','第 '+depth+' 层').className='depth'
  add(heading,'span',name+(parts.length>1?' · 合并 '+parts.length+' 卷':''))
  const info=add(card,'div'),bar=add(card,'progress'),status=add(card,'small'),actions=row(card)
  const link=download(actions,file,name)
  const fail=e=>{bar.hidden=true;status.textContent='处理失败 · '+e.message.slice(-300)+'。请检查密码、分卷、网络或下载后用桌面 7-Zip 解压。'}
  try{
   let type=detect(new Uint8Array(await file.slice(0,4096).arrayBuffer()),name)
   const label=()=>{
    info.replaceChildren()
    add(info,'span',type==='unknown'?'未知':type.toUpperCase()).className='format'
    info.append(' 原后缀 '+(suffix(name)||'无')+' · '+(file.size/1048576).toFixed(2)+' MB')
   }
   label()
   if(file.size>=2**31)add(card,'p','大文件建议使用桌面 Chrome，并预留足够空间。')
   if(['7z','rar'].includes(type))add(card,'small','WASM 解压占用较多内存，大包建议下载到桌面处理。')
   const archive=['dzip','zip','7z','rar','tar','gz'].includes(type)
   if(!archive){
    bar.hidden=true
    if(['jpeg','gif','png','webp','avif','bmp'].includes(type)){
     const index=gallery.push({name,src:link.href})-1
     button(actions,'查看图片',()=>photos(index))
    }else if(['mp4','mov','webm'].includes(type)){
     button(actions,'播放',()=>{
      show(name)
      const v=add(content,'video')
      v.controls=v.playsInline=true
      v.src=url(file.slice(0,file.size,type==='mov'?'video/quicktime':'video/'+type))
      v.onerror=()=>add(content,'p','浏览器不支持此编码，请下载播放')
      const controls=row(content)
      for(const rate of [.5,1,1.5,2])button(controls,rate+'×',()=>v.playbackRate=rate)
      button(controls,'全屏',()=>v.requestFullscreen?.()||v.webkitEnterFullscreen?.())
     })
    }else if(type==='txt')button(actions,'阅读',()=>readText(file,name))
    else if(type==='epub')button(actions,'阅读',()=>book(file,name))
    else status.textContent='仅下载'+(hint(name)?' · 后缀提示 '+hint(name):'')
    continue
   }
   const stop=button(actions,'本层解完后暂停',()=>{pause=!pause;stop.textContent=pause?'恢复自动解压':'本层解完后暂停'})
   let pause=false
   async function extract(){
    try{
     bar.hidden=stop.hidden=false
     status.textContent='正在解压…'
     let children=[]
     if(type==='dzip'||type==='zip'){
      let source=file,extraByte=null
      if(type==='dzip'){
       extraByte=await dzipPasswordByte(file)
       source=await restore(file)
       download(actions,source,name+'.zip').textContent='下载还原 ZIP'
      }
      const {reader,entries}=await openZip(source)
      try{
       if(entries.some(e=>e.filename==='META-INF/container.xml')){
        type='epub';label();button(actions,'阅读',()=>book(source,name));return
       }
       for(const [i,e] of entries.entries()){
        status.textContent='正在解压 '+(i+1)+' / '+entries.length
        const blob=await unlock(async password=>{
         if(e.encrypted){
          try{const fast=await fastDecrypt(source,e,password,extraByte,bar,i,entries.length,status);if(fast)return fast;status.textContent='正在解压（兼容模式）'}
          catch(err){if(/password/i.test(err.message))throw err;status.textContent='极速失败：'+err.message}
         }
         if(!e.encrypted&&e.compressionMethod===0&&e.offset!=null){
          const head=new DataView(await source.slice(e.offset,e.offset+30).arrayBuffer())
          const start=e.offset+30+head.getUint16(26,true)+head.getUint16(28,true)
          bar.value=(i+1)/entries.length
          return source.slice(start,start+e.uncompressedSize)
         }
         let lastBar=0;const opts={checkSignature:false,onprogress:(n,total)=>{const now=performance.now();if(now-lastBar>200||n===total){lastBar=now;bar.value=(i+n/(total||1))/entries.length}}}
         if(password&&extraByte){
          const rawPassword=new Uint8Array([...new TextEncoder().encode(password),extraByte])
          await e.getData(new zip.BlobWriter(),{rawPassword,checkPasswordOnly:true,useWebWorkers:false})
          return await e.getData(new zip.BlobWriter(),{rawPassword,...opts})
          try{return await e.getData(new zip.BlobWriter(),{rawPassword,...opts})}
          catch(err){if(!/password|encrypted/i.test(err.message))throw err}
         }
         try{return await e.getData(new zip.BlobWriter(),{password,...opts})}
         catch(err){
          if(!password||type!=='dzip'||(extraByte&&password!==document.getElementById('manualPw')?.value.trim()&&password!==lastKey)||!/password|encrypted/i.test(err.message))throw err
          status.textContent='正在校准密码…'
          const base=new TextEncoder().encode(password)
          for(let byte=1;byte<=241;byte++){
           if(byte===extraByte)continue
           const rawPassword=new Uint8Array([...base,byte])
           try{
            await e.getData(new zip.BlobWriter(),{rawPassword,checkPasswordOnly:true,useWebWorkers:false})
            extraByte=byte
            return await e.getData(new zip.BlobWriter(),{rawPassword,...opts})
           }catch{}
          }
          throw err
         }
        },status)
        children.push(new File([blob],e.filename))
       }
      }finally{await reader.close()}
     }else if(type==='gz'&&window.DecompressionStream){
      const stream=file.stream().pipeThrough(new DecompressionStream('gzip'))
      children=[new File([await new Response(stream).blob()],name.replace(/\.gz$/i,'')||'data')]
     }else if(type==="tar")children=await untar(file,n=>bar.value=n)??await wasm(file,type,null,bar)
     else children=await unlock(p=>wasm(file,type,p,bar),status)
     bar.value=1
     status.textContent='已解压 · '+children.length+' 个文件'
     stop.hidden=true
     if(children.length)await batch(children,depth+1,pause)
    }catch(e){fail(e)}finally{stop.hidden=true;if(type==='epub'){bar.hidden=true;status.textContent=''}}
   }
   if(depth===1||($('auto').checked&&depth<=12&&!paused))await extract()
   else{
    stop.hidden=bar.hidden=true
    status.textContent='已暂停'
    const go=button(actions,'继续解压',()=>{go.remove();schedule(extract)})
   }
  }catch(e){fail(e)}
 }
}
$('pick').onclick=()=>$('input').click()
function askPassword(files){
 if(!files.length)return
 show('输入密码')
 add(content,'p','知道密码就直接填，解压最快；不知道就查密码库。')
 const bar=row(content),field=add(bar,'input')
 field.type='password';field.placeholder='密码';field.autocomplete='off'
 const go=mode=>{pwMode=mode;$('manualPw').value=mode==='direct'?field.value.trim():'';modal.close();schedule(()=>batch(files))}
 button(bar,'直接解压',()=>go(field.value.trim()?'direct':'vault'))
 button(bar,'不知道，查密码库',()=>go('vault'))
 add(content,'small','没有查找密码功能，密码库只是内置了一些常见密码，你也可以在密码库里手动添加。查密码库要逐个尝试，会比直接输入密码慢一些。')
 field.onkeydown=e=>{if(e.key==='Enter')go(field.value.trim()?'direct':'vault')}
 setTimeout(()=>field.focus(),50)
}
$('input').onchange=e=>{const files=[...e.target.files];e.target.value='';askPassword(files)}
window.ondragover=e=>{e.preventDefault();$('drop').classList.add('over')}
window.ondragleave=()=>$('drop').classList.remove('over')
window.ondrop=e=>{e.preventDefault();window.ondragleave();askPassword([...e.dataTransfer.files])}
modal.onclose=()=>content.replaceChildren()
if('serviceWorker'in navigator){
 navigator.serviceWorker.register('./sw.js')
 let reloaded=false
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!reloaded){reloaded=true;location.reload()}})
}
function photos(index){
 show('图集')
 const bar=row(content),box=add(content,'div'),img=add(box,'img')
 box.style.overflow='auto'
 img.className='photo'
 function move(n){
  index=(index+n+gallery.length)%gallery.length
  $('title').textContent=(index+1)+' / '+gallery.length+'　'+gallery[index].name
  img.src=gallery[index].src
  img.style.width='100%'
  img.style.maxHeight='62dvh'
 }
 button(bar,'上一张',()=>move(-1))
 button(bar,'下一张',()=>move(1))
 button(bar,'缩放',()=>{
  img.style.width=img.style.width==='100%'?'200%':'100%'
  img.style.maxHeight='none'
 })
 let start
 img.ontouchstart=e=>start=e.touches[0].clientX
 img.ontouchend=e=>{
  const dx=start-e.changedTouches[0].clientX
  if(Math.abs(dx)>60&&img.style.width==='100%')move(Math.sign(dx))
 }
 move(0)
}
function readerUI(name){
 show(name)
 const controls=row(content),area=add(content,'div')
 area.className='reader'
 let size=18
 for(const d of [-2,2])button(controls,d<0?'字小':'字大',()=>area.style.fontSize=(size=Math.min(40,Math.max(12,size+d)))+'px')
 button(controls,'夜间',()=>area.classList.toggle('night'))
 return {controls,area}
}
async function readText(file,name){
 const {controls,area}=readerUI(name)
 const step=256*1024,total=Math.max(1,Math.ceil(file.size/step))
 let encoding='utf-8',page=0
 try{new TextDecoder(encoding,{fatal:true}).decode(await file.slice(0,65536).arrayBuffer(),{stream:file.size>65536})}catch{encoding='gbk'}
 const toggle=button(controls,'',()=>{encoding=encoding==='gbk'?'utf-8':'gbk';render()})
 const state=add(row(content),'span')
 button(controls,'上一页',()=>render(-1))
 button(controls,'下一页',()=>render(1))
 async function boundary(i){
  if(!i||i>=total)return i?file.size:0
  const pos=i*step
  if(encoding==='utf-8'){
   const b=new Uint8Array(await file.slice(pos,pos+4).arrayBuffer())
   let j=0
   while((b[j]&192)===128)j++
   return pos+j
  }
  // Walk from the preceding ASCII separator to recover GBK character alignment.
  let a=pos
  while(a){
   const start=Math.max(0,a-4096),bytes=new Uint8Array(await file.slice(start,a).arrayBuffer())
   const j=bytes.findLastIndex(x=>x<64)
   a=start
   if(j>=0){a+=j+1;break}
  }
  const decoder=new TextDecoder('gbk')
  for(;a<pos;a+=65536)decoder.decode(await file.slice(a,Math.min(pos,a+65536)).arrayBuffer(),{stream:true})
  return pos+Number(!!decoder.decode())
 }
 async function render(d=0){
  page=Math.max(0,Math.min(total-1,page+d))
  toggle.textContent=encoding.toUpperCase()
  const [a,b]=await Promise.all([boundary(page),boundary(page+1)])
  area.textContent=new TextDecoder(encoding).decode(await file.slice(a,b).arrayBuffer())
  area.scrollTop=0
  area.onscroll=()=>state.textContent='第 '+(page+1)+' / '+total+' 页 · 本页 '+Math.round(100*(area.scrollHeight<=area.clientHeight?1:area.scrollTop/(area.scrollHeight-area.clientHeight)))+'%'
  area.onscroll()
 }
 await render()
}
async function book(file,name){
 const {reader,entries}=await openZip(file)
 const map=new Map(entries.map(e=>[e.filename,e]))
 async function xml(path){
  const entry=map.get(path)
  if(!entry||entry.uncompressedSize>16*1024*1024)throw Error('缺少章节或章节过大')
  const text=await entry.getData(new zip.TextWriter(),{useWebWorkers:false})
  return new DOMParser().parseFromString(text,'application/xml')
 }
 try{
  const opf=(await xml('META-INF/container.xml')).querySelector('rootfile').getAttribute('full-path')
  const doc=await xml(opf)
  const paths=new Map([...doc.querySelectorAll('manifest item')].map(el=>[el.id,decodeURIComponent(new URL(el.getAttribute('href'),'https://book.local/'+opf).pathname.slice(1))]))
  const chapters=[...doc.querySelectorAll('spine itemref')].map(el=>paths.get(el.getAttribute('idref'))).filter(Boolean)
  if(!chapters.length)throw Error('没有可读章节')
  const {controls,area}=readerUI(name),select=add(controls,'select')
  chapters.forEach((_,i)=>add(select,'option','第 '+(i+1)+' 章'))
  async function render(d=0){
   select.selectedIndex=Math.max(0,Math.min(chapters.length-1,select.selectedIndex+d))
   const doc=await xml(chapters[select.selectedIndex])
   const body=doc.querySelector('body')
   if(!body)throw Error('章节解析失败')
   body.querySelectorAll('p,div,br,h1,h2,h3,li').forEach(el=>el.after('\n'))
   area.textContent=body.textContent
   area.scrollTop=0
  }
  select.onchange=()=>render().catch(e=>alert(e.message))
  button(controls,'上一章',()=>render(-1))
  button(controls,'下一章',()=>render(1))
  modal.addEventListener('close',()=>reader.close(),{once:true})
  await render()
 }catch(e){await reader.close();throw e}
}

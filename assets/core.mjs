export const suffix=n=>n.includes('.')?n.split('.').pop().toLowerCase():''
export function hint(n){
 const s=suffix(n)
 return ({d:'dzip',dz:'dzip',dzi:'dzip',zi:'zip',mp:'mp4'})[s]||s
}
export function volumes(files){
 const groups=new Map()
 for(const f of files){
  const m=/^(.*)\.(part\d+|\d{3,})(\.(?:rar|zip|7z|dzip))?$/i.exec(f.name)
  const name=m?m[1]+(m[3]||''):f.name
  const key=m?'v'+name+'|'+/^part/i.test(m[2]):'s'+groups.size
  if(!groups.has(key))groups.set(key,{name,parts:[]})
  groups.get(key).parts.push({file:f,i:m?Number(m[2].replace(/^part/i,'')):1})
 }
 return [...groups.values()].map(({name,parts})=>{
  parts.sort((a,b)=>a.i-b.i)
  return {name,broken:parts.some((p,j)=>p.i!==j+1),files:parts.map(p=>p.file)}
 })
}
export function detect(b,name=''){
 const has=(s,i=0)=>[...s].every((c,j)=>b[i+j]===c.charCodeAt(0))
 if(has('UA\x03\x04')||has('UA\x05\x06'))return 'dzip'
 if(has('PK\x03\x04')||has('PK\x05\x06')){
  if(has('application/epub+zip',38))return 'epub'
  return 'zip'
 }
 if(has('7z¼¯\x27\x1c'))return '7z'
 if(has('Rar!\x1a\x07'))return 'rar'
 if(has('\x1f\x8b'))return 'gz'
 if(has('ustar',257))return 'tar'
 if(has('ftyp',4))return has('qt  ',8)?'mov':has('avif',8)?'avif':'mp4'
 if(has('\x1aEß£'))return 'webm'
 if(has('ÿØÿ'))return 'jpeg'
 if(has('\x89PNG'))return 'png'
 if(has('GIF8'))return 'gif'
 if(has('RIFF')&&has('WEBP',8))return 'webp'
 if(has('BM'))return 'bmp'
 if(b.length&&!b.some(x=>x<9||x>13&&x<32))return 'txt'
 return 'unknown'
}
export async function restore(blob){
 const end=blob.size-86, patches=[]
 const check=v=>{if(!v)throw Error('DZIP 记录异常，请检查分卷和文件完整性')}
 async function read(p,n){
  check(p>=0&&p+n<=end+22)
  const d=new DataView(await blob.slice(p,p+n).arrayBuffer())
  return {u:i=>d.getUint16(i,true),v:i=>d.getUint32(i,true),q:i=>Number(d.getBigUint64(i,true))}
 }
 async function change(p,k,n){
  const d=await read(p,n)
  check(d.u(0)===0x4155&&d.u(2)===k)
  patches.push(p)
  return d
 }
 const e=await change(end,0x0605,22)
 let central=e.v(16),limit=end
 if(central===0xffffffff||end>=20&&(await read(end-20,4)).v(0)===0x07064155){
  limit=(await change(end-20,0x0706,20)).q(8)
  central=(await change(limit,0x0606,56)).q(48)
 }
 let p=central
 const starts=[]
 while(p<limit){
  const h=await change(p,0x0201,46),n=h.u(28),x=h.u(30)
  let a=h.v(42)
  if(a===0xffffffff){
   const ex=await read(p+46+n,x)
   let j=0
   while(j+4<=x&&ex.u(j)!==1)j+=4+ex.u(j+2)
   check(j+4<=x)
   a=ex.q(j+4+8*[20,24].filter(i=>h.v(i)===0xffffffff).length)
  }
  starts.push(a)
  p+=46+n+x+h.u(32)
 }
 check(p===limit)
 starts.sort((a,b)=>a-b)
 for(const [i,a] of starts.entries()){
  const h=await change(a,0x0403,26)
  if(h.u(6)&8)await change((starts[i+1]??central)-(h.v(18)===0xffffffff&&h.v(22)===0xffffffff?24:16),0x0807,4)
 }
 const pieces=[]
 p=0
 for(const a of patches.sort((a,b)=>a-b)){
  check(a>=p)
  pieces.push(blob.slice(p,a),'PK')
  p=a+2
 }
 return new Blob([...pieces,blob.slice(p,end+22)],{type:'application/zip'})
}

// Standard ustar files can be represented by slices of the original Blob.
export async function untar(file,progress){
 const files=[],decoder=new TextDecoder()
 for(let pos=0;pos+512<=file.size;){
  const header=new Uint8Array(await file.slice(pos,pos+512).arrayBuffer())
  if(!header.some(Boolean))break
  const field=(a,b)=>decoder.decode(header.subarray(a,b)).split('\0')[0]
  const size=parseInt(field(124,136),8)
  const sum=header.reduce((s,x,i)=>s+(i>=148&&i<156?32:x),0)
  if(sum!==parseInt(field(148,156),8)||!Number.isSafeInteger(size)||size<0||pos+512+size>file.size)throw Error('TAR 校验失败或文件不完整')
  const kind=header[156]
  if(![0,48,53].includes(kind))return null
  const name=[field(345,500),field(0,100)].filter(Boolean).join('/')
  pos+=512
  if(kind!==53)files.push(new File([file.slice(pos,pos+size)],name))
  pos+=Math.ceil(size/512)*512
  progress(pos/file.size)
 }
 return files
}

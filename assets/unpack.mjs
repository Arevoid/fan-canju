self.onmessage=async({data:{file,password,type}})=>{
 try{
  const base='https://cdn.jsdelivr.net/npm/7z-wasm@1.2.0/'
  const {default:create}=await import(base+'7zz.es6.js')
  let log=''
  const print=s=>{log=(log+' '+s).slice(-1500)}
  const z=await create({locateFile:n=>base+n,print,printErr:print,stdin:()=>null})
  const fs=z.FS,path='/input.'+type
  fs.mkdir('/out')
  const fd=fs.open(path,'w')
  for(let i=0;i<file.size;i+=1048576){
   const b=new Uint8Array(await file.slice(i,i+1048576).arrayBuffer())
   fs.write(fd,b,0,b.length)
   postMessage({progress:(i+b.length)/file.size*.6})
  }
  fs.close(fd)
  const code=z.callMain(['x','-y','-aou','-o/out','-p'+(password||'__empty__'),path])
  if(code||/ERROR:/i.test(log))throw Error(log||'7z 解压失败')
  const files=[]
  function walk(dir){
   for(const n of fs.readdir(dir)){
    if(n==='.'||n==='..')continue
    const p=dir+'/'+n,m=fs.lstat(p).mode
    if(fs.isDir(m))walk(p)
    if(fs.isFile(m)){
     files.push(new File([fs.readFile(p)],p.slice(5)))
     fs.unlink(p)
    }
   }
  }
  walk('/out')
  postMessage({files})
 }catch(e){postMessage({error:String(e)})}
}

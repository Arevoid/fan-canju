import test from 'node:test'
import assert from 'node:assert/strict'
import {detect,hint,restore,volumes} from '../assets/core.mjs'
// Python zipfile non-seekable output and pipeline.signatures output, base64 pairs
const fixtures=[["UEsDBBQACAAAAPm8IV4AAAAAAAAAAAAAAAABAAAAYVVBAwRVQQcIVUEBAlVBBQZQSwcIEKnALBAAAAAQAAAAUEsDBBQACAAAAPm8IV4AAAAAAAAAAAAAAAABAAAAYlVBAwRVQQcIVUEBAlVBBQZQSwcIEKnALBAAAAAQAAAAUEsBAhQDFAAIAAAA+bwhXhCpwCwQAAAAEAAAAAEAAAAAAAAAAAAAAIABAAAAAGFQSwECFAMUAAgAAAD5vCFeEKnALBAAAAAQAAAAAQAAAAAAAAAAAAAAgAE/AAAAYlBLBQYAAAAAAgACAF4AAAB+AAAAAAA=", "VUEDBBQACAAAAPm8IV4AAAAAAAAAAAAAAAABAAAAYVVBAwRVQQcIVUEBAlVBBQZVQQcIEKnALBAAAAAQAAAAVUEDBBQACAAAAPm8IV4AAAAAAAAAAAAAAAABAAAAYlVBAwRVQQcIVUEBAlVBBQZVQQcIEKnALBAAAAAQAAAAVUEBAhQDFAAIAAAA+bwhXhCpwCwQAAAAEAAAAAEAAAAAAAAAAAAAAIABAAAAAGFVQQECFAMUAAgAAAD5vCFeEKnALBAAAAAQAAAAAQAAAAAAAAAAAAAAgAE/AAAAYlVBBQYAAAAAAgACAF4AAAB+AAAAAACFRBtubq/2GIZEG25ur/YYh0Qbbm6v9hiIRBtubq/2GDfCiff8iEb5O0/Dfo5D2SK7r9o2b4US/es32nDcyf7g"], ["UEsDBC0ACAAAAPm8IV4AAAAA//////////8BABQAYQEAEAAAAAAAAAAAAAAAAAAAAAAAVUEDBFVBBwhVQQECVUEFBlBLBwgQqcAsEAAAAAAAAAAQAAAAAAAAAFBLAwQtAAgAAAD5vCFeAAAAAP//////////AQAUAGIBABAAAAAAAAAAAAAAAAAAAAAAAFVBAwRVQQcIVUEBAlVBBQZQSwcIEKnALBAAAAAAAAAAEAAAAAAAAABQSwECLQMtAAgAAAD5vCFeEKnALP//////////AQAUAAAAAAAAAAAAgAEAAAAAYQEAEAAQAAAAAAAAABAAAAAAAAAAUEsBAi0DLQAIAAAA+bwhXhCpwCz//////////wEAHAAAAAAAAAAAAIAB/////2IBABgAEAAAAAAAAAAQAAAAAAAAAFsAAAAAAAAAUEsGBiwAAAAAAAAALQAtAAAAAAAAAAAAAgAAAAAAAAACAAAAAAAAAI4AAAAAAAAAtgAAAAAAAABQSwYHAAAAAEQBAAAAAAAAAQAAAFBLBQYAAAAAAgACAI4AAAC2AAAAAAA=", "VUEDBC0ACAAAAPm8IV4AAAAA//////////8BABQAYQEAEAAAAAAAAAAAAAAAAAAAAAAAVUEDBFVBBwhVQQECVUEFBlVBBwgQqcAsEAAAAAAAAAAQAAAAAAAAAFVBAwQtAAgAAAD5vCFeAAAAAP//////////AQAUAGIBABAAAAAAAAAAAAAAAAAAAAAAAFVBAwRVQQcIVUEBAlVBBQZVQQcIEKnALBAAAAAAAAAAEAAAAAAAAABVQQECLQMtAAgAAAD5vCFeEKnALP//////////AQAUAAAAAAAAAAAAgAEAAAAAYQEAEAAQAAAAAAAAABAAAAAAAAAAVUEBAi0DLQAIAAAA+bwhXhCpwCz//////////wEAHAAAAAAAAAAAAIAB/////2IBABgAEAAAAAAAAAAQAAAAAAAAAFsAAAAAAAAAVUEGBiwAAAAAAAAALQAtAAAAAAAAAAAAAgAAAAAAAAACAAAAAAAAAI4AAAAAAAAAtgAAAAAAAABVQQYHAAAAAEQBAAAAAAAAAQAAAFVBBQYAAAAAAgACAI4AAAC2AAAAAABRSOJwbq/2GFJI4nBur/YYU0jicG6v9hhUSOJwbq/2GNt4iLBT6uvWIVEbJqb6UEp/V/mUrIgkRkNlFBFpyDkR"]]
test('魔数优先',()=>{
 for(const [s,type] of [['UA\x03\x04','dzip'],['PK\x03\x04','zip'],['7z¼¯\x27\x1c','7z'],['Rar!\x1a\x07','rar'],['\x1f\x8b','gz'],['....ftyp','mp4'],['ÿØÿ','jpeg'],['text','txt'],['.'.repeat(257)+'ustar','tar'],['PK\x03\x04'+'.'.repeat(34)+'application/epub+zip','epub']])
 assert.equal(detect(Buffer.from(s,'latin1'),'a.mp'),type)
})
test('后缀提示',()=>assert.deepEqual(['d','DZ','dzi','dzip','zi','mp'].map(x=>hint('a.'+x)),['dzip','dzip','dzip','dzip','zip','mp4']))
test('数字排序与缺卷',()=>{
 const [a,b]=volumes(['a.part10.rar','a.part2.rar','a.part1.rar','b.002','b.001'].map(name=>({name})))
 assert.deepEqual(a.files.map(f=>f.name),['a.part1.rar','a.part2.rar','a.part10.rar'])
 assert.ok(a.broken&&!b.broken)
 assert.equal(b.files[0].name,'b.001')
})
for(const large of [false,true])test('多条目 DZIP 含描述符和载荷同名签名 ZIP64='+large,async()=>{
 const [zip,encoded]=fixtures[Number(large)].map(s=>Buffer.from(s,'base64'))
 assert.deepEqual(Buffer.from(await (await restore(new Blob([encoded]))).arrayBuffer()),zip)
 await assert.rejects(restore(new Blob([encoded.slice(1)])))
})
import {untar} from '../assets/core.mjs'
test('TAR 按偏移提取并验证校验和',async()=>{
 const h=Buffer.alloc(512)
 h.write('sample.txt')
 h.write('00000000003',124)
 h.fill(32,148,156)
 h.write('ustar',257)
 h.write(h.reduce((a,b)=>a+b,0).toString(8).padStart(6,'0')+'\0',148)
 const [f]=await untar(new Blob([h,'abc',Buffer.alloc(509)]),()=>{})
 assert.equal(await f.text(),'abc')
 h[0]++
 await assert.rejects(untar(new Blob([h,'abc']),()=>{}))
})

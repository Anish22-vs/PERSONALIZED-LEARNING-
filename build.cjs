const fs=require('node:fs')
fs.mkdirSync('public',{recursive:true})
for(const name of fs.readdirSync('.')){
 if(/\.(html|js|css)$/.test(name)||name==='LUCIDE-LICENSE')fs.copyFileSync(name,'public/'+name)
}
const id=process.env.GOOGLE_CLIENT_ID
if(id){
 if(!/^[\w-]+\.apps\.googleusercontent\.com$/.test(id))throw Error('Expected the Google public web client ID')
 fs.writeFileSync('public/config.js','const googleClientId='+JSON.stringify(id))
}
const path=require('node:path')
const lib=path.dirname(require.resolve('pdfjs-dist/package.json'))
for(const file of ['pdf.min.mjs','pdf.worker.min.mjs']){
 fs.copyFileSync(path.join(lib,'legacy','build',file),'public/'+file)
}
fs.copyFileSync(path.join(lib,'LICENSE'),'public/PDFJS-LICENSE')
for(const dir of ['cmaps','standard_fonts','wasm']){
 fs.cpSync(path.join(lib,dir),'public/'+dir,{recursive:true})
}
require('./copy-ocr.cjs')

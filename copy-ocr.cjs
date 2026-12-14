const fs=require('fs'),path=require('path')
fs.mkdirSync('public/ocr',{recursive:true})
for(const [pkg,rel] of [['tesseract.js','dist/tesseract.min.js'],['tesseract.js','dist/worker.min.js'],['tesseract.js-core','tesseract-core-lstm.wasm.js'],['@tesseract.js-data/eng','4.0.0_best_int/eng.traineddata.gz']]){
 const dir=path.dirname(require.resolve(pkg+'/package.json'))
 fs.copyFileSync(path.join(dir,rel),'public/ocr/'+path.basename(rel))
 for(const f of ['LICENSE','LICENSE.md','LICENSE.txt'])if(fs.existsSync(path.join(dir,f)))fs.copyFileSync(path.join(dir,f),'public/ocr/'+pkg.split('/').pop()+'-LICENSE.txt')
}

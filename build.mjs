import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
const pack=async (file)=> (await build({entryPoints:['game/'+file],bundle:true,write:false,minify:true,loader:{'.woff2':'dataurl'},legalComments:'none',target:'es2020'})).outputFiles[0].text
const legal=['three','@fontsource/barlow-condensed','@fontsource/black-ops-one','@fontsource/rajdhani'].map(n=>n+'\n'+read('node_modules/'+n+'/LICENSE','utf-8')).join('\n\n')
let [js,css]=await Promise.all([pack(process.argv[2]||'main.js'),pack('style.css')])
const html=read('game/index.src.html','utf-8').replace('/*GAME*/',()=>js).replace('/*STYLE*/',()=>css).replace('</body>',()=>'<script type="text/plain" id="licenses">'+legal+'</script></body>')
write('index.html',html)
console.log('index.html',html.length)

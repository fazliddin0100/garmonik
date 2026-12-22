/* Ўрнатилган файлларни архив билан солиштиради.
   Ишлатиш:  node 05_TEKSHIR.js /сервер/йўли/static/tezkor
   Натижа: ҳар файл учун ✅ (бир хил) ёки ❌ (эски / йўқ / бошқача). */
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const dir=process.argv[2];if(!dir){console.log('Йўлни ёзинг: node 05_TEKSHIR.js /сервер/static/tezkor');process.exit(1)}
const md5=f=>crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex');
const list=fs.readFileSync(path.join(__dirname,'03_FAYLLAR_NAZORAT.txt'),'utf8').split('\n').map(l=>l.match(/^(\S+\.(?:json|js))\s+([0-9a-f]{32})/)).filter(Boolean);
let bad=0;for(const [,f,h] of list){const p=path.join(dir,f);if(!fs.existsSync(p)){console.log('❌ йўқ:      '+f);bad++;continue}
  const m=md5(p);if(m===h)console.log('✅ '+f);else{console.log('❌ бошқача: '+f+'  (архивдагисини қайта кўчиринг)');bad++}}
console.log(bad?`\n${bad} та файл тўғри эмас — ўрнатишни давом эттирманг.`:'\nҲАММАСИ ТЎҒРИ — файллар архив билан бир хил.');process.exit(bad?1:0);

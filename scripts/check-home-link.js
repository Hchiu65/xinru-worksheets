// 回首頁檢查（commit 時自動執行）：每個遊戲頁都要能回到 index.html，也不能用程式把首頁按鈕改連到別的地方
const fs=require('fs'),path=require('path'),dir=path.resolve(__dirname,'..');
const bad=[],files=fs.readdirSync(dir).filter(f=>f.endsWith('.html')&&!/^(index|admin|mockup-.*|preview-.*)\.html$/.test(f));
for(const f of files){const t=fs.readFileSync(path.join(dir,f),'utf8');
  if(!t.includes('index.html'))bad.push(f+'：沒有回首頁的連結');
  for(const m of t.matchAll(/querySelector\(\s*['"`]header a['"`]\s*\)\s*\.href\s*=\s*['"`]([^'"`]*)/g))if(!m[1].startsWith('index.html'))bad.push(f+'：首頁按鈕被改連到 '+m[1])}
if(bad.length){console.error('\n❌ 回首頁檢查沒通過：\n   '+bad.join('\n   '));process.exit(1)}
console.log(`✅ 回首頁檢查通過（${files.length} 頁）`);

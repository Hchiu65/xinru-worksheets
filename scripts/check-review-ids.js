// 保護總複習的學習紀錄：上線過的題目編號不可以憑空消失，否則學生那一題的紀錄會斷掉。
// 用法：node scripts/check-review-ids.js        檢查（commit 前會自動執行）
//       node scripts/check-review-ids.js --add  新增題目後，把新編號登記進 review-ids.json
const fs=require('fs'),path=require('path'),F=path.join(__dirname,'review-ids.json');
const {REVIEW,MOVED}=require('../review-data.js');
const known=fs.existsSync(F)?JSON.parse(fs.readFileSync(F,'utf8')):[],now=new Set(REVIEW.map(x=>x.id)),bad=[];
if(now.size!==REVIEW.length)bad.push('有重複的題目編號');
for(const id of known)if(!now.has(id)&&!(id in MOVED))bad.push('編號消失：'+id+'　→ 請在 review-data.js 的 MOVED 寫新編號；題目刪除就寫 null');
for(const [a,b] of Object.entries(MOVED)){if(b!==null&&!now.has(b))bad.push('MOVED 指到不存在的題目：'+a+' → '+b);if(now.has(a))bad.push('MOVED 的舊編號還在使用：'+a)}
const add=[...now].filter(id=>!known.includes(id));
if(!bad.length&&process.argv.includes('--add')){fs.writeFileSync(F,JSON.stringify([...known,...add],null,1)+'\n');console.log('已登記',add.length,'題')}
else if(add.length)bad.push('有 '+add.length+' 題新題還沒登記，請執行 node scripts/check-review-ids.js --add');
if(bad.length){console.error('❌ 總複習題目編號檢查\n  '+bad.join('\n  '));process.exit(1)}
console.log('✅ 總複習題目編號檢查通過（'+REVIEW.length+' 題）');

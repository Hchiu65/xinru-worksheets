// 產生總複習音檔：node scripts/gen-review-audio.js   （需要 Windows 內建中文語音：曉涵、雅婷、志威）
// 改了 review-data.js 的題目後重跑一次即可；會先核對每題目標字的讀音，念錯就停止並列出，請在 SAY 補同音字。
const fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process');
const {REVIEW,TRACKS,VOICES,GROUPS}=require('../review-data.js');
const OUT=path.resolve(__dirname,'../audio/review');VOICES.forEach(v=>fs.mkdirSync(path.join(OUT,v.id,'w'),{recursive:true}));
// 單題音檔＝題庫（觀念題除外）＋弱點加強；expect 是目標字應有的注音，用來核對
const CLIPS=[...REVIEW.filter(x=>x.t!=='念').map(x=>({id:x.id,word:x.word,say:x.say,clip:x.clip,pos:[...x.q.split('「')[0]].length,expect:x.t==='音'?x.a:x.t==='形'?x.q.match(/「(.*?)」/)[1]:null})),
  ...GROUPS.flatMap(g=>g.rows.map(x=>({id:g.id+x.q,word:x.word,say:x.say,clip:x.clip,pos:[...x.q.split('「')[0]].length,expect:x.zy})))];
const TMP=fs.mkdtempSync(path.join(os.tmpdir(),'review-'));
const FIX=[['數也數不清','屬也屬不清'],['擁抱的擁','勇抱的勇'],['抱怨地，','抱怨弟，'],['著名的著','住名的住']];
const say=t=>FIX.reduce((a,[x,y])=>a.split(x).join(y),t).replace(/[&<>]/g,'');
const br=ms=>`<break time='${ms}ms'/>`,NUM=['一','二','三','四','五','六'];
const item=x=>{ const w=x.say||x.word;
  if(x.t==='念')return `${say(x.ask)}${br(3000)}${say(x.ans)}。${br(1500)}`;
  if(x.t==='音')return `${say(x.m)}。${br(3000)}${w}。${br(700)}${w}。${br(1500)}`;
  const p=[...x.q.split('「')[0]].length,n=[...x.a].length;
  return `${w}。${n>1?'前兩個字':'第'+NUM[p]+'個字'}，怎麼寫？${br(3000)}${say(x.h)}。${br(700)}${w}。${br(1500)}`; };
// lead：開頭墊音毫秒數，讓藍牙耳機先醒來，不會吃掉第一個字
const jobs=[];
VOICES.forEach(v=>TRACKS.forEach(t=>jobs.push({key:v.id+t.file,voice:v.win,lead:1500,ssml:`總複習，${t.name.replace('・','，')}。${br(1000)}`+REVIEW.filter(t.pick).map(item).join('')+'這一段結束了，辛苦了。',mp3:path.join(OUT,v.id,t.file)})));
VOICES.forEach(v=>CLIPS.forEach(x=>jobs.push({key:v.id+x.id,voice:v.win,lead:800,ssml:x.say||x.word,mp3:path.join(OUT,v.id,'w',x.clip+'.mp3')})));
// 平均分成四組，同時執行
const N=4,groups=Array.from({length:N},()=>[]);jobs.forEach((j,i)=>groups[i%N].push(j));
const run=(g,k)=>new Promise((ok,no)=>{const a=path.join(TMP,k+'.json'),b=path.join(TMP,k+'o.json');fs.writeFileSync(a,JSON.stringify(g));
  cp.execFile('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(__dirname,'review-tts.ps1'),'-In',a,'-Out',b,'-Tmp',TMP],e=>e?no(e):ok(JSON.parse(fs.readFileSync(b,'utf8'))));});
const T=z=>(z.match(/[ˊˇˋ˙]/)||[''])[0],B=z=>z.replace(/[ˉˊˇˋ˙]/g,'');
// 引擎回傳的符號把ㄐㄑ、ㄗㄘ標成同一個，所以這兩組只能驗到韻母和聲調
const E=z=>{let b=B(z);if(/^[ㄓㄔㄕㄖㄗㄘㄙ]$/.test(b))b+='ㄧ';if(b==='ㄜ')b='ㄍㄜ';return b.replace(/^([ㄅㄆㄇㄈ])ㄛ/,'$1ㄨㄛ').replace(/^[ㄐㄑ]/,'J').replace(/^[ㄗㄘ]/,'Z').replace(/^ㄒ/,'X');};
const G=z=>B(z).replace(/^ㄘ(?=[ㄧㄩ])/,'J').replace(/^[ㄗㄘ]/,'Z').replace(/^ㄢ(?=ㄧ)|^ㄒ/,'X').replace(/([ㄧㄨㄩ])\1/,'$1');
Promise.all(groups.map(run)).then(r=>{const M=Object.fromEntries(r.flat().map(o=>[o.key,o.ph.replace(/_/g,'').split(/(?<=[ˉˊˇˋ˙])/)]));let bad=0;
  VOICES.forEach(v=>CLIPS.forEach(x=>{if(!x.expect)return;const p=x.pos,e=x.expect,g=M[v.id+x.id][p]||'',nx=M[v.id+x.id][p+1]||'';
    if(!(E(e)===G(g)&&(T(e)===T(g)||(T(e)==='ˇ'&&T(g)==='ˊ'&&T(nx)==='ˇ')))){bad++;console.log('念錯：',v.name,x.word,'應',e,'念成',g);}}));
  const keep=new Set(CLIPS.map(x=>x.clip+'.mp3'));const old=VOICES.flatMap(v=>fs.readdirSync(path.join(OUT,v.id,'w')).filter(f=>!keep.has(f)).map(f=>v.id+'/w/'+f));if(old.length)console.log('不再使用的音檔（可手動刪除）：',old.join(' '));
  console.log(`聲音 ${VOICES.length} 種，單題 ${jobs.length-TRACKS.length*VOICES.length} 個、長音檔 ${TRACKS.length*VOICES.length} 段，讀音不符 ${bad} 題`);process.exitCode=bad?1:0;
}).catch(e=>{console.error(e);process.exitCode=1;});

// 產生詩詞、年齡代稱、借代詞、稱謂、題辭音檔：node scripts/gen-poem-audio.js          核對讀音並產生 MP3
//              node scripts/gen-poem-audio.js --read   只印出每一句實際念的注音（人工核對用）
//              node scripts/gen-poem-audio.js --accept 人工核對無誤後，把現在的讀音存成標準（poem-read.json）
const fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process');
const {POEMS,PTRACKS,full}=require('../poem-data.js'),{AGES,ATRACKS,LIFE}=require('../age-data.js'),{JIE,JTRACKS,TALES}=require('../borrow-data.js'),{CWS,CTRACKS,WORDS}=require('../title-data.js'),{TIS,TTRACKS,ORIGIN}=require('../gift-data.js'),{SOS,STRACKS,SOTALE}=require('../social-data.js'),{GYS,GYTRACKS,GYTALE}=require('../cn4-data.js'),{ZIS,ZITRACKS,ZITALE}=require('../sci4-data.js'),{PZS,PZTRACKS,PZLINES}=require('../pingze-data.js'),{VOICES}=require('../review-data.js');
POEMS.push(...PZS);   // 近體詩平仄對仗（第一回）併入 POEMS，供每題 🔊 clips 使用
const OUT=path.resolve(__dirname,'../audio/review'),STD=path.join(__dirname,'poem-read.json'),mode=process.argv[2]||'';
// 引擎會念錯的字，用同音字代替（只影響聲音，不影響畫面文字）；讀音依教育部《重編國語辭典修訂本》
const FIX=[['不禁夜','不進夜'],['韋應物','韋硬物'],['明朝為子推','明招未子推'],['待到什麼日','代到什麼日'],['斗柄','抖柄'],['為異客','圍異客'],['冷露','冷路'],['竹露','竹路'],['才露','才路'],['露從今','路從今'],['沒馬蹄','墨馬蹄'],['地白樹','第白樹'],
 ['還來就','環來就'],['好還鄉','好環鄉'],['長出來','掌出來'],['立上頭','立上投'],['清平樂','清平月'],['何處看','何處刊'],['纖雲','仙雲'],['總角','總決'],['舞勺','舞灼'],['叫做勺','叫做灼'],['地支','第支'],['種桑','眾桑'],['種麻','眾麻'],['種下','眾下'],['種杏','眾杏'],['樂工','月工'],['為五斗米','未五抖米'],['五斗米','五抖米'],['為玉帛','圍玉帛'],['結拜為','結拜圍'],['結為什麼','結圍什麼'],['帆','凡'],['脈脈','墨墨'],['陽地僻','陽第僻'],['情偏切','情偏妾'],['褲子弟','褲紫弟'],['一日聲','宜日聲'],['面場圃','面常圃'],['拙','濁'],['舍','社'],['家嗎','家嘛'],['足嗎','足嘛'],['華佗','畫佗'],['其萎','其威'],['萎是','威是'],['種一棵','眾一棵'],['好像風一吹','好像封一吹'],['嘔心瀝血','嘔心瀝穴'],['星移斗轉','星移抖轉'],['八斗','八抖'],['散沙','傘沙'],['盈眶','盈筐'],['強詞','搶詞'],['為人作嫁','未人作嫁'],['說中了','說眾了'],['卻得不到','卻德不到'],['背地裡','背第裡'],['諸葛','諸格'],['猜量詞','猜亮詞'],['一哄而散','一烘而散'],['地藏','第葬'],['衝著','銃著'],['倔強','決匠'],['褐色','何色'],['傳來歌聲','船來歌聲'],['長滿','掌滿'],['吹就倒','吹就島'],['很值得','很直的'],['一場比賽','一常比賽'],['一場招親','一常招親'],['用場','用常'],['LED','L E D'],['地熱','第熱'],['播種','擘腫'],['種小米','眾小米'],['栽和種','栽和眾'],['撒下','灑下'],['載著','再著'],['斗杓','抖標'],['大如席','大，如席'],['崔液','崔夜'],['寂無聲','極無聲'],
 ['製的炮','製的袍'],['汗流浹背','汗流頰背'],['青天的行','青天的航'],['彩雲間的朝','彩雲間的招'],['不勝簪的勝','不升簪的升'],['為平','圍平'],['為仄','圍仄']];   // 平仄對仗（第一回）多音字校正
const say=t=>FIX.reduce((a,[x,y])=>a.split(x).join(y),t.replace(/[「」]/g,'')).replace(/[&<>]/g,'');   // 先去「」再套 FIX，多音字校正才比對得到（如「如法炮製」的「炮」）
const br=ms=>`<break time='${ms}ms'/>`,P=(t,ms=350)=>t.replace(/([一二三四五六七八九十])、(?=[一二三四五六七八九十])/g,'$1').split(/[，。？：、]/).map(s=>({t:say(s),ms})).filter(s=>s.t);   // 每一小句分開念，讀音才固定
const G=(a,ms)=>{if(a.length)a[a.length-1].ms=ms;return a};   // 最後一句後面停多久
const ask=x=>(x.say||x.text).replace(/□+/g,'什麼');
const quiz=x=>[...G(P(ask(x),500),700),...G(P(x.g==='fest'?'是哪一個節日？':'是哪一個季節？'),3500),...G(P(full(x.a)),500),...G(P(x.why),800),...G(P(x.done,450),1800)];
const word=x=>[...G(P(x.g==='zi1'?ask(x):x.q),2600),...G(P(full(x.a)),450),...G(P(x.why),1500)];
const poem=x=>[...G(P(x.title),500),...G(P(x.by),1100),...G(P(x.full,900),1500),...G(P((x.g==='fest'||x.g==='season')?'這首詩寫的是'+full(x.a):''),900),...G(P(x.full,900),2600)];
const guess=x=>[...G(P(ask(x),500),3500),...G(P(x.sa||x.a),500),...G(P(x.why),800),...G(x.done===x.q?[]:P(x.done,450),1800)];
const verse=x=>[...G(P(x.text,500),700),...G(P(x.word+'是指什麼？'),3500),...G(P(x.a),500),...G(P(x.why),800),...G(P(x.text,450),1800)];
const tale=([a,b])=>[...G(P(a,500),1000),...G(P(b,400),1300),...G(P(b,400),2800)];
const pzk=x=>[...G(P(x.text.replace(/□+/g,'什麼')),3000),...G(P(x.sa||full(x.a)),500),...(x.g==='pz1'?[]:G(P(x.why),1200))];   // 平仄對仗：念題目→停→示範答案(sa)；字音題(pz1)說明含注音符號不念
const T=[
 [...G(P('早安，詩詞快問快答，想到答案就大聲說出來'),1200),...POEMS.filter(PTRACKS[0].pick).flatMap(word),...P('全部答完了，今天也加油')],
 [...G(P('詩詞猜一猜，這一段猜節日'),1200),...POEMS.filter(PTRACKS[1].pick).flatMap(quiz),...P('節日猜完了')],
 [...G(P('詩詞猜一猜，這一段猜季節'),1200),...POEMS.filter(PTRACKS[2].pick).flatMap(quiz),...P('季節猜完了')],
 [...G(P('睡前聽詩，不用回答，放輕鬆慢慢聽'),1800),...POEMS.filter(PTRACKS[3].pick).flatMap(poem),...P('今天的詩念完了，晚安')],
 [...G(P('早安，年齡代稱快問快答，想到答案就大聲說出來'),1200),...AGES.filter(ATRACKS[0].pick).flatMap(word),...P('全部答完了，今天也加油')],
 [...G(P('年齡代稱猜一猜'),1200),...AGES.filter(ATRACKS[1].pick).flatMap(guess),...P('年齡代稱猜完了')],
 [...G(P('睡前聽一聽，從出生到一百歲，不用回答，放輕鬆慢慢聽'),1800),...LIFE.flatMap(t=>[...G(P(t,600),1500),...G(P(t,600),2600)]),...P('今天的年齡代稱念完了，晚安')],
 [...G(P('早安，借代詞快問快答，想到答案就大聲說出來'),1200),...JIE.filter(JTRACKS[0].pick).flatMap(word),...P('全部答完了，今天也加油')],
 [...G(P('借代詞猜一猜，這一段聽詩句'),1200),...JIE.filter(JTRACKS[1].pick).flatMap(verse),...P('詩句猜完了')],
 [...G(P('借代詞猜一猜，這一段聽句子'),1200),...JIE.filter(JTRACKS[2].pick).flatMap(guess),...P('借代詞猜完了')],
 [...G(P('睡前聽故事，借代詞是怎麼來的，不用回答，放輕鬆慢慢聽'),1800),...TALES.flatMap(tale),...P('今天的故事說完了，晚安')],
 [...G(P('早安，稱謂快問快答，想到答案就大聲說出來'),1200),...CWS.filter(CTRACKS[0].pick).flatMap(word),...P('全部答完了，今天也加油')],
 [...G(P('稱謂猜一猜，這一段聽對話'),1200),...CWS.filter(CTRACKS[1].pick).flatMap(guess),...P('對話猜完了')],
 [...G(P('稱謂猜一猜，這一段聽客氣話'),1200),...CWS.filter(CTRACKS[2].pick).flatMap(guess),...P('稱謂猜完了')],
 [...G(P('睡前聽故事，稱謂是怎麼來的，不用回答，放輕鬆慢慢聽'),1800),...WORDS.flatMap(tale),...P('今天的故事說完了，晚安')],
 [...G(P('早安，題辭快問快答，想到答案就大聲說出來'),1200),...TIS.filter(TTRACKS[0].pick).flatMap(word),...P('全部答完了，今天也加油')],
 [...G(P('題辭猜一猜，這一段聽各行各業'),1200),...TIS.filter(TTRACKS[1].pick).flatMap(guess),...P('各行各業猜完了')],
 [...G(P('題辭猜一猜，這一段聽場合'),1200),...TIS.filter(TTRACKS[2].pick).flatMap(guess),...P('題辭猜完了')],
 [...G(P('睡前聽故事，題辭是怎麼來的，不用回答，放輕鬆慢慢聽'),1800),...ORIGIN.flatMap(tale),...P('今天的故事說完了，晚安')],
 [...G(P('早安，節日快問快答，想到答案就大聲說出來'),1200),...SOS.filter(STRACKS[0].pick).flatMap(word),...P('全部答完了，今天也加油')],
 [...G(P('社會猜一猜，這一段猜原住民族的祭典'),1200),...SOS.filter(STRACKS[1].pick).flatMap(guess),...P('祭典猜完了')],
 [...G(P('社會猜一猜，這一段猜信仰，老街和農民曆'),1200),...SOS.filter(STRACKS[2].pick).flatMap(guess),...P('這一段猜完了')],
 [...G(P('睡前聽故事，家鄉的祭典和節慶，不用回答，放輕鬆慢慢聽'),1800),...SOTALE.flatMap(tale),...P('今天的故事說完了，晚安')],
 [...G(P('早安，成語快問快答，想到答案就大聲說出來'),1200),...GYS.filter(GYTRACKS[0].pick).flatMap(word),...P('全部答完了，今天也加油')],
 [...G(P('成語猜一猜'),1200),...GYS.filter(GYTRACKS[1].pick).flatMap(guess),...P('成語猜完了')],
 [...G(P('國語猜一猜，這一段猜量詞和課文'),1200),...GYS.filter(GYTRACKS[2].pick).flatMap(guess),...P('這一段猜完了')],
 [...G(P('睡前聽故事，成語和課文的故事，不用回答，放輕鬆慢慢聽'),1800),...GYTALE.flatMap(tale),...P('今天的故事說完了，晚安')],
 [...G(P('早安，自然快問快答，想到答案就大聲說出來'),1200),...ZIS.filter(ZITRACKS[0].pick).flatMap(word),...P('全部答完了，今天也加油')],
 [...G(P('自然猜一猜，這一段猜太陽和能源'),1200),...ZIS.filter(ZITRACKS[1].pick).flatMap(guess),...P('這一段猜完了')],
 [...G(P('自然猜一猜，這一段猜電路'),1200),...ZIS.filter(ZITRACKS[2].pick).flatMap(guess),...P('這一段猜完了')],
 [...G(P('自然猜一猜，這一段猜生活中的電'),1200),...ZIS.filter(ZITRACKS[3].pick).flatMap(guess),...P('這一段猜完了')],
 [...G(P('睡前聽故事，光和電的故事，不用回答，放輕鬆慢慢聽'),1800),...ZITALE.flatMap(tale),...P('今天的故事說完了，晚安')],
 [...G(P('早安，平仄對仗快問快答，想到答案就大聲說出來'),1200),...POEMS.filter(PZTRACKS[0].pick).flatMap(pzk),...P('全部答完了，今天也加油')],
 [...G(P('洗澡時間，近體詩和對仗猜一猜'),1200),...POEMS.filter(PZTRACKS[1].pick).flatMap(pzk),...P('這一段練完了')],
 [...G(P('睡前聽一聽，不用回答，放輕鬆慢慢聽'),1800),...PZLINES.flatMap(l=>[...G(P(l,600),1600)]),...P('今天念完了，晚安')]];
const FILES=[...PTRACKS,...ATRACKS,...JTRACKS,...CTRACKS,...TTRACKS,...STRACKS,...GYTRACKS,...ZITRACKS,...PZTRACKS].map(t=>t.file),SLOW=[3,6,10,14,18,22,26,31,34];
const clips=POEMS.map(x=>({id:x.id,p:x.sa?[...G(P(x.text),600),...P(x.sa)]:x.g==='word'?[...G(P(x.q),600),...P(full(x.a))]:[...G(P(x.done),600),...P(full(x.a))]}));
clips.push(...[...AGES,...JIE,...CWS,...TIS,...SOS,...GYS,...ZIS].map(x=>({id:x.id,p:x.by?[...G(P(x.text),600),...P(x.word),...P(x.a)]:x.done===x.q?[...G(P(x.q),600),...P(x.a)]:P(x.done)})));
const ssml=(p,slow)=>(slow?"<prosody rate='-18%' volume='70'>":'')+p.map(s=>s.t+'。'+br(s.ms)).join('')+(slow?'</prosody>':'');
const N=4,TMP=fs.mkdtempSync(path.join(os.tmpdir(),'poem-'));
const run=jobs=>Promise.all(Array.from({length:N},(_,k)=>new Promise((ok,no)=>{const g=jobs.filter((_,i)=>i%N===k),a=path.join(TMP,k+'.json'),b=path.join(TMP,k+'o.json');if(!g.length)return ok([]);fs.writeFileSync(a,JSON.stringify(g));
  cp.execFile('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(__dirname,'review-tts.ps1'),'-In',a,'-Out',b,'-Tmp',TMP],e=>e?no(e):ok(JSON.parse(fs.readFileSync(b,'utf8'))))}))).then(r=>Object.fromEntries(r.flat().map(o=>[o.key,o.ph.replace(/_/g,'')])));
(async()=>{
  const all=[...new Set([...T.flat(),...clips.flatMap(c=>c.p)].map(s=>s.t))],v=VOICES[0],std=fs.existsSync(STD)?JSON.parse(fs.readFileSync(STD,'utf8')):{};
  const now=await run(all.map(t=>({key:t,voice:v.win,lead:0,ssml:t+'。'}))),diff=all.filter(t=>std[t]!==now[t]);
  if(mode==='--read'){for(const t of (process.argv[3]==='all'?all:diff))console.log(t,now[t].split(/(?<=[ˉˊˇˋ˙])/).join(' '));return}
  if(mode==='--accept'){fs.writeFileSync(STD,JSON.stringify(now,null,1)+'\n');console.log('已存成標準讀音',all.length,'句');return}
  if(diff.length){console.log('這些句子還沒核對過讀音，先執行 --read：\n'+diff.join('\n'));process.exitCode=1;return}
  let bad=0;for(const v of VOICES){fs.mkdirSync(path.join(OUT,v.id,'w'),{recursive:true});
    const J=[...T.map((p,i)=>({key:'T'+i,voice:v.win,lead:1500,ssml:ssml(p,SLOW.includes(i)),mp3:path.join(OUT,v.id,FILES[i]),p})),...clips.map(c=>({key:c.id,voice:v.win,lead:800,ssml:ssml(c.p),mp3:path.join(OUT,v.id,'w',c.id+'.mp3'),p:c.p}))];
    const got=await run(J.map(({p,...j})=>j));
    for(const j of J){const e=j.p.map(s=>std[s.t]).join('');if(got[j.key]!==e){bad++;let i=0;while(got[j.key][i]===e[i])i++;console.log('讀音不符',j.key,'應',e.slice(Math.max(0,i-12),i+12),'念',got[j.key].slice(Math.max(0,i-12),i+12))}}}
  console.log(`長音檔 ${T.length} 段、單題 ${clips.length} 個，讀音不符 ${bad}`);process.exitCode=bad?1:0;
})().catch(e=>{console.error(e);process.exitCode=1});

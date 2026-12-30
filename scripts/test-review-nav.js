// 上線前測試：真的打開瀏覽器，把總複習和四年級的每個分頁、每個主題點一遍，並確認首頁按鈕回得去
// 用法：node scripts/test-review-nav.js（約 20 秒，用獨立的瀏覽器設定，不會碰到真的學習紀錄，也不會連外傳資料）
const cp=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),http=require('http'),R=p.resolve(__dirname,'..'),PORT=8797,DBG=9350;
const exe=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const T={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.mp3':'audio/mpeg'},sl=ms=>new Promise(r=>setTimeout(r,ms));
const sv=http.createServer((q,s)=>{const f=p.join(R,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(R)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end()}s.writeHead(200,{'Content-Type':T[p.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(s)}).listen(PORT,'127.0.0.1');
const c=cp.spawn(exe,['--headless=new','--remote-debugging-port='+DBG,'--user-data-dir='+fs.mkdtempSync(p.join(os.tmpdir(),'nav-')),'--mute-audio','--no-first-run','about:blank']);
const end=n=>{c.kill();sv.close();process.exit(n)};setTimeout(()=>{console.log('❌ 逾時');end(1)},55000);
(async()=>{let L;for(let i=0;i<40;i++){await sl(300);try{L=await(await fetch(`http://127.0.0.1:${DBG}/json`)).json();break}catch(e){}}
  const ws=new WebSocket(L.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let n=0;const W={};ws.onmessage=m=>{const d=JSON.parse(m.data);W[d.id]&&W[d.id](d.result)};
  const send=(m,a={})=>new Promise(r=>{W[++n]=r;ws.send(JSON.stringify({id:n,method:m,params:a}))}),ev=async x=>{const r=await send('Runtime.evaluate',{expression:`(async()=>{${x}})()`,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception.description);return r.result.value};
  await send('Page.enable');await send('Page.addScriptToEvaluateOnNewDocument',{source:"window.__e=[];addEventListener('error',e=>__e.push(e.message));window.fetch=async()=>({ok:true,json:async()=>null})"});
  const open=async u=>{await send('Page.navigate',{url:`http://127.0.0.1:${PORT}/${u}`});await sl(900)},bad=[],ck=(ok,m)=>{if(!ok)bad.push(m)};let k=0;
  await open('review.html');await ev("localStorage.setItem('xr_name','測試')");
  for(const [q,name,unit] of [['','總複習','100'],['?g4&','四年級','40']]){await open('review.html'+(q||'?')+'t=1');const tabs=await ev("return [...document.querySelectorAll('nav button')].map(b=>b.dataset.m)");
    for(const m of tabs){await open(`review.html${q||'?'}t=${++k}`);
      const r=JSON.parse(await ev(`const b=document.querySelector('nav [data-m="${m}"]');b.click();await new Promise(r=>setTimeout(r,150));const on=b.classList.contains('on'),tx=app.innerText,sub=m=>[...app.querySelectorAll('.speed button')].length;let n=1;if('${m}'==='poem')for(let i=0;i<sub();i++){app.querySelectorAll('.speed button')[i].click();if(app.innerText.length<60)n=-99;n++}return JSON.stringify({on,len:tx.length,un:/undefined|NaN/.test(tx+app.innerText),n,w:document.documentElement.scrollWidth<=innerWidth,e:__e})`));
      ck(r.on&&r.len>30&&r.n>0,`${name}「${m}」分頁點了沒有內容`);ck(!r.un,`${name}「${m}」出現 undefined`);ck(r.w,`${name}「${m}」超出畫面寬度`);ck(!r.e.length,`${name}「${m}」程式錯誤 ${r.e}`);
      await ev("localStorage.setItem('xr_last_unit','7');document.querySelector('header a').click()");await sl(900);
      const h=JSON.parse(await ev("return JSON.stringify([location.pathname,localStorage.getItem('xr_last_unit')])"));ck(h[0]==='/index.html',`${name}「${m}」首頁按鈕回不去，停在 ${h[0]}`);if(unit==='40')ck(h[1]==='40',`${name}「${m}」回首頁後不在四年級分頁`)}}
  await open('index.html');const links=await ev("return [...new Set([...document.querySelectorAll('a.unit-card')].map(a=>a.getAttribute('href')))]");
  for(const l of links)ck(fs.existsSync(p.join(R,decodeURIComponent(l.split(/[?#]/)[0]))),'主頁的卡片連到不存在的頁面 '+l);
  console.log(bad.length?'❌ '+bad.join('\n   '):`✅ 導覽測試通過（${k} 個分頁都點過，首頁都回得去；主頁 ${links.length} 個連結都存在）`);end(bad.length?1:0)
})().catch(e=>{console.log('❌',e.message);end(1)});

// 量「耳朵聽」每段音檔的長度，寫進 audio-len.js（重新產生音檔後要再跑一次）：node scripts/audio-len.js
const fs=require('fs'),path=require('path'),D=path.join(__dirname,'../audio/review/yating');
const BR={1:[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320],2:[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160]},SR=[44100,48000,32000];
function sec(f){const b=fs.readFileSync(f);let i=0,t=0;if(b.toString('latin1',0,3)==='ID3')i=10+((b[6]&127)<<21|(b[7]&127)<<14|(b[8]&127)<<7|b[9]&127);
  while(i+4<b.length){if(b[i]!==255||(b[i+1]&0xE0)!==0xE0){i++;continue}const v=b[i+1]>>3&3,l=b[i+1]>>1&3,r=b[i+2]>>4,s=b[i+2]>>2&3;if(v===1||l!==1||!r||r===15||s===3){i++;continue}
    const m1=v===3,sr=SR[s]/(m1?1:v===2?2:4),n=m1?1152:576;t+=n/sr;i+=Math.floor(n/8*BR[m1?1:2][r]*1000/sr)+(b[i+2]>>1&1)}return Math.round(t)}
const o={};for(const f of fs.readdirSync(D).filter(f=>f.endsWith('.mp3')).sort())o[f]=sec(path.join(D,f));
fs.writeFileSync(path.join(__dirname,'../audio-len.js'),'// 由 scripts/audio-len.js 產生：每段音檔的秒數\nconst ALEN='+JSON.stringify(o)+';\n');console.log(Object.entries(o).map(([k,v])=>k+' '+(v/60).toFixed(1)).join('\n'));

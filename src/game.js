(()=>{'use strict';
const c=document.getElementById('game'),x=c.getContext('2d'),$=id=>document.getElementById(id);
let W=innerWidth,H=innerHeight,keys={},state='menu',floor=1,score=0,coins=0,time=30,p=null,en=[],loot=[],walls=[],shots=[],particles=[],upgrades={},mode='normal',revived=false,last=0,tutorialReturn='menu',shake=0,combo=0,comboTime=0,audio=null,faceX=1,faceY=0,attackFx=0,best=+(localStorage.getItem('lf_best_floor')||0),soundOn=localStorage.getItem('lf_sound')!=='0',rngState=1,guidedRun=false,guidedComplete=false;
const themes=[{a:'#151b25',b:'#070a0e',grid:'rgba(210,220,235,.028)',name:'RESIDENTIAL'},{a:'#17151f',b:'#08070c',grid:'rgba(220,205,235,.026)',name:'SERVICE LEVEL'},{a:'#121b1c',b:'#060b0b',grid:'rgba(195,235,225,.025)',name:'UTILITY'},{a:'#1d1714',b:'#0b0807',grid:'rgba(240,220,200,.024)',name:'MAINTENANCE'},{a:'#18131d',b:'#07060a',grid:'rgba(230,205,240,.03)',name:'EXECUTIVE'}];
function resize(){W=innerWidth;H=innerHeight;c.width=W*devicePixelRatio;c.height=H*devicePixelRatio;x.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0)}addEventListener('resize',resize);resize();
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=1;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventDefault();if(e.key==='Escape')pause()});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=0);
document.querySelectorAll('[data-key]').forEach(b=>{let map={up:'arrowup',down:'arrowdown',left:'arrowleft',right:'arrowright'},k=map[b.dataset.key]||b.dataset.key;const down=e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);keys[k]=1};const up=e=>{e.preventDefault();keys[k]=0};b.addEventListener('pointerdown',down);['pointerup','pointercancel','lostpointercapture'].forEach(q=>b.addEventListener(q,up))});document.querySelectorAll('[data-action]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);if(b.dataset.action==='attack')attack();else if(b.dataset.action==='dash')dash()},{passive:false});b.addEventListener('click',e=>{e.preventDefault();if(b.dataset.action==='attack')attack();else if(b.dataset.action==='dash')dash()})});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function seedForDaily(){let d=new Date(),k=d.getUTCFullYear()*10000+(d.getUTCMonth()+1)*100+d.getUTCDate();return (k^0x9e3779b9)>>>0||1}
function rand(){rngState=(Math.imul(1664525,rngState)+1013904223)>>>0;return rngState/4294967296}
function R(a,b){return a+rand()*(b-a)}
function show(e){e.classList.remove('hidden')}function hide(e){e.classList.add('hidden')}
function toast(t){let e=$('toast');e.textContent=t;e.classList.add('showToast');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('showToast'),1300)}
function beep(f=440,d=.05,type='sine',gain=.025){if(!soundOn)return;try{audio=audio||new AudioContext();let o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(gain,audio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+d);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+d)}catch{}}
function burst(px,py,n=8,power=100){for(let i=0;i<n;i++){let a=rand()*Math.PI*2,s=R(power*.35,power),life=R(.25,.6);particles.push({x:px,y:py,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life,max:life,r:R(1,3)})}}
function flash(){let e=$('damageFlash');e.classList.remove('damage-hit');void e.offsetWidth;e.classList.add('damage-hit');let v=$('hitVignette');v.classList.remove('hit-edge');void v.offsetWidth;v.classList.add('hit-edge')}
function showHowToPlay(){openTutorial(false)}
function start(d=false){mode=d?'daily':'normal';rngState=d?seedForDaily():((Date.now()^performance.now())>>>0)||1;floor=1;guidedRun=!d&&!localStorage.getItem('lf_seen_guided_floor');guidedComplete=false;score=coins=0;revived=false;upgrades={speed:0,damage:0,armor:0,dash:0,magnet:0,time:0,lifesteal:0,maxhp:0};combo=0;p={x:W/2,y:H/2,r:13,hp:100,maxhp:100,spd:205,dmg:22,cd:0,dash:0,inv:0,kills:0};hide($('menu'));hide($('gameOver'));show($('hud'));show($('touchControls'));state='play';build();beep(260,.12,'triangle',.035);toast(mode==='daily'?'DAILY CHALLENGE':'FLOOR 1')}
function hit(o){return walls.some(w=>{let qx=clamp(o.x,w.x,w.x+w.w),qy=clamp(o.y,w.y,w.y+w.h);return Math.hypot(o.x-qx,o.y-qy)<o.r})}
function mv(o,dx,dy){o.x+=dx;if(hit(o))o.x-=dx;o.y+=dy;if(hit(o))o.y-=dy;o.x=clamp(o.x,o.r,W-o.r);o.y=clamp(o.y,82+o.r,H-o.r)}
function free(r=12){for(let i=0;i<100;i++){let q={x:R(40,W-40),y:R(110,H-35),r};if(!hit(q)&&(!p||D(q,p)>130))return q}return{x:W-70,y:H-80,r}}
function build(){en=[];loot=[];walls=[];shots=[];particles=[];let guided=floor===1&&guidedRun&&!guidedComplete;let count=guided?0:Math.min(24,7+Math.floor(floor*.75));for(let i=0;i<count;i++){let w=R(45,145),h=R(28,92),q={x:R(30,W-w-30),y:R(105,H-h-35),w,h};if(Math.abs(q.x-W/2)>135||Math.abs(q.y-H/2)>105)walls.push(q)}p.x=guided?W*.28:clamp(W/2+R(-70,70),40,W-40);p.y=guided?H*.58:clamp(H/2+R(-50,50),100,H-45);
let n=guided?1:Math.min(22,2+Math.floor(floor*.8));for(let i=0;i<n;i++){let q=guided?{x:W*.52,y:H*.58,r:14}:free(14),r=rand(),t=guided?'chaser':r<.42?'chaser':r<.67?'brute':r<.88?'ranged':'splitter',hp=(35+floor*7)*(t==='brute'?2:1);en.push({x:q.x,y:q.y,r:t==='brute'?18:12,hp,maxhp:hp,spd:t==='brute'?35:55+floor,type:t,cd:0,phase:Math.random()*6})}
for(let i=0;i<(guided?3:6+Math.floor(floor/2));i++){let q=guided?{x:W*(.34+i*.08),y:H*.28,r:8}:free(8);loot.push({x:q.x,y:q.y,r:8,t:'coin',v:20+floor*4,phase:rand()*6})}let q=guided?{x:W*.82,y:H*.28,r:24}:{...free(20),r:20};loot.push({x:q.x,y:q.y,r:20,t:'exit',phase:0});time=Math.max(20,34-floor*.28+upgrades.time*5);showFloorTheme()}
function showFloorTheme(){let e=$('transitionFloor');if(e){$('transitionFloor').textContent='FLOOR '+floor;let sub=document.querySelector('.transition-sub');if(sub)sub.textContent=themes[(floor-1)%themes.length].name+' · THE BUILDING REMEMBERS';show($('floorTransition'));setTimeout(()=>hide($('floorTransition')),900)}}
function attack(){if(p.cd>0)return;p.cd=.25;attackFx=.18;let hitAny=false;en.forEach(e=>{let dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy)||1,cone=(dx/d)*faceX+(dy/d)*faceY;if(D(p,e)<72&&cone>.12){e.hp-=p.dmg;hitAny=true;burst(e.x,e.y,6,90);shake=Math.min(10,shake+2);beep(180,.035,'square',.02)}});if(hitAny){combo++;comboTime=2.2;updateCombo()}}
function updateCombo(){let e=$('combo');if(combo<2){hide(e);return}show(e);$('comboCount').textContent='x'+combo;clearTimeout(updateCombo.t);updateCombo.t=setTimeout(()=>{if(comboTime<=0)hide(e)},400)}
function dash(){if(p.dash>0)return;let ax=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),ay=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0),l=Math.hypot(ax,ay);if(!l)return;p.dash=Math.max(.5,1.25*(1-upgrades.dash*.15));p.inv=.38;mv(p,ax/l*145,ay/l*145);burst(p.x,p.y,14,90);shake=7;beep(110,.09,'sawtooth',.025)}
function damage(n){if(p.inv>0)return;p.hp-=n*(1-upgrades.armor*.12);p.inv=.55;combo=0;hide($('combo'));flash();shake=9;beep(75,.08,'sawtooth',.035);if(p.hp<=0)over('death')}
function kill(e,i){score+=100+floor*15;coins+=15+floor;p.kills++;burst(e.x,e.y,e.type==='boss'?32:12,e.type==='boss'?180:110);shake=Math.min(14,shake+(e.type==='boss'?8:2));beep(e.type==='boss'?65:220,.08,e.type==='boss'?'sawtooth':'triangle',.03);if(upgrades.lifesteal)p.hp=Math.min(p.maxhp,p.hp+p.maxhp*.02);if(e.type==='boss'){score+=5000;coins+=1000;floor++;upgrade();toast('WARDEN DEFEATED')}en.splice(i,1)}
function complete(){score+=500*floor;coins+=100+floor*10;if(floor===1&&guidedRun&&!guidedComplete){guidedComplete=true;localStorage.setItem('lf_seen_guided_floor','1');toast('FLOOR CLEAR');}if(floor%5===0){boss();return}floor++;upgrade()}
function upgrade(){state='upgrade';hide($('hud'));hide($('touchControls'));show($('upgradePanel'));let box=$('upgradeChoices');box.innerHTML='';let pool=[['speed','⚡','QUICK FEET','Move faster and reposition safely.'],['damage','⚔','SHARP EDGE','Deal 20% more damage per attack.'],['maxhp','♥','IRON HEART','Increase maximum health and recover 20 HP.'],['dash','◆','PHASE DASH','Reduce dash cooldown by 15%.'],['magnet','◈','COIN MAGNET','Pull nearby coins from farther away.'],['armor','⬟','LIGHT ARMOR','Reduce incoming damage by 12%.'],['lifesteal','✚','BLOOD EDGE','Recover a little health when enemies fall.'],['time','◷','EXTRA TIME','Gain 5 seconds on every new floor.']].sort(()=>rand()-.5).slice(0,3);pool.forEach(u=>{let b=document.createElement('button');b.className='choice';b.innerHTML='<div class="icon">'+u[1]+'</div><div><strong>'+u[2]+'</strong><small>'+u[3]+'</small></div>';b.onclick=()=>{upgrades[u[0]]++;if(u[0]==='speed')p.spd*=1.12;if(u[0]==='damage')p.dmg*=1.2;if(u[0]==='maxhp'){p.maxhp+=20;p.hp=Math.min(p.maxhp,p.hp+20)}hide($('upgradePanel'));show($('hud'));show($('touchControls'));state='play';build();beep(520,.12,'triangle',.03);toast(u[2]+' ACQUIRED')};box.appendChild(b)})}
function boss(){en=[];loot=[];shots=[];particles=[];let q={x:W/2,y:H/2,r:38,hp:650+floor*55,maxhp:650+floor*55,spd:42,type:'boss',cd:0,phase:0};en.push(q);for(let i=0;i<4+Math.floor(floor/5);i++){let a=free(12);en.push({x:a.x,y:a.y,r:12,hp:45+floor*6,maxhp:45+floor*6,spd:55,type:'chaser',cd:0,phase:0})}loot.push({x:W/2,y:105,r:20,t:'exit',phase:0});time=55+upgrades.time*5;state='play';show($('hud'));show($('touchControls'));showFloorTheme();toast('THE WARDEN IS HERE');beep(55,.35,'sawtooth',.04)}
function update(dt){if(state!=='play')return;time-=dt;if(time<=0)return over('timeout');p.inv=Math.max(0,p.inv-dt);attackFx=Math.max(0,attackFx-dt);p.cd=Math.max(0,p.cd-dt);p.dash=Math.max(0,p.dash-dt);comboTime=Math.max(0,comboTime-dt);if(comboTime<=0&&combo){combo=0;hide($('combo'))}let ax=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),ay=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0),l=Math.hypot(ax,ay)||1;if(ax||ay){faceX=ax/l;faceY=ay/l}mv(p,ax/l*p.spd*(keys.shift?1.35:1)*dt,ay/l*p.spd*(keys.shift?1.35:1)*dt);if(keys[' ']||keys.shiftdash){dash();keys[' ']=keys.shiftdash=0}if(keys.e||keys.enter){attack();keys.e=keys.enter=0}
for(let i=en.length-1;i>=0;i--){let e=en[i],dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;e.cd=Math.max(0,e.cd-dt);e.phase+=dt;
if(e.type==='boss'){if(d>120)mv(e,dx/d*e.spd*dt,dy/d*e.spd*dt);if(e.cd<=0){e.cd=e.hp<e.maxhp/2?.7:1.15;let count=e.hp<e.maxhp/2?7:5;for(let k=0;k<count;k++){let a=Math.atan2(dy,dx)+(k-(count-1)/2)*.2;shots.push({x:e.x,y:e.y,vx:Math.cos(a)*165,vy:Math.sin(a)*165,life:2,r:5})}burst(e.x,e.y,10,60)}}
else if(e.type==='ranged'){if(d>220)mv(e,dx/d*e.spd*dt,dy/d*e.spd*dt);else if(d<155)mv(e,-dx/d*e.spd*dt,-dy/d*e.spd*dt);if(e.cd<=0){e.cd=1.4;let a=Math.atan2(dy,dx);shots.push({x:e.x,y:e.y,vx:Math.cos(a)*150,vy:Math.sin(a)*150,life:2.4,r:5})}}
else {let sway=e.type==='splitter'?Math.sin(e.phase*4)*.35:0;let ca=Math.cos(sway),sa=Math.sin(sway),vx=dx/d*ca-dy/d*sa,vy=dx/d*sa+dy/d*ca;if(d<280)mv(e,vx*e.spd*dt,vy*e.spd*dt);if(d<e.r+p.r+6&&e.cd<=0){damage(e.type==='brute'?13:7);e.cd=e.type==='brute'?1.1:.8}}
if(e.hp<=0){kill(e,i);continue}}
for(let i=shots.length-1;i>=0;i--){let s=shots[i];s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;if(s.life<=0||s.x<0||s.x>W||s.y<80||s.y>H){shots.splice(i,1);continue}if(D(s,p)<s.r+p.r){damage(9);shots.splice(i,1)}}
for(let i=loot.length-1;i>=0;i--){let l=loot[i];l.phase+=dt;if(l.t==='coin'&&D(p,l)<(upgrades.magnet?95:30)){let d=D(p,l)||1;l.x+=(p.x-l.x)/d*190*dt;l.y+=(p.y-l.y)/d*190*dt}if(D(p,l)<p.r+l.r){if(l.t==='coin'){coins+=l.v;score+=l.v;burst(l.x,l.y,8,70);beep(650,.045,'sine',.018);loot.splice(i,1)}else if(!en.some(e=>e.type==='boss')){complete();return}}}
for(let i=particles.length-1;i>=0;i--){let q=particles[i];q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=.94;q.vy*=.94;q.life-=dt;if(q.life<=0)particles.splice(i,1)}}
function over(reason){if(state==='over')return;state='over';best=Math.max(best,floor);localStorage.setItem('lf_best_floor',best);hide($('hud'));hide($('touchControls'));$('stats').innerHTML='<div class="statline"><span>Floor reached</span><b>'+floor+'</b></div><div class="statline"><span>Best floor</span><b>'+best+'</b></div><div class="statline"><span>Score</span><b>'+score.toLocaleString()+'</b></div><div class="statline"><span>Coins</span><b>'+coins.toLocaleString()+'</b></div><div class="statline"><span>Kills</span><b>'+p.kills+'</b></div>';$('overTitle').textContent=reason==='timeout'?'TIME UP':'RUN OVER';show($('gameOver'));beep(90,.25,'sawtooth',.04)}
function pause(){if(state==='play'){state='pause';hide($('hud'));show($('pausePanel'))}else if(state==='pause'){state='play';hide($('pausePanel'));show($('hud'))}}
function draw(){let th=themes[(floor-1)%themes.length],g=x.createLinearGradient(0,70,0,H);g.addColorStop(0,th.a);g.addColorStop(1,th.b);x.fillStyle='#030508';x.fillRect(0,0,W,H);x.fillStyle=g;x.fillRect(0,70,W,H-70);x.strokeStyle=th.grid;x.lineWidth=1;for(let i=0;i<W;i+=48){x.beginPath();x.moveTo(i,70);x.lineTo(i,H);x.stroke()}for(let y=70;y<H;y+=48){x.beginPath();x.moveTo(0,y);x.lineTo(W,y);x.stroke()}
walls.forEach(w=>{let rg=x.createLinearGradient(w.x,w.y,w.x+w.w,w.y+w.h);rg.addColorStop(0,'rgba(30,38,50,.82)');rg.addColorStop(1,'rgba(7,10,15,.92)');x.fillStyle=rg;x.fillRect(w.x,w.y,w.w,w.h);x.strokeStyle='rgba(225,232,240,.07)';x.strokeRect(w.x+.5,w.y+.5,w.w-1,w.h-1);x.fillStyle='rgba(255,255,255,.025)';x.fillRect(w.x+5,w.y+5,w.w-10,2)});
function drawGuidance(){if(state!=='play'||floor!==1||!guidedRun||guidedComplete||!p)return;let exit=loot.find(l=>l.t==='exit');if(!exit)return;let boss=en.some(e=>e.type==='boss'),nearEnemy=en.some(e=>e.type!=='boss'&&D(p,e)<190),closeEnemy=en.some(e=>e.type!=='boss'&&D(p,e)<105),nearExit=D(p,exit)<120;let title='MOVE TO THE GLOWING ELEVATOR',sub='Use WASD / ARROWS or the on-screen controls';if(nearEnemy&&en.length){title=closeEnemy&&p.dash<=0?'ATTACK THE ENEMY':'ENEMY AHEAD — PRESS E / ATTACK';sub=closeEnemy&&p.dash>0?'DASH WITH SPACE IF YOU NEED TO ESCAPE':'Stay close enough to hit, then keep moving';}if(!en.length){title=nearExit?'ENTER THE ELEVATOR':'FLOOR CLEAR — GO TO THE ELEVATOR';sub=nearExit?'Walk into the glowing ring':'Follow the bright elevator marker';}x.save();x.textAlign='center';x.font='900 12px Inter,system-ui,sans-serif';x.fillStyle='rgba(245,247,250,.96)';x.shadowBlur=20;x.shadowColor='rgba(0,0,0,.9)';x.fillText(title,W/2,116);x.font='600 10px Inter,system-ui,sans-serif';x.fillStyle='rgba(185,194,205,.82)';x.fillText(sub,W/2,134);x.restore();if(!nearExit){let a=Math.atan2(exit.y-p.y,exit.x-p.x),dist=Math.min(52,Math.max(28,D(p,exit)*.18)),ax=p.x+Math.cos(a)*dist,ay=p.y+Math.sin(a)*dist;x.save();x.translate(ax,ay);x.rotate(a);x.fillStyle='rgba(245,247,250,.92)';x.shadowBlur=18;x.shadowColor='rgba(255,255,255,.55)';x.beginPath();x.moveTo(12,0);x.lineTo(-7,-8);x.lineTo(-3,0);x.lineTo(-7,8);x.closePath();x.fill();x.restore();}}loot.forEach(l=>{if(l.t==='coin'){let pulse=1+Math.sin(l.phase*4)*.08;x.save();x.shadowBlur=20;x.shadowColor='rgba(240,244,248,.45)';x.beginPath();x.arc(l.x,l.y,l.r*pulse,0,7);x.fillStyle='#e2e7ed';x.fill();x.restore();x.beginPath();x.arc(l.x,l.y,l.r*.4,0,7);x.strokeStyle='rgba(8,11,16,.6)';x.lineWidth=2;x.stroke()}else{x.save();x.shadowBlur=30;x.shadowColor='rgba(220,227,235,.4)';x.strokeStyle='#e9eef3';x.lineWidth=2;x.beginPath();x.arc(l.x,l.y,l.r+Math.sin(l.phase*2)*2,0,7);x.stroke();x.strokeStyle='rgba(255,255,255,.2)';x.beginPath();x.arc(l.x,l.y,l.r*.52,0,7);x.stroke();x.restore()}});
shots.forEach(s=>{x.save();x.shadowBlur=16;x.shadowColor='rgba(245,248,250,.7)';x.strokeStyle='rgba(245,248,250,.35)';x.lineWidth=3;x.beginPath();x.moveTo(s.x-s.vx*.04,s.y-s.vy*.04);x.lineTo(s.x,s.y);x.stroke();x.beginPath();x.arc(s.x,s.y,s.r,0,7);x.fillStyle='#f2f5f8';x.fill();x.restore()});
en.forEach(e=>{let boss=e.type==='boss',pulse=1+Math.sin(e.phase*3)*.025;x.save();x.shadowBlur=boss?34:14;x.shadowColor=boss?'rgba(235,240,246,.3)':'rgba(220,227,235,.13)';x.beginPath();x.arc(e.x,e.y,e.r*pulse,0,7);x.fillStyle=boss?'#eef2f6':e.type==='brute'?'#8793a3':e.type==='ranged'?'#aeb8c5':'#c5ced8';x.fill();if(boss){x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=2;x.beginPath();x.arc(e.x,e.y,e.r+7+Math.sin(e.phase*2)*2,0,7);x.stroke()}x.restore();x.fillStyle='rgba(255,255,255,.1)';x.fillRect(e.x-e.r,e.y-e.r-8,e.r*2,3);x.fillStyle='#e1e6ec';x.fillRect(e.x-e.r,e.y-e.r-8,e.r*2*Math.max(0,e.hp/e.maxhp),3)});
if(p){x.save();x.globalAlpha=p.inv>0?.55:1;x.shadowBlur=28;x.shadowColor='rgba(245,247,250,.35)';x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fillStyle='#f7f9fb';x.fill();x.restore();x.strokeStyle='rgba(255,255,255,.25)';x.lineWidth=2;x.beginPath();x.arc(p.x,p.y,p.r+5+Math.sin(performance.now()/180)*.7,0,7);x.stroke();if(attackFx>0){x.save();x.translate(p.x,p.y);x.rotate(Math.atan2(faceY,faceX));x.globalAlpha=attackFx/.18;x.strokeStyle='#f5f7fa';x.lineWidth=4;x.shadowBlur=20;x.shadowColor='rgba(255,255,255,.45)';x.beginPath();x.arc(0,0,47,-.78,.78);x.stroke();x.restore()}}
particles.forEach(q=>{x.globalAlpha=Math.max(0,q.life/q.max);x.fillStyle='#e7edf3';x.beginPath();x.arc(q.x,q.y,q.r,0,7);x.fill()});x.globalAlpha=1;drawGuidance();
let vg=x.createRadialGradient(W/2,H*.48,Math.min(W,H)*.1,W/2,H*.48,Math.max(W,H)*.72);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.58)');x.fillStyle=vg;x.fillRect(0,0,W,H);
if(state==='play'){ $('floorLabel').textContent=(mode==='daily'?'DAILY · ':'')+'FLOOR '+floor;$('scoreLabel').textContent=score.toLocaleString();$('coinLabel').textContent=coins.toLocaleString();$('timerLabel').textContent=String(Math.max(0,Math.ceil(time))).padStart(2,'0');$('hpFill').style.width=Math.max(0,p.hp/p.maxhp*100)+'%';$('hpText').textContent=Math.max(0,Math.ceil(p.hp))+' / '+p.maxhp;$('dashLabel').textContent=p.dash>0?'DASH '+p.dash.toFixed(1):'DASH READY';$('objectiveLabel').textContent=en.some(e=>e.type==='boss')?'DEFEAT THE WARDEN':(guidedRun&&floor===1&&!guidedComplete?(en.length?'REACH THE ELEVATOR':'ENTER THE ELEVATOR'):'FIND THE ELEVATOR');let boss=en.find(e=>e.type==='boss');$('bossBar').classList.toggle('hidden',!boss);if(boss){$('bossName').textContent=boss.hp<boss.maxhp/2?'THE WARDEN · ENRAGED':'THE WARDEN';$('bossHpText').textContent=Math.ceil(boss.hp)+' HP';$('bossFill').style.width=Math.max(0,boss.hp/boss.maxhp*100)+'%'}}
if(shake>0){shake=Math.max(0,shake-.7);}}
function loop(t){let dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);if(shake>0){x.save();x.translate(R(-shake,shake),R(-shake,shake));draw();x.restore()}else draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
function openTutorial(daily=false){mode=daily?'daily':'normal';tutorialReturn='menu';hide($('menu'));show($('tutorialPanel'));let lead=document.querySelector('.tutorial-lead');if(lead)lead.innerHTML=daily?'Daily Challenge uses the same controls. Reach the elevator, survive each floor, and climb as far as you can.':'Your first floor is guided step-by-step. <b>Follow the glowing elevator, learn attack and dash, then clear the floor.</b>'}
function beginTutorialRun(){hide($('tutorialPanel'));if(tutorialReturn==='play'){state='play';show($('hud'));show($('touchControls'))}else start(mode==='daily')}
$('startBtn').addEventListener('click',()=>openTutorial(false));
$('dailyBtn').addEventListener('click',()=>openTutorial(true));
$('tutorialStartBtn').addEventListener('click',beginTutorialRun);
$('tutorialBackBtn').addEventListener('click',()=>{
  hide($('tutorialPanel'));
  if(tutorialReturn==='play'){
    state='play';show($('hud'));show($('touchControls'));
  }else{
    state='menu';show($('menu'));
  }
});
$('helpBtn').addEventListener('click',()=>{
  if(state==='play'){
    tutorialReturn='play';state='tutorial';hide($('hud'));show($('tutorialPanel'));
  }
});
$('restartBtn').addEventListener('click',()=>start(mode==='daily'));
$('pauseBtn').addEventListener('click',pause);
$('resumeBtn').addEventListener('click',pause);
$('settingsBtn').addEventListener('click',()=>{
  hide($('pausePanel'));show($('settingsPanel'));
});
$('closeSettings').addEventListener('click',()=>{
  hide($('settingsPanel'));show($('pausePanel'));
});
function syncSound(){
  let b=$('soundToggle');
  if(b)b.textContent=soundOn?'ON':'OFF';
}
syncSound();
$('soundToggle').addEventListener('click',()=>{
  soundOn=!soundOn;
  localStorage.setItem('lf_sound',soundOn?'1':'0');
  syncSound();
  if(soundOn)beep(520,.08);
  toast(soundOn?'SOUND ON':'SOUND OFF');
});
$('resetData').addEventListener('click',()=>{
  if(confirm('Reset local progress?')){
    localStorage.removeItem('lf_best_floor');
    location.reload();
  }
});
$('reviveBtn').addEventListener('click',()=>toast('REVIVE AVAILABLE WHEN A REWARDED AD PROVIDER IS CONNECTED'));
addEventListener('visibilitychange',()=>{
  if(document.hidden&&state==='play')pause();
});
setTimeout(()=>{$('bootScreen')?.classList.add('ready')},1250);
})();
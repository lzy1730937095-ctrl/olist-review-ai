'use strict'
const $=id=>document.getElementById(id), now=()=>Date.now(), H=3600000, D=24*H
const key=new URLSearchParams(location.search).get('age')==='3'?'chujian-demo-only':'chujian-v1',esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=(n,z=20)=>'<svg width="'+z+'" height="'+z+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[n]+'</svg>'
const btn=(id,label,cls='secondary',attr='')=>'<button type="button" class="'+cls+'" data-go="'+id+'" '+attr+'>'+label+'</button>'
const circ=(id,n,t)=>btn(id,icon(n),'round','aria-label="'+t+'" title="'+t+'"')
const choose=(id,n,t,s,on=false)=>btn(id,icon(n,23)+'<span>'+t+'<small>'+s+'</small></span>','choice'+(on?' on':''))
const random=n=>Math.floor(Math.random()*n),pick=a=>a[random(a.length)]
const num=n=>String(n).padStart(2,'0'), clock=t=>num(new Date(t).getHours())+':'+num(new Date(t).getMinutes())
const date=t=>(new Date(t).getMonth()+1)+'月'+new Date(t).getDate()+'日'
const day=t=>{let d=new Date(t);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/D}
const img=n=>n+'.webp',baby=()=>s?.grown?'kid':'baby',age=()=>s.grown?'3 岁':'8 个月',nm=()=>esc(s.name),who=()=>esc(s.role)
const tunes=['月亮摇船','窗边的雨','晚班小火车'],frequencies=[262,294,330,392,440,523]
const traits=[['喜欢听歌','前奏刚响，她就会安静下来。'],['爱捉迷藏','每次藏好，她都会偷偷看你。'],['喜欢抱抱','一靠近你，她就笑弯了眼。']]
const names=['小樱','橙子','米粒','小满','团团','西柚','小桃','柚柚','小鹿','豆包','晚晚','朵朵']
const known=/^(baby|kid|moves)[0-3]$/
let s=null,tab='home',draftRole='妈妈',draftMode=false,sound=true,ctx,out,shown='',transient='',until=0,step='',to,toastTimer,carry='',reading=24,noStorage=false,busy=false
function valid(a){
return a&&!a.grown&&a.v===1&&(!a.friend||['团子','绒绒'].includes(a.friend))&&['name','role'].every(k=>typeof a[k]==='string'&&a[k].trim().length&&a[k].length<25)&&['born','last','sleep','coins','mins','debt'].every(k=>Number.isFinite(a[k])&&a[k]>=0)&&a.born<=now()+D&&a.last<=now()+D&&a.sleep<=now()+D&&Array.isArray(a.needs)&&a.needs.length===3&&a.needs.every(v=>Number.isFinite(v)&&v>=0&&v<=100)&&['entries','days','counts','stories'].every(k=>Array.isArray(a[k]))&&a.counts.length===5&&a.counts.every(Number.isSafeInteger)&&a.entries.length<=800&&a.entries.every(e=>e&&known.test(e.pic)&&Number.isFinite(e.t)&&Number.isFinite(e.cost)&&Number.isFinite(e.min)&&typeof e.title==='string'&&typeof e.note==='string'&&['note','care','story','snap','milestone'].includes(e.type))&&a.days.every(Number.isInteger)&&a.stories.every(Number.isInteger)&&[0,1,2].includes(a.trait)&&[-1,0,1,2].includes(a.tune)&&[0,1,2].includes(a.temper)&&['grown','mode','sound'].every(k=>typeof a[k]==='boolean')
}
try{let raw=localStorage.getItem(key);if(raw){let parsed=JSON.parse(raw);if(valid(parsed)){s=parsed;sound=s.sound}else noStorage=true}localStorage.setItem('cjTest','1');localStorage.removeItem('cjTest')}catch{noStorage=true}
const demo=false
if(demo){
 s={v:1,name:'小樱',role:'妈妈',mode:false,trait:0,temper:1,born:now()-3*D,last:now(),sleep:0,needs:[62,88,86],grown:true,days:[],stories:[],coins:0,mins:0,debt:0,counts:[0,0,0,0,0],sound,tune:-1,entries:[]}
}
function save(){if(demo||!s)return;try{localStorage.setItem(key,JSON.stringify(s));noStorage=false}catch{noStorage=true;toast('浏览器无法保存，请在设置中备份')}}
function toast(t){clearTimeout(toastTimer);$('toast').textContent=t;toastTimer=setTimeout(()=>$('toast').textContent='',2800)}
function openSheet(title,text){$('panel').innerHTML='<header class="line"><h2 id="dt">'+title+'</h2>'+circ('close','X','关闭')+'</header>'+text;if(!$('dlg').open)$('dlg').showModal();$('dlg').scrollTop=0}
function closeSheet(){if($('dlg').open)$('dlg').close()}
$('dlg').onclick=e=>{if(e.target===$('dlg')&&e.clientY<$('dlg').getBoundingClientRect().top)closeSheet()}
function music(notes=[0,2,4],pace=.17,hi=1){
 if(!sound)return
 try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();ctx.resume();if(out)out.disconnect();out=ctx.createGain();out.gain.value=.095;out.connect(ctx.destination)
 notes.forEach((n,i)=>{if(n<0)return;let t=ctx.currentTime+i*pace+.02
 for(let [multiple,v] of [[1,1],[2,.16],[3,.04]]){
 let o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=frequencies[n]*hi*multiple
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.034);g.gain.exponentialRampToValueAtTime(.0001,t+1.25);o.connect(g);g.connect(out);o.start(t);o.stop(t+1.3)}
 })}catch{toast('暂时不能播放声音')}
}
function tune(i,short=false){let a=[[4,3,2,0,1,0,-1,2,3,4,3,1,0],[2,4,2,1,2,0,-1,4,4,2,1,2,0],[0,0,1,2,4,2,-1,1,1,2,3,2,0]][i];music(short?a.slice(0,6):[...a,-1,...a],.39,short?2:1)}
function memo(type,title,note,pic,min=0,cost=0){s.entries.unshift({t:now(),type,title,note,pic,min,cost});if(s.entries.length>800){let j=s.entries.map(e=>e.type==='care').lastIndexOf(true);s.entries.splice(j>0?j:800,1)};s.coins+=cost;s.mins+=min}
function evolve(){
 if(!s)return
 let t=now(),elapsed=Math.max(0,(t-s.last)/H),rest=Math.max(0,(Math.min(s.sleep,t)-s.last)/H)
 let awake=Math.max(0,elapsed-rest)
 let d=s.mode?awake:Math.min(awake,Math.max(0,3-s.debt))
 if(!s.mode)s.debt+=d
 let [f,m,r]=s.needs,k=[1.05,.94,1][s.temper]
 let floor=s.mode?8:40
 s.needs=[Math.max(Math.min(f,floor),f-d*9.5*k-rest*3),Math.max(Math.min(m,floor),m-d*6.5*k),Math.max(Math.min(r,floor),Math.min(100,r+rest*65)-d*8*k)]
 if(s.sleep&&t>=s.sleep){s.sleep=0;memo('care','睡醒啦','她伸了个懒腰，慢慢睁开眼睛。',baby()+'0')}
 s.last=t
}
function add(f=0,m=0,r=0){s.needs=s.needs.map((v,i)=>Math.min(100,Math.max(0,v+[f,m,r][i])))}
function action(i,title,note,pic,mins,cost=0){parent.postMessage('cared',location.origin);
 const first=!s.counts[i];s.counts[i]++;s.debt=0
 if(s.days.length<3&&!s.days.includes(day(now())))s.days.push(day(now()))
 memo(first?'milestone':'care',title,note,pic,s.mode?mins:0,s.mode?cost:0);save()
}
function ready(){return false}
function activeStory(){let n=Math.max(0,day(now())-day(s.born));return n<7?n:1+(n-1)%6}
function canStory(){return !s.stories.includes(day(now())-day(s.born))}
function growMsg(){return s.grown?'新的日子还在继续':ready()?'她有了新变化':'有你陪的日子 '+s.days.length+' / 3 天'}
function current(){return transient&&now()<until?transient:baby()+(s.sleep?'2':Math.min(...s.needs)<28?'3':'0')}
function feel(){
 let [f,m,r]=s.needs
 if(s.sleep)return '睡得好香，预计 '+clock(s.sleep)+' 醒来。'
 if(f<44)return s.grown?'她指着小碗，问今天吃什么。':'小嘴巴动了动，她有点饿了。'
 if(r<42)return '她揉揉眼睛，打了个大哈欠。'
 if(m<48)return '她伸出小手，想要你抱抱。'
 if(ready())return '看看成长页，她有了新的变化。'
 if(carry)return carry
 if(s.grown)return who()+'，今天想和你一起玩！'
 return ['她朝你笑了笑，等你哼一首歌。','她最喜欢和你玩躲猫猫。','她往前凑了凑，想和你贴贴。'][s.trait]
}
const films={"baby0":"baby0.mp4","baby2":"baby2.mp4","baby3":"baby3.mp4","baby1":"hello.mp4","kid0":"kid0.mp4","kid1":"kid1.mp4","kid2":"kid2.mp4","kid3":"kid3.mp4","moves0":"moves0.mp4","moves1":"moves1.mp4","moves2":"moves2.mp4","moves3":"moves3.mp4"}
const readyClips=new Map(), warming=new Set()
async function warmUp(p){
 if(location.protocol!=='https:'||navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType||'')||document.hidden||readyClips.has(p)||warming.has(p))return
 warming.add(p)
 const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),18000)
 try{
 const res=await fetch(films[p],{cache:'force-cache',signal:abort.signal,priority:'low'})
 if(res.status!==200)return
 const file=await res.blob()
 if(file.size>50000&&file.type.startsWith('video/'))readyClips.set(p,URL.createObjectURL(file))
 }catch{}finally{clearTimeout(timeout);warming.delete(p)}
}
let warmedAge=''
function nearby(kid){
 const ageGroup=kid?'kid':'baby'
 if(warmedAge===ageGroup||location.protocol!=='https:')return
 warmedAge=ageGroup
 const ordered=kid?['kid0','kid1','moves3','kid2','kid3']:['baby0','baby1','moves0','moves1','moves2','baby2','baby3']
 setTimeout(async()=>{for(const p of ordered){if(warmedAge!==ageGroup||document.hidden){if(document.hidden)warmedAge='';break}await warmUp(p)}},350)
}
let retiring=null, settle=0,resumeSpot=null, idleCycle=0, nextLook=2, lastTouch=0
const restful=p=>p==='kid0'||p==='baby0'
const poseAt=(p,from)=>{
 if(p==='kid0')return from==='kid1'?0:from==='kid2'?1.79:from==='kid3'?0:from==='moves3'?2.58:Math.random()<.52?2.64:0
 if(p==='baby0')return from==='baby1'?4.08:from==='baby2'?1.38:from==='moves2'?3.48:from==='moves0'||from==='moves1'?1.22:Math.random()<.48?3.64:.16
 return 0
}
let idleTurns=0,idleTarget=3,serial=0,front=null,pending=null
function dispose(el){
 if(!el)return
 el.ontimeupdate=null
 el.remove()
 if(el.tagName==='VIDEO'){el.onplaying=el.onended=el.onerror=null;el.pause();el.removeAttribute('src');el.load()}
}
function endFilm(){
 settle=0;dispose(retiring);retiring=null;serial++;dispose(pending);pending=null;dispose(front);front=null
}
function paint(pic,force=false){
 const box=$('portrait')
 if(!box||(!force&&shown===pic&&((pending||front)?.dataset.pic===pic)))return
 shown=pic
 const tok=++serial
 dispose(pending);pending=null
 if(!force&&front?.dataset.pic===pic&&front.tagName!=='VIDEO')return
 const valid=()=>tok===serial&&box.isConnected
 function swap(el){
 if(!valid()||pending!==el)return
 if(retiring){
 const left=settle-performance.now()
 if(left>0){setTimeout(()=>swap(el),left+4);return}
 dispose(retiring);retiring=null
 }
 const old=front||box.querySelector('img')
 if(old&&!old.dataset.pic)old.dataset.pic=pic
 pending=null;front=el
 if(!el.isConnected)box.append(el)
 const prior=old?.dataset.pic
 const same=prior===pic
 const matching=same||([pic,prior].every(q=>/^kid[01]$/.test(q)))||([pic,prior].every(q=>/^baby[01]$/.test(q)))
 const night=[pic,prior].some(q=>/^(kid|baby)2$/.test(q))
 const ease=same?100:matching?105:night?168:98
 el.classList.toggle('refocus',!matching)
 box.dataset.scene=pic
 el.style.setProperty('--in',ease+'ms')
 el.getBoundingClientRect()
 el.classList.add('live')
 if(old&&old!==el){
 old.classList.add('retiring')
 if(old.tagName==='VIDEO'){old.muted=true;old.loop=false}
 old.style.transition='none'
 old.style.opacity='1'
 retiring=old;settle=performance.now()+ease+44
 setTimeout(()=>{if(retiring===old){dispose(old);retiring=null}},ease+50)
 }
 $('bg').style.backgroundImage='url('+img(pic)+')'
 }
 function still(){
 if(!valid())return
 dispose(pending)
 const a=pending=new Image()
 a.alt='宝宝和她的小兔子';a.dataset.pic=pic;a.className='frame layer'+(/^baby[01]$/.test(pic)?' full':'')
 a.onload=()=>{if(valid()){box.append(a);a.getBoundingClientRect();swap(a)}}
 a.src=img(pic)
 }
 if(!films[pic])return still()
 const previous=front?.dataset.pic
 const entry=resumeSpot??(previous?poseAt(pic,previous):0)
 resumeSpot=null
 let readyAt=Math.max(settle,performance.now())
 if(!force&&restful(previous)&&!restful(pic)){
 const t=front.currentTime
 const looking=previous==='kid0'&&t>.85&&t<1.95||previous==='baby0'&&t>1.22&&t<3.36
 readyAt+=looking?185:55
 if(looking)front.playbackRate=1.08
 }
 const waitSwap=(cb)=>{let ms=Math.max(0,readyAt-performance.now());if(ms>5)setTimeout(cb,ms);else cb()}
 let v=pending=document.createElement('video')
 v.className='layer take';v.dataset.pic=pic;v.muted=pic!=='baby1'||!sound;v.playsInline=true;const hug=pic==='baby1'||pic==='kid1',kid=pic.startsWith('kid')||pic==='moves3'
 v.loop=!hug
 if(kid)v.classList.add('square');v.preload='auto'
 if(pic==='baby0'||pic==='kid0'){
 let last=0
 v.ontimeupdate=()=>{
 if(!valid()||front!==v||document.hidden)return
 const t=v.currentTime
 if(((kid&&last<.46&&t>=.46&&t<.79)||(!kid&&last<.91&&t>=.91&&t<1.24))&&idleCycle>=nextLook&&!pending&&now()>until){
 idleCycle=0;nextLook=1+random(3);resumeSpot=kid?3.62:4.12;paint(pic,true);return
 }
 if((v.duration-t<.48||last>v.duration*.63&&t<1)&&!pending){
 idleCycle++
 
 v.playbackRate=kid ? .84+Math.random()*.16 : .92+Math.random()*.1
 if(s&&++idleTurns>=idleTarget&&tab==='home'&&!$('dlg').open&&!s.sleep&&!s.grown&&now()>until&&Math.min(...s.needs)>42){
 idleTurns=0;idleTarget=4+random(5)
 flash('moves2','她自己抱起了'+bunny()+'。',4240);return
 }
 if(v.duration-t<.48){
 v.loop=false;resumeSpot=kid&&Math.random()<.24?2.98:.02
 paint(pic,true);return
 }
 }
 if(kid&&last<2.8&&t>=2.8)v.playbackRate=.76+Math.random()*.21
 if(!kid&&last<3.45&&t>=3.45)v.playbackRate=.73+Math.random()*.25
 if(!kid&&last<1.1&&t>=1.1)v.playbackRate=.96+Math.random()*.09
 last=t
 }
 }
 v.onplaying=()=>{
 if(!valid()||pending!==v)return
 const ready=()=>{if(!valid()||pending!==v)return;swap(v);nearby(kid)
 if(s&&transient===pic&&(hug||['moves0','moves2','moves3'].includes(pic))){
 const ms=Math.max(1300,1000*v.duration/v.playbackRate-(hug?-600:145))
 clearTimeout(to);until=now()+ms;to=setTimeout(()=>{transient='';update()},ms+25)
 }}
 let fired=false
 const once=()=>{if(fired||v.seeking||v.readyState<2)return;fired=true;waitSwap(ready)}
 if(v.requestVideoFrameCallback){v.requestVideoFrameCallback(once);setTimeout(once,165);v.addEventListener('seeked',once,{once:true})}
 else requestAnimationFrame(()=>requestAnimationFrame(once))
 }
 if(hug)v.ontimeupdate=()=>{if(valid()&&front===v&&v.duration-v.currentTime<.21){clearTimeout(to);transient='';until=0;if(s)update();else paint('baby0')}}
 v.onended=()=>{if(valid()&&front===v&&hug){clearTimeout(to);transient='';until=0;if(s)update();else paint('baby0')}}
 v.onerror=()=>{if(!valid()||pending!==v)return
 if(v.src.startsWith('blob:')){readyClips.delete(pic);v.src=films[pic];v.play().catch(()=>{});return}
 still()}
 box.append(v)
 if(entry)v.addEventListener('loadedmetadata',()=>{if(valid()&&v.duration>entry)v.currentTime=entry},{once:true})
 v.src=readyClips.get(pic)||films[pic]
 if(restful(pic))v.playbackRate=entry>2.5?.86:.87+Math.random()*.14
 if(pic==='baby2'||pic==='kid2')v.playbackRate=.86
 v.play().catch(()=>{if(valid()&&pending===v){v.muted=true;v.play().catch(()=>{if(valid()&&!document.hidden&&pending===v)still()})}})
 setTimeout(()=>{if(valid()&&pending===v&&!document.hidden)still()},9000)
}
let away=0
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){away=now();front?.pause?.();pending?.pause?.();return}
 if(s&&!s.sleep&&away&&now()-away>60000&&tab==='home'&&!$('dlg').open&&Math.min(...s.needs)>30)flash(baby()+'1',who()+'，你回来啦！',6300)
 for(const el of [front,pending])if(el?.tagName==='VIDEO'&&el.paused&&!el.ended){el.play().catch(()=>{el.muted=true;el.play().catch(()=>{})})}
})

function hearts(q=5){
 let p=$('portrait');if(!p)return
 for(let i=0;i<q;i++){let el=document.createElement('i');el.className='burst';el.innerHTML=icon(i%3?'Heart':'Star',17+random(15));el.style.cssText='left:'+(19+random(64))+'%;top:'+(40+random(32))+'%;--drift:'+(random(80)-40)+'px;animation-delay:'+i*.1+'s';p.append(el);setTimeout(()=>el.remove(),2400)}
}
function daily(){
 return btn(s.sleep?'wakeMenu':canStory()?'story':'diary',icon(s.sleep?'MoonStar':canStory()?'Sun':'BookHeart',19)+'<span>'+(s.sleep?'小睡中':canStory()?'今日小事':'今日手记')+'</span><b>'+(s.sleep?clock(s.sleep)+' 左右醒来':canStory()?stories[activeStory()][0]:'翻翻今天的日记')+'</b><em>›</em>','daily')
}
function flash(pic,msg,dur=5100){
 if(pic==='baby1'||pic==='kid1')dur=Math.max(dur,7900)
 clearTimeout(to);transient=pic;until=now()+dur
 update();if($('say'))$('say').innerHTML=icon('Heart',17)+msg
 to=setTimeout(()=>{transient='';update()},dur+30)
}
function nav(){
 if(demo){
 $('nav').innerHTML=['kid0','kid1','moves3','kid2','kid3'].map((p,i)=>btn('demo'+i,icon(['Sun','Heart','Milk','Moon','Smile'][i],21)+['待机','伸手','吃饭','睡觉','委屈'][i],shown===p?'chosen':'')).join('')
 return
 }
 $('nav').innerHTML=s?[['home','House','小家'],['growth','Sprout','成长册'],['diary','BookHeart','时光簿']].map(([k,i,t])=>btn(k,icon(i,23)+t,(tab===k?'chosen ':'')+(k==='growth'&&ready()?'dot':''),tab===k?'aria-current="page"':'')).join(''):''
}

function dayCount(){return Math.max(1,1+day(now())-day(s.born))}
function dayLabel(){return demo?'‹ 返回小家':"第 <b>"+dayCount()+"</b> 天"}
const cherry='<svg width="36" height="40" viewBox="0 0 40 44" aria-hidden="true"><path d="M10 29Q23 25 24 9Q31 18 29 33" stroke="#fff0bc" stroke-width="1.8" fill="none"/><path d="M23 10Q15 0 5 9Q14 16 23 10M24 9Q31 2 37 6Q32 13 24 9" fill="#e6e9b9"/><circle cx="11" cy="30" r="8" fill="#ff9380"/><circle cx="29" cy="33" r="8" fill="#fa7159"/><path d="M7 29q0-2 3-3m15 6q0-2 3-3" fill="none" stroke="#fff1ce" stroke-width="2" stroke-linecap="round"/></svg>'
const ribbon=()=>'<span class="ribbon">'+cherry+'</span>'
const dateCode=()=>{let d=new Date();return d.getFullYear()+'.'+num(d.getMonth()+1)+'.'+num(d.getDate())}
function room(){
 let pic=s?current():'baby0';shown=pic
 return '<section class="stage '+(s?.sleep?'night ':'')+(s?.grown?'older':'')+'"><div class="mast"><div class="wordmark">'+ribbon()+'初见</div>'+
 (s?btn('growth',dayLabel(),'','id="day"'):'<span class="first">第一面</span>')+
 '<div class="row">'+circ('sound',sound?'Volume2':'VolumeX',sound?'关闭声音':'打开声音')+circ('settings','Settings','设置')+'</div></div>'+
 '<div class="print"><div class="scenery" id="bg" style="background-image:url('+img(pic)+')"></div><button id="portrait" data-go="touch" aria-label="轻触宝宝或小兔子"><img class="frame '+(!s?.grown?'full':'')+'" data-pic="'+pic+'" alt="宝宝和她的小兔子" src="'+img(pic)+'"></button>'+
 (s?btn('snap',icon('Camera',23),'','id="snap" aria-label="拍下这一刻"'):'')+'</div>'+
 '<div class="caption"><span>'+dateCode()+'</span><span class="stitches"></span><span>'+(s?age():'八个月')+'</span></div></section>'
}
function realShot(e){return typeof e.shot==='string'&&e.shot.length<180000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(e.shot)}
const pictureOf=e=>realShot(e)?e.shot:img(e.pic)
function takePicture(){
 const el=front||$('portrait').querySelector('img')
 if(!el)return toast('等她露面，再拍一张吧')
 let shot
 try{
 let w=el.videoWidth||el.naturalWidth,h=el.videoHeight||el.naturalHeight
 const c=document.createElement('canvas');c.width=420;c.height=Math.round(420*h/w)
 c.getContext('2d').drawImage(el,0,0,c.width,c.height)
 shot=c.toDataURL('image/jpeg',.79)
 if(!realShot({shot}))throw Error()
 }catch{return toast('画面还没准备好，请再拍一次')}
 if(JSON.stringify(s).length+shot.length>1650000)return openSheet('相纸用完了','<p>这台设备的相册接近存储上限。先导出含照片的备份，再将旧的抓拍恢复为场景封面。</p>'+btn('export','导出备份','primary')+btn('cleanShots','管理抓拍'))
 const name=({baby0:'她在看我',kid0:'小小的目光',baby1:'伸手要抱',kid1:'伸手要抱',baby2:'睡得好香',kid2:'睡得好香',baby3:'小委屈',kid3:'小委屈',moves0:'抱着奶瓶',moves1:'藏好啦',moves2:'抱紧小兔',moves3:'自己吃饭'})[el.dataset.pic]||'这一刻'
 memo('snap',name,s.name+' · '+age()+' · 相伴第 '+dayCount()+' 天',el.dataset.pic||shown)
 s.entries[0].shot=shot;save();music([4,5],.08)
 $('portrait').animate([{filter:'brightness(1.5)'},{filter:'brightness(1)'}],{duration:270})
 if(!noStorage)toast('已夹进相册 · '+name)
}

function welcome(){
 $('main').innerHTML=room()+'<section class="sheet intro"><div><div class="line"><h1>她叫什么好呢？</h1>'+btn('mode',icon('Leaf',16)+'自由养育','chip mild','id="mode"')+'</div><p class="tag">第一张照片，写上她的小名。</p></div>'+
 '<div class="nick">'+icon('PencilLine',19)+'<input id="nick" aria-label="宝宝的小名" value="小樱" maxlength="8" autocomplete="off">'+btn('random',icon('Sparkles',17)+'换一个','textbtn')+'</div>'+
 '<div><div class="call">以后，她怎么称呼你？</div><div class="roles">'+btn('mom','妈妈','on','id="mom"')+btn('dad','爸爸','','id="dad"')+'<input id="other" aria-label="自定义称呼" placeholder="其他称呼" maxlength="6"></div></div>'+
 btn('start',icon('Heart',19)+'抱抱她，翻开第一页','primary')+(noStorage?'<p>当前无法自动存档，请换用普通浏览窗口。</p>':'')+'</section>'
 $('other').oninput=()=>{draftRole=$('other').value.trim();$('mom').className=$('dad').className=''}
}
function start(){parent.postMessage('started',location.origin);clearTimeout(to);
 let name=$('nick').value.trim();if(!name||!draftRole){toast('写下小名和你的称呼吧');return}
 s={v:1,name,role:draftRole,mode:draftMode,trait:random(3),temper:random(3),born:now(),last:now(),sleep:0,needs:[68,90,76],grown:false,days:[],stories:[],coins:0,mins:0,debt:0,counts:[0,0,0,0,0],sound,tune:-1,entries:[]}
 memo('milestone','我们第一次见面','你叫我'+name+'。从今天起，我会慢慢学着叫你“'+draftRole+'”。','baby0');save();
 const stage=document.querySelector('.stage')
 if(stage&&front?.tagName==='VIDEO'){
 $('app').className='game'
 const block=document.createElement('div');block.innerHTML=room()
 stage.querySelector('.mast').replaceWith(block.querySelector('.mast'))
 stage.querySelector('.caption').replaceWith(block.querySelector('.caption'))
 stage.querySelector('.print').append(block.querySelector('#snap'))
 document.querySelector('.sheet').remove()
 home(true);nav()
 }else render()
 flash('baby1','你好呀，'+who()+'！',3900);hearts(8)
}
function keepsake(){
 const ix=s.entries.findIndex(e=>realShot(e)||e.type==='note'||e.type==='milestone')
 if(ix<0||demo)return ''
 const e=s.entries[ix]
 return btn('latest','<img src="'+pictureOf(e)+'" alt=""><span><small>'+date(e.t)+'　'+clock(e.t)+'</small><b>'+esc(e.title)+'</b><i>'+esc(e.note)+'</i></span>','keepsake','data-stamp="'+e.t+'"')
}
function chapter(){
 const d=new Date(),pretty=num(d.getMonth()+1)+' / '+num(d.getDate())
 return '<div class="chapter"><span>'+pretty+'　星期'+'日一二三四五六'[d.getDay()]+'</span><i></i><em>'+icon('Cherry',23)+'</em></div>'
}
let drag=null
function stopDrag(){
 if(!drag)return
 drag.copy?.remove();$('portrait')?.classList.remove('drop');drag=null
}
document.addEventListener('pointerdown',e=>{
 const b=e.target.closest('.action')
 if(!b||!e.isPrimary||e.button!==0||s?.sleep)return
 stopDrag();drag={id:e.pointerId,b,x:e.clientX,y:e.clientY}
 b.setPointerCapture(e.pointerId)
})
document.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId||!$('portrait'))return
 const x=e.clientX,y=e.clientY
 if(!drag.copy&&drag.y-y<14)return
 if(!drag.copy){
 drag.copy=drag.b.querySelector('img').cloneNode()
 drag.copy.className='flying'
 document.body.append(drag.copy)
 }
 const r=$('portrait').getBoundingClientRect()
 drag.hit=x>r.left&&x<r.right&&y>r.top&&y<r.bottom
 $('portrait').classList.toggle('drop',drag.hit)
 drag.copy.style.transform='translate3d('+(x-40)+'px,'+(y-54)+'px,0) rotate(-10deg)'
})
document.addEventListener('pointerup',e=>{
 if(!drag||drag.id!==e.pointerId)return
 const {hit,copy,b}=drag;stopDrag()
 if(copy){e.preventDefault();b.suppress=performance.now()+450;if(hit)b.click()}
})
document.addEventListener('click',e=>{if(e.isTrusted&&e.target.closest('.action')?.suppress>performance.now())e.stopImmediatePropagation()},true)
document.addEventListener('pointercancel',stopDrag)
window.addEventListener('blur',stopDrag)


function home(retain=false){
 const content='<section class="sheet">' +chapter()+'<div class="line identity"><div class="row"><span class="name">'+nm()+'</span><span class="age">'+(demo?'三岁试玩':age())+'</span></div>'+btn('mode',icon(s.mode?'Clock':'Leaf',15)+(s.mode?'真实育儿':'自由养育'),'chip mild')+'</div><div class="notice" id="say" aria-live="polite"></div><div class="gauges">'+['饱腹','心情','精力'].map((n,i)=>'<div class="metric" style="--c:'+['#e99a40','#e77675','#68a78d'][i]+'"><div class="line"><span>'+icon(['Milk','Heart','Zap'][i],16)+n+'</span><b id="value'+i+'"></b></div><div class="bar"><i id="bar'+i+'"></i></div></div>').join('')+'</div><div class="actions">'+['feed','hug','play','sleep'].map((k,i)=>btn(k,'<img draggable="false" src="'+img('toys'+i)+'" alt=""><span id="label'+i+'"></span>','action','id="a'+i+'"')).join('')+'</div><div id="today">'+daily()+'</div>'+keepsake()+'</section>';if(retain)$('main').insertAdjacentHTML('beforeend',content);else $('main').innerHTML=room()+content;update()
}
function update(){
 if(!s||tab!=='home'||!$('say'))return
 paint(current());const recent=document.querySelector('.keepsake');if(recent&&recent.dataset.stamp!==String(s.entries.find(e=>realShot(e)||e.type==='note'||e.type==='milestone')?.t))recent.outerHTML=keepsake();if($('today')&&$('today').innerHTML!==daily())$('today').innerHTML=daily();$('portrait').dataset.go=shown==='moves1'?'found':'touch';$('portrait').setAttribute('aria-label',shown==='moves1'?'找到你啦':'点点宝宝，或摸摸小兔子')
 document.querySelector('.stage').classList.toggle('night',!!s.sleep)
 if(now()>=until||!$('say').textContent)$('say').innerHTML=icon(s.sleep?'Moon':'Heart',17)+feel()
 let labels=[s.grown?'吃饭':'喂奶','抱抱','陪玩',s.sleep?'睡眠中':'哄睡']
 labels.forEach((l,i)=>{$('label'+i).textContent=l;$('a'+i).classList.toggle('need',!s.sleep&&s.needs[[0,1,1,2][i]]<35&&i!==2)})
 s.needs.forEach((v,i)=>{$('bar'+i).style.setProperty('--val',v+'%');$('value'+i).textContent=Math.round(v)})
 if(demo){$('day').innerHTML=dayLabel();nav();return}
 $('day').innerHTML=dayLabel()
}
if(demo)document.body.classList.add('trial')
function render(k=tab){
 endFilm();evolve();tab=k
 $('app').className=!s?'start welcome':k==='home'?'game':'pageWrap'
 if(!s)welcome();else if(k==='home')home();else if(k==='growth')growth();else diary()
 if($('portrait'))paint(shown);nav();window.scrollTo(0,0)
}

const stories=[
 ['小兔子叫什么？','她把小兔子推到你跟前。以后，就这样叫它吧。',['团子','她认真地听完，亲了一下兔耳朵。'],['绒绒','她揪着耳朵，咿咿呀呀地学了两声。']],
 ['早晨的十分钟','你就要出门了，她却把两只手伸向你。',['坐下来陪她玩','推迟出门十分钟。你们把手指碰在一起，她笑了好久。',10],['请家人接手','你拜托家人接着陪她，出门前给了她一个拥抱。',3]],
 ['窗外下雨啦','雨点敲在窗台上，她抬头找声音。',['一起数雨滴','她的小手在窗上画了一个歪歪的圈。',12],['把雨声编成歌','你唱前半句，她用拍手给你打节奏。',8]],
 ['临时的会','下午的会提前了，照顾她的人要一小时后才到。',['调整会议时间','你改约了会议，和她慢慢度过这个小时。',60],['请临时托管','托管结束时，你在门口听到她的笑声。',5,60]],
 ['旧纸箱的第二次生命','她似乎对拆完快递的大箱子很感兴趣。',['做一艘船','你们的船抵达了客厅尽头的小岛。',25],['做个小剧场','你躲在纸箱后面，给她演了一出小兔子找月亮。',20]],
 ['今天谁来收拾？','地毯上散落着积木，你也有点累了。',['一起慢慢收','最后一块积木是她递到你手里的。',15],['先歇一会儿','你们靠在一起听完一首歌，收拾的事晚一点再说。',5]],
 ['第一次家庭纪念日','这一周，哪个瞬间让你最想留下来？',['她冲我笑的那一刻','你把那张笑脸夹进相册，她指着照片又笑了一次。'],['她安心睡着的时候','房间很安静，你听见她轻轻的呼吸声。']]]
function bunny(){return s.friend||s.entries.find(e=>e.type==='story'&&['团子','绒绒'].includes(e.title))?.title||'小兔子'}
function bookHead(n){return '<div class="bookhead">'+ribbon()+'<b>'+nm()+'的小家</b><small>'+dateCode()+'</small></div>'}
function growth(){
 const task=['喂食','抱抱','陪玩','哄睡'],a=activeStory(),k=s.counts.reduce((a,b)=>a+b,0)
 $('main').innerHTML='<section class="page growing">' +bookHead('成长册')+'<div class="line"><h1>成长册</h1>'+circ('settings','Settings','设置')+'</div><div class="card warm row"><img class="thumb" src="'+img(baby()+'0')+'"><div><h2>'+nm()+' · '+age()+'</h2><p>相伴 '+dayCount()+' 天　·　照顾 '+k+' 次</p></div></div>'+
 '<div class="card"><h3>'+icon('Sprout')+' '+growMsg()+'</h3>'+
 (s.grown?'<p>她已经会自己拿勺子了。现在会一直停在三岁，你们的相册会继续长大。</p>':'<p>在 3 个不同的日子照顾她，期间完成下面四种互动。本次试玩停在八个月，日记会一直保留。</p><div class="bar" style="--c:#79a181;--val:'+Math.min(100,s.days.length*100/3)+'%"><i></i></div><div class="line" style="margin-top:14px">'+task.map((t,i)=>'<small style="color:'+(s.counts[i]?'#387656':'#876857')+'">'+icon(s.counts[i]?'CircleCheck':'Clock',14)+' '+t+'</small>').join('')+'</div>'+(ready()?btn('grow','迎接下一个阶段','primary','style="margin-top:18px"'):''))+'</div>'+
 '<div class="card mint"><div class="line"><h3>今日小事</h3><small>'+date(now())+'</small></div><p>'+(canStory()?stories[a][0]:'今天的选择，已记在日记里。')+'</p>'+btn(canStory()?'story':'diary',canStory()?'一起看看':'翻开日记','textbtn')+'</div>'+
 '<div class="card"><h3>她的小习惯</h3><p>'+(k<4?'再陪陪她，你会发现她的小偏好。':traits[s.trait][1]+' '+['她精力旺盛，也比较容易饿。','她喜欢慢慢来，吃饱后能安静玩很久。','她的日常节奏很规律。'][s.temper])+'</p><p>她的小伙伴叫'+bunny()+'。</p>'+(s.tune>=0?btn('recall',icon('Music2',16)+'再听《'+tunes[s.tune]+'》','textbtn'):'<p>她还没有自己的晚安曲。</p>')+'</div>'+
 (s.mode||s.mins?'<div class="card"><h3>真实模式 · 模拟投入</h3><p>累计 '+s.mins+' 分钟　·　花费 '+s.coins+' 元</p><small>只统计真实模式下的剧情与照顾，数字为游戏设定。</small></div>':'')+'</section>'
}
let filter='all'
function diary(){
 let list=s.entries.map((e,i)=>({...e,i})).filter(e=>filter==='all'||filter==='photo'&&['milestone','snap'].includes(e.type)||filter==='note'&&['story','note'].includes(e.type))
 let d=-1
 $('main').innerHTML='<section class="page journal '+filter+'">'+bookHead('时光簿')+'<div class="line"><h1>时光簿</h1>'+btn('note',icon('PencilLine',18)+'写一笔','chip mild')+'</div><div class="row">'+['全部','相册','手记'].map((n,i)=>btn('filter'+i,n,'chip '+(filter===['all','photo','note'][i]?'on':'mild'))).join('')+'</div><div>'+
 (list.length?list.slice(0,reading).map(e=>{let start=d!==day(e.t);d=day(e.t);return (start?'<h3 style="margin:13px 0 0">'+(d===day(now())?'今天 · ':'')+date(e.t)+'</h3>':'')+btn('entry'+e.i,'<img class="thumb" src="'+pictureOf(e)+'"><div><small>'+clock(e.t)+(e.type==='milestone'?'　·　第一次':e.type==='snap'?'　·　相片':'')+'</small><b>'+esc(e.title)+'</b><p>'+esc(e.note.slice(0,52))+(e.note.length>52?'…':'')+'</p></div>','entry')}).join(''):'<p>今天想留给她哪一句话？</p>')+'</div>'+(list.length>reading?btn('more','更早的回忆'):'')+'</section>'
}
function entry(e){
 openSheet(esc(e.title),'<img class="hero" src="'+pictureOf(e)+'"><small>'+date(e.t)+' '+clock(e.t)+(e.min?'　·　模拟 '+e.min+' 分钟 / '+e.cost+' 元':'')+'</small><p>'+esc(e.note)+'</p>'+(e.type==='snap'?btn('annotate',icon('PencilLine',17)+'写在照片背面','primary','data-idx="'+s.entries.indexOf(e)+'"'):'')+btn('picture',icon('Download',17)+'保存画面','secondary','data-pic="'+e.pic+'"'))
}
function settings(){
 openSheet('小家设置',(s?'<div class="row"><img class="thumb" src="'+img(baby()+'0')+'"><div><h3>'+nm()+'</h3><small>'+age()+' · '+(s.mode?'真实育儿':'自由养育')+'</small></div></div>'+choose('rename','PencilLine','小名与称呼','她叫你「'+who()+'」')+choose('mode','Leaf','养育方式','随时切换，保留所有回忆'):'')+
 choose('sound','Music2',sound?'游戏声音已开':'游戏声音已关','八音盒与互动音效')+
 '<h3>我的存档</h3><p>'+(noStorage?'本地存储不可用，请及时备份。':'进度保存在这个浏览器中。换手机、换浏览器或清除数据前，请先导出备份。')+' 日记保留最近 800 条。</p><div class="pair">'+(s?btn('export',icon('Download',17)+'导出备份'):'')+btn('import',icon('Upload',17)+'恢复存档')+'</div>'+
 '<small>初见 · 4.1<br>虚构养育游戏。状态、睡眠和开销均为游戏设定，不作为现实育儿指导。离开时不会发送通知。</small>')
}
function mode(){
 openSheet('选择养育方式','<p>随时可以换一种节奏。以前的日记都会留下。</p>'+choose('free','Leaf','自由养育','每次照顾后，状态最多变化 3 小时，之后自动托管。小睡约 20 分钟。',!(s?.mode??draftMode))+choose('real','Clock','真实育儿','离开后状态也随时间变化，夜间也可能醒来。小睡约 60 分钟，记录模拟用时与开销。',s?.mode??draftMode)+'<small>两种模式都不会因为离开而失去她。你可以随时回来。</small>')
}
function wake(){openSheet('她还在睡','<p>预计 '+clock(s.sleep)+' 醒来。睡觉时精力会慢慢恢复。</p>'+btn('close','让她再睡一会儿','primary')+btn('wake','轻轻叫醒她'))}
function doAction(k){
 carry='';if(s.sleep){wake();return}
 if(k==='feed'){
 if(s.needs[0]>91){flash(baby()+'0','小肚子已经饱啦。');return}
 add(42,6,2);let pic=s.grown?'moves3':'moves0'
 action(0,s.grown?'自己吃饭':'喝奶时间',s.grown?'她拿起小勺，认真地舀了一口。':'她捧着小奶瓶，喝着喝着看了你一眼。',pic,18,s.grown?12:6)
 flash(pic,s.grown?'这次要自己拿勺子！':'咕嘟咕嘟，小手抱得紧紧的。',s.grown?8000:4800);music([0,1,0,1,2],.25)
 }else if(k==='hug'){
 add(0,s.trait===2?36:26,5);let pic=s.grown?'kid1':'baby1'
 action(1,'一个大大的拥抱','她靠过来，把小脸贴在你的肩上。',pic,8)
 flash(pic,s.grown?who()+'，我也抱抱你！':'两只小手都伸过来啦。');if(s.grown)music([0,2,4,5],.21);hearts(3)
 }else if(k==='play'){
 openSheet('陪她玩一会儿',choose('peek','Smile',s.grown?'猜猜哪只手':'躲猫猫',s.grown?'小星星藏在她手心里。':'藏起来，再突然出现。')+choose('piano','Music','小小音乐家','用三颗音符，和她一起合奏。')+(canStory()?choose('story','Sun','今日小事',stories[activeStory()][0]):''))
 }else{
 openSheet('今晚，听哪一首？','<p>'+(s.tune<0?'你第一次选的曲子，会成为她的专属回忆。':'她还记得你第一次哼的《'+tunes[s.tune]+'》。')+'</p>'+tunes.map((t,i)=>choose('lull'+i,'MoonStar',t,['慢慢摇，摇到月亮上','轻轻的雨点落在窗台','小火车到站，晚安啦'][i],s.tune===i)).join('')+'<small>选一首曲子，陪她入睡。'+(!sound?'当前已静音。':'')+'</small>')
 }}
function finishPlay(title,note){
 add(-4,s.trait===1?32:20,-9);action(2,title,note,baby()+'1',15);closeSheet();flash(baby()+'1',note,4100);hearts()
}
let hiddenHand,keys=[],imported=null
function piano(){
 openSheet('轮到你弹啦','<p>轻点任意三个音，她会用高一点的声音学你。</p><div class="pair">'+['哆','咪','嗦'].map((v,i)=>btn('key'+i,v,'secondary','style="height:90px;background:'+['#f8d4c1','#fae7b9','#dbe8d0'][i]+'"')).join('')+'</div><div class="center" id="played">'+(keys.map(i=>['哆','咪','嗦'][i]).join(' · ')||'等你弹第一个音')+'</div>')
}
function switchSound(){
 sound=!sound;for(let el of [pending,front])if(el?.dataset.pic==='baby1')el.muted=!sound;if(!sound&&out)out.disconnect();if(sound)music()
 if(s){s.sound=sound;save()}
 let b=document.querySelector('.mast [data-go="sound"]');if(b){b.innerHTML=icon(sound?'Volume2':'VolumeX');b.title=sound?'关闭声音':'打开声音';b.setAttribute('aria-label',b.title)}
 if($('dlg').open)settings()
}
function download(blob,name){let el=document.createElement('a');el.href=URL.createObjectURL(blob);el.download=name;document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(el.href),30000)}
$('importer').onchange=async e=>{let f=e.target.files[0];e.target.value='';if(!f)return
 try{if(f.size>3000000)throw Error();let a=JSON.parse(await f.text());if(!valid(a))throw Error();imported=a;openSheet('恢复这份存档？','<p>'+esc(a.name)+' · '+a.entries.length+' 条日记。恢复会替换当前进度，建议先备份。</p>'+btn('restore','确认恢复','primary')+btn('close','取消'))}
 catch{openSheet('无法恢复','<p>请使用从「初见」导出的完整 JSON 备份文件。</p>')}}

document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-go]');if(!b||busy)return
 let k=b.dataset.go,i=Number(k.slice(-1))
 if(demo){
 if(k==='dayBack'){location.assign(location.pathname+'?v=41');return}
 if(k==='settings'){openSheet('三岁试玩','<p>这是独立的试玩，刷新后重置。下方五个按钮能直接切换动作。</p>'+btn('dayBack','回到正式小家','primary'));return}
 if(k==='growth'){location.assign(location.pathname+'?v=41');return}
 if(k==='snap'){toast('试玩不保存照片');return}
 if(k==='diary'){toast('试玩不保存日记');return}
 if(/^demo[0-4]$/.test(k)){
 clearTimeout(to);transient='';until=0;carry=''
 s.needs=[62,i===4?15:88,86];s.sleep=i===3?now()+H:0
 if(i===1||i===2)doAction(i===1?'hug':'feed')
 else update()
 nav();return
 }
 }
 evolve()
 if(k==='latest'){const which=s.entries.find(e=>String(e.t)===b.dataset.stamp);if(which)entry(which);return}
 if(k==='close')return closeSheet()
 if(k==='cleanShots')return openSheet('保留最近五张抓拍？','<p>更早的抓拍会永久换回场景封面，文字仍然保留。请先确认备份已下载。</p>'+btn('close','取消','primary')+btn('clearOld','确认清理旧抓拍'))
 if(k==='clearOld'){s.entries.filter(realShot).slice(5).forEach(e=>delete e.shot);save();closeSheet();return}
 if(k==='annotate'){const e=s.entries[Number(b.dataset.idx)];return openSheet('写在照片背面','<textarea id="captionText" maxlength="240" rows="4" placeholder="按下快门时，发生了什么？">'+esc(e.note)+'</textarea>'+btn('saveCaption','写好了','primary','data-idx="'+b.dataset.idx+'"'))}
 if(k==='saveCaption'){const e=s.entries[Number(b.dataset.idx)];if(!$('captionText').value.trim())return toast('写一句再保存吧');e.note=$('captionText').value.trim();save();render('diary');return entry(e)}
 if(k==='sound')return switchSound()
 if(k==='mode')return mode()
 if(k==='settings')return settings()
 if(k==='import')return $('importer').click()
 if(k==='restore'&&imported){s=imported;imported=null;sound=s.sound;transient=carry='';until=0;save();closeSheet();render('home');toast('已恢复存档');return}
 if(k==='free'||k==='real'){
 draftMode=k==='real';closeSheet()
 if(s){s.mode=draftMode;save();render();toast(s.mode?'已切换到真实育儿':'已切换到自由养育')}
 else $('mode').innerHTML=icon(draftMode?'Clock':'Leaf',16)+(draftMode?'真实育儿':'自由养育')
 return
 }
 
 if(k==='wakeMenu')return wake()
 if(k==='found'){finishPlay('一起玩游戏','找到啦！她笑得露出小乳牙。');music([0,4,5]);return}
 if(k==='touch'){idleTurns=0;
 if(s?.sleep){toast('她还在睡，轻轻陪她一会儿。');return}
 let r=b.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
 if(s&&shown==='moves1'){finishPlay('一起玩游戏','找到啦！她笑得露出小乳牙。');music([0,4,5]);return}
 let rabbit=(!s?.grown&&x>.706&&y>.51)
 if(s){
 if(rabbit){add(0,8,0);action(2,'抱抱小兔','她把小兔搂在怀里，脸贴着长耳朵。','moves2',5);flash('moves2','她把'+bunny()+'搂紧了。',4300);music();nav();return}
 if(shown==='baby1'||shown==='kid1'){doAction('hug');nav();return}
 add(0,1,0);save();flash(baby()+'1',who()+'，抱抱！',4100)
 }else{
 clearTimeout(to)
 paint(rabbit?'moves2':'baby1')
 to=setTimeout(()=>{if(!s)paint('baby0')},rabbit?4100:7650)
 }
 if(rabbit||s?.grown)music([2,4],.17);return
 }
 if(!s){
 if(k==='start')return start()
 if(k==='random')$('nick').value=pick(names.filter(a=>a!==$('nick').value))
 if(k==='mom'||k==='dad'){draftRole=k==='mom'?'妈妈':'爸爸';$('other').value='';$('mom').className=k==='mom'?'on':'';$('dad').className=k==='dad'?'on':''}
 return
 }
 if(['home','growth','diary'].includes(k)){if(k===tab&&k==='home')return;closeSheet();reading=24;render(k);return}
 if(['feed','hug','play','sleep'].includes(k)){idleTurns=0;doAction(k);nav();return}
 if(k==='snap'){
 takePicture();const last=document.querySelector('.keepsake');if(last)last.outerHTML=keepsake()
 }else if(k==='wake'){
 s.sleep=0;closeSheet();if(out)out.disconnect();flash(baby()+'0','她眨了眨眼睛，醒来啦。')
 }else if(k.startsWith('lull')){
 closeSheet();if(s.tune<0)s.tune=i;s.sleep=now()+H*(s.mode?1:1/3);add(0,10,18);action(3,'晚安，'+s.name,'在《'+tunes[i]+'》的旋律里，她睡着了。',baby()+'2',20);tune(i);flash(baby()+'2','她在听《'+tunes[i]+'》，慢慢睡着了。',6000)
 }else if(k==='peek'){
 if(s.grown){hiddenHand=random(2);openSheet('小星星藏在哪儿？','<img class="hero" src="'+img('kid1')+'"><div class="pair">'+btn('hand0','左手')+btn('hand1','右手')+'</div>')}
 else {closeSheet();flash('moves1','她躲在哪里呀？点一下她的小手。',18000)}
 }else if(k.startsWith('hand')){
 finishPlay('一起玩游戏',k==='found'?'找到啦！她笑得露出小乳牙。':i===hiddenHand?'猜对啦！她把小星星送给你。':'她摊开另一只手，得意地笑了。');music([0,4,5])
 }else if(k==='piano'){keys=[];piano()}
 else if(k.startsWith('key')){
 if(keys.length>=3)return
 keys.push(i);music([i*2]);$('played').textContent=keys.map(j=>['哆','咪','嗦'][j]).join(' · ')
 if(keys.length===3){let arr=keys;finishPlay('她学会了一段旋律','她跟着你唱了「'+arr.map(j=>['哆','咪','嗦'][j]).join('、')+'」。');setTimeout(()=>music(arr.map(j=>j*2),.31,2),480)}
 }else if(k==='story'&&canStory()){
 let a=stories[activeStory()];openSheet(a[0],'<p>'+a[1]+'</p>'+a.slice(2).map(([t,n,m,c],j)=>btn('storyPick'+activeStory()+j,t+(s.mode&&m?' · '+m+' 分钟'+(c?' / '+c+' 元':''):''),'secondary')).join(''))
 }else if(k.startsWith('storyPick')){
 let a=Number(k.slice(-2,-1));if(!canStory())return
 let [t,n,m,c]=stories[a][i+2];s.stories.push(day(now())-day(s.born));if(a===0)s.friend=t;add(0,12,0);action(4,t,n,baby()+'1',m||0,c||0);s.entries[0].type='story';music();if(tab==='home'){save();update();nav()}else render();openSheet(t,'<div class="scenelet"><img src="'+img(baby()+'1')+'"><p>'+n+'</p><small>已记进成长日记</small></div>'+btn('close','收好这段回忆','primary'))
 }else if(k==='grow'&&ready()){
 openSheet('准备好迎接新变化了吗？','<p>下一个阶段，她会长成 3 岁的小朋友。长大后不能退回婴儿期，相册和记忆都会保留。想多陪陪现在的她，随时都可以。</p>'+btn('grown','看看长大的她','primary')+btn('close','再等等'))
 }else if(k==='grown'&&ready()){
 s.grown=true;s.sleep=0;add(30,45,40);until=0;transient='';let title='三岁啦，'+s.role+'！',note='她抱着'+bunny()+'跑过来，“'+s.role+'，今天我唱《'+tunes[s.tune<0?0:s.tune]+'》给你听。”'
 memo('milestone',title,note,'kid1');save();render('home');tune(Math.max(0,s.tune),true);openSheet(esc(title),'<img class="hero" src="'+img('kid1')+'"><p>'+esc(note)+'</p>'+btn('close','抱抱长大的她','primary'))
 }else if(k==='recall'){tune(s.tune,s.grown);toast(s.grown?'她哼起了小时候的旋律':'熟悉的晚安曲响起了')}
 else if(k==='note'){openSheet('写给'+nm(),'<textarea rows="5" id="word" maxlength="280" placeholder="今天，你做了一件让我很开心的小事……"></textarea>'+btn('write','收入日记','primary'))}
 else if(k==='write'){let t=$('word').value.trim();if(!t){$('word').focus();return}memo('note','写给'+s.name,t,current());closeSheet();filter='all';render('diary')}
 else if(k.startsWith('filter')){filter=['all','photo','note'][i];reading=24;diary()}
 else if(k==='more'){reading+=24;diary()}
 else if(k.startsWith('entry'))entry(s.entries[Number(k.slice(5))])
 else if(k==='picture'){
 let a=document.createElement('a');a.href=$('panel').querySelector('img.hero').src;a.download='初见-'+b.dataset.pic+(a.href.startsWith('data:image/jpeg')?'.jpg':'.webp');a.click()
 }else if(k==='rename')openSheet('小名与称呼','<label>宝宝的小名<input id="newname" maxlength="8" value="'+nm()+'"></label><label>她怎么叫你<input id="newrole" maxlength="6" value="'+who()+'"></label>'+btn('confirm','保存','primary'))
 else if(k==='confirm'){let n=$('newname').value.trim(),r=$('newrole').value.trim();if(!n||!r){$(n?'newrole':'newname').focus();return}s.name=n;s.role=r;closeSheet();render()}
 else if(k==='export'){download(new Blob([JSON.stringify(s)],{type:'application/json'}),'初见-'+date(now())+'-'+now()+'.json')}
 save();nav()
})
function tick(){
 if(!s)return
 if(!demo&&!noStorage){try{let other=JSON.parse(localStorage.getItem(key));if(valid(other)&&other.last>s.last)s=other}catch{}}
 let was=day(s.last);evolve();save()
 if(was!==day(now())&&!$('dlg').open)render();else if(tab==='home')update()
}
window.addEventListener('pagehide',tick)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&out)out.disconnect();tick()})
setInterval(()=>{if(!document.hidden)tick()},15000)
window.addEventListener('storage',e=>{if(e.key===key&&e.newValue){try{let z=JSON.parse(e.newValue);if(valid(z)&&(!s||z.last>s.last)){const changed=!s||s.entries.length!==z.entries.length||s.mode!==z.mode||s.name!==z.name||s.grown!==z.grown||s.sound!==z.sound;s=z;sound=s.sound;if(changed&&!$('dlg').open)render()}}catch{}}})
if(s){parent.postMessage('started',location.origin);if(now()-s.last>H&&s.needs[0]>50)carry='好久不见，'+who()+'。她往门口望了好一会儿。';evolve();save()}
render()


if(false)navigator.serviceWorker.register('./sw.js').catch(()=>{});

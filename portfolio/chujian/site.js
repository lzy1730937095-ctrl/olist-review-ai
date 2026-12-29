const $=s=>document.querySelector(s),panel=$('#panel'),dlg=$('#sheet'),err=$('#err'),game=$('#game')
const src=new URLSearchParams(location.search).get('from')
const why=['','想体验当父母','想要日常陪伴','喜欢娃娃和收藏','其他或还没想好']
const choices=['','愿意按 799 元购买','想等实物出来再决定','喜欢，但 799 元超预算','目前不考虑购买']
let key='cj-anon-v1',id
const rand=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('')
try{id=localStorage.getItem(key)}catch{}
function remember(k){id=k;try{localStorage.setItem(key,k)}catch{}}
if(!/^[a-f0-9]{48}$/.test(id))remember(rand())
let pending=Promise.resolve(),record=null
function api(op,d={}){const payload=JSON.stringify({id,op,src,...d})
 const run=async()=>{let r=await fetch('/api/survey',{method:'POST',headers:{'Content-Type':'application/json'},body:payload,signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(20000):undefined})
 if(!r.ok)throw Error(r.status===422?'请删除网址、长数字和联系方式。':'暂时没连上登记簿，请稍后重试。')
 return r.json()}
 const p=pending.then(run);pending=p.catch(()=>{});return p
}
function mark(op){api(op).catch(()=>{})}
if(document.visibilityState==='visible')mark('visit')
else document.addEventListener('visibilitychange',()=>mark('visit'),{once:true})
function show(html){panel.innerHTML=html;err.textContent='';if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function button(title,click,type='link'){let el=document.createElement('button');el.className=type;el.textContent=title;el.onclick=()=>Promise.resolve(click(el)).catch(fail);panel.append(el)}
function fail(e){err.textContent=e.message||'网络繁忙，请稍后再试'}
function select(title,name,list,value){return '<label>'+title+'</label><select aria-label="'+title+'" name="'+name+'" required>'+list.map((t,i)=>'<option '+(value===i?'selected':'')+' value="'+(i||'')+'">'+(t||'请选择')+'</option>').join('')+'</select>'}
function edit(row={},feedback=false){
 show('<h2>'+(feedback?'说说你的想法':'小樱的预约簿')+'</h2><p>暂定 ¥799，未量产。选「愿意购买」登记意向，其他选项只记反馈。都可以报名内测。</p><form>'+select('如果实物和设计一致，你会怎么选？','choice',choices,row.choice)+select('你为什么想了解小樱？','why',why,row.why)+'<label for="note">还在犹豫什么？（选填）</label><textarea id="note" name="note" maxlength="240" rows="2" placeholder="可以说说试玩感受、预算或顾虑，请勿留联系方式"></textarea><label class="checkbox"><input type="checkbox" name="beta">我愿意参加后续内测，凭码回来查看消息</label><label class="checkbox"><input type="checkbox" required>我已满 18 岁，同意将匿名选择和留言保存到香港私有存储，供初见做产品研究，可凭码撤销。</label><button class="solid">提交反馈</button></form>')
 const f=$('#panel form'),a=f.elements
 a.note.value=row.note||'';a.beta.checked=!!row.beta
 const label=()=>f.querySelector('button').textContent=(a.choice.value==='1'?'免费预约 · 不收款':a.beta.checked?'提交内测申请与反馈':'提交反馈')
 f.onchange=label;label()
 f.onsubmit=async e=>{e.preventDefault();const btn=f.querySelector('button');btn.disabled=true;btn.textContent='正在登记…'
 const data={choice:+a.choice.value,why:+a.why.value,note:a.note.value.trim(),beta:a.beta.checked,consent:true}
 try{await api('save',data);record={...data,saved:true};receipt(record)}catch(e){fail(e);btn.disabled=false;label()}}
}
function receipt(row={}){
 row=row||{}
 const title=row.choice===1?'已预约小樱':row.beta?'已登记内测':row.saved?'已收到反馈':'我的登记簿'
 show('<h2>'+title+'</h2><p>'+(row.saved?choices[row.choice]+'。'+(row.choice===1?'未付款，不构成订单。':'未预约购买。'):'这台设备尚未提交意向。')+'</p>'+(row.beta?'<p>内测已报名 · <span id="news"></span></p>':'')+'<label>个人回访码 · 持码可修改或撤销，请勿公开</label><textarea rows="2" readonly id="code"></textarea>')
 $('#code').value=id
 if(row.beta){$('#news').textContent='查询中…';api('news').then(r=>{if($('#news'))$('#news').textContent=r.news||'暂未开放下一轮，请稍后凭码回访。'}).catch(fail)}
 button('复制回访码',async el=>{try{await navigator.clipboard.writeText(id);el.textContent='已复制'}catch{$('#code').select();el.textContent='请长按复制'}})
 button('用其他码找回',lookup)
 button(row.saved?'更改意愿或反馈':'登记预约 / 内测',()=>edit(row),'solid')
 button('撤销并删除研究记录',()=>{show('<h2>确认删除吗？</h2><p>将删除此码的预约、反馈、内测及统计记录。本机游戏日记会保留。</p>');button('确认删除',async el=>{el.disabled=true;try{await api('erase');remember(rand());record=null;show('<h2>已删除</h2><p>旧码已失效。</p>')}finally{el.disabled=false}},'solid');button('保留',()=>receipt(row))})
}
function lookup(){show('<h2>找回登记</h2><textarea id="recover" placeholder="粘贴 48 位回访码"></textarea>');button('查询',async()=>{let k=$('#recover').value.trim().toLowerCase();if(!/^[a-f0-9]{48}$/.test(k))return fail(Error('请检查回访码'));let r=await api('check',{id:k});if(!r.item)return fail(Error('没找到这份登记'));remember(k);record=r.item;receipt(r.item)},'solid')}
function open(kind){
 if(kind==='back'){show('<p>正在读取…</p>');api('check').then(d=>{if(dlg.open)receipt(d.item)}).catch(()=>{show('<p>查询失败，请稍后重试。</p>');button('重试',()=>open('back'))});return}
 mark('open');edit(record||{},kind==='feedback')
 if(!record)api('check').then(d=>{if(d.item?.saved&&dlg.open&&$('#panel form')&&!$('#panel select').value&&!$('#note').value&&!$('input:checked')){record=d.item;edit(d.item,kind==='feedback')}}).catch(()=>{})
}
$('#close').onclick=()=>dlg.close()
function play(){mark('play');game.hidden=false;$('iframe').src='/play/'}
$('#exit').onclick=()=>{game.hidden=true;$('iframe').src='about:blank'}
$('#join').onclick=()=>open('reg')
let done={}
addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==$('iframe').contentWindow)return;let op=e.data==='started'?'start':e.data==='cared'?'care':'';if(op&&!done[op]){done[op]=1;mark(op)}})
for(let k of ['back','reg','feedback','play'])document.querySelectorAll('[data-'+k+']').forEach(b=>b.onclick=()=>k==='play'?play():open(k))
new IntersectionObserver(([e])=>$('.bar').classList.toggle('show',e.boundingClientRect.bottom<0)).observe($('.cover'))


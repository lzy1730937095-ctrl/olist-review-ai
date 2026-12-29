// Only the map uses this sampled graph. Movement is always resolved against triangles.
let gridZ,links,pick=0,routeTo=[],roadFrom=-1,frame0=0,baseLayer,layerZoom=1,px=150,py=25;
const atlas=$('atlas'),ag=atlas.getContext('2d'),area=$('explore'),ww=800,plane=800*450,nn=plane*2;
const moves=[1,800,-1,-800],east=k=>k%800-250,north=k=>Math.floor((k%plane)/800)-200;
const places=[
 ['本部大楼',244,167],['本部内院',226,137],['孔庆荧楼',242,204],['图书馆',206,82],['中山广场',272,14],['大学街',170,-7],['黄克竞楼',99,30],['百周年校园',-111,73],['西侧坡道',-203,57],['北侧林径',-103,145],['西南山径',-41,-44],['北侧弯道',59,87],['东侧路口',331,76],['冯平山楼一带',377,92],['太古楼一带',430,106],['东侧山路',492,29],['仪礼堂一带',486,-47],['南侧山径',412,-139],['南侧上坡路',202,-131],['研究生堂一带',176,-87],['科学馆一带',259,-55],['东南林径',366,-99],['西侧楼群',-131,19],['西南坡道',30,-4]
];
function placeName(x,y){
 let d=1e5,name='主校园';
 for(let [n,X,Y] of places){let s=hypot(x-X,y-Y);if(s<d){name=n;d=s}}
 return d<61?name:x>330?'主校园东侧':y<0?'南侧山路':x<0?'主校园西侧':'主校园'
}
async function unpackNetwork(){
 let el=$('links'),str=el.textContent.trim();el.remove();
 let bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(str):Uint8Array.from(atob(str),x=>x.charCodeAt(0));
 let ab=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 gridZ=new Uint16Array(ab,0,nn);links=new Uint8Array(ab,nn*2,nn)
}
function snapNode(x,y,z=null,range=10){
 let d=Infinity,node=0;
 for(let Y=max(-200,Math.round(y)-range);Y<=min(249,Math.round(y)+range);Y++)for(let X=max(-250,Math.round(x)-range);X<=min(549,Math.round(x)+range);X++){
  for(let id=X+250+(Y+200)*800;id<nn;id+=plane){if(!links[id])continue;
  let r=(x-X)**2+(y-Y)**2+(z==null?-gridZ[id]/100000:4*(z-gridZ[id]*.01)**2);
  if(r<d){d=r;node=id}}
 }
 return d<(range+1)**2?node:0
}
const pending=new Int32Array(nn),fromNode=new Int32Array(nn);
function navigate(start,end){
 if(!start||!end)return [];
 fromNode.fill(0);fromNode[start]=-1;pending[0]=start;let n=1;
 for(let i=0;i<n&&!fromNode[end];i++){
  let k=pending[i];
  for(let j=0;j<8;j++){
   if(!(links[k]&(1<<j)))continue;
   let f=k%plane+moves[j%4]+(j>=4?plane:0);if(fromNode[f])continue;
   pending[n++]=f;fromNode[f]=k
  }
 }
 let list=[];
 if(fromNode[end])for(let k=end;k>0;k=fromNode[k])list.push(k);
 return list.reverse()
}
function redrawTrip(force=false){
 if(!pick){routeTo=[];roadFrom=-1;return}
 let start=snapNode(player.x,player.y,player.z,6);
 if(!force&&start==roadFrom)return;
 let i=start&&!force?routeTo.indexOf(start):-1;
 if(i>=0)routeTo=routeTo.slice(i);
 else routeTo=navigate(start,pick);
 roadFrom=start
}
function clearTrip(){
 if(walkingTo)stopAuto();
 pick=0;redrawTrip();dirty=true;
 ui();
 if(!area.hidden)paintAtlas()
}
function showTrip(ctx,xy,sz=1){
 if(!pick)return;
 if(routeTo.length){
  ctx.beginPath();ctx.moveTo(...xy(player.x,player.y));
  for(let k of routeTo)ctx.lineTo(...xy(east(k),north(k)));
  ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle='#092524bf';ctx.lineWidth=sz*8;ctx.stroke();
  ctx.lineWidth=sz*4;ctx.strokeStyle='#ffe693';ctx.stroke()
 }
 let [x,y]=xy(east(pick),north(pick));
 ctx.beginPath();ctx.arc(x,y,10*sz,0,pi*2);ctx.fillStyle='#ffe48f';ctx.fill();ctx.strokeStyle='#172e32';ctx.lineWidth=3*sz;ctx.stroke();
 ctx.fillStyle='#34372d';ctx.beginPath();ctx.arc(x,y,3*sz,0,2*pi);ctx.fill()
}
function dim(){
 const w=atlas.width,h=atlas.height;
 let z=min((w-65)/777,(h-26)/438)*layerZoom;
 return {w,h,z,xy:(x,y)=>[w/2+(x-px)*z,h/2-(y-py)*z]}
}
function paintAtlas(){
 if(area.hidden)return;
 let box=atlas.getBoundingClientRect(),k=min(2,devicePixelRatio||1.5);
 atlas.width=max(50,Math.round(box.width*k));atlas.height=max(50,Math.round(box.height*k));
 const {w,h,z,xy}=dim(),c=ag;
 c.fillStyle='#102b2d';c.fillRect(0,0,w,h);
 c.drawImage(baseLayer,...xy(-250.5,249.5),800*z,450*z);
 c.lineWidth=k*.7;c.strokeStyle='#dbf1e513';
 for(let i=-250;i<=550;i+=50){
  c.beginPath();c.moveTo(...xy(i,300));c.lineTo(...xy(i,-260));c.stroke()
 }
 for(let j=-250;j<=250;j+=50){
  c.beginPath();c.moveTo(...xy(-310,j));c.lineTo(...xy(600,j));c.stroke()
 }
 let used=[];
 showTrip(c,xy,k);
 let pathPixels=routeTo.filter((v,i)=>i%4===0).map(id=>xy(east(id),north(id)));
 c.font='600 '+Math.round(12.5*k)+'px "Microsoft YaHei",sans-serif';
 c.textAlign='center';c.textBaseline='middle';
 for(let [name,x,y] of places){
  let [a,b]=xy(x,y),r=c.measureText(name).width/2+8*k;
  let blockedLabel=t=>used.some(([u,v,R])=>abs(u-a)<R+r+6&&abs(t-v)<29*k)||pathPixels.some(([u,v])=>abs(u-a)<r+8&&abs(t-v)<15*k);
  let pos=[b,b-21*k,b+21*k,b-32*k,b+32*k].find(t=>t>15*k&&t<h-15*k&&!blockedLabel(t));
  if(a<r||a>w-r||pos==null)continue;
  b=pos;
  used.push([a,b,r]);c.fillStyle='#082528ce';c.beginPath();c.roundRect(a-r,b-11*k,2*r,22*k,5*k);c.fill();
  c.fillStyle='#fcfffb';c.fillText(name,a,b)
 }
 let [a,b]=xy(player.x,player.y);c.save();c.translate(a,b);c.rotate(player.yaw);c.scale(k,k);
 c.beginPath();c.moveTo(0,-14);c.lineTo(-10,10);c.lineTo(0,6);c.lineTo(10,10);c.closePath();c.fillStyle='#fff';c.fill();c.strokeStyle='#0f3e45';c.lineWidth=2;c.stroke();c.restore();
 c.fillStyle='#cfe9da';c.textAlign='left';c.fillText('N ↑',17*k,20*k);
 c.fillRect(17*k,h-28*k,50*z,2*k);c.fillText('50 m',17*k,h-15*k);
 $('dest').textContent=pick?placeName(east(pick),north(pick))+'　·　'+(routeTo.length?'沿网格约 '+(routeTo.length-1)+' m':'附近无连接点'):'点击绿色区域选目的地';
 $('go').disabled=$('mark').disabled=$('cancelTrip').disabled=!pick
}
function openAtlas(){
 if(!area.hidden){area.hidden=true;ui();return}
 endLock();resetMotion();closeMenus();orbitMode=false;ui();$('hud').hidden=false;
 area.hidden=false;layerZoom=1;px=135;py=13;
 redrawTrip(true);paintAtlas()
}
function goThere(id){
 if(!id)return false;
 let x=east(id),y=north(id),z=stepHeight(x,y,gridZ[id]*.01);
 if(z==null)return false;
 let yaw=player.yaw,best=-1;
 for(let j=0;j<16;j++){
  let a=j*pi/8,h=z,dist=0;
  for(let d=.2;d<14;d+=.2){
   h=stepHeight(x+sin(a)*d,y+cos(a)*d,h);
   if(h==null)break;
   dist=d
  }
  if(dist>best){best=dist;yaw=a}
 }
 resetMotion();area.hidden=true;closeMenus();orbitMode=false;
 Object.assign(player,{x,y,z,height:z,yaw,pitch:.035});
 clearTrip();ui();notify('已到达　'+placeName(x,y));return true
}
function startAtlas(){
 baseLayer=document.createElement('canvas');baseLayer.width=1600;baseLayer.height=900;
 const c=baseLayer.getContext('2d');
 c.fillStyle='#f2f3ed';c.fillRect(0,0,1600,900);
 c.drawImage(topo,27.5*2,-30.5*2,1600,900,0,0,1600,900);
 let q=c.getImageData(0,0,1600,900),d=q.data;
 for(let y=0;y<900;y++)for(let x=0;x<1600;x++){
  let p=4*(y*1600+x),i=(449-(y>>1))*800+(x>>1);
  let lum=.23*d[p]+.55*d[p+1]+.22*d[p+2];
  if(links[i]){
   d[p]=19+lum*.29;d[p+1]=110+lum*.42;d[p+2]=76+lum*.32
  }else if(lum>217){d[p]=16;d[p+1]=43;d[p+2]=45}
  else{d[p]=18+.32*lum;d[p+1]=37+.32*lum;d[p+2]=44+.32*lum}
 }
 c.putImageData(q,0,0);
 $('exploreBtn').onclick=openAtlas;$('dismiss').onclick=openAtlas;$('map').onclick=openAtlas;
 $('mark').onclick=()=>{openAtlas();dirty=true;notify('路线已标记　按 F 自动前往，可随时接管')};
 $('cancelTrip').onclick=clearTrip;
 $('go').onclick=()=>{if(!goThere(pick))$('dest').textContent='此处空间不足，换一个绿色位置'};
 let dragging=null;
 atlas.onpointerdown=e=>{atlas.setPointerCapture(e.pointerId);dragging=[e.clientX,e.clientY,px,py]};
 atlas.onpointermove=e=>{
  if(!dragging)return;
  let {z,w}=dim(),f=w/atlas.clientWidth/z;
  px=clamp(dragging[2]-(e.clientX-dragging[0])*f,-250,515);
  py=clamp(dragging[3]+(e.clientY-dragging[1])*f,-195,220);paintAtlas()
 };
 atlas.onpointerup=e=>{
  if(!dragging)return;
  let d=hypot(dragging[0]-e.clientX,dragging[1]-e.clientY);dragging=null;
  if(d>5)return;
  let {w,h,z}=dim(),x=px+(e.offsetX*w/atlas.clientWidth-w/2)/z,y=py-(e.offsetY*h/atlas.clientHeight-h/2)/z;
  let id=snapNode(x,y,null,max(2,Math.round(8/layerZoom)));
  if(!id){clearTrip();$('dest').textContent='附近没有可用落点，请点击深浅绿色的区域';return}
  pick=id;redrawTrip(true);paintAtlas()
 };
 atlas.onpointercancel=()=>dragging=null;
 function scale(f,x=0,y=0){
  let {z}=dim();layerZoom=clamp(layerZoom*f,1,8);let t=1/z-1/dim().z;
  px+=x*t;py-=y*t;
  if(layerZoom==1){px=135;py=13}
  paintAtlas()
 }
 atlas.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.0016),atlas.width*(e.offsetX/atlas.clientWidth-.5),atlas.height*(e.offsetY/atlas.clientHeight-.5))};
 $('plus').onclick=()=>scale(1.5);$('minus').onclick=()=>scale(1/1.5);
 window.addEventListener('resize',paintAtlas)
}


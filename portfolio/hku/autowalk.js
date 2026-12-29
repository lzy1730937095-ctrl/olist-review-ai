
let walkingTo=null;
function planSteps(){
 redrawTrip(true);
 if(!routeTo.length){notify('当前位置离步行网格较远，请稍移几步再按 F');ui();return}
 const stride=[],path=routeTo.slice();
 // A corner is rounded only when the direct segment is walkable in the actual scene.
 let origin=[player.x,player.y,player.z],i=-1;
 while(i<path.length-1){
  let [x,y,z]=origin,done=false;
  for(let j=min(i+9,path.length-1);j>i;j--){
   let id=path[j],a=east(id),b=north(id),dist=hypot(a-x,b-y),n=max(1,Math.ceil(dist*16)),height=z,segment=[];
   if(i<0&&dist>10)continue;
   for(let m=1;m<=n;m++){
    let xx=x+(a-x)*m/n,yy=y+(b-y)*m/n;
    height=stepHeight(xx,yy,height);
    if(height==null)break;
    segment.push([xx,yy,height,dist/n,i+(j-i)*m/n])
   }
   if(height==null||abs(height-gridZ[id]*.01)>.026)continue;
   stride.push(...segment);origin=segment[segment.length-1];i=j;done=true;break
  }
  if(!done){notify('附近有阻挡，请走到小地图的黄线附近再按 F');ui();return}
 }
 walkingTo={stride,path,index:0,balance:0,progress:-1};
 lookT=0;setAuto(true);notify('步行前往　'+placeName(east(pick),north(pick)))
}
function advanceTrip(dt,fast){
 let state=walkingTo,{stride,path}=state,p=player;
 state.balance+=dt*(fast?8.4:3.55);
 while(state.index<stride.length){
  let [x,y,z,len,t]=stride[state.index];
  if(len>state.balance)break;
  state.balance-=len;
  if(move(x-p.x,y-p.y,false)<len-1e-5||abs(p.z-z)>.033){
   stopAuto();notify('前方有阻挡，自动行走已暂停');return
  }
  let step=max(0,Math.floor(t));
  if(state.progress!=step){routeTo=path.slice(step);state.progress=step}
  state.index++;dirty=true
 }
 if(state.index==stride.length){
  stopAuto();clearTrip();notify('已步行到达目的地');ui();return
 }
 let next=stride[min(stride.length-1,state.index+54)];
 if(performance.now()>lookT&&hypot(next[0]-p.x,next[1]-p.y)>.24){
  let yaw=atan2(next[0]-p.x,next[1]-p.y);
  p.yaw+=atan2(sin(yaw-p.yaw),cos(yaw-p.yaw))*(1-Math.exp(-dt*6));
  let alt=atan2(next[2]-p.z,max(1,hypot(next[0]-p.x,next[1]-p.y)))*.72;
  p.pitch+=(clamp(alt,-.46,.44)-p.pitch)*(1-Math.exp(-dt*4.2));dirty=true
 }
}


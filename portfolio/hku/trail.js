let guidance=false,routeTex,routeLength=0;
const segs=[];
for(let i=1;i<mainRoute.length;i++){
 let a=mainRoute[i-1],b=mainRoute[i],dx=b[0]-a[0],dy=b[1]-a[1],len=hypot(dx,dy);
 segs.push({a,b,dx:dx/len,dy:dy/len,len,start:routeLength});routeLength+=len
}
function onDeck(x,y,z){
 for(let [l,s,r,t,a,b,axis,mat] of zones){
  if(x<l-.00001||x>r+.00001||y<s-.00001||y>t+.00001)continue;
  let h=a+(b-a)*(axis?(y-s)/(t-s):(x-l)/(r-l));
  return floorAt(x,y,h,.16,.16)??h
 }
 return z
}
function nearest(x,y){
 let out=null,D=Infinity;
 for(let s of segs){
  let dx=x-s.a[0],dy=y-s.a[1],t=clamp(dx*s.dx+dy*s.dy,0,s.len),d=(dx-s.dx*t)**2+(dy-s.dy*t)**2;
  if(d<D){D=d;out={s,t,d:sqrt(d),u:s.start+t}}
 }
 out.h=pointOnRoute(out.u)[2];return out
}
function pointOnRoute(u){
 let s=segs.find(s=>u<=s.start+s.len)||segs[segs.length-1];
 let m=clamp(u-s.start,0,s.len),x=s.a[0]+s.dx*m,y=s.a[1]+s.dy*m;
 return [x,y,onDeck(x,y,s.a[2]+(s.b[2]-s.a[2])*m/s.len)]
}
// This texture only adds coloured dashes to the pavement. It never changes geometry or collision.
function addTrails(){
 const W=4096,H=2048,v=new Uint8Array(W*H);
 for(let s of segs){
  for(let k=0;k<=s.len;k+=.045){
   if((s.start+k)%2.1>1.06)continue;
   let u=(s.a[0]+s.dx*k+200)*8-.5,w=(s.a[1]+s.dy*k+64)*8-.5;
   for(let j=Math.floor(w)-1;j<=w+2;j++)for(let i=Math.floor(u)-1;i<=u+2;i++){
    let p=j*W+i;v[p]=max(v[p],clamp((1.35-hypot(u-i,w-j))*255,0,255))
   }
  }
 }
 routeTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,routeTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,W,H,0,gl.RED,gl.UNSIGNED_BYTE,v);gl.generateMipmap(gl.TEXTURE_2D)
}


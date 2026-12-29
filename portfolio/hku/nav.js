// Work in local metres. Faces use the uploaded positions and node transforms directly.
const bodyR=.33, bodyH=1.97, bins=new Map(), labels=[], D=10;
let faces=new Float32Array(1190000*D),nf=0,hit=-1;
function grid(x,y){return Math.floor(x/2)+8192*Math.floor(y/2)}
function buildNav(a,ix,off,type,id){
 const idx=labels.push(id)-1;
 for(let k=0;k<ix.length;k+=3){
  let i=nf*D;
  if(i>=faces.length){let n=new Float32Array(i+2e6);n.set(faces);faces=n}
  for(let u=0;u<3;u++){
   let v=ix[k+u]*8;
   for(let d=0;d<3;d++)faces[i+u*3+d]=a[v+d]+off[d]
  }
  const t=faces,x=min(t[i],t[i+3],t[i+6]),y=min(t[i+1],t[i+4],t[i+7]),X=max(t[i],t[i+3],t[i+6]),Y=max(t[i+1],t[i+4],t[i+7]);
  if(max(t[i+2],t[i+5],t[i+8])<18||min(t[i+2],t[i+5],t[i+8])>155)continue;
  t[i+9]=idx;nf++;
  for(let l=Math.floor((x-.39)/2);l<=(X+.39)/2;l++)for(let j=Math.floor((y-.39)/2);j<=(Y+.39)/2;j++){
   let h=l+8192*j,bin=bins.get(h);if(!bin)bins.set(h,bin=[]);bin.push(i)
  }
 }
}
// Find a surface under the centre, with the connected walk level selected by the previous foot height.
function floorAt(x,y,old,up=.207,down=.315){
 const bin=bins.get(grid(x,y)),t=faces;if(!bin)return null;
 let h=-1e5,best=-1e5;
 for(let i of bin){
  let kind=labels[t[i+9]][0];
  if(kind!=='P'&&kind!=='I'&&kind!=='T')continue;
  if(t[i+2]<old-down&&t[i+5]<old-down&&t[i+8]<old-down)continue;
  let a=t[i],b=t[i+1],c=t[i+2],u=t[i+3]-a,v=t[i+4]-b,w=t[i+5]-c,U=t[i+6]-a,V=t[i+7]-b,W=t[i+8]-c;
  let d=u*V-v*U;
  if(abs(d)<1e-7||kind=='P'&&d<0||(v*W-w*V)**2+(w*U-u*W)**2>d*d*.69)continue;
  let s=((x-a)*V-(y-b)*U)/d,r=(u*(y-b)-v*(x-a))/d;
  if(s<-.000003||r<-.000003||s+r>1.000003)continue;
  let z=c+w*s+W*r;if(z>old+up||z<old-down)continue;
  if(kind=='P')best=max(best,z);
  else h=max(h,z)
 }
 return best>-1e4?best:h>-1e4?h:null
}
const cutA=new Float64Array(24),cutB=new Float64Array(24);
function slab(src,n,dst,z,sign){
 let k=0,j=n-3;
 for(let i=0;i<n;j=i,i+=3){
  let a=src[j+2],b=src[i+2],inside=(b-z)*sign>=0;
  if(inside!==((a-z)*sign>=0)){
   let f=(z-a)/(b-a);dst[k++]=src[j]+(src[i]-src[j])*f;dst[k++]=src[j+1]+(src[i+1]-src[j+1])*f;dst[k++]=z
  }
  if(inside){dst[k++]=src[i];dst[k++]=src[i+1];dst[k++]=b}
 }
 return k
}
// Clip each potentially colliding triangle against foot/head planes, then test the disk against its projection.
function blocked(x,y,z,r=bodyR,H=bodyH,low=null){
 const bin=bins.get(grid(x,y)),hi=z+H,t=faces;hit=-1;if(!bin)return true;
 for(let i of bin){
  if(min(t[i+2],t[i+5],t[i+8])>hi||max(t[i+2],t[i+5],t[i+8])<z+(low??.216)||
    min(t[i],t[i+3],t[i+6])>x+r||max(t[i],t[i+3],t[i+6])<x-r||
    min(t[i+1],t[i+4],t[i+7])>y+r||max(t[i+1],t[i+4],t[i+7])<y-r)continue;
  let lo=z+(low??(labels[t[i+9]][0]=='P'?.346:labels[t[i+9]][0]=='T'?.282:.216));
  if(max(t[i+2],t[i+5],t[i+8])<lo)continue;
  for(let j=0;j<9;j++)cutA[j]=t[i+j];
  let n=slab(cutA,9,cutB,lo,1);if(!n)continue;n=slab(cutB,n,cutA,hi,-1);
  let winding=0;
  for(let k=0,j=n-3;k<n;j=k,k+=3){
   let a=cutA[j]-x,b=cutA[j+1]-y,u=cutA[k]-cutA[j],v=cutA[k+1]-cutA[j+1];
   let s=clamp(-(a*u+b*v)/(u*u+v*v||1),0,1);
   if((a+u*s)**2+(b+v*s)**2<r*r){hit=i;return true}
   if((b>0)!=(b+v>0)&&a-b*u/v>0)winding^=1
  }
  if(winding){hit=i;return true}
 }
 return false
}
function stepHeight(x,y,z){
 const h=floorAt(x,y,z);
 if(h==null||blocked(x,y,h))return null;
 if(abs(h-z)>.001&&abs(floorAt(x,y,h)-h)>.005)return null;
 return h
}



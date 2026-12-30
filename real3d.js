/* Original parametric automotive mesh renderer. No external models or images. */
(() => {
const models={
 coupe:{name:'Apex GT',L:2.38,W:1.04,ax:1.49,rad:.365,hood:.83,tail:.87,cab:[-1.38,-.79,.17,1.03],roof:1.38,front:.75,back:.84,waist:.91,kind:'gt'},
 mid:{name:'Vortex Supercar',L:2.31,W:1.07,ax:1.45,rad:.37,hood:.75,tail:.90,cab:[-1.50,-.90,-.30,.70],roof:1.23,front:.80,back:.92,waist:.86,kind:'mid'},
 hyper:{name:'Spectre Hypercar',L:2.48,W:1.13,ax:1.57,rad:.39,hood:.72,tail:.92,cab:[-1.76,-.94,.06,1.02],roof:1.16,front:.69,back:.99,waist:.83,kind:'hyper'},
 classic:{name:'Classic GT',L:2.46,W:.96,ax:1.47,rad:.36,hood:.91,tail:.89,cab:[-1.62,-1.05,-.48,.34],roof:1.54,front:.73,back:.80,waist:.94,kind:'classic'},
 track:{name:'Track RS',L:2.34,W:1.10,ax:1.49,rad:.39,hood:.77,tail:.85,cab:[-1.42,-.78,-.10,.86],roof:1.30,front:.82,back:.87,waist:.86,kind:'track'},
 sedan:{name:'Sport Sedan',L:2.53,W:1.00,ax:1.58,rad:.36,hood:.97,tail:.94,cab:[-1.78,-1.13,.38,1.28],roof:1.61,front:.79,back:.82,waist:.94,kind:'sedan'},
 suv:{name:'Sport SUV',L:2.50,W:1.12,ax:1.55,rad:.41,hood:1.22,tail:1.30,cab:[-2.10,-1.66,.45,1.37],roof:1.96,front:.88,back:.94,waist:.98,kind:'suv'}
};
window.formaModels=models;
const cvs=document.createElement('canvas');
let gl;
try{gl=cvs.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true,premultipliedAlpha:false});}catch{}
if(!gl)return;
const VS=`attribute vec3 position; attribute vec3 normal; attribute vec3 color; attribute vec2 material;
uniform float azimuth,elevation,scale,aspect,vertical; varying vec3 vP,vN,vC; varying vec2 vM;
void main(){vP=position;vN=normal;vC=color;vM=material;float a=cos(azimuth),b=sin(azimuth),ce=cos(elevation),se=sin(elevation);
float d=position.x*a+position.z*b;float y=position.y-.76; float x=position.x*b-position.z*a;
float dep=d*ce+y*se;float w=10.0-dep;float yy=y*ce-d*se;
gl_Position=vec4(x*scale/aspect,yy*scale+vertical*w,1.083333*w-2.083333,w);}`;
const FS=`precision mediump float;varying vec3 vP,vN,vC; varying vec2 vM;uniform vec3 eye;
void main(){vec3 n=normalize(vN);vec3 v=normalize(eye-vP); if(dot(n,v)<0.0)n=-n;
vec3 l=normalize(vec3(.35,.94,.3));vec3 l2=normalize(vec3(-.73,.45,-.52)); float d=max(0.,dot(n,l)),d2=max(0.,dot(n,l2));
vec3 r=reflect(-v,n);float f=pow(1.-max(0.,dot(v,n)),3.0);float rough=vM.x;float metal=vM.y;
float strip=exp(-pow((r.y-.60)*5.,2.))*smoothstep(-.65,-.10,r.z);float strip2=exp(-pow((r.y-.20)*8.,2.))*smoothstep(.05,.5,r.x);
float hi=pow(max(0.,dot(n,normalize(l+v))),mix(95.,9.,rough));float light=0.31+0.81*d+0.21*d2;
vec3 col=vC*light;col+=mix(vec3(.99,.97,.94),vC,metal*.60)*(hi*.52+strip*.34*(1.-rough)+strip2*.20*(1.-rough));col+=vec3(.22,.29,.36)*f*(.25+metal*.28);col=mix(col,vC,step(1.5,metal)*.75);gl_FragColor=vec4(clamp(col,0.,1.),1.);}`;
function shader(kind,src){let x=gl.createShader(kind);gl.shaderSource(x,src);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x}
let program;
try{program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,VS));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,FS));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));}catch(e){console.warn('3D unavailable',e);return}
const at={};for(const n of ['position','normal','color','material'])at[n]=gl.getAttribLocation(program,n);
const un={};for(const n of ['azimuth','elevation','scale','aspect','vertical','eye'])un[n]=gl.getUniformLocation(program,n);
const buffer=gl.createBuffer();let data=[],currentData=null,cacheKey='';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const hex=c=>{const v=parseInt(c.replace('#',''),16);return [(v>>16)/255,((v>>8)&255)/255,(v&255)/255]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((x,i)=>x-b[i]),norm=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)};
function vtx(p,n,m){data.push(...p,...n,...m.c,m.r,m.m)}
function tri(a,b,c,m,na,nb,nc){const n=norm(cross(sub(b,a),sub(c,a)));vtx(a,na||n,m);vtx(b,nb||n,m);vtx(c,nc||n,m)}
function quad(a,b,c,d,m){tri(a,b,c,m);tri(a,c,d,m)}
function material(c,r=.31,m=.35){return {c:hex(c),r,m}}
function sample(pts,t){if(t<=pts[0][0])return pts[0][1];if(t>=pts.at(-1)[0])return pts.at(-1)[1];let slope=i=>{let a=pts[Math.max(0,i-1)],b=pts[i],c=pts[Math.min(pts.length-1,i+1)];if(i===0)return (c[1]-b[1])/(c[0]-b[0]);if(i===pts.length-1)return (b[1]-a[1])/(b[0]-a[0]);let m=(b[1]-a[1])/(b[0]-a[0]),n=(c[1]-b[1])/(c[0]-b[0]);return m*n<=0?0:2*m*n/(m+n)};for(let i=0;i<pts.length-1;i++){let a=pts[i],b=pts[i+1];if(t<=b[0]){let h=b[0]-a[0],u=(t-a[0])/h,u2=u*u,u3=u2*u;return (2*u3-3*u2+1)*a[1]+(u3-2*u2+u)*h*slope(i)+(-2*u3+3*u2)*b[1]+(u3-u2)*h*slope(i+1)}}return pts.at(-1)[1]}
function grid(fn,U,V,mat,flip=false){let ps=[],ns=[];for(let i=0;i<=U;i++){ps[i]=[];ns[i]=[];for(let j=0;j<=V;j++)ps[i][j]=fn(i/U,j/V)}
for(let i=0;i<=U;i++)for(let j=0;j<=V;j++){let du=sub(ps[Math.min(U,i+1)][j],ps[Math.max(0,i-1)][j]),dv=sub(ps[i][Math.min(V,j+1)],ps[i][Math.max(0,j-1)]);let n=norm(cross(du,dv));ns[i][j]=flip?n.map(v=>-v):n}
for(let i=0;i<U;i++)for(let j=0;j<V;j++){let a=ps[i][j],b=ps[i+1][j],c=ps[i+1][j+1],d=ps[i][j+1],na=ns[i][j],nb=ns[i+1][j],nc=ns[i+1][j+1],nd=ns[i][j+1];let m=typeof mat==='function'?mat((i+.5)/U,(j+.5)/V):mat;tri(a,b,c,m,na,nb,nc);tri(a,c,d,m,na,nc,nd)}}
function ellipsoid(center,scale,m,segments=24){grid((u,v)=>{let a=u*Math.PI*2,b=(v-.5)*Math.PI;return [center[0]+scale[0]*Math.cos(a)*Math.cos(b),center[1]+scale[1]*Math.sin(b),center[2]+scale[2]*Math.sin(a)*Math.cos(b)]},segments,12,m)}
function cyl(x,y,z,r1,r2,width,m,side){grid((u,v)=>{let t=u*2*Math.PI,r=mix(r1,r2,v);return [x+r*Math.cos(t),y+r*Math.sin(t),z+side*width*v]},48,4,m)}
function box(x1,x2,y1,y2,z1,z2,m){let p=(x,y,z)=>[x,y,z];quad(p(x1,y1,z1),p(x1,y2,z1),p(x1,y2,z2),p(x1,y1,z2),m);quad(p(x2,y1,z1),p(x2,y2,z1),p(x2,y2,z2),p(x2,y1,z2),m);quad(p(x1,y2,z1),p(x2,y2,z1),p(x2,y2,z2),p(x1,y2,z2),m);quad(p(x1,y1,z1),p(x2,y1,z1),p(x2,y1,z2),p(x1,y1,z2),m);quad(p(x1,y1,z1),p(x2,y1,z1),p(x2,y2,z1),p(x1,y2,z1),m);quad(p(x1,y1,z2),p(x2,y1,z2),p(x2,y2,z2),p(x1,y2,z2),m)}
function mesh(s){
data=[];let a=models[s.body]||models.coupe,L=a.L,W=a.W,rad=a.rad+(s.size-21)*.015,ride=s.height*.047,base=(a.kind==='suv'?.44:.22)+ride;
let paint=material(s.paint,s.finish==='Matte'?.85:s.finish==='Gloss'?.13:.26,s.finish==='Matte'?.08:.60);
let black=material('#151820',.77,.06),rubber=material('#24272b',.91,.01),tread=material('#14161a',.94,.01),metal=material(s.rim,.27,.85),brake=material('#40454d',.78,.56),caliper=material('#d64c39',.31,.25),trim=material('#20262e',.31,.44),lamps=material(s.lights?'#ebfeff':'#92b3c5',.21,1.8),tail=material('#ed3949',.19,1.8);
let glass=material(s.tint>70?'#14232e':s.tint>35?'#293f50':'#456577',.12,.55),roof=s.roof?material('#202733',.15,.5):paint;
const topProfile=[[-1,a.tail-.12],[-.91,a.tail],[-.68,a.tail+.055],[-.38,mix(a.tail,a.hood,.3)],[-.1,mix(a.tail,a.hood,.6)],[.36,a.hood+.08],[.65,a.hood+.055],[.83,a.hood-.02],[1,a.hood-.20]];
const widthProfile=[[-1,a.back*.82],[-.92,a.back],[(-a.ax/L),1.02],[-.32,a.waist],[-.06,a.waist*.96],[.24,a.waist],[a.ax/L,1],[.85,.96],[.96,a.front],[1,a.front*.79]];
function width(x){return W*sample(widthProfile,x/L)}
function top(x){return sample(topProfile,x/L)+ride}
function bottom(x){let dis=Math.min(Math.abs(x-a.ax),Math.abs(x+a.ax)),arc=rad+.050;return dis<arc?Math.max(base,rad+Math.sqrt(arc*arc-dis*dis)+.025):base+(.04*Math.pow(Math.abs(x/L),8))}
function point(x,t,side,offset=0){const w=width(x),y=top(x),lo=Math.min(y-.055,bottom(x)),h=y-lo;let z=sample([[0,.89],[.12,.96],[.32,1.00],[.48,1.01],[.62,.98],[.74,.85],[.87,.57],[1,0]],t)*w;
let yp=lo+h*sample([[0,0],[.12,.11],[.32,.35],[.48,.66],[.62,.88],[.74,.965],[.87,.995],[1,1]],t);
if(t>.65){let f=Math.exp(-Math.pow((Math.abs(x)-a.ax)/.38,2));yp+=.065*f*Math.sin((t-.65)/.35*Math.PI)}
return [x,yp+offset*(t>.64?1:.3),(z+offset*(t<.82?1:.3))*side]}
for(const side of [-1,1]){
grid((u,v)=>point(mix(-L,L,u),v,side),116,34,paint);
for(const end of [-1,1])grid((u,v)=>{let p=point(end*L,u,side);return [p[0],mix(base+.04,p[1],v),p[2]]},40,5,paint);
// sculpted lower side rocker, fitted to wheel arches.
grid((u,v)=>point(mix(-a.ax+rad+.08,a.ax-rad-.06,u),mix(.01,.08,v),side,.020),35,4,trim);
if(a.kind==='mid'||a.kind==='hyper'||a.kind==='track'){
grid((u,v)=>{let x=mix(-a.ax+rad*.9,-.20,u),lo=.18+.15*u,hi=.60-.27*u;return point(x,mix(lo,hi,v),side,.016)},28,9,black);
grid((u,v)=>{let x=mix(-a.ax+rad*.94,-.19,u);return point(x,.60-.27*u+v*.021,side,.020)},25,3,paint);
}
// Front tapered LED assembly, wrapping over the fender rather than a rectangle.
grid((u,v)=>{let x=mix(L*.70,L*.984,u),low=.64+.025*Math.sin(u*Math.PI)-.115*u,high=low+.09*(.45+.55*Math.sin(u*Math.PI));return point(x,mix(low,high,v),side,.011)},25,7,trim);
grid((u,v)=>{let x=mix(L*.72,L*.984,u),low=.67-.097*u;return point(x,low+v*.021,side,.020)},28,4,lamps);
if(a.kind==='hyper'||a.kind==='track')grid((u,v)=>{let x=mix(L*.25,L*.64,u),j=.85+.016*Math.sin(u*Math.PI);return point(x,j+v*.055,side,.018)},20,5,trim);
if(a.kind==='classic'){let px=L*.87,p=point(px,.72,side);ellipsoid([p[0]+.018,p[1]+.013,p[2]],[.096,.035,.088],lamps,26)}
// Rear blade lamps.
grid((u,v)=>{let x=mix(-L*.995,-L*.86,u);return point(x,.60+.12*u+v*.047,side,.018)},18,4,tail);
// Door seams and handles.
for(const x of (a.kind==='suv'||a.kind==='sedan'? [-1.25,-.23,.88]:[-.83,.78]))grid((u,v)=>point(x+.055*u+v*.014,mix(.13,.60,u),side,.008),20,2,trim);
for(const x of (a.kind==='sedan'||a.kind==='suv'?[-.9,.3]:[-.60]))grid((u,v)=>point(x+u*.20,.54+v*.014,side,.012),8,2,trim);
// Front lip and rear diffuser.
grid((u,v)=>point(mix(L*.875,L,u),mix(0,.11,v),side,.016),18,4,black);
grid((u,v)=>point(mix(-L,-L*.86,u),mix(0,.10,v),side,.016),18,4,black);
}
// Front/rear fascia thin sculpted trapezoid accent integrated into its end.
let frontW=width(L),backW=width(-L),fhi=top(L),rhi=top(-L);
if(fhi>base+.14){let fgrill=(u,v)=>{let z=mix(-frontW*.74,frontW*.74,u),shape=1-.30*Math.pow(Math.abs(u-.5)*2,3),low=base+.06,hi=mix(low,fhi-.075,shape);return[L+.009,mix(low,hi,v),z]};grid(fgrill,32,8,black);
if(a.kind==='hyper'||a.kind==='track'){grid((u,v)=>[L+.02,base+.035+v*.035,mix(-frontW,frontW,u)],32,3,trim);for(let side of [-1,1])grid((u,v)=>[L+.018,base+.07+v*.15,side*(frontW*.12+u*frontW*.09)],6,6,paint)}
else for(let row=0;row<3;row++)grid((u,v)=>{let p=fgrill(.08+.84*u,(row+1)*.22+v*.035);p[0]+=.007;return p},22,2,trim);
}
if(rhi>base+.14){grid((u,v)=>[-L-.012,mix(base+.055,Math.min(base+.22,rhi-.1),v),mix(-backW*.74,backW*.74,u)],24,5,black);grid((u,v)=>[-L-.017,rhi-.085+v*.032,mix(-backW*.89,backW*.89,u)],36,4,tail)}
if(rhi>base+.14){for(let z of [-.32,0,.32])box(-L-.04,-L+.035,base+.045,base+.16,z-.014,z+.014,trim);for(const side of [-1,1]){let zz=side*backW*.62,yy=base+.11;grid((u,v)=>{let th=u*Math.PI*2,rr=.062+.025*v;return[-L-.035,yy+rr*Math.sin(th),zz+rr*Math.cos(th)]},32,5,material('#a7adb3',.28,.85));grid((u,v)=>{let th=u*Math.PI*2,rr=.062*v;return[-L-.027,yy+rr*Math.sin(th),zz+rr*Math.cos(th)]},24,4,black)}}
// Low, continuously curved glass canopy and painted roof surface.
const [c0,c1,c2,c3]=a.cab,roofH=a.roof+ride;
const cabHeight=[[c0,0],[c0+(c1-c0)*.45,.53],[c1,.99],[mix(c1,c2,.48),1],[c2,.98],[c2+(c3-c2)*.48,.65],[c3,0]];
const cwidth=[[c0,.72],[c1,.64],[c2,.65],[c3,.77]];
function canopy(x,t,side,off=0){let b=top(x)+.005,hh=(roofH-b)*sample(cabHeight,x);let w=W*sample(cwidth,x);let angle=t*Math.PI/2;return[x,b+hh*Math.sin(angle)+off,(w*Math.cos(angle)+off*.35)*side]}
for(const side of [-1,1]){
grid((u,v)=>canopy(mix(c0,c3,u),v,side),76,28,(u,v)=>{let x=mix(c0,c3,u);if(v>.63&&x>=c1-.05&&x<=c2+.045)return roof;return glass});
grid((u,v)=>canopy(mix(c0,c3,u),v*.035,side,.010),74,2,trim);
grid((u,v)=>{let x=mix(c0,c1,u);return canopy(x,clamp(.02+.64*u+.025*v),side,.010)},24,3,roof);
grid((u,v)=>{let x=mix(c2,c3,u);return canopy(x,clamp(.66-.64*u+.025*v),side,.010)},24,3,roof);
if(a.kind==='sedan'||a.kind==='suv')grid((u,v)=>canopy(mix(c1*.4,c1*.4+.05,u),v*.65,side,.013),4,20,trim);
let mx=c3-.23,my=top(mx)+.08;ellipsoid([mx,my,side*(width(mx)*.98+.06)],[.145,.062,.105],roof,22);box(mx-.045,mx+.025,my-.06,my-.015,side>0?width(mx)*.82:-width(mx)*1.05,side>0?width(mx)*1.05:-width(mx)*.82,trim);
}
if(s.stripe){let white=material('#e5e8e3',.37,.22);for(const side of [-1,1])for(const seg of [[-L,c0],[c3,L]])grid((u,v)=>point(mix(...seg,u),.95+.043*v,side,.013),40,4,white);for(const side of [-1,1])grid((u,v)=>canopy(mix(c1,c2,u),.95+.049*v,side,.016),32,4,white)}
if(s.spoiler){let y=top(-L*.86)+.21+(a.kind==='track'?.13:0),x=-L*.86;for(const side of [-1,1])box(x-.04,x+.06,top(x)-.025,y,side>0?.48:-.55,side>0?.55:-.48,trim);grid((u,v)=>[x-.23+.38*u,y+.035*Math.sin(Math.PI*u)+.035*Math.pow(Math.abs(v-.5)*2,2),mix(-W*.96,W*.96,v)],18,30,roof);for(const side of [-1,1])box(x-.24,x+.15,y-.06,y+.08,side>0?W*.95:-W*.985,side>0?W*.985:-W*.95,trim)}
// Tires with curved sidewalls and nested rim, brake discs and full-depth spokes.
for(const ax of [-a.ax,a.ax])for(const side of [-1,1]){
let z=side*(W*.89),w=.29+(a.kind==='hyper'?.05:0),out=z+side*w*.5,inner=z-side*w*.5;
grid((u,v)=>{let theta=u*Math.PI*2;let rz=sample([[0,.77],[.12,.91],[.28,1],[.70,1],[.88,.91],[1,.77]],v)*rad;return [ax+rz*Math.cos(theta),rad+rz*Math.sin(theta),mix(inner,out,v)]},64,20,rubber);
for(let t of [.32,.45,.55,.68])grid((u,v)=>{let th=u*Math.PI*2,r=rad+.0008;return [ax+r*Math.cos(th),rad+r*Math.sin(th),mix(inner,out,t+(v-.5)*.011)]},64,2,tread);
let ro=rad*.79;
cyl(ax,rad,out-side*.024,ro*.98,ro*.78,.025,metal,side);
cyl(ax,rad,out-side*.055,ro*.91,0,.001,brake,side);
cyl(ax,rad,out-side*.04,ro*.61,ro*.54,.004,material('#82878b',.58,.58),side);
ellipsoid([ax+.56*ro,rad+.08,out-side*.030],[.07,.12,.028],caliper,18);
let n=s.wheel==='Aero'?5:s.wheel==='Classic'?6:10,sw=s.wheel==='Mesh'?.075:.17;
for(let i=0;i<n;i++){let angle=i*2*Math.PI/n;let sp=(r,t)=>[ax+r*Math.cos(t),rad+r*Math.sin(t),out+side*.007];quad(sp(ro*.20,angle-sw),sp(ro*.95,angle-sw*.38),sp(ro*.95,angle+sw*.38),sp(ro*.20,angle+sw),metal)}
cyl(ax,rad,out,ro*.24,0,.028,metal,side);cyl(ax,rad,out+side*.03,ro*.09,0,.007,trim,side);
}
return new Float32Array(data);
}
window.formaRender3D=(ctx,W,H,s,az,elev,zoom)=>{
 try{
const key=JSON.stringify(s);if(key!==cacheKey||!currentData){currentData=mesh(s);cacheKey=key;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,currentData,gl.STATIC_DRAW)}
const d=Math.min(devicePixelRatio||1,1.75),w=Math.max(1,Math.round(W*d)),h=Math.max(1,Math.round(H*d));if(cvs.width!==w||cvs.height!==h){cvs.width=w;cvs.height=h}
gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
let off=0;for(let [name,n] of [['position',3],['normal',3],['color',3],['material',2]]){gl.enableVertexAttribArray(at[name]);gl.vertexAttribPointer(at[name],n,gl.FLOAT,false,44,off);off+=n*4}
let scale=Math.min(W/6.0,H/3.05)*zoom;gl.uniform1f(un.azimuth,az);gl.uniform1f(un.elevation,elev);gl.uniform1f(un.scale,scale*20/H);gl.uniform1f(un.aspect,W/H);gl.uniform1f(un.vertical,-.02);gl.uniform3f(un.eye,Math.cos(az)*10*Math.cos(elev),.76+Math.sin(elev)*10,Math.sin(az)*10*Math.cos(elev));gl.drawArrays(gl.TRIANGLES,0,currentData.length/11);
let gy=H*.51+.76*Math.cos(elev)*scale;ctx.save();ctx.translate(W/2,gy);ctx.scale(scale*(Math.abs(Math.sin(az))*2.33+Math.abs(Math.cos(az))*1.03),scale*(.19+.64*Math.sin(elev)));let sh=ctx.createRadialGradient(0,0,0,0,0,1);sh.addColorStop(0,'rgba(0,0,0,.65)');sh.addColorStop(.60,'rgba(0,0,0,.35)');sh.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=sh;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore();ctx.drawImage(cvs,0,0,W,H);return true;
 }catch(e){console.warn('3D render fallback',e);return false}
}
})();

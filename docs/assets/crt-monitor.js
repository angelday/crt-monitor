// <crt-monitor> 1.0.0 (57a2f47)
// CRTDisplayKit 0.3.0 (070d686)
// Renderer reproducing VICE 3.10's VIC-II PAL CRT emulation, https://vice-emu.sourceforge.io/
// WebGL 2 adaptation of MAME 0.289's CRT-Geom Deluxe shaders, GPL-2.0-or-later, https://github.com/mamedev/mame
// Copyright (C) 2010-2012 cgwg, Themaister and DOLLS (vertex shader)
// Copyright (C) 2010-2016 cgwg, Themaister and DOLLS (fragment shader)
var Re=new WeakMap,Y=class extends Error{constructor(e,t,r={}){super(`${e}: ${t}`),this.name="C64ImportError",this.domain=e,this.code=t,this.details=Object.freeze({...r})}};function k(e,t,r){throw new Y(e,t,r)}function G({r:e,g:t,b:r}){return e<<16|t<<8|r}function Ke(e){return(!e||![e.r,e.g,e.b].every(t=>Number.isInteger(t)&&t>=0&&t<=255))&&k("mapping","invalidRGBColor"),Object.freeze({r:e.r,g:e.g,b:e.b})}var Ct=Object.freeze([0,16777215,11484248,8319958,11157749,6477106,2899436,16777030,12018462,7820032,15629205,6447714,9737364,12058502,7570943,13487565].map(e=>Object.freeze({r:e>>16,g:e>>8&255,b:e&255}))),ja=Object.freeze(["black","white","red","cyan","purple","green","blue","yellow","orange","brown","light red","dark gray","gray","light green","light blue","light gray"]),De=Object.freeze({maximumPixelCount:16777216,maximumDimension:16384});function An(e,t){(!Number.isSafeInteger(e)||!Number.isSafeInteger(t)||e<=0||t<=0)&&k("preparation","invalidDimensions",{width:e,height:t});let r=e*t*4;return Number.isSafeInteger(r)||k("preparation","dimensionOverflow",{width:e,height:t}),r}function we(e,t,r=De){(r===null||typeof r!="object"||Array.isArray(r))&&k("preparation","invalidLimits");let n={maximumPixelCount:r.maximumPixelCount??De.maximumPixelCount,maximumDimension:r.maximumDimension??De.maximumDimension};(!Number.isSafeInteger(n.maximumPixelCount)||!Number.isSafeInteger(n.maximumDimension)||n.maximumPixelCount<=0||n.maximumDimension<=0)&&k("preparation","invalidLimits");let i=An(e,t);return(e>n.maximumDimension||t>n.maximumDimension||i/4>n.maximumPixelCount)&&k("preparation","imageTooLarge",{width:e,height:t,...n}),i}function Ht(e,t="preparation"){return!(e instanceof Uint8Array)&&!(e instanceof Uint8ClampedArray)&&k(t,"invalidByteBuffer"),e}function hr(e,t){Array.isArray(t)||k("mapping","invalidMappings");let r=new Set(e.map(G)),n=new Set,i=new Map;for(let o of t){let a=Ke(o.sourceColor),s=G(a),c=o.targetIndex;r.has(s)||k("mapping","missingSourceColor",{sourceColor:a}),(!Number.isInteger(c)||c<0||c>15)&&k("mapping","invalidTargetIndex",{targetIndex:c}),i.has(s)&&k("mapping","duplicateSourceColor",{sourceColor:a}),n.has(c)&&k("mapping","duplicateTargetIndex",{targetIndex:c}),i.set(s,c),n.add(c)}for(let o of e)i.has(G(o))||k("mapping","missingSourceColor",{sourceColor:o});return i}var zi=16777216,qr=16384,Si=Object.freeze(["2x","3x"]),gr="2x";function Yt(e){if(!Si.includes(e))throw new RangeError(`unsupported output: ${e}`);return e}function On(e,t){if(!Number.isSafeInteger(e)||!Number.isSafeInteger(t)||e<=0||t<=0)throw new RangeError("image dimensions must be positive safe integers");if(e>qr||t>qr||e*t>zi)throw new RangeError("Canvas dimensions exceed 16,384 per side or 16,777,216 pixels")}function Ri({width:e,height:t,indices:r}){if(On(e,t),!(r instanceof Uint8Array))throw new TypeError("indices must be a Uint8Array");if(r.length!==e*t)throw new RangeError(`expected ${e*t} color indices, got ${r.length}`);let n=new Uint8Array(r);for(let i=0;i<n.length;i++)if(n[i]>15)throw new RangeError(`invalid C64 color index ${n[i]} at offset ${i}`);return Object.freeze({width:e,height:t,indices:n})}function ji(e,{palette:t,width:r,height:n,transparentPixels:i}){let o=Ri(e);if(i!==void 0&&i.length!==o.indices.length)throw new RangeError("pixel transparency mask must match the input raster");let a=r*4,s=new Uint8ClampedArray(a*n);for(let c=0;c<n;c++){let u=Math.floor((c+.5)*o.height/n),d=c*a;for(let l=0;l<r;l++){let g=u*o.width+Math.floor((l+.5)*o.width/r),m=d+l*4;if(i?.[g])continue;let h=t[o.indices[g]];s[m]=h[0],s[m+1]=h[1],s[m+2]=h[2],s[m+3]=255}}return{width:r,height:n,rgba:s}}function ki({width:e,height:t,rgba:r},{width:n,height:i,adjust:o=null}){let a=n*4,s=new Uint8ClampedArray(a*i);for(let c=0;c<i;c++){let u=Math.floor((c+.5)*t/i),d=c*a;for(let l=0;l<n;l++){let g=(u*e+Math.floor((l+.5)*e/n))*4,m=d+l*4;o?o(r[g],r[g+1],r[g+2],s,m):(s[m]=r[g],s[m+1]=r[g+1],s[m+2]=r[g+2]),s[m+3]=r[g+3]}}return{width:n,height:i,rgba:s}}var En=Object.freeze({brightness:{min:0,max:200,scale:10,offset:0},contrast:{min:0,max:200,scale:10,offset:0},saturation:{min:0,max:200,scale:10,offset:0},tint:{min:-25,max:25,scale:40,offset:1e3},gamma:{min:0,max:4,scale:1e3,offset:0},blur:{min:0,max:100,scale:10,offset:0},scanlineShade:{min:0,max:100,scale:10,offset:0},oddLineOffset:{min:-50,max:50,scale:20,offset:1e3}}),qt=Object.freeze({brightness:100,contrast:125,saturation:125,tint:0,gamma:1,blur:50,scanlineShade:75,oddLineOffset:-12.5,uOnlyDelayLine:!1}),Pi=1250,Cn=Object.freeze({"vicii-normal":"8565","vicii-first":"6569R1"});function Li(e={}){if(e===null||typeof e!="object"||Array.isArray(e))throw new TypeError("VICE settings must be an object");for(let r of Object.keys(e))if(!Object.hasOwn(qt,r))throw new TypeError(`unknown VICE setting: ${r}`);let t={...qt,...e};for(let[r,n]of Object.entries(En)){let i=t[r];if(typeof i!="number"||!Number.isFinite(i)||i<n.min||i>n.max)throw new RangeError(`VICE ${r} must be a finite number from ${n.min} through ${n.max}`)}if(typeof t.uOnlyDelayLine!="boolean")throw new TypeError("VICE uOnlyDelayLine must be a Boolean");return Object.freeze(t)}var In="vicii-normal";function Di(e){if(!Object.hasOwn(Cn,e))throw new RangeError("chipRevision must be vicii-normal or vicii-first");return e}function br(e,t){let r=Cn[t];if(!r)throw new RangeError("chipRevision must be vicii-normal or vicii-first");let n={oddLinePhase:Pi,uOnlyDelayLine:e.uOnlyDelayLine,model:r};for(let[i,o]of Object.entries(En))n[i]=Math.round(o.offset+e[i]*o.scale);return n}var Mn=Object.freeze({brightness:Object.freeze({min:.1,max:2,step:.01}),contrast:Object.freeze({min:.1,max:2,step:.05}),saturation:Object.freeze({min:0,max:4,step:.01}),maskStrength:Object.freeze({min:0,max:1,step:.05}),maskBrightBoost:Object.freeze({min:0,max:1,step:.05}),spotSize:Object.freeze({min:.1,max:.5,step:.01}),spotGrowth:Object.freeze({min:0,max:.4,step:.01}),rasterBloom:Object.freeze({min:0,max:.1,step:.001}),halation:Object.freeze({min:0,max:.3,step:.01}),blurWidth:Object.freeze({min:.1,max:8,step:.1}),radius:Object.freeze({min:.5,max:10,step:.1}),crtGamma:Object.freeze({min:.7,max:4,step:.05})}),ct=Object.freeze({curvature:!1,brightness:1,contrast:1,saturation:1,maskStrength:.4,maskBrightBoost:.4,spotSize:.3,spotGrowth:.1,rasterBloom:.01,halation:.1,blurWidth:2,radius:3.5,crtGamma:2.4});function Tn(e={}){if(e===null||typeof e!="object"||Array.isArray(e))throw new TypeError("CRT-Geom Deluxe settings must be an object");for(let r of Object.keys(e))if(!Object.hasOwn(ct,r))throw new TypeError(`unknown CRT-Geom Deluxe setting: ${r}`);let t={...ct,...e};for(let[r,n]of Object.entries(Mn)){let i=t[r];if(typeof i!="number"||!Number.isFinite(i)||i<n.min||i>n.max)throw new RangeError(`CRT-Geom Deluxe ${r} must be a finite number from ${n.min} through ${n.max}`)}if(typeof t.curvature!="boolean")throw new TypeError("CRT-Geom Deluxe curvature must be a Boolean");return Object.freeze(t)}function Ui(e){return Object.keys(Mn).every(t=>["brightness","contrast","saturation"].includes(t)||e[t]===ct[t])}var Ni="crtGeomDeluxe",zn=e=>Ni+e[0].toUpperCase()+e.slice(1),Xt=Object.freeze(Object.fromEntries(Object.keys(ct).map(e=>[zn(e),e]))),vr=Object.freeze({chipRevision:In,...qt,...Object.fromEntries(Object.entries(Xt).map(([e,t])=>[e,ct[t]]))});function bt(e={}){if(e===null||typeof e!="object"||Array.isArray(e))throw new TypeError("settings must be an object");let t={},r={},n=In;for(let[i,o]of Object.entries(e))i==="chipRevision"?n=Di(o):Object.hasOwn(Xt,i)?r[Xt[i]]=o:t[i]=o;return Object.freeze({chipRevision:n,...Li(t),...Object.fromEntries(Object.entries(Tn(r)).map(([i,o])=>[zn(i),o]))})}function Xr(e){return Object.fromEntries(Object.keys(qt).map(t=>[t,e[t]]))}function Qt(e){return Object.freeze(Object.fromEntries(Object.entries(Xt).map(([t,r])=>[r,e[t]])))}var y=Math.fround,qe=Math.fround(.93650794);function wr(e,t,r,n,i=qe){let o=Math.trunc(e*r/2),a=Math.trunc(t*r/2);return n==="off"?{width:o,height:a}:{width:Math.ceil(y(o*i)),height:a}}function $r(e,t,r){let n=Math.min(r,Math.max(0,Math.ceil(y(e-.5)))),i=Math.min(r,Math.max(n,Math.ceil(y(t-.5))));return{first:n,count:i-n}}function Bi(e,t,r,n,i,o,a){let s=r*o,c=n*o,u=y(r/n),d=y(y(e/t)*a),l=1,g=1;i==="true"&&(d<u?l=y(d/u):g=y(u/d));let m=y(y(s*y(1-l))/2),h=y(y(s*y(1+l))/2),p=y(y(c*y(1-g))/2),b=y(y(c*y(1+g))/2),w=(M,C,A,T,S)=>{let j=y(y(M-C)/y(A-C));return y(y(y(.5+y(j*(T-1)))/T)*S)};return{width:s,height:c,columns:$r(m,h,s),rows:$r(p,b,c),textureX:M=>w(y(M+.5),m,h,r,e),textureY:M=>w(y(M+.5),p,b,n,t)}}var at=y(1/3),vt=y(1/3),ar=[y(y(12-y(9*at))-y(6*vt)),y(y(-18+y(12*at))+y(6*vt)),y(6-y(2*at))],Bt=[y(-at-y(6*vt)),y(y(6*at)+y(30*vt)),y(y(-12*at)-y(48*vt)),y(y(8*at)+y(24*vt))];function _t(e){let t=Math.abs(e);if(t<1)return y(y(y(y(y(y(ar[0]*t)*t)*t)+y(y(ar[1]*t)*t))+ar[2])/6);if(t<2){let r=y(y(y(Bt[0]*t)*t)*t);return y(y(y(y(r+y(y(Bt[1]*t)*t))+y(Bt[2]*t))+Bt[3])/6)}return 0}function Kr(e,t){let r=new Int32Array(e.length*4),n=new Float32Array(e.length*4);return e.forEach((i,o)=>{let a=y(i+.5),s=Math.floor(a),c=y(a-s),u=[_t(y(c+1)),_t(c),_t(y(1-c)),_t(y(2-c))],d=y(y(y(u[0]+u[1])+u[2])+u[3]);for(let l=0;l<4;l++)r[o*4+l]=Math.min(Math.max(s-2+l,0),t-1),n[o*4+l]=y(u[l]/d)}),{index:r,weight:n}}var Vt=Float32Array.from({length:256},(e,t)=>y(t/255));function sr(e){return Math.round(y(255*Math.min(1,Math.max(0,e))))}function Sn(e,t,r){if(!Number.isSafeInteger(r)||r<1)throw new RangeError(`invalid device scale: ${r}`);return e===2&&t==="off"&&r===1}function yr(e,t,r,n=1,i=qe){let o=wr(e.width,e.height,t,r,i),a=Bi(e.width,e.height,o.width,o.height,r,n,i),{columns:s,rows:c}=a,u=s.count===0||c.count===0;return{width:a.width,height:a.height,columns:s,rows:c,columnTaps:u?null:Kr(Array.from({length:s.count},(d,l)=>a.textureX(s.first+l)),e.width),rowTaps:u?null:Kr(Array.from({length:c.count},(d,l)=>a.textureY(c.first+l)),e.height)}}function xt(e,t,r,n=1,i=qe){if(Sn(t,r,n))return e;let{width:o,height:a,columns:s,rows:c,columnTaps:u,rowTaps:d}=yr(e,t,r,n,i),l=new Uint8ClampedArray(o*a*4);if(s.count===0||c.count===0)return{width:o,height:a,rgba:l};let g=s.count,m=e.rgba,h=new Float32Array(e.height*g*3);for(let p=0;p<e.height;p++){let b=p*e.width*4,w=p*g*3;for(let M=0;M<g;M++,w+=3){let C=0,A=0,T=0;for(let S=M*4;S<M*4+4;S++){let j=u.weight[S],re=b+u.index[S]*4;C=y(C+y(j*Vt[m[re]])),A=y(A+y(j*Vt[m[re+1]])),T=y(T+y(j*Vt[m[re+2]]))}h[w]=C,h[w+1]=A,h[w+2]=T}}for(let p=0;p<c.count;p++){let b=((c.first+p)*o+s.first)*4;for(let w=0;w<g;w++,b+=4){let M=0,C=0,A=0;for(let T=p*4;T<p*4+4;T++){let S=d.weight[T],j=(d.index[T]*g+w)*3;M=y(M+y(S*h[j])),C=y(C+y(S*h[j+1])),A=y(A+y(S*h[j+2]))}l[b]=sr(M),l[b+1]=sr(C),l[b+2]=sr(A),l[b+3]=255}}return{width:o,height:a,rgba:l}}var ot=Math.fround,cr=Object.freeze({square:1,c64:qe,"amiga-pal":ot(7.375/7.09379),"amiga-ntsc":ot(6/7),snes:ot(8/7),"mega-drive":ot(32/35),"neo-geo":ot(45/44),vga:ot(5/6)}),xr="auto";function Rn(e,t){return e!=="auto"?e:t==="c64"?"c64":"square"}function Zt(e,t){let r=Rn(e,t);if(typeof r=="string"&&Object.hasOwn(cr,r))return cr[r];let n=typeof r=="number"?ot(r):NaN;if(!Number.isFinite(n)||n<.25||n>4)throw new RangeError(`pixel aspect must be auto, ${Object.keys(cr).join(", ")}, or a number from 0.25 through 4`);return n}function _i(e){return Yt(e)==="2x"?2:3}function Ar(e,{width:t,height:r},n,i=qe){let o=_i(e),a=n&&i!==1?"true":"off";return{scale:o,aspectMode:a,pixelAspect:i,...wr(2*t,2*r,o,a,i)}}var R=Math.fround,We=e=>Math.fround(Number(e)),H=(e,t,r,n,i,o)=>({luminance:e,evenAngle:t,evenAmplitude:r,oddAngle:n,oddAmplitude:i,sign:o}),Hr=[H("0.000","0","0.000","0","0.000",0),H("1.000","0","0.000","0","0.000",0),H("0.306","89.00","0.202","102.00","0.232",1),H("0.639","89.25","0.191","101.75","0.228",-1),H("0.363","-131.50","0.226","-120.50","0.211",-1),H("0.500","235.45","0.222","247.95","0.205",1),H("0.237","-372.40","0.234","3.60","0.200",1),H("0.763","-11.40","0.231","2.60","0.191",-1),H("0.363","-58.00","0.213","-45.50","0.221",-1),H("0.237","140.00","0.226","153.00","0.202",1),H("0.500","89.00","0.202","102.00","0.232",1),H("0.306","0","0.000","0","0.000",0),H("0.461","0","0.000","0","0.000",0),H("0.763","-124.55","0.222","-112.05","0.205",1),H("0.461","-372.40","0.234","3.60","0.200",1),H("0.639","0","0.000","0","0.000",0)],Gi=[H("0.000","0","0.000","0","0.000",0),H("1.000","0","0.000","0","0.000",0),H("0.306","93.50","0.212","111.50","0.215",1),H("0.639","93.00","0.215","110.00","0.217",-1),H("0.363","-137.00","0.214","-121.00","0.213",-1),H("0.500","231.70","0.216","245.70","0.212",1),H("0.237","-384.40","0.215","-5.40","0.213",1),H("0.763","-10.40","0.215","-19.40","0.214",-1),H("0.363","-60.00","0.211","-48.00","0.215",-1),H("0.237","146.50","0.212","145.50","0.213",1),H("0.500","93.50","0.212","111.50","0.215",1),H("0.306","0","0.000","0","0.000",0),H("0.461","0","0.000","0","0.000",0),H("0.763","-128.30","0.216","-114.30","0.212",1),H("0.461","-384.40","0.215","-5.40","0.213",1),H("0.639","0","0.000","0","0.000",0)],Fi=["0.000","1.000","0.237","0.763","0.500","0.500","0.237","0.763","0.500","0.237","0.500","0.237","0.500","0.763","0.500","0.763"],jn={"6569R1":Hr.map((e,t)=>({...e,luminance:Fi[t]})),6569:Hr,8565:Gi},ka=Object.freeze(Object.keys(jn));function Yr(e,t){let r=R(Number(e.luminance)*256),n=R(Number(t?e.oddAmplitude:e.evenAmplitude)*256),i=R(n/We("1.75")),o=R(We(t?e.oddAngle:e.evenAngle)+(t?180:0)),a=Math.PI/180,s=R(i*Math.cos(o*a)),c=R(i*Math.sin(o*a)),u=R(s/We("0.493111")),d=R(c/We("0.877283"));return e.sign===0?(u=0,d=0):e.sign===-1&&(u=-u,d=-d),{y:r,p:u,q:d}}var kn=Object.fromEntries(Object.entries(jn).map(([e,t])=>[e,{even:t.map(r=>Yr(r,!1)),odd:t.map(r=>Yr(r,!0))}]));function Qi(e){return kn[e].even}function Ne(e){if(Number.isNaN(e))return 0;if(e===1/0)return 2147483647;if(e===-1/0)return-2147483648;let t=Math.trunc(e);return t>=2147483648?2147483647:t<-2147483648?-2147483648:t}function Pn(e){let t=R((e.brightness-1e3)*We("0.128")),r=R(e.contrast/1e3),n=R(e.gamma/1e3),i=R(e.scanlineShade/1e3),o=Math.pow(255,R(1-n));return{g:s=>{let c=R(R(s+t)*r);return c<=0?0:Math.max(0,R(o*Math.pow(c,n)))},shade:i}}var Vi=(()=>{let[r,n,i]=[.299,.587,.114],o=1.25*1.772*1.25,a=1.25*1.402*1.25;return Object.freeze({yR:R(r/1.25),yG:R(n/1.25),yB:R(i/1.25),pR:R(-r/o),pG:R(-n/o),pB:R((1-i)/o),qR:R((1-r)/a),qG:R(-n/a),qB:R(-i/a)})})();function Zr(e,t,r){let n=Vi;return{y:R(R(R(n.yR*e)+R(n.yG*t))+R(n.yB*r)),p:R(R(R(n.pR*e)+R(n.pG*t))+R(n.pB*r)),q:R(R(R(n.qR*e)+R(n.qG*t))+R(n.qB*r))}}var Jr=new WeakMap;function pr(e){let t=Jr.get(e);return t||(t=Object.freeze(Wi(e)),Jr.set(e,t)),t}function Wi({width:e,height:t,rgba:r}){let n=new Uint32Array(e*t),i=new Map([[0,0]]),o=[Zr(0,0,0)];for(let a=0,s=0;a<n.length;a++,s+=4){let c=r[s]|r[s+1]<<8|r[s+2]<<16,u=i.get(c);u===void 0&&(u=o.length,i.set(c,u),o.push(Zr(r[s],r[s+1],r[s+2]))),n[a]=u}return{entries:n,colors:o}}function Ln(e,t=null){let r=R(R(e.saturation*We("0.256"))*We("1.75")),n=Ne(R(R(e.tint*We("0.025"))-25)),i=Math.trunc(64*e.blur/1e3)|0,o=Ne(R(R(R(e.oddLineOffset*We("0.00075"))+We("0.25"))*32)),{even:a,odd:s}=t?{even:t,odd:null}:kn[e.model],c=Int32Array.from(a,h=>Ne(R(h.y*256))),u=Pn(e),d=new Uint8Array(768);for(let h=-256;h<=511;h++)d[h+256]=Math.min(255,Ne(u.g(h)));let l=new Uint8Array(1536);for(let h=-512;h<=1023;h++)l[h+512]=Math.min(255,Ne(R(u.g(R(h/2))*u.shade)));let g=Int32Array.from(a,h=>Ne(R(h.p*r))),m=Int32Array.from(a,h=>Ne(R(R(h.q+n)*r)));return{chromaScale:r,tint:n,sideWeight:i,centerWeight:255-2*i|0,side:c.map(h=>Math.imul(h,i)),center:c.map(h=>Math.imul(h,255-2*i|0)),evenU:g,evenV:m,oddU:s?Int32Array.from(s,h=>0-Ne(R(h.p*r))|0):g,oddV:s?Int32Array.from(s,h=>0-Ne(R(R(h.q-n)*r))|0):m,oddLineGain:o,picture:d,between:l}}function Dn(e,t){return e===384&&t===272?16:e===408&&t===293?8:51}function Or(e,t,r=Dn(e.width,e.height)){let{width:n,height:i}=e,o=e.rgba?pr(e):null,a=Ln(t,o?.colors),s=L=>(r+L&1)!==0,c=2*n+2,u=new(o?Uint32Array:Uint8Array)(n*i+2*c);if(o)u.set(o.entries,c);else for(let L=0;L<e.indices.length;L++)u[c+L]=Math.min(e.indices[L],15);let d=L=>(L+2)*n+2,l=2*n,g=new Uint8ClampedArray(l*2*i*4),m=new Int32Array(n+1),h=new Int32Array(n+1),p=new Int32Array(n+1);function b(L,D,ne,J){let $=D?a.oddU:a.evenU,_=D?a.oddV:a.evenV,K=d(L);for(let ie=0;ie<=n;ie++){let ee=0,U=0;for(let F=K+ie-2;F<=K+ie+1;F++)ee=ee+$[u[F]]|0,U=U+_[u[F]]|0;ne[ie]=ee,J[ie]=U}}function w(L,D,ne,J,$,_,K){let ie=d(L),ee=_?a.oddLineGain:32;for(let U=0;U<=n;U++)m[U]=(a.side[u[ie+U-1]]+a.center[u[ie+U]]|0)+a.side[u[ie+U+1]]|0,h[U]=Math.imul(D[U]+J[U]|0,ee),p[U]=t.uOnlyDelayLine?Math.imul(ne[U]+ne[U]|0,ee):Math.imul(ne[U]+$[U]|0,ee);for(let U=0;U<l;U++){let F=U>>1,oe,me,fe;(U&1)===0?(oe=m[F],me=h[F],fe=p[F]):(oe=(m[F]+m[F+1]|0)>>1,me=(h[F]+h[F+1]|0)>>1,fe=(p[F]+p[F+1]|0)>>1),K.r[U]=lr((oe+fe|0)>>16),K.b[U]=lr((oe+me|0)>>16),K.g[U]=lr((oe-((Math.imul(50,me)+Math.imul(130,fe)|0)>>8)|0)>>16)}}function M(L,D,ne){let J=2*L*l*4;for(let $=0;$<l;$++,J+=4)g[J]=a.picture[mt(D.r[$],-256,511)+256],g[J+1]=a.picture[mt(D.g[$],-256,511)+256],g[J+2]=a.picture[mt(D.b[$],-256,511)+256],g[J+3]=255;for(let $=0;$<l;$++,J+=4)g[J]=a.between[mt(D.r[$]+ne.r[$]|0,-512,1023)+512],g[J+1]=a.between[mt(D.g[$]+ne.g[$]|0,-512,1023)+512],g[J+2]=a.between[mt(D.b[$]+ne.b[$]|0,-512,1023)+512],g[J+3]=255}let C=()=>new Int32Array(n+1),A=()=>({r:new Int32Array(l),g:new Int32Array(l),b:new Int32Array(l)}),T=C(),S=C(),j=C(),re=C();b(r>0?-1:0,s(-1),T,S);let ce=A(),te=A();for(let L=0;L<=i;L++){let D=s(L);L<i?(b(L,D,j,re),w(L,j,re,T,S,D,te),[T,j]=[j,T],[S,re]=[re,S]):(b(L-1,D,j,re),w(L-1,j,re,T,S,D,te)),L>0&&M(L-1,ce,te),[ce,te]=[te,ce]}return{width:l,height:2*i,rgba:g}}function lr(e){return e<<16>>16}function mt(e,t,r){return e<t?t:e>r?r:e}var qi=`#version 300 es
// One triangle that covers the viewport.
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`,At=class extends Error{};function Xi(e){let t=e.createElement("canvas");t.width=t.height=1;let r=t.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,preserveDrawingBuffer:!1,powerPreference:"default"});if(!r)return null;let n=!1,i=0,o=-1;t.addEventListener("webglcontextlost",u=>{u.preventDefault(),n=!0,i+=1}),t.addEventListener("webglcontextrestored",()=>{n=!1});function a(u,d){let l=r.createShader(u);if(r.shaderSource(l,d),r.compileShader(l),!r.getShaderParameter(l,r.COMPILE_STATUS))throw new At(r.getShaderInfoLog(l)??"shader compilation failed");return l}function s(u){let d=r.createTexture();return r.activeTexture(r.TEXTURE0+u),r.bindTexture(r.TEXTURE_2D,d),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),d}function c(u,d,l,g,m,h,p,b){r.activeTexture(r.TEXTURE0+u),r.bindTexture(r.TEXTURE_2D,d),r.texImage2D(r.TEXTURE_2D,0,l,g,m,0,h,p,b)}return{canvas:t,gl:r,get usable(){return!n&&!r.isContextLost()},get generation(){return i},get limit(){return Math.min(r.getParameter(r.MAX_TEXTURE_SIZE),...r.getParameter(r.MAX_VIEWPORT_DIMS))},prepare(){o!==i&&(r.pixelStorei(r.UNPACK_ALIGNMENT,1),r.pixelStorei(r.PACK_ALIGNMENT,1),r.disable(r.BLEND),r.disable(r.DITHER),r.bindVertexArray(r.createVertexArray()),o=i)},program(u,d){let l=r.createProgram();if(r.attachShader(l,a(r.VERTEX_SHADER,qi)),r.attachShader(l,a(r.FRAGMENT_SHADER,u)),r.linkProgram(l),!r.getProgramParameter(l,r.LINK_STATUS))throw new At(r.getProgramInfoLog(l)??"program link failed");let g=new Proxy({},{get:(m,h)=>m[h]??=r.getUniformLocation(l,h)});r.useProgram(l);for(let[m,h]of Object.entries(d))r.uniform1i(g[m],h);return{program:l,uniforms:g}},texture:s,upload:c,target(u,d,l,g){let m=s(u),h=r.createFramebuffer(),p="";return{handle:m,framebuffer:h,resize(b,w){if(p!==`${b}x${w}`){if(c(u,m,d,b,w,l,g,null),r.bindFramebuffer(r.FRAMEBUFFER,h),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,m,0),r.checkFramebufferStatus(r.FRAMEBUFFER)!==r.FRAMEBUFFER_COMPLETE)throw new At("incomplete framebuffer");p=`${b}x${w}`}}}},fit(u,d){return(t.width<u||t.height<d)&&(t.width=Math.max(t.width,u),t.height=Math.max(t.height,d)),r.drawingBufferWidth>=t.width&&r.drawingBufferHeight>=t.height},copy(u,d,l){u.drawImage(t,0,t.height-l,d,l,0,0,d,l)},read(u,d){let l=new Uint8Array(u*d*4);r.readPixels(0,0,u,d,r.RGBA,r.UNSIGNED_BYTE,l);let g=new Uint8ClampedArray(l.length),m=u*4;for(let h=0;h<d;h++)g.set(l.subarray((d-1-h)*m,(d-h)*m),h*m);return g}}}var Tt;function Un(){if(Tt===void 0){Tt=null;try{Tt=typeof document>"u"?null:Xi(document)}catch{Tt=null}}return Tt}var Nn=`
int add(int a, int b) { return int(uint(a) + uint(b)); }
int subtract(int a, int b) { return int(uint(a) - uint(b)); }
int multiply(int a, int b) { return int(uint(a) * uint(b)); }
int shiftRight(int value, int bits) { return value >= 0 ? value >> bits : ~((~value) >> bits); }
int wrap16(int value) {
  int low = int(uint(value) & 0xffffu);
  return low >= 0x8000 ? low - 0x10000 : low;
}`,$i=`#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;

uniform usampler2D indices;
uniform highp isampler2D entryTable;
uniform int fullColor;
uniform int width;
uniform int height;
uniform int firstRasterLine;
uniform int oddLineGain;
uniform int uOnlyDelayLine;
uniform int side[16];
uniform int center[16];
uniform int evenU[16];
uniform int evenV[16];
uniform int oddU[16];
uniform int oddV[16];
out ivec4 channels;
${Nn}

bool isOddRow(int row) {
  return ((firstRasterLine + row) & 1) != 0;
}

// VICE's draw buffer: rows back to back, so a column beyond either end of a
// row is the adjacent row's, and entry 0 on the lines around the frame. An
// entry is a color index, or a full-color picture's color, black first.
int pixel(int row, int column) {
  int position = row * width + column;
  if (position < 0 || position >= width * height) {
    return 0;
  }
  uint index = texelFetch(indices, ivec2(position % width, position / width), 0).r;
  return fullColor != 0 ? int(index) : int(min(index, 15u));
}

// A full-color entry's side and center luma and its U and V, the same on both
// line kinds, 1024 entries to a row.
ivec4 entry(int index) {
  return texelFetch(entryTable, ivec2(index & 1023, index >> 10), 0);
}

int sideOf(int index) {
  return fullColor != 0 ? entry(index).x : side[index];
}

int centerOf(int index) {
  return fullColor != 0 ? entry(index).y : center[index];
}

ivec2 chromaSums(int row, bool odd, int x) {
  int u = 0;
  int v = 0;
  for (int k = -2; k <= 1; k++) {
    int index = pixel(row, x + k);
    if (fullColor != 0) {
      ivec4 value = entry(index);
      u = add(u, value.z);
      v = add(v, value.w);
    } else {
      u = add(u, odd ? oddU[index] : evenU[index]);
      v = add(v, odd ? oddV[index] : evenV[index]);
    }
  }
  return ivec2(u, v);
}

// Luma, U, and V of channel row y at column x. The row after the last repeats
// the last row with the next raster line's tables and gain.
ivec3 signalAt(int y, int x) {
  int pixelRow = y < height ? y : height - 1;
  bool odd = isOddRow(y);
  int gain = odd ? oddLineGain : 32;
  ivec2 sums = chromaSums(pixelRow, odd, x);
  int previousRow = y > 0 ? y - 1 : (firstRasterLine > 0 ? -1 : 0);
  ivec2 previous = chromaSums(previousRow, isOddRow(y - 1), x);
  int luma = add(add(sideOf(pixel(pixelRow, x - 1)), centerOf(pixel(pixelRow, x))), sideOf(pixel(pixelRow, x + 1)));
  int u = multiply(add(sums.x, previous.x), gain);
  int v = uOnlyDelayLine != 0 ? multiply(add(sums.y, sums.y), gain) : multiply(add(sums.y, previous.y), gain);
  return ivec3(luma, u, v);
}

void main() {
  ivec2 position = ivec2(gl_FragCoord.xy);
  int x = position.x / 2;
  ivec3 value = signalAt(position.y, x);
  if ((position.x & 1) != 0) {
    ivec3 next = signalAt(position.y, x + 1);
    value = ivec3(shiftRight(add(value.x, next.x), 1), shiftRight(add(value.y, next.y), 1),
      shiftRight(add(value.z, next.z), 1));
  }
  int r = wrap16(shiftRight(add(value.x, value.z), 16));
  int b = wrap16(shiftRight(add(value.x, value.y), 16));
  int g = wrap16(shiftRight(subtract(value.x, shiftRight(add(multiply(50, value.y), multiply(130, value.z)), 8)), 16));
  channels = ivec4(r, g, b, 0);
}`,Ki=`#version 300 es
precision highp float;
precision highp int;
precision highp isampler2D;
precision highp usampler2D;

uniform isampler2D channels;
uniform usampler2D pictureCurve;
uniform usampler2D betweenCurve;
out uvec4 frame;
${Nn}

uint picture(int channel) {
  return texelFetch(pictureCurve, ivec2(clamp(channel, -256, 511) + 256, 0), 0).r;
}

uint between(int sum) {
  return texelFetch(betweenCurve, ivec2(clamp(sum, -512, 1023) + 512, 0), 0).r;
}

void main() {
  ivec2 position = ivec2(gl_FragCoord.xy);
  int row = position.y / 2;
  ivec4 current = texelFetch(channels, ivec2(position.x, row), 0);
  if ((position.y & 1) == 0) {
    frame = uvec4(picture(current.r), picture(current.g), picture(current.b), 255u);
  } else {
    ivec4 next = texelFetch(channels, ivec2(position.x, row + 1), 0);
    frame = uvec4(between(add(current.r, next.r)), between(add(current.g, next.g)),
      between(add(current.b, next.b)), 255u);
  }
}`,Hi=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp isampler2D;
precision highp usampler2D;

uniform usampler2D frame;
uniform isampler2D columnIndices;
uniform sampler2D columnWeights;
uniform isampler2D rowIndices;
uniform sampler2D rowWeights;
uniform sampler2D unitValues;
uniform int outputHeight;
uniform ivec2 firstPixel;
uniform ivec2 pixelCount;
uniform int unfiltered;
// Always 0, but unknown to the compiler; see product().
uniform uint zero;
out vec4 color;

float unit(uint value) {
  return texelFetch(unitValues, ivec2(int(value), 0), 0).r;
}

// Each product rounds before it is added, as on the CPU; a fused multiply-add
// rounds once and moves presented pixels by 1. GLSL ES cannot turn fusing off,
// and the drivers' fast math reassociates arithmetic barriers such as a
// multiplication by a uniform one, so the product's bits pass through an
// integer exclusive or with a uniform zero: only a rounded float32 has bits.
float product(float weight, float value) {
  return uintBitsToFloat(floatBitsToUint(weight * value) ^ zero);
}

// Rounds half away from zero, as the CPU's Math.round does for these values.
// The scaled value is a product too: fused into the subtraction below, it
// would round half a step the CPU has already rounded up. scaled - whole is
// exact for any scaled in 0...255.
float unitByte(float value) {
  float scaled = product(255.0, clamp(value, 0.0, 1.0));
  float whole = floor(scaled);
  return scaled - whole >= 0.5 ? whole + 1.0 : whole;
}

void main() {
  // The canvas's first row is the framebuffer's last.
  ivec2 position = ivec2(int(gl_FragCoord.x), outputHeight - 1 - int(gl_FragCoord.y));
  if (unfiltered != 0) {
    color = vec4(texelFetch(frame, position, 0)) / 255.0;
    return;
  }
  ivec2 local = position - firstPixel;
  if (any(lessThan(local, ivec2(0))) || any(greaterThanEqual(local, pixelCount))) {
    color = vec4(0.0);
    return;
  }
  ivec4 columns = texelFetch(columnIndices, ivec2(local.x, 0), 0);
  vec4 columnWeight = texelFetch(columnWeights, ivec2(local.x, 0), 0);
  ivec4 rows = texelFetch(rowIndices, ivec2(local.y, 0), 0);
  vec4 rowWeight = texelFetch(rowWeights, ivec2(local.y, 0), 0);
  float r = 0.0;
  float g = 0.0;
  float b = 0.0;
  for (int k = 0; k < 4; k++) {
    float hr = 0.0;
    float hg = 0.0;
    float hb = 0.0;
    for (int m = 0; m < 4; m++) {
      uvec4 texel = texelFetch(frame, ivec2(columns[m], rows[k]), 0);
      float w = columnWeight[m];
      hr = hr + product(w, unit(texel.r));
      hg = hg + product(w, unit(texel.g));
      hb = hb + product(w, unit(texel.b));
    }
    float w = rowWeight[k];
    r = r + product(w, hr);
    g = g + product(w, hg);
    b = b + product(w, hb);
  }
  color = vec4(unitByte(r), unitByte(g), unitByte(b), 255.0) / 255.0;
}`,X=Object.freeze({indices:0,channels:1,pictureCurve:2,betweenCurve:3,frame:4,columnIndices:5,columnWeights:6,rowIndices:7,rowWeights:8,unitValues:9,entryTable:10}),Yi=8,ur=1024;function Zi(e){let{gl:t}=e,r=null,n=!1,i=m=>Object.fromEntries(m.map(h=>[h,X[h]]));function o(){e.prepare();let m=e.program($i,i(["indices","entryTable"])),h=e.program(Ki,i(["channels","pictureCurve","betweenCurve"])),p=e.program(Hi,i(["frame","columnIndices","columnWeights","rowIndices","rowWeights","unitValues"]));t.uniform1ui(p.uniforms.zero,0);let b={picture:e.texture(X.pictureCurve),between:e.texture(X.betweenCurve)},w={columnIndices:e.texture(X.columnIndices),columnWeights:e.texture(X.columnWeights),rowIndices:e.texture(X.rowIndices),rowWeights:e.texture(X.rowWeights)},M=e.texture(X.unitValues);return e.upload(X.unitValues,M,t.R32F,256,1,t.RED,t.FLOAT,Vt),{generation:e.generation,unitValues:M,limit:e.limit,channels:m,frame:h,present:p,curves:b,taps:w,entryTable:e.texture(X.entryTable),channelRows:e.target(X.channels,t.RGBA16I,t.RGBA_INTEGER,t.SHORT),frameTexture:e.target(X.frame,t.RGBA8UI,t.RGBA_INTEGER,t.UNSIGNED_BYTE),images:new Map,boundImage:null,tablesKey:null,tablesPicture:null,tapsKey:null}}function a(m,h){let p=m.images.get(h);if(p)m.images.delete(h);else{if(p=e.texture(X.indices),h.rgba){let{entries:b}=pr(h);e.upload(X.indices,p,t.R32UI,h.width,h.height,t.RED_INTEGER,t.UNSIGNED_INT,b)}else e.upload(X.indices,p,t.R8UI,h.width,h.height,t.RED_INTEGER,t.UNSIGNED_BYTE,h.indices);if(m.images.size>=Yi){let[b,w]=m.images.entries().next().value;m.images.delete(b),t.deleteTexture(w)}m.boundImage=null}m.images.set(h,p),m.boundImage!==h&&(t.activeTexture(t.TEXTURE0+X.indices),t.bindTexture(t.TEXTURE_2D,p),m.boundImage=h)}function s(m,h,p){let b=JSON.stringify(h),w=p.rgba?p:null;if(m.tablesKey===b&&m.tablesPicture===w)return;let M=w?pr(w).colors:null,C=Ln(h,M),{uniforms:A}=m.channels;if(t.useProgram(m.channels.program),t.uniform1i(A.fullColor,w?1:0),w){let T=Math.ceil(M.length/ur),S=new Int32Array(ur*T*4);for(let j=0;j<M.length;j++)S.set([C.side[j],C.center[j],C.evenU[j],C.evenV[j]],j*4);if(T>m.limit)throw new At("too many colors for the entry table");e.upload(X.entryTable,m.entryTable,t.RGBA32I,ur,T,t.RGBA_INTEGER,t.INT,S)}else for(let T of["side","center","evenU","evenV","oddU","oddV"])t.uniform1iv(A[T],C[T]);t.uniform1i(A.oddLineGain,C.oddLineGain),t.uniform1i(A.uOnlyDelayLine,h.uOnlyDelayLine?1:0),e.upload(X.pictureCurve,m.curves.picture,t.R8UI,768,1,t.RED_INTEGER,t.UNSIGNED_BYTE,C.picture),e.upload(X.betweenCurve,m.curves.between,t.R8UI,1536,1,t.RED_INTEGER,t.UNSIGNED_BYTE,C.between),m.tablesKey=b,m.tablesPicture=w}function c(m,h,p){if(m.tapsKey===p)return;let{columns:b,rows:w,columnTaps:M,rowTaps:C}=h;if(M){let{taps:A}=m;e.upload(X.columnIndices,A.columnIndices,t.RGBA32I,b.count,1,t.RGBA_INTEGER,t.INT,M.index),e.upload(X.columnWeights,A.columnWeights,t.RGBA32F,b.count,1,t.RGBA,t.FLOAT,M.weight),e.upload(X.rowIndices,A.rowIndices,t.RGBA32I,w.count,1,t.RGBA_INTEGER,t.INT,C.index),e.upload(X.rowWeights,A.rowWeights,t.RGBA32F,w.count,1,t.RGBA,t.FLOAT,C.weight)}m.tapsKey=p}function u(m){let h=[[X.channels,m.channelRows.handle],[X.pictureCurve,m.curves.picture],[X.betweenCurve,m.curves.between],[X.frame,m.frameTexture.handle],[X.columnIndices,m.taps.columnIndices],[X.columnWeights,m.taps.columnWeights],[X.rowIndices,m.taps.rowIndices],[X.rowWeights,m.taps.rowWeights],[X.unitValues,m.unitValues],[X.entryTable,m.entryTable]];for(let[p,b]of h)t.activeTexture(t.TEXTURE0+p),t.bindTexture(t.TEXTURE_2D,b);m.boundImage=null}function d(m,h,p,b,w){t.bindFramebuffer(t.FRAMEBUFFER,p),t.viewport(0,0,b,w),t.useProgram(m[h].program),t.drawArrays(t.TRIANGLES,0,3)}function l(m,h,p,b,w,M,C){r?.generation!==e.generation&&(r=o());let A=r,{width:T,height:S}=m,j=2*T;if([T,S,j,2*S,p.width,p.height].some(L=>L>A.limit)||Math.max(p.columns.count,p.rows.count)>A.limit||!e.fit(p.width,p.height))return!1;u(A),a(A,m),s(A,h,m),c(A,p,JSON.stringify([T,S,b,w,M,C])),A.channelRows.resize(j,S+1),t.useProgram(A.channels.program);let{uniforms:ce}=A.channels;t.uniform1i(ce.width,T),t.uniform1i(ce.height,S),t.uniform1i(ce.firstRasterLine,Dn(T,S)),d(A,"channels",A.channelRows.framebuffer,j,S+1),A.frameTexture.resize(j,2*S),d(A,"frame",A.frameTexture.framebuffer,j,2*S),t.useProgram(A.present.program);let te=A.present.uniforms;return t.uniform1i(te.outputHeight,p.height),t.uniform1i(te.unfiltered,Sn(b,w,M)?1:0),t.uniform2i(te.firstPixel,p.columns.first,p.rows.first),t.uniform2i(te.pixelCount,p.columnTaps?p.columns.count:0,p.rowTaps?p.rows.count:0),d(A,"present",null,p.width,p.height),!t.isContextLost()}function g(m){if(n||!e.usable)return null;try{return m()}catch(h){if(h instanceof At)return r=null,n=!0,null;throw h}}return{get usable(){return!n&&e.usable},draw(m,h,p,b,w,M,C,A){return g(()=>l(h,p,b,w,M,C,A)?(e.copy(m,b.width,b.height),!0):!1)??!1},read(m,h,p,b,w,M,C){return g(()=>l(m,h,p,b,w,M,C)?e.read(p.width,p.height):null)}}}function Ji(){let r=new Uint8Array(1248),n=new Uint8Array(1248*4);for(let i=0;i<r.length;i++)r[i]=i*7+Math.floor(i/48)*5&15,n.set([i*37&255,i*11+64&255,i*5+Math.floor(i/48)*29&255,255],i*4);return[{width:48,height:26,indices:r},{width:48,height:26,rgba:n}]}function eo(e){return to(e).every(t=>t.differences===0)}function to(e){let t={brightness:1100,contrast:1300,saturation:1400,tint:1080,gamma:1100,blur:600,scanlineShade:700,oddLineOffset:900,oddLinePhase:1250,uOnlyDelayLine:!1,model:"6569R1"},r=[];for(let n of Ji()){let i=Or(n,t);for(let[o,a,s,c]of[[3,"true",1,qe],[2,"true",2,qe],[2,"off",1,1],[3,"true",1,Math.fround(8/7)]]){let u=xt(i,o,a,s,c),d=yr(i,o,a,s,c),l=e.read(n,t,d,o,a,s,c),g=l?.length===u.rgba.length?0:1/0,m=0,h=null;for(let b=0;l&&g!==1/0&&b<l.length;b++){let w=Math.abs(l[b]-u.rgba[b]);w&&(g+=1,m=Math.max(m,w),h??={index:b,actual:l[b],expected:u.rgba[b]})}let p=n.rgba?"rgb":"c64";r.push({picture:p,scale:o,aspectMode:a,deviceScale:s,pixelAspect:c,differences:g,largest:m,first:h})}}return r}var jt,zt;function ro(){if(jt===void 0){let e=Un();jt=e?Zi(e):null}return jt}function no(){if(zt===void 0){zt=!1;try{let e=ro();zt=!!(e&&eo(e))}catch{zt=!1}}return zt&&jt?.usable?jt:null}function io(e,{settings:t,scale:r,aspectMode:n,deviceScale:i,pixelAspect:o=qe}){let a=no();if(!a)return null;let s={width:2*e.width,height:2*e.height},c=yr(s,r,n,i,o),u=wr(s.width,s.height,r,n,o),d=null,l=null,g=null,m=()=>d??=Or(e,t);return{width:u.width,height:u.height,get rgba(){return l??=xt(m(),r,n,1,o),l.rgba},device:{width:c.width,height:c.height,draw(h){if(a.draw(h,e,t,c,r,n,i,o))return!0;g??=xt(m(),r,n,i,o);let p=h.createImageData(c.width,c.height);return p.data.set(g.rgba),h.putImageData(p,0,0),!1}}}}function oo(e,{settings:t,chipRevision:r,output:n,aspectCorrection:i,deviceScale:o,pixelAspect:a=qe}){let{scale:s,aspectMode:c}=Ar(n,e,i,a);return io(e,{settings:br(t,r),scale:s,aspectMode:c,deviceScale:o,pixelAspect:a})}function ao(e,{settings:t,chipRevision:r,output:n,aspectCorrection:i,deviceScale:o,pixelAspect:a=qe}){let s=Ar(n,e,i,a),{scale:c,aspectMode:u}=s,d=Or(e,br(t,r));if(o===1)return xt(d,c,u,1,a);let l=xt(d,c,u,o,a),g=null;return{width:s.width,height:s.height,device:l,get rgba(){return g??=xt(d,c,u,1,a),g.rgba}}}var ve=Math.fround,Gt=e=>Math.fround(Number(e));function so(e){let t=ve(e.saturation/1e3),r=ve(ve(e.tint/ve(2e3/50))-25),n=Pn(e),i=o=>{let a=Math.min(Math.max(Ne(ve(o+.5)),0),255);return Math.min(Ne(ve(n.g(a)+.5)),255)};return Qi(e.model).map(o=>{let a=ve(o.p*t),s=ve(ve(o.q+r)*t),c=ve(o.y+ve(Gt("1.402")*s)),u=ve(ve(o.y-ve(Gt("0.344136")*a))-ve(Gt("0.714136")*s)),d=ve(o.y+ve(Gt("1.772")*a));return Uint8ClampedArray.of(i(c),i(u),i(d))})}var Er=Object.freeze([Object.freeze({id:"vice-default",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([16777215,1]),Object.freeze([11484248,2]),Object.freeze([8319958,3]),Object.freeze([11157749,4]),Object.freeze([6477106,5]),Object.freeze([2899436,6]),Object.freeze([16777030,7]),Object.freeze([12018462,8]),Object.freeze([7820032,9]),Object.freeze([15629205,10]),Object.freeze([6447714,11]),Object.freeze([9737364,12]),Object.freeze([12058502,13]),Object.freeze([7570943,14]),Object.freeze([13487565,15])])}),Object.freeze({id:"hawkeye",entries:Object.freeze([Object.freeze([13013554,8]),Object.freeze([16777083,7]),Object.freeze([16777215,1]),Object.freeze([12282449,2]),Object.freeze([0,0]),Object.freeze([8487297,11]),Object.freeze([14417822,13]),Object.freeze([11974326,12]),Object.freeze([14737632,15]),Object.freeze([11640575,14]),Object.freeze([11138047,3]),Object.freeze([9271552,9]),Object.freeze([16100246,10]),Object.freeze([6902773,6]),Object.freeze([10020177,5]),Object.freeze([12545787,4])])}),Object.freeze({id:"iron-lord",entries:Object.freeze([Object.freeze([12057535,13]),Object.freeze([16513931,7]),Object.freeze([15722983,15]),Object.freeze([15696799,10]),Object.freeze([14195803,8]),Object.freeze([16579068,1]),Object.freeze([8344327,9]),Object.freeze([5723987,11]),Object.freeze([1645849,0]),Object.freeze([10725287,12]),Object.freeze([9648716,2]),Object.freeze([5194968,6]),Object.freeze([13794797,4]),Object.freeze([10721279,14]),Object.freeze([11991802,3]),Object.freeze([6999919,5])])}),Object.freeze({id:"armalyte",entries:Object.freeze([Object.freeze([1645849,0]),Object.freeze([10725287,12]),Object.freeze([15727079,15]),Object.freeze([5723987,11]),Object.freeze([5194968,6]),Object.freeze([8344327,9]),Object.freeze([10721279,14]),Object.freeze([15696799,10]),Object.freeze([11991802,3]),Object.freeze([16579068,1]),Object.freeze([14195803,8]),Object.freeze([16513931,7]),Object.freeze([9648716,2]),Object.freeze([6999919,5]),Object.freeze([12057535,13])])}),Object.freeze({id:"c64gfx",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([3421059,6]),Object.freeze([5131854,11]),Object.freeze([5389824,9]),Object.freeze([6068316,5]),Object.freeze([7171260,14]),Object.freeze([7683389,2]),Object.freeze([7763574,12]),Object.freeze([8107188,3]),Object.freeze([8148271,8]),Object.freeze([8209544,4]),Object.freeze([10476447,13]),Object.freeze([10724259,15]),Object.freeze([10973039,10]),Object.freeze([13356156,7]),Object.freeze([16777215,1])])}),Object.freeze({id:"pepto-default",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([16777215,1]),Object.freeze([8467256,2]),Object.freeze([7720648,3]),Object.freeze([9321623,4]),Object.freeze([5680205,5]),Object.freeze([3026075,6]),Object.freeze([15593841,7]),Object.freeze([9326633,8]),Object.freeze([5584896,9]),Object.freeze([12872817,10]),Object.freeze([4868682,11]),Object.freeze([8092539,12]),Object.freeze([11141023,13]),Object.freeze([7368171,14]),Object.freeze([11711154,15])])}),Object.freeze({id:"source-56f2",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([16777215,1]),Object.freeze([12282449,2]),Object.freeze([11138047,3]),Object.freeze([13463508,4]),Object.freeze([9037185,5]),Object.freeze([6902773,6]),Object.freeze([16777083,7]),Object.freeze([13013554,8]),Object.freeze([9271552,9]),Object.freeze([16100246,10]),Object.freeze([8487297,11]),Object.freeze([11974326,12]),Object.freeze([13500358,13]),Object.freeze([11640575,14]),Object.freeze([14737632,15])])}),Object.freeze({id:"source-249805",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([9689580,3]),Object.freeze([10771396,4]),Object.freeze([5783995,6]),Object.freeze([15400328,7]),Object.freeze([10442049,8]),Object.freeze([10132122,12])])}),Object.freeze({id:"aseprite",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([16777215,1]),Object.freeze([8535605,2]),Object.freeze([7582908,3]),Object.freeze([8669074,4]),Object.freeze([6528339,5]),Object.freeze([3946120,6]),Object.freeze([12766333,7]),Object.freeze([8803889,8]),Object.freeze([5587472,9]),Object.freeze([11627876,10]),Object.freeze([5263440,11]),Object.freeze([7895160,12]),Object.freeze([10607762,13]),Object.freeze([7630271,14]),Object.freeze([10461087,15])])})]);function $t({r:e,g:t,b:r}){let n=h=>{let p=h/255;return p<=.04045?p/12.92:Math.pow((p+.055)/1.055,2.4)},i=n(e),o=n(t),a=n(r),s=i*.4124564+o*.3575761+a*.1804375,c=i*.2126729+o*.7151522+a*.072175,u=i*.0193339+o*.119192+a*.9503041,d=h=>h>.008856?Math.pow(h,1/3):7.787*h+16/116,l=d(s/.95047),g=d(c),m=d(u/1.08883);return{L:116*g-16,a:500*(l-g),b:200*(g-m)}}function Bn(e,t){let r=Math.sqrt(e.a*e.a+e.b*e.b),n=Math.sqrt(t.a*t.a+t.b*t.b),i=(r+n)/2,o=.5*(1-Math.sqrt(Math.pow(i,7)/(Math.pow(i,7)+Math.pow(25,7)))),a=e.a*(1+o),s=t.a*(1+o),c=Math.sqrt(a*a+e.b*e.b),u=Math.sqrt(s*s+t.b*t.b),d=($,_)=>{if($===0&&_===0)return 0;let K=Math.atan2(_,$)*180/Math.PI;return K<0&&(K+=360),K},l=d(a,e.b),g=d(s,t.b),m=t.L-e.L,h=u-c,p;c*u===0?p=0:Math.abs(g-l)<=180?p=g-l:g-l>180?p=g-l-360:p=g-l+360;let b=2*Math.sqrt(c*u)*Math.sin(p*Math.PI/360),w=(e.L+t.L)/2,M=(c+u)/2,C;c*u===0?C=l+g:Math.abs(l-g)<=180?C=(l+g)/2:l+g<360?C=(l+g+360)/2:C=(l+g-360)/2;let A=1-.17*Math.cos((C-30)*Math.PI/180)+.24*Math.cos(2*C*Math.PI/180)+.32*Math.cos((3*C+6)*Math.PI/180)-.2*Math.cos((4*C-63)*Math.PI/180),T=30*Math.exp(-Math.pow((C-275)/25,2)),S=2*Math.sqrt(Math.pow(M,7)/(Math.pow(M,7)+Math.pow(25,7))),j=(w-50)*(w-50),re=1+.015*j/Math.sqrt(20+j),ce=1+.045*M,te=1+.015*M*A,L=-Math.sin(2*T*Math.PI/180)*S,D=m/re,ne=h/ce,J=b/te;return Math.sqrt(D*D+ne*ne+J*J+L*ne*J)}function co(e){let t=e.length;if(t===0)return[];let r=e[0].length;if(r<t)throw new RangeError("assignment requires at least as many columns as rows");let n=new Float64Array(t+1),i=new Float64Array(r+1),o=new Int32Array(r+1),a=new Int32Array(r+1);for(let c=1;c<=t;c++){o[0]=c;let u=0,d=new Float64Array(r+1).fill(Number.MAX_VALUE),l=new Uint8Array(r+1);do{l[u]=1;let g=o[u],m=Number.MAX_VALUE,h=0;for(let p=1;p<=r;p++){if(l[p])continue;let b=e[g-1][p-1]-n[g]-i[p];b<d[p]&&(d[p]=b,a[p]=u),d[p]<m&&(m=d[p],h=p)}for(let p=0;p<=r;p++)l[p]?(n[o[p]]+=m,i[p]-=m):d[p]-=m;u=h}while(o[u]!==0);do{let g=a[u];o[u]=o[g],u=g}while(u!==0)}let s=new Array(t).fill(0);for(let c=1;c<=r;c++)o[c]>0&&o[c]<=t&&(s[o[c]-1]=c-1);return s}function lo(e,t,r=Er){return Cr(e,t,r)?.targets??null}function Cr(e,t,r=Er){if(e.length===0)return null;let n=[],i=null;for(let a of r){let s=new Map(a.entries),c=new Set(a.ambiguousColors??[]);if(!e.every(d=>s.has(G(d))||c.has(G(d))))continue;if(e.some(d=>c.has(G(d))))return null;let u=e.map(d=>s.get(G(d)));if(!u.some(d=>d===void 0)){if(new Set(u).size!==u.length||i&&u.some((d,l)=>d!==i[l]))return null;i=u,n.push(a.id),n.push(...a.aliases??[])}}if(!i)return null;let o=new Set(t);return i.every(a=>o.has(a))?{targets:i,paletteIDs:n.sort()}:null}function uo(e,t){let r=[...new Map(t.map(o=>[G(o),o])).values()],n=[],i=new Set;for(let o of e){let a=null,s=1/0,c=!1;for(let u of r){let d=(o.r-u.r)**2+(o.g-u.g)**2+(o.b-u.b)**2;d<s?(a=u,s=d,c=!1):d===s&&(c=!0)}if(!a||s>48||c||i.has(G(a)))return null;n.push(a),i.add(G(a))}return n}function fo(e,t){if(!t?.isIndexed||!t.palette)return null;let r=uo(e,t.palette);return r?Cr(r,Array.from({length:16},(n,i)=>i)):null}var _n=new WeakSet;function ho(e){return _n.has(e)}function po(e){let t=Ht(e,"pngMetadata"),r=[137,80,78,71,13,10,26,10];(t.length<8||!r.every((o,a)=>t[a]===o))&&k("pngMetadata","invalidSignature"),t.length<33&&k("pngMetadata","truncatedChunk");let n=o=>t[o]*16777216+(t[o+1]<<16)+(t[o+2]<<8)+t[o+3];String.fromCharCode(...t.subarray(12,16))!=="IHDR"&&k("pngMetadata","invalidChunkOrder",{chunk:String.fromCharCode(...t.subarray(12,16))}),n(8)!==13&&k("pngMetadata","invalidHeader");let i=4294967295;for(let o=12;o<29;o++){i^=t[o];for(let a=0;a<8;a++)i=i&1?3988292384^i>>>1:i>>>1}return(i^4294967295)>>>0!==n(29)&&k("pngMetadata","invalidChunkChecksum",{chunk:"IHDR"}),Gn(t,16)}function Gn(e,t){let r=c=>e[c]*16777216+(e[c+1]<<16)+(e[c+2]<<8)+e[c+3],n=r(t),i=r(t+4),o=e[t+8],a=e[t+9],s={0:[1,2,4,8,16],2:[8,16],3:[1,2,4,8],4:[8,16],6:[8,16]};return(!n||!i||n>2147483647||i>2147483647||!s[a]?.includes(o)||e[t+10]!==0||e[t+11]!==0||e[t+12]>1)&&k("pngMetadata","invalidHeader"),{width:n,height:i,bitDepth:o,colorType:a,interlaceMethod:e[t+12]}}function mo(e){let t=Ht(e,"pngMetadata"),r=[137,80,78,71,13,10,26,10],n=(l,g)=>k("pngMetadata",l,g===void 0?{}:{chunk:g});(t.length<8||!r.every((l,g)=>t[g]===l))&&n("invalidSignature");let i=l=>t[l]*16777216+(t[l+1]<<16)+(t[l+2]<<8)+t[l+3],o=(l,g)=>{let m=4294967295;for(let h=l;h<g;h++){m^=t[h];for(let p=0;p<8;p++)m=m&1?3988292384^m>>>1:m>>>1}return(m^4294967295)>>>0},a=8,s=null,c=null,u=null,d=!1;for(;a<t.length;){t.length-a<12&&n("truncatedChunk");let l=i(a),g=a+8,m=g+l;(l>2147483647||l>t.length-a-12)&&n("truncatedChunk");let h=Array.from(t.subarray(a+4,g));(!h.every(b=>b>=65&&b<=90||b>=97&&b<=122)||h[2]&32)&&n("invalidChunkType");let p=String.fromCharCode(...h);if(!s&&p!=="IHDR"&&n("invalidChunkOrder",p),p==="IHDR"&&l!==13&&n("invalidHeader"),p==="PLTE"&&(l===0||l>768||l%3)&&n("invalidPalette"),p==="tRNS"&&(l===0||l>256)&&n("invalidTransparency"),p==="IEND"&&l!==0&&n("invalidChunkOrder",p),["IHDR","PLTE","tRNS","IEND"].includes(p)&&o(a+4,m)!==i(m)&&n("invalidChunkChecksum",p),p==="IHDR")(s||a!==8)&&n("invalidChunkOrder",p),s=Gn(t,g);else if(p==="PLTE"){(d||c||u)&&n("invalidChunkOrder",p),([0,4].includes(s.colorType)||s.colorType===3&&l/3>2**s.bitDepth)&&n("invalidPalette"),c=[];for(let b=g;b<m;b+=3)c.push(Object.freeze({r:t[b],g:t[b+1],b:t[b+2]}))}else if(p==="tRNS")(d||u)&&n("invalidChunkOrder",p),s.colorType===3?(!c||l>c.length)&&n("invalidTransparency"):s.colorType===0?l!==2&&n("invalidTransparency"):s.colorType===2?l!==6&&n("invalidTransparency"):n("invalidTransparency"),u=Array.from(t.subarray(g,m));else if(p==="IDAT")s.colorType===3&&!c&&n("invalidPalette"),d=!0;else if(p==="IEND"){d||n("missingImageData");let b=s.colorType===3,w=b?[...u??[],...new Array(c.length-(u?.length??0)).fill(255)]:null,M=null;b&&[16,17].includes(c.length)&&Ct.every((A,T)=>G(A)===G(c[T]))&&(c.length===16?M="sixteenColors":u?.length===17&&u.slice(0,16).every(A=>A===255)&&u[16]===0&&(M="sixteenColorsAndTransparency"));let C=Object.freeze({...s,palette:c&&Object.freeze(c),transparencyBytes:u&&Object.freeze(u),isIndexed:b,paletteEntryCount:c?.length??null,indexedPaletteAlpha:w&&Object.freeze(w),hasPartialPaletteTransparency:w?.some(A=>A!==0&&A!==255)??!1,canonicalPaletteLayout:M,declaresCanonicalC64Palette:M!==null});return _n.add(C),C}else h[0]&32||n("unsupportedCriticalChunk",p);a=m+4}n("missingEnd")}var Se=new WeakMap,Le=new WeakMap,Pe=new WeakMap,Ie=new WeakMap,it=new WeakMap,Ir=e=>Object.freeze(e.map(Ke)),et=e=>Object.freeze(e.map(t=>Object.freeze({sourceColor:Ke(t.sourceColor),targetIndex:t.targetIndex}))),en=new Map(Ct.map((e,t)=>[G(e),t])),go=Er.find(e=>e.id==="pepto-default").entries,Fn=[[...go].sort((e,t)=>e[1]-t[1]).map(([e])=>$t({r:e>>16,g:e>>8&255,b:e&255})),Ct.map(e=>$t(e))],Jt=Array.from({length:16},(e,t)=>t),bo=class{constructor(e){Se.set(this,e),Re.set(this,"decoded"),Object.freeze(this)}get width(){return Se.get(this).width}get height(){return Se.get(this).height}get rowBytes(){return this.width*4}get colorSpace(){return Se.get(this).colorSpace}get alphaMode(){return Se.get(this).alphaMode}get rgba(){return new Uint8Array(Se.get(this).rgba)}};function ut({width:e,height:t,rgba:r,colorSpace:n="sRGB",alphaMode:i="straight"}){let o=An(e,t),a=Ht(r);o!==a.length&&k("preparation","invalidRGBACount",{expected:o,actual:a.length});let s=new Uint8Array(a);if(o!==s.length&&k("preparation","invalidRGBACount",{expected:o,actual:s.length}),["sRGB","deviceRGB"].includes(n)||k("preparation","invalidColorSpace"),["straight","premultiplied"].includes(i)||k("preparation","invalidAlphaMode"),i==="premultiplied")for(let c=0;c<o;c+=4)[0,1,2].some(u=>s[c+u]>s[c+3])&&k("preparation","invalidPremultipliedPixel",{offset:c});return new bo({width:e,height:t,rgba:s,colorSpace:n,alphaMode:i})}function lt(e){return Se.has(e)?e:ut(e)}function Qn(e,{stoppingAfter:t=Number.MAX_SAFE_INTEGER}={}){let r=Ht(e,"mapping");r.length%4&&k("mapping","invalidRGBACount",{expected:Math.floor(r.length/4)*4,actual:r.length}),(!Number.isSafeInteger(t)||t<0)&&k("mapping","invalidScanLimit");let n=new Set,i=[];for(let o=0;o<r.length;o+=4){let a=r[o+3];if(a===0)continue;a!==255&&k("mapping","partiallyTransparentPixel",{alpha:a});let s={r:r[o],g:r[o+1],b:r[o+2]},c=G(s);if(!n.has(c)&&(n.add(c),i.push(Ke(s)),i.length>t))return Object.freeze({colors:Object.freeze(i),exceededLimit:!0})}return i.length||k("mapping","noPixels"),Object.freeze({colors:Object.freeze(i),exceededLimit:!1})}function vo(e,t=null){let r=Ir(e).slice(),n=[];if(!t?.isIndexed||!t.palette)return Object.freeze(r);let i=(o,a)=>(o.r-a.r)**2+(o.g-a.g)**2+(o.b-a.b)**2;for(let o of t.palette){let a=-1,s=Number.MAX_VALUE;for(let c=0;c<r.length;c++){let u=i(r[c],o);u<s&&(s=u,a=c)}a>=0&&s<=48&&n.push(r.splice(a,1)[0])}return Object.freeze([...n,...r])}function Vn(e,t=Jt){if(!e.length)return Object.freeze([]);let r=lo(e,t);if(r)return et(e.map((o,a)=>({sourceColor:o,targetIndex:r[a]})));let n=e.map(o=>$t(o)),i=null;for(let o of Fn){let a=n.map(u=>t.map(d=>Bn(u,o[d]))),s=co(a),c=0;for(let u=0;u<a.length;u+=1)c+=a[u][s[u]];(i===null||c<i.cost)&&(i={cost:c,assignment:s})}return et(e.map((o,a)=>({sourceColor:o,targetIndex:t[i.assignment[a]]})))}var wo=22;function yo(e){let t=0;for(let{sourceColor:r,targetIndex:n}of e){let i=$t(r);t=Math.max(t,Math.min(...Fn.map(o=>Bn(i,o[n]))))}return t}function Lt(e){return e.sourcePaletteRecognition.isRecognized||yo(e.proposedMappings)<=wo}var Wn=class{constructor(e,t){e.length||k("mapping","noPixels"),e.length>16&&k("mapping","tooManyColors",{count:e.length,maximum:16});let r=new Set;for(let a of e){let s=G(a);r.has(s)&&k("mapping","duplicateSourceColor",{sourceColor:a}),r.add(s)}let n=hr(e,t),i=e.map(a=>n.get(G(a))),o=Jt.filter(a=>!i.includes(a));Ie.set(this,{colors:e,targets:i,unused:o,initialTargets:[...i],initialUnused:[...o]}),Re.set(this,"mapping"),Object.freeze(this)}get sourceColors(){return Ie.get(this).colors}get mappings(){let e=Ie.get(this);return et(e.colors.map((t,r)=>({sourceColor:t,targetIndex:e.targets[r]})))}get usedTargetIndices(){return Uint8Array.from(Ie.get(this).targets).sort()}get unusedTargetIndices(){return Uint8Array.from(Ie.get(this).unused)}get targetPaletteIndices(){let e=Ie.get(this);return Uint8Array.from([...e.targets,...e.unused])}get targetPalette(){return Object.freeze(Array.from(this.targetPaletteIndices,e=>Ct[e]))}targetIndexFor(e){let t=Ie.get(this),r=t.colors.findIndex(n=>G(n)===G(Ke(e)));return r<0?null:t.targets[r]}sourceColorAssignedTo(e){let t=Ie.get(this),r=t.targets.indexOf(e);return r<0?null:t.colors[r]}assign(e,t){(!Number.isInteger(t)||t<0||t>15)&&k("mapping","invalidTargetIndex",{targetIndex:t});let r=Ie.get(this),n=Ke(e),i=r.colors.findIndex(a=>G(a)===G(n));if(i<0&&k("mapping","missingSourceColor",{sourceColor:n}),r.targets[i]===t)return;let o=r.targets.indexOf(t);if(o>=0)[r.targets[i],r.targets[o]]=[r.targets[o],r.targets[i]];else{let a=r.unused.indexOf(t),s=r.targets[i];r.targets[i]=t,r.unused[a]=s}}swap(e,t){let r=Ie.get(this),n=a=>{let s=Ke(a),c=r.colors.findIndex(u=>G(u)===G(s));return c<0&&k("mapping","missingSourceColor",{sourceColor:s}),c},i=n(e),o=n(t);[r.targets[i],r.targets[o]]=[r.targets[o],r.targets[i]]}replaceMappings(e){let t=Ie.get(this),r=hr(t.colors,e),n=t.colors.map(a=>r.get(G(a))),i=new Set(n),o=[...t.unused.filter(a=>!i.has(a)),...t.targets.filter(a=>!i.has(a))];t.targets=n,t.unused=o}resetToInitialMappings(){let e=Ie.get(this);e.targets=[...e.initialTargets],e.unused=[...e.initialUnused]}};function qn({sourceColors:e,mappings:t}){return new Wn(Ir(e),t)}var Xn=class{constructor(e){Le.set(this,e),Re.set(this,"prepared"),Object.freeze(this)}get sourceImage(){return Le.get(this).sourceImage}get pngMetadata(){return Le.get(this).metadata}get sourceColors(){return Le.get(this).colors}get sourceColorCount(){return this.sourceColors.length}get status(){return Le.get(this).status}get sourcePaletteRecognition(){return Le.get(this).recognition}get proposedMappings(){return Le.get(this).mappings}get transparentPixelMask(){return new Uint8Array(Le.get(this).mask)}get hasTransparency(){return Le.get(this).mask.includes(1)}get proposedTargetPalette(){return this.makeMappingState().targetPalette}get canonicalImage(){return this.status==="alreadyCanonical"?this.accept().indexedImage:null}makeMappingState(){return new Wn(this.sourceColors,this.proposedMappings)}accept(e=this.proposedMappings){let t=Ie.has(e)?e.mappings:e,r=Le.get(this),n=hr(r.colors,t),i=Se.get(r.sourceImage),o=new Uint8Array(i.width*i.height);for(let s=0;s<o.length;s++){if(r.mask[s])continue;let c=s*4,u=i.rgba[c]<<16|i.rgba[c+1]<<8|i.rgba[c+2],d=n.get(u);d===void 0&&k("mapping","missingSourceColor",{sourceColor:Ke({r:i.rgba[c],g:i.rgba[c+1],b:i.rgba[c+2]})}),o[s]=d}let a=et(r.colors.map(s=>({sourceColor:s,targetIndex:n.get(G(s))})));return new xo({...r,prepared:this,mappings:a,indices:o,usesProposedMapping:a.every((s,c)=>s.targetIndex===r.mappings[c].targetIndex)})}},xo=class{constructor(e){Pe.set(this,e),Re.set(this,"accepted"),Object.freeze(this)}get sourceImage(){return Pe.get(this).sourceImage}get pngMetadata(){return Pe.get(this).metadata}get sourceColors(){return Pe.get(this).colors}get preparedImport(){return Pe.get(this).prepared}get acceptedMappings(){return Pe.get(this).mappings}get sourcePaletteRecognition(){return Pe.get(this).recognition}get usesProposedMapping(){return Pe.get(this).usesProposedMapping}get indexedImage(){let e=Pe.get(this);return Object.freeze({width:e.sourceImage.width,height:e.sourceImage.height,indices:new Uint8Array(e.indices)})}get transparentPixelMask(){return new Uint8Array(Pe.get(this).mask)}get hasTransparency(){return Pe.get(this).mask.includes(1)}get usedCanonicalIndices(){return Uint8Array.from(this.acceptedMappings.map(e=>e.targetIndex)).sort()}get unusedCanonicalIndices(){let e=new Set(this.usedCanonicalIndices);return Uint8Array.from(Jt.filter(t=>!e.has(t)))}canonicalPreview(){let e=Pe.get(this),t=new Uint8Array(e.indices.length*4);for(let r=0;r<e.indices.length;r++){if(e.mask[r])continue;let n=Ct[e.indices[r]],i=r*4;t[i]=n.r,t[i+1]=n.g,t[i+2]=n.b,t[i+3]=255}return ut({width:e.sourceImage.width,height:e.sourceImage.height,rgba:t,colorSpace:"deviceRGB",alphaMode:"premultiplied"})}};function Mr(e,{metadata:t=null,diagnosticColorLimit:r=256,limits:n=De}={}){we(e.width,e.height,n),(!Number.isSafeInteger(r)||r<16)&&k("preparation","invalidDiagnosticColorLimit",{limit:r});let i=lt(e),o=Se.get(i),a;try{a=Qn(o.rgba,{stoppingAfter:r})}catch(l){throw l.code==="noPixels"&&k("preparation","noVisiblePixels"),l.code==="partiallyTransparentPixel"&&k("preparation",l.code,l.details),l}a.exceededLimit&&k("preparation","tooManyColors",{count:Object.freeze({kind:"exceeds",value:r}),maximum:16}),a.colors.length>16&&k("preparation","tooManyColors",{count:Object.freeze({kind:"exact",value:a.colors.length}),maximum:16}),t!==null&&!ho(t)&&k("preparation","invalidPNGMetadata");let s=t,c=vo(a.colors,s),{recognition:u,mappings:d}=$n(c,s);return new Xn({sourceImage:i,metadata:s,colors:c,mappings:d,mask:Kn(o),status:u.kind==="canonical"?"alreadyCanonical":"needsMapping",recognition:u})}function $n(e,t){let r=e.every(a=>en.has(G(a))),n=r?null:fo(e,t)??Cr(e,Jt),i=Object.freeze({kind:r?"canonical":n?"known":"inferred",isRecognized:r||n!==null,paletteIDs:Object.freeze(n?[...n.paletteIDs]:[])}),o=r?et(e.map(a=>({sourceColor:a,targetIndex:en.get(G(a))}))):n?et(e.map((a,s)=>({sourceColor:a,targetIndex:n.targets[s]}))):Vn(e);return{recognition:i,mappings:o}}function Kn(e){let t=new Uint8Array(e.width*e.height);for(let r=0;r<t.length;r++)t[r]=e.rgba[r*4+3]===0?1:0;return t}function Ao(e,{diagnosticColorLimit:t=256,limits:r=De}={}){(!Number.isSafeInteger(t)||t<16)&&k("preparation","invalidDiagnosticColorLimit",{limit:t});let n=new Map,i=()=>k("preparation","tooManyColors",{count:Object.freeze({kind:"exceeds",value:t}),maximum:16}),o=e.map(l=>{we(l.width,l.height,r);let g=lt(l),m=Se.get(g),h=Object.freeze([]);try{let p=Qn(m.rgba,{stoppingAfter:t});p.exceededLimit&&i(),h=p.colors}catch(p){if(p.code==="partiallyTransparentPixel"&&k("preparation",p.code,p.details),p.code!=="noPixels")throw p}for(let p of h)n.set(G(p),p);return n.size>t&&i(),{sourceImage:g,raw:m,colors:h}});n.size||k("preparation","noVisiblePixels"),n.size>16&&k("preparation","tooManyColors",{count:Object.freeze({kind:"exact",value:n.size}),maximum:16});let a=Object.freeze([...n.values()]),{recognition:s,mappings:c}=$n(a,null),u=new Map(c.map(l=>[G(l.sourceColor),l.targetIndex])),d=o.map(({sourceImage:l,raw:g,colors:m})=>new Xn({sourceImage:l,metadata:null,colors:m,mappings:et(m.map(h=>({sourceColor:h,targetIndex:u.get(G(h))}))),mask:Kn(g),status:s.kind==="canonical"?"alreadyCanonical":"needsMapping",recognition:s}));return Object.freeze({sourceColors:a,proposedMappings:c,sourcePaletteRecognition:s,pictures:Object.freeze(d)})}function tn(e){let t=Se.get(lt(e));if(t.width<3)return null;let r=0,n=0,i=0,o=0;for(let a=0;a<t.height;a++)for(let s=0;s<t.width-1;s++){let c=(a*t.width+s)*4,u=c+4,d=[0,1,2,3].every(l=>t.rgba[c+l]===t.rgba[u+l]);s%2===0?(n++,d&&r++):(o++,d&&i++)}return r/n-i/o}function Hn(e,t){let r=lt(e),n=lt(t);if(r.width!==n.width||r.height!==n.height||r.colorSpace!==n.colorSpace||r.alphaMode!==n.alphaMode)return null;let i=tn(r),o=tn(n);return i===null||o===null||Math.abs(i-o)<.02?null:i>o?0:1}function Oo({evenColumns:e,oddColumns:t,limits:r=De}){let n=Se.get(lt(e)),i=Se.get(lt(t));(n.width!==i.width||n.height!==i.height)&&k("relatedPhase","mismatchedDimensions"),(n.colorSpace!==i.colorSpace||n.alphaMode!==i.alphaMode)&&k("relatedPhase","incompatiblePixelFormat"),we(n.width,n.height,r);let o=new Uint8Array(n.rgba);for(let a=0;a<n.height;a++)for(let s=1;s<n.width;s+=2){let c=(a*n.width+s)*4;o.set(i.rgba.subarray(c,c+4),c)}return ut({width:n.width,height:n.height,rgba:o,colorSpace:n.colorSpace,alphaMode:n.alphaMode})}var Eo=class{constructor(e){it.set(this,e),Re.set(this,"relatedPrepared"),Object.freeze(this)}get phaseA(){return it.get(this).phaseA}get phaseB(){return it.get(this).phaseB}get intent(){return it.get(this).intent}get evenColumnPhase(){return it.get(this).evenColumnPhase}get phaseOnlyColors(){return it.get(this).phaseOnlyColors}accept(e=this.intent.makeMappingState()){Ie.has(e)||k("mapping","invalidMappingState");let t=this.intent.accept(e),r=Array.from(t.unusedCanonicalIndices),n=new Set(this.phaseOnlyColors.map(G)),i=it.get(this).matchingPaletteMappings?.filter(d=>n.has(G(d.sourceColor))),o=i?.every(d=>r.includes(d.targetIndex))?i:Vn(this.phaseOnlyColors,r),a=et([...t.acceptedMappings,...o]),s=new Map(a.map(d=>[G(d.sourceColor),d.targetIndex])),c=d=>d.accept(d.sourceColors.map(l=>({sourceColor:l,targetIndex:s.get(G(l))}))),u=Object.freeze({intent:t,phaseA:c(this.phaseA),phaseB:c(this.phaseB),evenColumnPhase:this.evenColumnPhase,sharedMappings:a,phaseOnlyMappings:o});return Re.set(u,"relatedAccepted"),u}};function Yn({phaseA:e,phaseB:t,evenColumnPhase:r="phaseB",limits:n=De}){(!Le.has(e)||!Le.has(t))&&k("relatedPhase","invalidPreparedImport"),["phaseA","phaseB"].includes(r)||k("relatedPhase","invalidPhaseRole");let i=r==="phaseA"?e:t,o=r==="phaseA"?t:e,a=Oo({evenColumns:i.sourceImage,oddColumns:o.sourceImage,limits:n}),s=new Map([...e.sourceColors,...t.sourceColors].map(l=>[G(l),l]));s.size>16&&k("relatedPhase","tooManySourceColors",{count:s.size,maximum:16});let c=Mr(a,{limits:n}),u=new Set(c.sourceColors.map(G)),d=Ir([...s.values()].filter(l=>!u.has(G(l))).sort((l,g)=>l.r-g.r||l.g-g.g||l.b-g.b));return new Eo({phaseA:e,phaseB:t,intent:c,evenColumnPhase:r,phaseOnlyColors:d})}var x=Math.fround,Tr=3.141592502593994,Ee=Float32Array.from({length:256},(e,t)=>x(t/255));function Zn(e){let t=Math.round(e);return t-e===.5&&t%2!==0?t-1:t}function st(e){return e>0?e<1?Zn(x(e*255)):255:0}function Co(e){return{radius:x(e.radius),tubeGamma:x(e.crtGamma),spotSize:x(e.spotSize),spotGrowth:x(e.spotGrowth),maskStrength:x(e.maskStrength),maskBrightBoost:x(e.maskBrightBoost),halation:x(e.halation),blurWidth:x(e.blurWidth),rasterBloom:x(e.rasterBloom),overscan:1}}function Jn(e){let t=x(x(Math.round(e.brightness*1e3))*x(.001)),r=x(x(Math.round(e.contrast*1e3))*x(.001)),n=null;if(t!==1||r!==1){let c=x(.00392156862745098);n=Uint8Array.from({length:256},(u,d)=>{let l=x(d*c),g=Math.min(Math.max(x(x(x(l*r)+t)-1),0),1);return Math.trunc(x(g*255))})}let i=e.saturation===1?null:x(e.saturation);if(!n&&i===null)return null;let[o,a,s]=[x(.299),x(.587),x(.114)];return(c,u,d,l,g)=>{if(n&&([c,u,d]=[n[c],n[u],n[d]]),i===null){l[g]=c,l[g+1]=u,l[g+2]=d;return}let[m,h,p]=[Ee[c],Ee[u],Ee[d]],b=x(x(x(m*o)+x(h*a))+x(p*s));l[g]=st(x(b+x(x(m-b)*i))),l[g+1]=st(x(b+x(x(h-b)*i))),l[g+2]=st(x(b+x(x(p-b)*i)))}}function Io(e){if(e<960)return null;let t=x(500/e),r=x(40/e),n=x(t-x(.5*r)),i=x(t+x(.5*r)),o=Math.max(0,x(i-.5)),a=[x(x(i+n)-x(x(o*o)/x(i-n)))],s=x(2*Tr);for(let c=1;c<=7;c++){let u=x(s*c),d=x(x(Math.cos(x(u*n)))-x(Math.cos(x(u*Math.min(i,.5)))));a.push(x(x(2*d)/x(x(u*u)*x(i-n))))}return Float32Array.from(a)}function Mo(e,t,r){return[x(e),x(x(t)/x(.75))].map(n=>{let i=x(x(r*n)/320),o=Array.from({length:9},(s,c)=>x(Math.exp(x(x(-(c*c)/i)/i)))),a=0;for(let s=1;s<=8;s++)a=x(a+o[s]);return o.push(x(1/x(1+x(2*a)))),Float32Array.from(o)})}function To(e,t){let r=[],n=e,i=t,o=x(1/(e*t));do{n=Math.trunc((n+7)/8),i=Math.trunc((i+7)/8),o=x(o*64);let a=n===1&&i===1;r.push({width:n,height:i,gain:a?o:1})}while(n>1||i>1);return r}function zo(e){let t=x(1/e),r=x(.04),n=(i,o)=>st(x(Math.pow(x(x(Math.pow(i,e))+x(r*x(Math.pow(o,e)))),t)));return{redGreen:Uint8Array.from({length:256},(i,o)=>n(Ee[o],Ee[o])),blue:Uint8Array.from({length:256},(i,o)=>n(Ee[o],Ee[o&252]))}}function So(e){return Float32Array.from(Ee,t=>x(Math.pow(t,e)))}var f=Math.fround,rn=f(1-2**-24),Dt=(e,t)=>Number.isNaN(e)?t:Number.isNaN(t)?e:Math.max(e,t),Kt=(e,t)=>Number.isNaN(e)?t:Number.isNaN(t)?e:Math.min(e,t),ei=e=>Kt(Dt(e,0),1),wt=(e,t)=>t<e?t:e;function ti(e,t){let{width:r,height:n}=e,i=Jn(t),o=new Uint8Array(r*n*3);if(e.rgba){let{rgba:a}=e;for(let s=0,c=0;c<o.length;s+=4,c+=3)i?i(a[s],a[s+1],a[s+2],o,c):[o[c],o[c+1],o[c+2]]=[a[s],a[s+1],a[s+2]]}else{let a=new Uint8Array(48);Ct.forEach(({r:s,g:c,b:u},d)=>{i?i(s,c,u,a,d*3):a.set([s,c,u],d*3)});for(let s=0,c=0;s<e.indices.length;s++,c+=3){let u=e.indices[s]*3;o[c]=a[u],o[c+1]=a[u+1],o[c+2]=a[u+2]}}return{width:r,height:n,rgb:o}}function Ro(e){let t=ti({width:16,height:1,indices:Uint8Array.from({length:16},(r,n)=>n)},e);return Array.from({length:16},(r,n)=>({r:t.rgb[n*3],g:t.rgb[n*3+1],b:t.rgb[n*3+2]}))}function jo({width:e,height:t,rgb:r},n){let i=new Uint8Array(r.length);for(let o=0;o<t;o++){let a=o*e;for(let s=0;s<e;s++)for(let c=0;c<3;c++){let u=l=>l<0||l>=e?0:Ee[r[(a+l)*3+c]],d=f(u(s)*n[0]);for(let l=1;l<=7;l++)d=f(d+f(u(s-l)*n[l])),d=f(d+f(u(s+l)*n[l]));i[(a+s)*3+c]=st(d)}}return{width:e,height:t,rgb:i}}function ko(e){let t=e;for(let r of To(e.width,e.height)){let n=t,i=f(r.gain/64),o=new Uint8Array(r.width*r.height*3);for(let a=0;a<r.height;a++)for(let s=0;s<r.width;s++)for(let c=0;c<3;c++){let u=0;for(let l=a*8;l<Math.min(a*8+8,n.height);l++)for(let g=s*8;g<Math.min(s*8+8,n.width);g++)u+=n.rgb[(l*n.width+g)*3+c];let d=Zn(f(u*i));o[(a*r.width+s)*3+c]=Math.min(d,255)}t={width:r.width,height:r.height,rgb:o}}return f(f(f(Ee[t.rgb[0]]+Ee[t.rgb[1]])+Ee[t.rgb[2]])/3)}function Po({width:e,height:t,rgb:r},n){let{redGreen:i,blue:o}=zo(n),a=new Uint8Array(r.length);for(let s=0;s<r.length;s+=3)a[s]=i[r[s]],a[s+1]=i[r[s+1]],a[s+2]=o[r[s+2]];return{width:e,height:t,rgb:a}}function nn({width:e,height:t,rgb:r},n,i,o){let a=So(o),s=f(1/o),c=new Uint8Array(r.length);for(let u=0;u<t;u++)for(let d=0;d<e;d++)for(let l=0;l<3;l++){let g=0;for(let m=-8;m<=8;m++){let h=n?d:Math.min(Math.max(d+m,0),e-1),p=n?Math.min(Math.max(u+m,0),t-1):u;g=f(g+f(a[r[(p*e+h)*3+l]]*i[Math.abs(m)]))}c[(u*e+d)*3+l]=st(f(Math.pow(f(g*i[9]),s)))}return{width:e,height:t,rgb:c}}var on=new WeakMap;function zr(e,t){let r=Co(t),n=JSON.stringify([t.brightness,t.contrast,t.saturation,t.crtGamma,t.blurWidth]),i=on.get(e);if(i?.key!==n){let o=r.tubeGamma,a=ti(e,t),s=Io(a.width),c=s?jo(a,s):a,[u,d]=Mo(a.width,a.height,r.blurWidth),l=Po(c,o),g=nn(nn(l,!1,u,o),!0,d,o);i={key:n,image:l,blur:g,meanBrightness:ko(c)},on.set(e,i)}return{parameters:r,image:i.image,blur:i.blur,meanBrightness:i.meanBrightness}}var Wt=2,Et=f(.75);function an(e,t,r){let n=Dt(f(Math.sqrt(f(f(e*e)+f(t*t)))),f(1e-5)),i=f(f(Math.sin(f(n/r)))/n),o=f(1-f(Math.cos(f(n/r)))),a=f(f(Wt/r)+o);return[f(f(Wt*f(e*i))/a),f(f(Wt*f(t*i))/a)]}function ri(e,t){let r=f(1-f(e.rasterBloom*f(t-.5))),n=an(.5,0,e.radius)[0],i=an(0,f(.5*Et),e.radius)[1],o=f(f(2*n)/1),a=f(f(2*i)/Et),s=a>=o?a:o,c=f(e.spotSize+e.spotGrowth),u=f(c/f(1+f(Math.exp(f(-1/f(c*c))))));return{rasterBloom:r,stretch:s,beamNorm:u}}function Lo(e,t,r,n,i,o,a,s){let c=f(f(e+.5)/r),u=f(f(t+.5)/n);if(!i){s[0]=f(f(f(c-.5)/o.overscan)+.5),s[1]=f(f(f(u-.5)/o.overscan)+.5);return}let d=o.radius,l=Wt,g=f(f(f(c-.5)*1)*a),m=f(f(f(u-.5)*Et)*a),h=f(f(f(g*g)+f(m*m))+f(l*l)),p=f(-2*f(f(d*l)+f(l*l))),b=f(f(l*l)+f(f(2*d)*l)),w=f(f(f(-p)-f(Math.sqrt(f(f(p*p)-f(f(4*h)*b)))))/f(2*h)),M=f(f(w*g)/d),C=f(f(w*m)/d),A=Dt(Math.abs(f(d*f(Math.acos(f(Math.sqrt(f(1-f(f(M*M)+f(C*C))))))))),f(1e-5)),T=f(Math.sin(f(A/d)));s[0]=f(f(f(f(M*A)/T)/1)+.5),s[1]=f(f(f(f(C*A)/T)/Et)+.5)}function Do(e,t){let r=f(.01),n=f(wt(e,f(1-e))*1),i=f(wt(t,f(1-t))*Et),o=f(r-wt(n,r)),a=f(r-wt(i,r));return ei(f(f(r-f(Math.sqrt(f(f(o*o)+f(a*a)))))*1e3))}function Ft(e){let t=Dt(Math.abs(f(e*Tr)),f(1e-5));return f(f(f(2*f(Math.sin(t)))*f(Math.sin(f(t*.5))))/f(t*t))}var sn=e=>Math.trunc(Kt(Dt(e,-1e6),1e6));function Ot({parameters:e,image:t,blur:r,meanBrightness:n},i,o,a){let{rasterBloom:s,stretch:c,beamNorm:u}=ri(e,n),d=e.tubeGamma,{spotSize:l,spotGrowth:g,halation:m,maskStrength:h,maskBrightBoost:p}=e,b=f(e.blurWidth/320),w=f(1-f(h*f(1-p))),M=f(w+f(f(1-w)*.5)),C=f(M/.5),A=f(1-h),T=f(h*p),S=f(.0031308),j=f(12.92),re=f(1.055),ce=f(.055),te=f(1/f(2.4)),L=f(.1749),D=t.width,ne=t.height,J=f(ne),$=new Uint8Array(o*a*4).fill(255),_=o+o%2,K=new Float32Array(_*2),ie=new Float32Array(_*2),ee=new Float32Array(_*2),U=[0,0],F=[0,0,0,0],oe=[[0,0,0],[0,0,0],[0,0,0]],me=[0,0,0],fe=[0,0,0],Ye=(q,V,Z)=>{for(let he=0;he<3;he++){let pe=0;for(let de=0;de<4;de++){let Ue=q-1+de,Me=Ue>=0&&V>=0&&Ue<D&&V<ne?Ee[t.rgb[(V*D+Ue)*3+he]]:0;pe=f(de===0?Me*F[0]:pe+f(Me*F[de]))}Z[he]=f(Math.pow(ei(pe),d))}},Be=(q,V)=>{let Z=f(q/V);return f(f(u*f(Math.exp(f(-Z*Z))))/V)},je=(q,V,Z)=>{let he=f(l+f(g*f(Math.pow(Z,3)))),pe=f(f(f(Be(q,he)+Be(f(q+V),he))/3)+f(Be(f(q-V),he)/3));return f(Z*pe)},ye=(q,V,Z)=>Ee[r.rgb[(V*r.width+q)*3+Z]],xe=(q,V)=>q<=0?0:q>=V-1?V-1:Math.trunc(q),tt=q=>{let V=f(Math.exp(f(-q*q)));return f(f(f((q<0?-.5:.5)*f(Math.sqrt(f(1-V))))*f(1+f(L*V)))+.5)},ht=q=>q<S?f(j*q):f(f(re*f(Math.pow(q,te)))-ce);for(let q=0;q<a;q+=2){for(let V=0;V<2;V++)for(let Z=0;Z<_;Z++){let he=V*_+Z;Lo(Z,q+V,o,a,i,e,c,U),K[he]=U[0],ie[he]=U[1],ee[he]=f(f(f(f(U[1]-.5)*s)+.5)*J)}for(let V=0;V<2&&q+V<a;V++)for(let Z=0;Z<o;Z++){let he=V*_+Z,pe=V*_+(Z&-2),de=f(ee[pe+1]-ee[pe]),Ue=f(ee[_+Z]-ee[Z]),Me=((q+V)*o+Z)*4,rt=K[he],E=ie[he];if(!Number.isFinite(rt)||!Number.isFinite(E)){$[Me]=0,$[Me+1]=0,$[Me+2]=0;continue}let P=f(f(Math.abs(de)+Math.abs(Ue))/3),ue=Do(rt,E),be=f(f(f(rt-.5)*s)+.5),Te=f(f(f(E-.5)*s)+.5),Ce=f(f(be*D)-.5),ke=f(f(Te*ne)-0),Ae=Math.floor(Ce),_e=Math.floor(ke),ge=Kt(f(Ce-Ae),rn),Xe=Kt(f(ke-_e),rn),Ge=sn(Ae),Ze=sn(_e);F[0]=Ft(f(1+ge)),F[1]=Ft(ge),F[2]=Ft(f(1-ge)),F[3]=Ft(f(2-ge));let v=f(f(f(F[0]+F[1])+F[2])+F[3]);for(let ae=0;ae<4;ae++)F[ae]=f(F[ae]/v);let O=f(Xe-.5);Ye(Ge,Ze,oe[0]),Ye(Ge,Ze-1,oe[1]),Ye(Ge,Ze+1,oe[2]);let I=f(f(be*r.width)-.5),z=f(f(Te*r.height)-.5),N=Math.floor(I),Q=Math.floor(z),B=f(I-N),le=f(z-Q),Oe=xe(N,r.width),Fe=xe(f(N+1),r.width),nt=xe(Q,r.height),Vr=xe(f(Q+1),r.height),Ai=f(f(wt(be,f(1-be))*1)/b),Oi=f(f(wt(Te,f(1-Te))*Et)/b),Ei=f(tt(Ai)*tt(Oi)),Ci=f(ue*s);for(let ae=0;ae<3;ae++){let $e=f(f(je(O,P,oe[0][ae])+je(f(O+1),P,oe[1][ae]))+je(f(O-1),P,oe[2][ae])),pt=ye(Oe,nt,ae),or=ye(Fe,nt,ae),Nt=ye(Oe,Vr,ae),Mi=ye(Fe,Vr,ae),Wr=f(pt+f(f(or-pt)*B)),Ti=f(Nt+f(f(Mi-Nt)*B));fe[ae]=f(Math.pow(f(Wr+f(f(Ti-Wr)*le)),d)),$e=f($e+f(f(f(fe[ae]*Ei)-$e)*m)),me[ae]=f($e*Ci)}let Ii=(Z&1)===0;for(let ae=0;ae<3;ae++){let $e=me[ae],pt=f(f(A*$e)+f(f(T*$e)*$e)),or=f(f(C*$e)-f(f(f(1/.5)-1)*pt)),Nt=ae===1===Ii?0:1;$[Me+ae]=st(ht(f(pt+f(f(or-pt)*Nt))))}}}return{width:o,height:a,rgba:$}}function Uo(e,{settings:t,width:r,height:n,deviceScale:i}){let o=zr(e,t);if(i===1)return Ot(o,t.curvature,r,n);let a=Ot(o,t.curvature,r*i,n*i),s=null;return{width:r,height:n,device:a,get rgba(){return s??=Ot(o,t.curvature,r,n),s.rgba}}}var dr=Object.freeze({presetMaximum:1,shareOverOne:.001,mean:.03});function No(e,t){if(e.length!==t.length)return{maximum:1/0,shareOverOne:1,mean:1/0};let r=0,n=0,i=0;for(let a=0;a<e.length;a+=4){let s=0;for(let c=0;c<3;c++){let u=Math.abs(e[a+c]-t[a+c]);s=Math.max(s,u),i+=u}r=Math.max(r,s),s>1&&(n+=1)}let o=e.length/4;return{maximum:r,shareOverOne:n/o,mean:i/(o*3)}}function Bo(e,t){return Ui(t)?e.maximum<=dr.presetMaximum:e.shareOverOne<=dr.shareOverOne&&e.mean<=dr.mean}var Qe=Math.fround,_o=`#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;
precision highp sampler2D;

uniform usampler2D image;
uniform usampler2D blur;
uniform sampler2D unitValues;
uniform ivec2 imageSize;
uniform ivec2 outputSize;
uniform int curvature;
uniform float radius;
uniform float tubeGamma;
uniform float spotSize;
uniform float spotGrowth;
uniform float halation;
uniform float overscan;
uniform float rasterBloom;
uniform float stretch;
uniform float beamNorm;
uniform float blurScale;
uniform float darkGain;
uniform float boost;
uniform float brightGain;
// Always 0, but unknown to the compiler; see product().
uniform uint zero;
out vec4 color;

const float PI = ${Tr};
const vec2 TUBE_ASPECT = vec2(1.0, 0.75);

// A product rounded before it is used, as on the CPU, rather than fused into an addition.
float product(float a, float b) {
  return uintBitsToFloat(floatBitsToUint(a * b) ^ zero);
}

vec3 product3(vec3 a, float b) {
  return vec3(product(a.x, b), product(a.y, b), product(a.z, b));
}

float unit(uint value) {
  return texelFetch(unitValues, ivec2(int(value), 0), 0).r;
}

vec3 texel(usampler2D source, ivec2 position) {
  uvec3 value = texelFetch(source, position, 0).rgb;
  return vec3(unit(value.r), unit(value.g), unit(value.b));
}

float power(float value, float exponent) {
  return value <= 0.0 ? 0.0 : pow(value, exponent);
}

vec3 power3(vec3 value, float exponent) {
  return vec3(power(value.x, exponent), power(value.y, exponent), power(value.z, exponent));
}

// The tube's picture coordinates at an output pixel's center, before raster bloom. False where the CPU's are not
// numbers: beyond the curved tube's edge.
bool tubeCoordinates(ivec2 pixel, out vec2 result) {
  vec2 uv = (vec2(pixel) + 0.5) / vec2(outputSize);
  if (curvature == 0) {
    result = (uv - 0.5) / overscan + 0.5;
    return true;
  }
  vec2 xy = (uv - 0.5) * TUBE_ASPECT * stretch;
  float a = (product(xy.x, xy.x) + product(xy.y, xy.y)) + 4.0;
  float b = -2.0 * (radius * 2.0 + 4.0);
  float c = 4.0 + (2.0 * radius) * 2.0;
  float discriminant = product(b, b) - product(4.0 * a, c);
  if (!(discriminant >= 0.0)) {
    return false;
  }
  float t = (-b - sqrt(discriminant)) / (2.0 * a);
  vec2 surface = (t * xy) / radius;
  float inner = 1.0 - (product(surface.x, surface.x) + product(surface.y, surface.y));
  // The CPU takes the larger of a number and not a number as the number.
  float r = inner < 0.0 ? 1e-5 : max(abs(radius * acos(sqrt(inner))), 1e-5);
  result = ((surface * r) / sin(r / radius)) / TUBE_ASPECT + 0.5;
  return true;
}

float rasterRow(vec2 tube) {
  return product(product(tube.y - 0.5, rasterBloom) + 0.5, float(imageSize.y));
}

float roundedCorner(vec2 uv) {
  vec2 distance = min(uv, 1.0 - uv) * TUBE_ASPECT;
  vec2 inset = 0.01 - min(distance, vec2(0.01));
  return clamp((0.01 - sqrt(product(inset.x, inset.x) + product(inset.y, inset.y))) * 1000.0, 0.0, 1.0);
}

float lanczosTap(float phase) {
  float p = max(abs(phase * PI), 1e-5);
  return (2.0 * sin(p) * sin(p * 0.5)) / product(p, p);
}

// The four-tap scanline in linear light, with black beyond the picture.
vec3 scanline(int x, int y, vec4 taps) {
  vec3 sum = vec3(0.0);
  for (int tap = 0; tap < 4; tap++) {
    int column = x - 1 + tap;
    vec3 value = column >= 0 && y >= 0 && column < imageSize.x && y < imageSize.y
      ? texel(image, ivec2(column, y)) : vec3(0.0);
    sum = tap == 0 ? product3(value, taps[0]) : sum + product3(value, taps[tap]);
  }
  return power3(clamp(sum, 0.0, 1.0), tubeGamma);
}

float beam(float distance, float width) {
  float offset = distance / width;
  return product(beamNorm, exp(-product(offset, offset))) / width;
}

// Three beam samples of one scanline across the output pixel's footprint.
float oversampled(float line, float step, float value) {
  float width = spotSize + product(spotGrowth, product(product(value, value), value));
  return product(value, (beam(line, width) + beam(line + step, width)) / 3.0 + beam(line - step, width) / 3.0);
}

vec3 oversampled3(float line, float step, vec3 value) {
  return vec3(oversampled(line, step, value.x), oversampled(line, step, value.y), oversampled(line, step, value.z));
}

float edge(float distance) {
  float g = exp(-product(distance, distance));
  return product((distance < 0.0 ? -0.5 : 0.5) * sqrt(1.0 - g), 1.0 + product(0.1749, g)) + 0.5;
}

float encoded(float value) {
  return value < 0.0031308 ? product(12.92, value) : product(1.055, power(value, 1.0 / 2.4)) - 0.055;
}

float toByte(float value) {
  if (!(value > 0.0)) {
    return 0.0;
  }
  if (!(value < 1.0)) {
    return 255.0;
  }
  return roundEven(product(value, 255.0));
}

void main() {
  // The canvas's first row is the framebuffer's last.
  ivec2 pixel = ivec2(int(gl_FragCoord.x), outputSize.y - 1 - int(gl_FragCoord.y));
  // The pixel's 2x2 quad, whose differences stand for fwidth: its row's pair of columns, and its column's pair of rows.
  ivec2 quad = pixel & ~1;
  vec2 left;
  vec2 right;
  vec2 top;
  vec2 bottom;
  bool valid = tubeCoordinates(ivec2(quad.x, pixel.y), left) && tubeCoordinates(ivec2(quad.x + 1, pixel.y), right)
    && tubeCoordinates(ivec2(pixel.x, quad.y), top) && tubeCoordinates(ivec2(pixel.x, quad.y + 1), bottom);
  if (!valid) {
    color = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }
  vec2 tube = (pixel.x & 1) == 0 ? left : right;
  float footprint = (abs(rasterRow(right) - rasterRow(left)) + abs(rasterRow(bottom) - rasterRow(top))) / 3.0;

  float corner = roundedCorner(tube);
  vec2 uv = (tube - 0.5) * rasterBloom + 0.5;
  vec2 raster = vec2(product(uv.x, float(imageSize.x)) - 0.5, product(uv.y, float(imageSize.y)));
  vec2 floored = floor(raster);
  vec2 fraction = min(raster - floored, vec2(0.99999994));
  ivec2 source = ivec2(clamp(floored, -1e6, 1e6));
  vec4 taps = vec4(lanczosTap(1.0 + fraction.x), lanczosTap(fraction.x), lanczosTap(1.0 - fraction.x),
    lanczosTap(2.0 - fraction.x));
  taps = taps / (((taps.x + taps.y) + taps.z) + taps.w);
  float line = fraction.y - 0.5;
  vec3 value = (oversampled3(line, footprint, scanline(source.x, source.y, taps))
    + oversampled3(line + 1.0, footprint, scanline(source.x, source.y - 1, taps)))
    + oversampled3(line - 1.0, footprint, scanline(source.x, source.y + 1, taps));

  // The blurred glow, sampled bilinearly with the edge pixels repeated.
  vec2 texelPosition = vec2(product(uv.x, float(imageSize.x)), product(uv.y, float(imageSize.y))) - 0.5;
  vec2 base = floor(texelPosition);
  vec2 weight = texelPosition - base;
  ivec2 last = imageSize - 1;
  ivec2 first = ivec2(clamp(base, vec2(0.0), vec2(last)));
  ivec2 second = ivec2(clamp(base + 1.0, vec2(0.0), vec2(last)));
  vec3 p00 = texel(blur, first);
  vec3 p10 = texel(blur, ivec2(second.x, first.y));
  vec3 p01 = texel(blur, ivec2(first.x, second.y));
  vec3 p11 = texel(blur, second);
  vec3 glowTop = p00 + product3(p10 - p00, weight.x);
  vec3 glowBottom = p01 + product3(p11 - p01, weight.x);
  vec3 glow = power3(glowTop + product3(glowBottom - glowTop, weight.y), tubeGamma);

  vec2 distance = (min(uv, 1.0 - uv) * TUBE_ASPECT) / blurScale;
  float edges = product(edge(distance.x), edge(distance.y));
  value = value + product3(product3(glow, edges) - value, halation);
  value = product3(value, product(corner, rasterBloom));

  // The aperture mask, then sRGB encoding.
  vec3 mask = (pixel.x & 1) == 0 ? vec3(1.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
  vec3 bytes;
  for (int channel = 0; channel < 3; channel++) {
    float c = value[channel];
    float dark = product(darkGain, c) + product(product(boost, c), c);
    float bright = product(brightGain, c) - dark;
    bytes[channel] = toByte(encoded(dark + product(bright - dark, mask[channel])));
  }
  color = vec4(bytes / 255.0, 1.0);
}`,Ve=Object.freeze({image:11,blur:12,unitValues:13});function Go(e){let{gl:t}=e,r=null,n=!1;function i(){e.prepare();let c=e.program(_o,Ve);t.uniform1ui(c.uniforms.zero,0);let u=e.texture(Ve.unitValues);return e.upload(Ve.unitValues,u,t.R32F,256,1,t.RED,t.FLOAT,Ee),{generation:e.generation,limit:e.limit,final:c,unitValues:u,image:e.texture(Ve.image),blur:e.texture(Ve.blur),planes:null}}function o(c,u){if(c.planes?.image===u.image&&c.planes?.blur===u.blur)return;let{width:d,height:l}=u.image;e.upload(Ve.image,c.image,t.RGB8UI,d,l,t.RGB_INTEGER,t.UNSIGNED_BYTE,u.image.rgb),e.upload(Ve.blur,c.blur,t.RGB8UI,d,l,t.RGB_INTEGER,t.UNSIGNED_BYTE,u.blur.rgb),c.planes={image:u.image,blur:u.blur}}function a(c,u,d,l){r?.generation!==e.generation&&(r=i());let g=r,{image:m}=c;if([m.width,m.height,d,l].some(j=>j>g.limit)||!e.fit(d,l))return!1;for(let[j,re]of[[Ve.image,g.image],[Ve.blur,g.blur],[Ve.unitValues,g.unitValues]])t.activeTexture(t.TEXTURE0+j),t.bindTexture(t.TEXTURE_2D,re);o(g,c);let{parameters:h}=c,{rasterBloom:p,stretch:b,beamNorm:w}=ri(h,c.meanBrightness),{maskStrength:M,maskBrightBoost:C}=h,A=Qe(1-Qe(M*Qe(1-C))),T=Qe(A+Qe(Qe(1-A)*.5)),S=g.final.uniforms;t.useProgram(g.final.program),t.uniform2i(S.imageSize,m.width,m.height),t.uniform2i(S.outputSize,d,l),t.uniform1i(S.curvature,u?1:0);for(let j of["radius","tubeGamma","spotSize","spotGrowth","halation","overscan"])t.uniform1f(S[j],h[j]);return t.uniform1f(S.rasterBloom,p),t.uniform1f(S.stretch,b),t.uniform1f(S.beamNorm,w),t.uniform1f(S.blurScale,Qe(h.blurWidth/320)),t.uniform1f(S.darkGain,Qe(1-M)),t.uniform1f(S.boost,Qe(M*C)),t.uniform1f(S.brightGain,Qe(T/.5)),t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,d,l),t.drawArrays(t.TRIANGLES,0,3),!t.isContextLost()}function s(c){if(n||!e.usable)return null;try{return c()}catch(u){if(u instanceof At)return r=null,n=!0,null;throw u}}return{get usable(){return!n&&e.usable},draw(c,u,d,l,g){return s(()=>a(u,d,l,g)?(e.copy(c,l,g),!0):!1)??!1},read(c,u,d,l){return s(()=>a(c,u,d,l)?e.read(d,l):null)}}}function Fo(){let r=new Uint8Array(4e3);for(let o=0;o<1e3;o++){let a=o%40,s=Math.floor(o/40);r.set([a*6&255,s*10&255,(a+s)*13&255,255],o*4)}let n={width:40,height:25,rgba:r};return[[n,{curvature:!0},75,51],[n,{curvature:!1,saturation:1.6},80,50],[n,{curvature:!0,maskStrength:.6,maskBrightBoost:.25,spotSize:.38,spotGrowth:.2,rasterBloom:.04,halation:.2,blurWidth:3.5,radius:2.2,crtGamma:2.8,brightness:.9,contrast:1.15,saturation:.7},113,75]].map(([o,a,s,c])=>({picture:o,settings:Tn(a),width:s,height:c}))}function Qo(e){return Fo().map(({picture:t,settings:r,width:n,height:i})=>{let o=zr(t,r),a=Ot(o,r.curvature,n,i).rgba,s=e.read(o,r.curvature,n,i),c=s?No(a,s):null;return{width:n,height:i,curvature:r.curvature,difference:c,passes:c!==null&&Bo(c,r)}})}var kt,St;function Vo(){if(kt===void 0){let e=Un();kt=e?Go(e):null}return kt}function Wo(){if(St===void 0){St=!1;try{let e=Vo();St=!!(e&&Qo(e).every(t=>t.passes))}catch{St=!1}}return St&&kt?.usable?kt:null}function qo(e,{settings:t,width:r,height:n,deviceScale:i}){let o=Wo();if(!o)return null;let a=zr(e,t),s={width:r*i,height:n*i},c=null,u=null;return{width:r,height:n,get rgba(){return c??=Ot(a,t.curvature,r,n),c.rgba},device:{...s,draw(d){if(o.draw(d,a,t.curvature,s.width,s.height))return!0;u??=Ot(a,t.curvature,s.width,s.height);let l=d.createImageData(s.width,s.height);return l.data.set(u.rgba),d.putImageData(l,0,0),!1}}}}var Pt=new WeakMap;function He(e){if(e?.aborted)throw new Y("pngAdapter","aborted")}function mr(e,t,r=()=>{}){if(!t)return e;let n,i=new Promise((o,a)=>{n=()=>{r(),a(new Y("pngAdapter","aborted"))},t.addEventListener("abort",n,{once:!0}),t.aborted&&n()});return Promise.race([e,i]).finally(()=>t.removeEventListener("abort",n))}var Xo=class{constructor(e,t){Pt.set(this,{bytes:e,metadata:t}),Object.freeze(this)}get metadata(){return Pt.get(this).metadata}get bytes(){return new Uint8Array(Pt.get(this).bytes)}};async function $o(e,{signal:t,limits:r=De}={}){if(He(t),Pt.has(e))return we(e.metadata.width,e.metadata.height,r),e;let n;if(typeof Blob<"u"&&e instanceof Blob){let o=new Uint8Array(await mr(e.slice(0,33).arrayBuffer(),t));He(t);let a=po(o);we(a.width,a.height,r),n=new Uint8Array(await mr(e.arrayBuffer(),t))}else if(e instanceof ArrayBuffer)n=new Uint8Array(e.slice(0));else if(e instanceof Uint8Array)n=new Uint8Array(e);else throw new Y("pngAdapter","invalidPNGInput");He(t);let i=mo(n);return we(i.width,i.height,r),new Xo(n,i)}async function ni(e,{signal:t,limits:r=De}={}){let n=await $o(e,{signal:t,limits:r});if(He(t),typeof document>"u"||typeof Image>"u")throw new Y("pngAdapter","browserUnavailable");let i=new Image,o=URL.createObjectURL(new Blob([Pt.get(n).bytes],{type:"image/png"})),a;try{i.src=o;try{await mr(i.decode(),t,()=>{i.src=""})}catch(l){throw l instanceof Y?l:new Y("pngAdapter","unreadableImage")}He(t);let s=i.naturalWidth,c=i.naturalHeight;we(s,c,r),a=document.createElement("canvas"),a.width=s,a.height=c;let u=a.getContext("2d",{willReadFrequently:!0,colorSpace:"srgb"});if(!u)throw new Y("pngAdapter","imageConversionFailed");u.imageSmoothingEnabled=!1,u.drawImage(i,0,0);let d=ut({width:s,height:c,rgba:u.getImageData(0,0,s,c).data,colorSpace:"sRGB",alphaMode:"straight"});return He(t),Object.freeze({image:d,metadata:n.metadata})}finally{i.src="",URL.revokeObjectURL(o),a&&(a.width=0,a.height=0)}}async function ii(e,{signal:t,limits:r=De,diagnosticColorLimit:n=256}={}){if(He(t),!Number.isSafeInteger(n)||n<16)throw new Y("preparation","invalidDiagnosticColorLimit",{limit:n});let i=await ni(e,{signal:t,limits:r});He(t);let o=Mr(i.image,{metadata:i.metadata,limits:r,diagnosticColorLimit:n});return He(t),o}var gt=new WeakMap,oi=Object.freeze(["c64","rgb"]),Sr=class{constructor(e){gt.set(this,e),Re.set(this,"picture"),Object.freeze(this)}get kind(){return gt.get(this).kind}get width(){return gt.get(this).width}get height(){return gt.get(this).height}get preparedImport(){return gt.get(this).prepared??null}get hasC64Colors(){let e=this.preparedImport;return e&&Lt(e)}};function ai(e){return gt.get(e)}function cn(e){return new Sr(e)}function ln(e){let{width:t,height:r,alphaMode:n}=e,i=e.rgba,o=new Uint8Array(i.length),a=new Uint8Array(i.length),s=!1;for(let c=0;c<i.length;c+=4){let u=i[c+3];s||=u!==0,o[c+3]=a[c+3]=u;for(let d=c;d<c+3;d++)n==="premultiplied"?(a[d]=i[d],o[d]=u?Math.round(i[d]*255/u):0):(o[d]=i[d],a[d]=Math.round(i[d]*u/255))}if(!s)throw new Y("preparation","noVisiblePixels");return new Sr({kind:"rgb",width:t,height:r,straight:o,premultiplied:a})}function er(e,{kind:t,metadata:r=null,limits:n,diagnosticColorLimit:i=256}={}){if(t!==void 0&&!oi.includes(t))throw new Y("preparation","invalidPictureKind",{kind:t});let o=Re.get(e)==="decoded"?e:ut(e);if(t==="rgb")return we(o.width,o.height,n),ln(o);try{let a=Mr(o,{metadata:r,limits:n,diagnosticColorLimit:i});if(t==="c64"||Lt(a))return new Sr({kind:"c64",width:o.width,height:o.height,prepared:a})}catch(a){if(t==="c64"||!(a instanceof Y)||!["tooManyColors","partiallyTransparentPixel"].includes(a.code))throw a}return ln(o)}async function Ko(e,{kind:t,signal:r,limits:n,diagnosticColorLimit:i=256}={}){let o=await ni(e,{signal:r,limits:n});if(r?.aborted)throw new Y("pngAdapter","aborted");return er(o.image,{kind:t,metadata:o.metadata,limits:n,diagnosticColorLimit:i})}var un=33554432;function Rt(e,t){throw new Y("gifAdapter",e,t)}function Rr(e){return e.length>=6&&e[0]===71&&e[1]===73&&e[2]===70&&e[3]===56&&(e[4]===55||e[4]===57)&&e[5]===97}function Ho(e){return(!Rr(e)||e.length<10)&&Rt("invalidGIF"),{width:e[6]|e[7]<<8,height:e[8]|e[9]<<8}}var jr=Symbol("truncated");function Yo(e){let t=0,r=n=>{if(t+n>e.length)throw jr};return{get offset(){return t},byte(){return r(1),e[t++]},short(){return r(2),t+=2,e[t-2]|e[t-1]<<8},bytes(n){return r(n),t+=n,e.subarray(t-n,t)},subBlocks(){let n=[],i=0;for(let s=this.byte();s!==0;s=this.byte())n.push(this.bytes(s)),i+=s;if(n.length===1)return n[0];let o=new Uint8Array(i),a=0;for(let s of n)o.set(s,a),a+=s.length;return o}}}function dn(e,t){let r=e.bytes(t*3),n=new Int32Array(t);for(let i=0;i<t;i++)n[i]=r[i*3]<<16|r[i*3+1]<<8|r[i*3+2];return n}function Zo(e,t,r){let n=new Uint8Array(r);if(t<1||t>11)return{indices:n,count:0};let i=1<<t,o=i+1,a=new Uint16Array(4096),s=new Uint8Array(4096),c=new Uint8Array(4096),u=new Uint16Array(4096);for(let b=0;b<i;b++)s[b]=c[b]=b,u[b]=1;let d=t+1,l=o+1,g=-1,m=0,h=0,p=0;for(let b=0;b<e.length&&p<r;b++)for(m|=e[b]<<h,h+=8;h>=d&&p<r;){let w=m&(1<<d)-1;if(m>>>=d,h-=d,w===i){d=t+1,l=o+1,g=-1;continue}if(w===o)return{indices:n,count:p};if(g===-1){if(w>=i)return{indices:n,count:p};n[p++]=w,g=w;continue}if(w>l||w===l&&l===4096)return{indices:n,count:p};l<4096&&(a[l]=g,s[l]=w===l?c[g]:c[w],c[l]=c[g],u[l]=u[g]+1,l++,l===1<<d&&d<12&&d++);let M=u[w],C=p+M-1;for(let A=w;C<r&&(n[C]=s[A]),u[A]!==1;A=a[A])C--;p=Math.min(r,p+M),g=w}return{indices:n,count:p}}function Jo(e,t){let r=new Uint32Array(e);if(!t){for(let i=0;i<e;i++)r[i]=i;return r}let n=0;for(let[i,o]of[[0,8],[4,8],[2,4],[1,2]])for(let a=i;a<e;a+=o)r[n++]=a;return r}function ea(e){let t=Yo(e);t.bytes(6);let r=t.short(),n=t.short(),i=t.byte();t.byte(),t.byte();let o=i&128?dn(t,2<<(i&7)):null,a=[],s=null,c=null;try{for(;;){let u=t.byte();if(u===59)break;if(u===33){let d=t.byte();if(d===249){let l=t.subBlocks();l.length>=4&&(s={disposal:l[0]>>2&7,transparentIndex:l[0]&1?l[3]:-1,delayMilliseconds:(l[1]|l[2]<<8)*10})}else if(d===255){let l=t.byte(),g=String.fromCharCode(...t.bytes(l));for(let m=t.byte();m!==0;m=t.byte()){let h=t.bytes(m);c===null&&(g==="NETSCAPE2.0"||g==="ANIMEXTS1.0")&&h.length>=3&&h[0]===1&&(c=h[1]|h[2]<<8)}}else t.subBlocks()}else if(u===44){let d=t.short(),l=t.short(),g=t.short(),m=t.short(),h=t.byte(),p=h&128?dn(t,2<<(h&7)):o,b=t.byte(),w=t.subBlocks();a.push({left:d,top:l,width:g,height:m,interlaced:(h&64)!==0,table:p,minimumCodeSize:b,data:w,control:s}),s=null}else break}}catch(u){if(u!==jr)throw u}return{screenWidth:r,screenHeight:n,images:a,loopCount:c}}function ta(e,{limits:t=De}={}){Rr(e)||Rt("invalidGIF");let r;try{r=ea(e)}catch(d){throw d===jr&&Rt("unreadableImage"),d}let{images:n,loopCount:i}=r;n.length||Rt("noFrames");let{screenWidth:o,screenHeight:a}=r;(o===0||a===0)&&(o=Math.max(...n.map(d=>d.left+d.width)),a=Math.max(...n.map(d=>d.top+d.height))),we(o,a,t),n.length*o*a>un&&Rt("animationTooLarge",{frameCount:n.length,width:o,height:a,maximumPixelCount:un});let s=new Uint8Array(o*a*4),c=[],u=null;for(let d of n){if(u?.saved)s.set(u.saved);else if(u?.clear){let{left:w,top:M,right:C,bottom:A}=u.clear;for(let T=M;T<A;T++)s.fill(0,(T*o+w)*4,(T*o+C)*4)}let l=d.control??{disposal:0,transparentIndex:-1,delayMilliseconds:0},g=l.disposal===3?s.slice():null,{indices:m,count:h}=Zo(d.data,d.minimumCodeSize,d.width*d.height),p=Jo(d.height,d.interlaced),b=d.table;for(let w=0;w<h;w++){let M=m[w];if(M===l.transparentIndex)continue;let C=d.left+w%d.width,A=d.top+p[Math.floor(w/d.width)];if(C>=o||A>=a)continue;let T=b&&M<b.length?b[M]:0,S=(A*o+C)*4;s[S]=T>>16,s[S+1]=T>>8&255,s[S+2]=T&255,s[S+3]=255}c.push(Object.freeze({rgba:s.slice(),delayMilliseconds:l.delayMilliseconds})),u=l.disposal===3?{saved:g}:l.disposal===2?{clear:{left:Math.min(d.left,o),top:Math.min(d.top,a),right:Math.min(d.left+d.width,o),bottom:Math.min(d.top+d.height,a)}}:null}return Object.freeze({width:o,height:a,frames:Object.freeze(c),loopCount:i})}var Je=new WeakMap;function ra(e){return e<=10?100:e}var na=class{constructor(e){Je.set(this,e),Re.set(this,"animation"),Object.freeze(this)}get kind(){return Je.get(this).kind}get width(){return Je.get(this).width}get height(){return Je.get(this).height}get frames(){return Je.get(this).frames}get iterations(){return Je.get(this).iterations}get hasC64Colors(){let{shared:e}=Je.get(this);return e&&Lt(e)}};function ia(e){return Je.get(e)}function oa(e){for(let t=3;t<e.length;t+=4)if(e[t]!==0)return!0;return!1}function aa({width:e,height:t,frames:r,loopCount:n},{kind:i,limits:o,diagnosticColorLimit:a}){we(e,t,o);let s=null;if(i!=="rgb")try{let u=Ao(r.map(({rgba:d})=>({width:e,height:t,rgba:d})),{limits:o,diagnosticColorLimit:a});(i==="c64"||Lt(u))&&(s=u)}catch(u){if(i==="c64"||!(u instanceof Y)||!["tooManyColors","partiallyTransparentPixel"].includes(u.code))throw u}if(!s&&!r.some(({rgba:u})=>oa(u)))throw new Y("preparation","noVisiblePixels");let c=s?s.pictures.map(u=>cn({kind:"c64",width:e,height:t,prepared:u})):r.map(({rgba:u})=>cn({kind:"rgb",width:e,height:t,straight:u,premultiplied:u}));return new na({kind:s?"c64":"rgb",width:e,height:t,shared:s,sourceColors:s?.sourceColors??null,frames:Object.freeze(r.map(({delayMilliseconds:u},d)=>Object.freeze({picture:c[d],delayMilliseconds:u,durationMilliseconds:ra(u)}))),iterations:n===null?1:n===0?1/0:n+1})}function fn(e){if(e?.aborted)throw new Y("gifAdapter","aborted")}function hn(e,t){if(!t)return e;let r,n=new Promise((i,o)=>{r=()=>o(new Y("gifAdapter","aborted")),t.addEventListener("abort",r,{once:!0}),t.aborted&&r()});return Promise.race([e,n]).finally(()=>t.removeEventListener("abort",r))}async function sa(e,t,r){fn(t);let n;if(typeof Blob<"u"&&e instanceof Blob){let{width:i,height:o}=Ho(new Uint8Array(await hn(e.slice(0,10).arrayBuffer(),t)));i&&o&&we(i,o,r),n=new Uint8Array(await hn(e.arrayBuffer(),t))}else if(e instanceof ArrayBuffer)n=new Uint8Array(e.slice(0));else if(e instanceof Uint8Array)n=new Uint8Array(e);else throw new Y("gifAdapter","invalidGIFInput");return fn(t),n}async function ca(e,{kind:t,signal:r,limits:n,diagnosticColorLimit:i=256}={}){if(t!==void 0&&!oi.includes(t))throw new Y("preparation","invalidPictureKind",{kind:t});let o=await sa(e,r,n),a=ta(o,{limits:n});return aa(a,{kind:t,limits:n,diagnosticColorLimit:i})}async function kr(e,t={}){let r=e;return typeof Blob<"u"&&e instanceof Blob?r=new Uint8Array(await e.slice(0,6).arrayBuffer()):e instanceof ArrayBuffer&&(r=new Uint8Array(e,0,Math.min(6,e.byteLength))),r instanceof Uint8Array&&Rr(r)?ca(e,t):Ko(e,t)}function W(e,t={},r){let n=new Y("controller",e,t);return r!==void 0&&(n.cause=r),n}function ze(e,t){try{return t()}catch(r){throw r instanceof Y?r:W(e,{},r)}}function si(e,t){if(!e||typeof e!="object"||Array.isArray(e))throw W("invalidOptions");for(let r of Object.keys(e))if(!t.includes(r))throw W("invalidOptions",{key:r})}function pn(e){return ze("invalidOutput",()=>Yt(e))}var Pr=Object.freeze(["auto","vice","crt-geom-deluxe"]),Lr="auto";function yt(e,t){return e!=="auto"?e:t==="rgb"?"crt-geom-deluxe":"vice"}function Dr(e,t="vice"){return t==="crt-geom-deluxe"?Ro(Qt(e)).map(({r,g:n,b:i})=>Uint8ClampedArray.of(r,n,i)):so(br(e,e.chipRevision))}function mn(e){if(!["pixels","display"].includes(e))throw W("invalidMode");return e}function gn(e){if(!Pr.includes(e))throw W("invalidRenderer");return e}function bn(e){return ze("invalidPixelAspect",()=>Zt(e)),e}function vn(e){if(typeof e!="boolean")throw W("invalidAspectCorrection");return e}function wn(e){if(!Number.isSafeInteger(e)||e<1)throw W("invalidDeviceScale");return e}function yn(e){if(typeof e!="number"||!Number.isFinite(e)||e<1)throw W("invalidPhaseDuration");return e}function la(e){if(e!==void 0){if(Re.get(e)==="mapping"&&(e=e.mappings),!Array.isArray(e))throw W("invalidMapping");return ze("invalidMapping",()=>e.map(t=>({sourceColor:Ke(t.sourceColor),targetIndex:t.targetIndex})))}}function ua(e){si(e,["mapping","signal","limits","diagnosticColorLimit"]);let{signal:t,diagnosticColorLimit:r=256}=e;if(t!==void 0&&(!t||typeof t.aborted!="boolean"||typeof t.addEventListener!="function"||typeof t.removeEventListener!="function"))throw W("invalidSignal");if(t?.aborted)throw W("aborted");if(we(1,1,e.limits),!Number.isSafeInteger(r)||r<16)throw W("invalidOptions",{key:"diagnosticColorLimit"});return{signal:t,mapping:la(e.mapping),limits:e.limits===void 0?void 0:{...e.limits},diagnosticColorLimit:r}}function da(e,{mapping:t,limits:r}){if(t!==void 0)throw W("invalidMapping",{reason:"notC64Art"});let{width:n,height:i,straight:o,premultiplied:a}=ai(e);return we(n,i,r),{kind:"still",pictureKind:"rgb",hasC64Colors:null,values:{},images:{intent:Object.freeze({width:n,height:i,rgba:a})},straight:Object.freeze({width:n,height:i,rgba:o}),frameKey:null,displayFrames:new Map}}function fa(e,{mapping:t,limits:r}){let{width:n,height:i}=e;we(n,i,r);let o=null;if(e.kind==="rgb"){if(t!==void 0)throw W("invalidMapping",{reason:"notC64Art"})}else if(t!==void 0){let c=qn({sourceColors:ia(e).sourceColors,mappings:t});o=new Map(c.mappings.map(u=>[G(u.sourceColor),u.targetIndex]))}let a=e.frames.map(({picture:c})=>{if(c.kind==="rgb"){let{straight:l,premultiplied:g}=ai(c);return{values:{},images:{intent:Object.freeze({width:n,height:i,rgba:g})},straight:Object.freeze({width:n,height:i,rgba:l})}}let u=c.preparedImport,d=u.accept(o?u.sourceColors.map(l=>({sourceColor:l,targetIndex:o.get(G(l))})):void 0);return{values:{intent:d},images:{intent:d.indexedImage}}}),s=e.frames.map(c=>c.durationMilliseconds);return{kind:"animation",pictureKind:e.kind,hasC64Colors:e.hasC64Colors,frames:a,durations:s,cycle:s.reduce((c,u)=>c+u,0),iterations:e.iterations,frameKey:null,displayFrames:new Map}}function fr(e,t){return e.kind==="animation"?e.frames[t]:e}var ha=134217728;function xn(e){return 4*(e.width*e.height+(e.device?e.device.width*e.device.height:0))}async function pa(e,{mapping:t,limits:r,diagnosticColorLimit:n},i){let o=Re.get(e),a,s=!1;if(!["picture","animation","prepared","accepted","relatedAccepted","relatedPrepared"].includes(o)){if(o==="decoded"||e&&typeof e=="object"&&"rgba"in e)e=ze("invalidInput",()=>er(e,{limits:r,diagnosticColorLimit:n}));else if(typeof Blob<"u"&&e instanceof Blob||e instanceof Uint8Array||e instanceof ArrayBuffer)e=await kr(e,{signal:i,limits:r,diagnosticColorLimit:n});else throw W("invalidInput");o=Re.get(e)}if(o==="animation"){if(e.frames.length>1)return fa(e,{mapping:t,limits:r});e=e.frames[0].picture,o="picture"}if(o==="picture"){if(e.kind==="rgb")return da(e,{mapping:t,limits:r});e=e.preparedImport,o="prepared"}if(o==="accepted"||o==="relatedAccepted"){if(t!==void 0)throw W("invalidMapping",{reason:"acceptedInputAlreadyMapped"});a=e,s=o==="relatedAccepted"}else if(o==="relatedPrepared"){let d=t===void 0?void 0:qn({sourceColors:e.intent.sourceColors,mappings:t});a=e.accept(d),s=!0}else a=e.accept(t);let c=s?{intent:a.intent,phaseA:a.phaseA,phaseB:a.phaseB}:{intent:a},u={};for(let[d,l]of Object.entries(c)){let g=l.indexedImage;we(g.width,g.height,r),u[d]=g}return{kind:s?"related":"still",pictureKind:"c64",hasC64Colors:Object.values(c).every(d=>Lt(d.preparedImport)),values:c,images:u,frameKey:null,displayFrames:new Map}}function ci(e={}){si(e,["canvas","settings","output","mode","aspectCorrection","playing","phaseDurationMilliseconds","deviceScale","webgl","renderer","pixelAspect"]);let t=ze("invalidSettings",()=>bt(e.settings)),r=gn(e.renderer===void 0?Lr:e.renderer),n=bn(e.pixelAspect===void 0?xr:e.pixelAspect),i=pn(e.output===void 0?gr:e.output),o=mn(e.mode===void 0?"display":e.mode),a=vn(e.aspectCorrection===void 0?!0:e.aspectCorrection),s=e.playing===void 0?!0:e.playing;if(typeof s!="boolean")throw W("invalidPlaying");let c=yn(e.phaseDurationMilliseconds===void 0?20:e.phaseDurationMilliseconds),u=wn(e.deviceScale===void 0?1:e.deviceScale),d=e.webgl===void 0?!0:e.webgl;if(typeof d!="boolean")throw W("invalidOptions",{key:"webgl"});if(typeof document>"u"||!document.createElement)throw W("browserUnavailable");let l=e.canvas===void 0?document.createElement("canvas"):e.canvas,g=l?.ownerDocument?.defaultView?.HTMLCanvasElement;if(!g||!(l instanceof g))throw W("invalidCanvas");let m=ze("contextUnavailable",()=>l.getContext("2d",{willReadFrequently:!1}));if(!m)throw W("contextUnavailable");let h=l.ownerDocument.defaultView;if(!h?.requestAnimationFrame||!h.cancelAnimationFrame)throw W("browserUnavailable");let p=new EventTarget,b=null,w=null,M=!1,C="phaseA",A=!1,T=0,S=0,j=!1,re=0,ce=null,te=null,L=0,D=()=>{if(A)throw W("disposed")},ne=()=>!A&&s&&(b?.kind==="related"&&o==="display"||b?.kind==="animation"&&!j),J=()=>b?.kind==="animation"?T:C,$=()=>Object.freeze({hasImage:b!==null,sourceKind:b?.kind??null,pictureKind:b?.pictureKind??null,hasC64Colors:b?.hasC64Colors??null,renderer:r,activeRenderer:b?yt(r,b.pictureKind):null,pixelAspect:n,activePixelAspect:b?Rn(n,b.pictureKind):null,settings:t,output:i,mode:o,aspectCorrection:a,playing:s,phase:b?.kind==="related"&&o==="display"?C:null,phaseDurationMilliseconds:c,frameIndex:b?.kind==="animation"?T:null,frameCount:b?.kind==="animation"?b.frames.length:null,ended:b?.kind==="animation"?j:null,loading:ce!==null,animating:te!==null,accelerated:M,disposed:A});function _(v,O={}){p.dispatchEvent(new CustomEvent(v,{detail:Object.freeze({...O,state:$()})}))}function K(){te!==null&&h.cancelAnimationFrame(te),te=null}function ie(){ne()&&te===null&&(te=h.requestAnimationFrame(q))}function ee(){K(),L=h.performance.now(),ie()}let U=()=>({settings:t,output:i,mode:o,aspectCorrection:a,deviceScale:u,renderer:r,pixelAspect:n}),F=(v,O)=>Zt(O.pixelAspect,v?.pictureKind);function oe({width:v,height:O},I){if(I.deviceScale===1)return 1;let z=De,N=v*I.deviceScale,Q=O*I.deviceScale;return N<=z.maximumDimension&&Q<=z.maximumDimension&&N*Q<=z.maximumPixelCount?I.deviceScale:1}function me(v,O,I){let z=Ar(I.output,O,I.aspectCorrection,F(v,I));return On(z.width,z.height),z}function fe(v,O,I){let z=fr(v,I),N=z.images.intent,{width:Q,height:B}=me(v,N,O),le=yt(O.renderer,v.pictureKind);if(v.pictureKind==="rgb"){let Oe=le==="crt-geom-deluxe"?Jn(Qt(O.settings)):null;return ki(z.straight,{width:Q,height:B,adjust:Oe})}return ji(N,{palette:Dr(O.settings,le),width:Q,height:B,transparentPixels:z.values.intent.transparentPixelMask})}function Ye(v,O,I){let z=F(v,I),N=me(v,O,I),Q=oe(N,I);if(yt(I.renderer,v.pictureKind)==="crt-geom-deluxe"){let le={settings:Qt(I.settings),width:N.width,height:N.height,deviceScale:Q};return d&&qo(O,le)||Uo(O,le)}let B={settings:Xr(I.settings),chipRevision:I.settings.chipRevision,output:I.output,aspectCorrection:I.aspectCorrection,deviceScale:Q,pixelAspect:z};return d&&oo(O,B)||ao(O,B)}function Be(v,O){let I=yt(O.renderer,v?.pictureKind),z=I==="vice"?{chipRevision:O.settings.chipRevision,...Xr(O.settings)}:Qt(O.settings);return JSON.stringify([O.mode,O.output,O.aspectCorrection,I,z,F(v,O),O.mode==="display"?O.deviceScale:null])}function je(v,O){return Be(v,{...O,mode:"display"})}function ye(v,O,I){if(O.mode==="pixels")return ze("renderFailed",()=>fe(v,O,I));let z=v.kind==="still"?"intent":I,N=je(v,O),Q=v.displayFrames;if(v.frameKey===N&&Q.has(z)){let Oe=Q.get(z);return Q.delete(z),Q.set(z,Oe),Oe}let B=v.kind==="related"?v.images[z]:fr(v,I).images.intent,le=ze("renderFailed",()=>Ye(v,B,O));if(v.frameKey!==N&&(v.frameKey=N,v.displayFrames=new Map),v.displayFrames.set(z,le),v.kind==="animation"){let Oe=0;for(let Fe of v.displayFrames.values())Oe+=xn(Fe);for(let[Fe,nt]of v.displayFrames){if(Oe<=ha||Fe===z)break;v.displayFrames.delete(Fe),Oe-=xn(nt)}}return le}function xe(v){let O=v.device??v,I=null;O.draw||(I=m.createImageData(O.width,O.height),I.data.set(O.rgba)),l.width=O.width,l.height=O.height,I?(m.putImageData(I,0,0),M=!1):M=O.draw(m),w=v}function tt(v){let O=Math.max(0,v-L),I=Math.floor(O/c);if(I>0&&(L+=I*c),I%2===1){let z=C==="phaseA"?"phaseB":"phaseA",N=ye(b,U(),z);xe(N),C=z,ie(),_("render",{reason:"phase"})}else ie()}function ht(v){let{durations:O,cycle:I,iterations:z}=b,N=O.length-1,Q=Math.max(0,v-L),B=T,le=S,Oe=!1;if(Q>=I){let nt=Math.min(Math.floor(Q/I),Math.max(0,z-1-le));Q-=nt*I,le+=nt}for(;Q>=O[B];){if(B===N&&le+1>=z){Oe=!0;break}Q-=O[B],B=B===N?0:B+1,B===0&&le++}let Fe=B!==T;Fe&&xe(ye(b,U(),B)),T=B,S=le,L=v-Q,Oe?j=!0:ie(),Fe&&_("render",{reason:"frame"}),Oe&&_("statechange")}function q(v){if(te=null,!!ne())try{b.kind==="animation"?ht(v):tt(v)}catch(O){s=!1,K(),_("statechange"),_("error",{error:O instanceof Y?O:W("renderFailed",{},O)})}}function V(v){if(D(),v.id!==re)throw W("superseded");if(v.abort.signal.aborted)throw W("aborted")}async function Z(v,O={}){D();let I=ua(O),z=ce,N={id:++re,abort:new AbortController};ce=N,z?.abort.abort();let Q=()=>N.abort.abort();I.signal?.addEventListener("abort",Q,{once:!0}),_("statechange");try{V(N);let B=await pa(v,I,N.abort.signal);V(N);let le=ye(B,U(),B.kind==="animation"?0:"phaseA");return V(N),xe(le),b=B,C="phaseA",T=0,S=0,j=!1,ce=null,ee(),_("render",{reason:"source"}),_("statechange"),l}catch(B){throw A?W("disposed"):N.id!==re?W("superseded"):N.abort.signal.aborted?W("aborted"):B instanceof Y?B:W("renderFailed",{},B)}finally{I.signal?.removeEventListener("abort",Q),ce===N&&(ce=null,_("statechange"))}}let he=(v,O)=>Object.keys(v).every(I=>v[I]===O[I]);function pe(v){return Be(b,v)!==Be(b,U())}function de(v,O){D();let I=U(),z={...I,...v};if(Object.keys(z).every(B=>B==="settings"?he(t,z.settings):z[B]===I[B]))return l;let N=b&&pe(z)?ye(b,z,J()):null;N&&ze("renderFailed",()=>xe(N));let Q=o!==z.mode;return{settings:t,output:i,mode:o,aspectCorrection:a,deviceScale:u,renderer:r,pixelAspect:n}=z,Q&&ee(),N&&_("render",{reason:O}),_("statechange"),l}function Ue(v){if(!v||typeof v!="object"||Array.isArray(v))throw W("invalidSettings");return v}function Me(v){D(),Ue(v);let O=ze("invalidSettings",()=>bt({...t,...v}));return de({settings:O},"settings")}function rt(v={}){D(),Ue(v);let O=ze("invalidSettings",()=>bt(v));return de({settings:O},"settings")}function E(){return D(),de({settings:bt()},"settings")}function P(v){return D(),de({output:pn(v)},"output")}function ue(v){return D(),de({mode:mn(v)},"mode")}function be(v){return D(),de({deviceScale:wn(v)},"devicePixelRatio")}function Te(v){return D(),de({renderer:gn(v)},"renderer")}function Ce(v){return D(),de({pixelAspect:bn(v)},"pixelAspect")}function ke(v){return D(),de({aspectCorrection:vn(v)},"aspectCorrection")}function Ae(){if(D(),b?.kind==="animation"&&j){let v=ye(b,U(),0);ze("renderFailed",()=>xe(v)),T=0,S=0,j=!1,s=!0,ee(),_("render",{reason:"frame"}),_("statechange")}else s||(s=!0,ee(),_("statechange"))}function _e(){D(),s&&(s=!1,K(),_("statechange"))}function ge(v){if(D(),b?.kind!=="animation")throw W("noAnimation");let O=b.frames.length;if(!Number.isSafeInteger(v)||v<0||v>=O)throw W("invalidFrameIndex",{frameIndex:v,frameCount:O});if(v===T&&!j)return l;let I=v!==T;if(I){let z=ye(b,U(),v);ze("renderFailed",()=>xe(z))}return T=v,j=!1,ee(),I&&_("render",{reason:"frame"}),_("statechange"),l}function Xe(v){D(),c=yn(v),ee(),_("statechange")}function Ge(){if(D(),!w)throw W("noImage");return{width:w.width,height:w.height,rgba:new Uint8ClampedArray(w.rgba)}}function Ze(){A||(A=!0,s=!1,re++,ce?.abort.abort(),ce=null,K(),b=null,w=null,_("statechange"))}return Object.freeze({get canvas(){return l},get state(){return $()},get frameSize(){return w?{width:w.width,height:w.height}:null},get sourceSize(){let v=b&&fr(b,J()).images.intent;return v?{width:v.width,height:v.height}:null},get sourcePalette(){if(!b||b.pictureKind!=="c64")return null;let v=Array(16).fill(null),O=b.kind==="animation"?b.frames.map(I=>I.values.intent):Object.values(b.values);for(let I of O)for(let{sourceColor:z,targetIndex:N}of I.acceptedMappings)v[N]??=Uint8ClampedArray.of(z.r,z.g,z.b);return v},setImage:Z,updateSettings:Me,replaceSettings:rt,resetSettings:E,setOutput:P,setMode:ue,setAspectCorrection:ke,setDeviceScale:be,setRenderer:Te,setPixelAspect:Ce,play:Ae,pause:_e,setFrameIndex:ge,setPhaseDuration:Xe,readback:Ge,dispose:Ze,addEventListener:p.addEventListener.bind(p),removeEventListener:p.removeEventListener.bind(p)})}var li="0.3.0";function Ur(e){return Re.get(e)}var ui={brightness:'<svg viewBox="-177.003 -1377.001 1554.003 1554.001" aria-hidden="true"><path transform="scale(1 -1)" d=" M 1347 550 L 1174.857 550 Q 1159.2843 368.575 1041.824 228.884 L 1163.562 107.147 Q 1169.29946 101.41003 1171.34067 93.672 Q 1173.38188 85.93397 1171.34067 78.1957 Q 1169.29946 70.45743 1163.562 64.72 L 1135.279 36.437 Q 1126.528 27.68675 1114.0652 27.68675 Q 1101.6025 27.68675 1092.853 36.437 L 971.113 158.174 Q 831.422 40.718 649.998 25.145 L 649.998 -147 Q 649.998 -159.375 641.1855 -168.1875 Q 632.373 -177 619.998 -177 L 579.998 -177 Q 567.623 -177 558.8105 -168.1875 Q 549.998 -159.375 549.998 -147 L 549.998 25.145 Q 368.575 40.7177 228.884 158.176 L 107.144 36.436 Q 98.39375 27.68575 85.9309 27.68575 Q 73.468 27.68575 64.717 36.436 L 36.434 64.719 Q 27.68375 73.46925 27.68375 85.9321 Q 27.68375 98.395 36.434 107.146 L 158.174 228.887 Q 40.718 368.577 25.144 550 L -147.003 550 Q -159.378 550 -168.1905 558.8125 Q -177.003 567.625 -177.003 580 L -177.003 620 Q -177.003 632.375 -168.1905 641.1875 Q -159.378 650 -147.003 650 L 25.144 650 Q 40.717 831.425 158.174 971.115 L 36.432 1092.855 Q 27.68175 1101.606 27.68175 1114.0687 Q 27.68175 1126.5315 36.432 1135.281 L 64.716 1163.566 Q 68.15706 1167.00736 72.46622 1169.16664 Q 76.77538 1171.32592 81.35224 1171.96696 Q 85.9291 1172.608 90.50602 1171.96696 Q 95.08294 1171.325921 99.39228 1169.16664 Q 103.70162 1167.007359 107.14298 1163.566 L 228.88398 1041.824 Q 368.57298 1159.282 549.99798 1174.855 L 549.99798 1347.001 Q 549.99798 1359.376 558.81048 1368.1885 Q 567.62298 1377.001 579.99798 1377.001 L 619.99798 1377.001 Q 632.37298 1377.001 641.18548 1368.1885 Q 649.99798 1359.376 649.99798 1347.001 L 649.99798 1174.855 Q 831.42098 1159.2824 971.11498 1041.826 L 1092.85298 1163.566 Q 1097.1492 1167.86296 1102.76283 1170.10307 Q 1108.37645 1172.34318 1114.06523 1172.34318 Q 1119.75401 1172.34318 1125.36803 1170.10307 Q 1130.98204 1167.86296 1135.279 1163.566 L 1163.564 1135.281 Q 1167.86022 1130.98478 1170.09995 1125.37115 Q 1172.33968 1119.75753 1172.33968 1114.06875 Q 1172.33968 1108.37997 1170.09995 1102.76595 Q 1167.86022 1097.15194 1163.564 1092.85498 L 1041.824 971.11698 Q 1159.284 831.42698 1174.857 649.99998 L 1347 649.99998 Q 1359 649.99998 1368 640.99998 Q 1377 631.99998 1377 619.99998 L 1377 579.99998 Q 1377 567.99998 1368 558.99998 Q 1359 549.99998 1347 549.99998 Z M 600 1027 Q 513.1279 1027 434.053 993.1839 Q 354.9783 959.3678 297.804 902.1948 Q 240.6301 845.0218 206.8132 765.9468 Q 172.9963 686.8718 172.9963 599.9978 Q 172.9963 484.0058 230.1376 385.6428 Q 287.2789 287.2801 385.6426 230.1398 Q 484.0063 172.9995 599.9996 172.9996 Q 715.9926 172.9996 814.3556 230.1399 Q 912.7187 287.2802 969.8586 385.6429 Q 1026.9989 484.0055 1026.9989 599.9979 Q 1026.9989 715.9929 969.8585 814.3569 Q 912.7181 912.7209 814.3555 969.8599 Q 715.9927 1026.9998 599.9995 1026.9998 Z "/></svg>',contrast:'<svg viewBox="23 -1177 1154 1154" aria-hidden="true"><path transform="scale(1 -1)" d=" M 600 1177 Q 717 1177 824 1131.5 Q 931 1086 1008.5 1008.5 Q 1086 931 1131.5 824 Q 1177 717 1177 600 Q 1177 483 1131.5 376 Q 1086 269 1008.5 191.5 Q 931 114 824 68.5 Q 717 23 600 23 Q 483 23 376 68.5 Q 269 114 191.5 191.5 Q 114 269 68.5 376 Q 23 483 23 600 Q 23 717 68.5 824 Q 114 931 191.5 1008.5 Q 269 1086 376 1131.5 Q 483 1177 600 1177 Z M 600 173 L 600 1027 Q 484 1027 385.5 970 Q 287 913 230 814.5 Q 173 716 173 600 Q 173 484 230 385.5 Q 287 287 385.5 230 Q 484 173 600 173 Z "/></svg>',saturation:'<svg viewBox="22.999 -1177.001 1154.0018 1154.0006" aria-hidden="true"><path transform="scale(1 -1)" d=" M 1177 600 Q 1177 521.5411 1156.2682 446.732 Q 1135.5364 371.9227 1098.3432 308.657 Q 1061.15 245.3913 1007.8792 192.121 Q 954.6084 138.8507 891.3422 101.6573 Q 828.076 64.4639 753.2662 43.7323 Q 678.456 23.0004 599.9962 23.0004 Q 482.6072 23.0004 375.7552 68.6957 Q 268.9032 114.391 191.6462 191.6477 Q 114.3891 268.9049 68.6942 375.7577 Q 22.9993 482.6105 22.999 600.0007 Q 22.999 717.3907 68.6943 824.2437 Q 114.3896 931.0967 191.6463 1008.3537 Q 268.9034 1085.6109 375.7553 1131.3057 Q 482.6073 1177.001 599.9973 1177.001 Q 717.3883 1177.001 824.2413 1131.3056 Q 931.0943 1085.6102 1008.3523 1008.3526 Q 1085.6098 931.0952 1131.3053 824.2426 Q 1177.0008 717.39 1177.0006 600.0006 Z M 600 702 Q 646.5994 702 679.5497 734.9507 Q 712.5 767.9014 712.5 814.5 Q 712.5 861.099 679.5499 894.0491 Q 646.5998 926.9992 600 927 L 600 1027 Q 484.007 1027 385.643 969.8598 Q 287.2792 912.7196 230.138 814.3568 Q 172.9968 715.994 172.9967 600.0018 Q 172.9967 484.0068 230.1381 385.6428 Q 287.2795 287.2792 385.6431 230.1388 Q 484.0066 172.9989 600.0001 172.9989 L 600.0001 701.9989 Z M 839.232 562.134 Q 801.855 589.9627 755.748 583.2114 Q 709.641 576.4601 681.81 539.083 Q 663.5598 514.5713 660.1583 484.7951 Q 656.7568 455.0189 668.55266 427.4672 Q 680.34846 399.9155 704.86096 381.664 Q 742.23806 353.8354 788.34466 360.5864 Q 834.45126 367.3374 862.28086 404.713 Q 890.11046 442.0892 883.35966 488.1973 Q 876.60886 534.3054 839.23196 562.1341 Z M 599.998 927 Q 553.3998 927 520.4499 894.0495 Q 487.5 861.099 487.5 814.5 Q 487.5 767.901 520.4499 734.9505 Q 553.3998 702 599.998 702 L 600 702 L 600 927 L 599.998 927 Z M 518.186 539.085 Q 490.3578 576.4608 444.251 583.2114 Q 398.1442 589.962 360.767 562.132 Q 323.3907 534.3032 316.6395 488.1965 Q 309.8883 442.0898 337.717 404.715 Q 365.5454 367.337 411.6538 360.5859 Q 457.7622 353.8348 495.138 381.664 Q 532.5151 409.4935 539.2656 455.6004 Q 546.0161 501.7073 518.186 539.085 Z "/></svg>'};var di=`
.artwork, .inspector, .inspector *, .inspector *::before {
    box-sizing: border-box;
}

.artwork {
    display: block;
    width: 100%;
    padding: 0;
    border: 0;
    background: none;
}

.artwork:enabled {
    cursor: pointer;
}

.artwork:focus-visible {
    outline: 2px solid #d3d379;
    outline-offset: 3px;
}

.artwork[data-original] > canvas {
    display: none;
}

::slotted(img[slot="original"]) {
    display: block;
    width: 100%;
    height: auto;
    image-rendering: pixelated;
}

.palette {
    min-width: 0;
    padding-block: 0.75rem;
    border-block: 1px solid rgb(255 255 255 / 0.12);
}

.inspector[data-view="original"] .palette {
    padding-bottom: 0;
    border-bottom: 0;
}

.palette h2 {
    margin: 0;
    font-size: inherit;
    display: flex;
    justify-content: space-between;
    gap: 0.5rem;
    margin-bottom: 0.5rem;
    font-weight: inherit;
}

.palette h2 > :last-child {
    color: #d4d4d4;
}

.palette ul {
    display: grid;
    grid-template-columns: repeat(8, minmax(0, 1fr));
    gap: 0.25rem;
    list-style: none;
    margin: 0;
    padding: 0;
}

.palette li {
    display: flex;
}

.palette-swatch {
    width: 100%;
    aspect-ratio: 1;
    border-radius: 0.25rem;
}

.palette-unused {
    background-image: linear-gradient(to bottom right,
        transparent calc(50% - 1px), #a50f15 calc(50% - 1px),
        #a50f15 calc(50% + 1px), transparent calc(50% + 1px));
}

.inspector {
    display: grid;
    contain: inline-size;
    margin: 1rem auto 0;
    gap: 0.75rem;
    width: min(100%, 22rem);
    padding: 0.75rem;
    border-radius: 0.875rem;
    background: #262626;
    box-shadow: 0 0.75rem 2rem rgb(0 0 0 / 0.28);
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 0.9375rem;
    line-height: 1.5;
    color: #f5f5f5;
}

.facts {
    display: grid;
    gap: 0.25rem;
    margin: 0;
}

.facts div {
    display: flex;
    justify-content: space-between;
    gap: 0.5rem;
}

.facts dd {
    margin: 0;
    color: #d4d4d4;
    font-variant-numeric: tabular-nums;
}

.inspector-playback {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.inspector-playback button {
    display: grid;
    appearance: none;
    place-items: center;
    width: 2.5rem;
    height: 2rem;
    padding: 0;
    border: 0;
    border-radius: 0.5rem;
    background: #3a3a3a;
    color: inherit;
}

.inspector-playback button:hover {
    background: #474747;
}

.inspector-playback svg {
    width: 1rem;
    height: 1rem;
}

.inspector-frame {
    margin-inline-start: auto;
    color: #d4d4d4;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
}

.inspector-controls {
    display: grid;
    gap: 0.375rem;
}

.inspector-control {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    column-gap: 0.5rem;
}

.inspector-control label {
    display: flex;
    align-items: center;
    gap: 0.375rem;
}

.inspector-control svg {
    width: 1rem;
    height: 1rem;
    flex: none;
    fill: #fff;
}

.inspector-control output {
    font-variant-numeric: tabular-nums;
    color: #a3a3a3;
}

.inspector-control input {
    grid-column: 1 / -1;
    width: 100%;
    min-height: 1.5rem;
    margin: 0;
    accent-color: #d3d379;
    cursor: pointer;
}

.inspector-buttons {
    display: flex;
    gap: 0.5rem;
}

.inspector-buttons button {
    display: flex;
    flex: 1;
    appearance: none;
    align-items: center;
    justify-content: center;
    min-height: 2rem;
    padding: 0.25rem 0.5rem;
    border: 0;
    border-radius: 0.5rem;
    background: #3a3a3a;
    color: inherit;
    font: inherit;
    white-space: nowrap;
}

.inspector-buttons button:hover {
    background: #474747;
}

.inspector :is(button, input, .inspector-filename):focus-visible {
    outline: 2px solid #d3d379;
    outline-offset: 2px;
}

.inspector-buttons button:disabled {
    display: none;
}

.inspector[data-view="original"] :is(.inspector-playback, .inspector-controls, .inspector-buttons) {
    display: none;
}

.inspector[hidden],
.inspector [hidden] {
    display: none;
}

.inspector-bar {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: center;
    position: relative;
}

.inspector-filename {
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font: inherit;
    font-family: "SF Mono", SFMono-Regular, ui-monospace, Menlo, Monaco, Consolas, monospace;
    font-weight: 600;
}

.inspector-close {
    position: absolute;
    top: 50%;
    right: 0;
    display: none;
    place-items: center;
    width: 1.5rem;
    height: 1.5rem;
    padding: 0;
    border: 0;
    border-radius: 9999px;
    background: rgb(255 255 255 / 0.1);
    color: #a3a3a3;
    cursor: pointer;
    translate: 50% -50%;
}

.inspector-close:hover {
    background: rgb(255 255 255 / 0.05);
    color: #fff;
}

.inspector-close svg {
    width: 1rem;
    height: 1rem;
}

@media (min-width: 48rem) and (min-height: 32rem) {
    .inspector {
        position: fixed;
        inset: auto;
        margin: 0;
        border: 0;
        z-index: 20;
        width: 15.5rem;
        max-height: calc(100vh - 1rem);
        overflow-y: auto;
        padding: 0 1.5rem 1.5rem;
        gap: 1rem;
        background: rgb(38 38 38 / 0.72);
        -webkit-backdrop-filter: blur(20px) saturate(1.5);
        backdrop-filter: blur(20px) saturate(1.5);
        box-shadow: 0 0.75rem 2rem rgb(0 0 0 / 0.35);
        cursor: grab;
        touch-action: none;
    }

    .inspector[data-dragging] {
        cursor: grabbing;
    }

    .inspector :is(.inspector-buttons button, .inspector-playback button, label) {
        cursor: pointer;
    }

    .inspector-bar {
        height: 3rem;
        padding-inline-end: 1.25rem;
    }

    .inspector-close {
        display: grid;
    }

    .palette {
        padding-block: 1rem;
    }
}

`;var tr=new WeakMap,ma="(min-width: 48rem) and (min-height: 32rem)",ga="(prefers-reduced-motion: reduce)",ba=16,fi=8,Nr=.5,hi=["Black","White","Red","Cyan","Purple","Green","Blue","Yellow","Orange","Brown","Light red","Dark gray","Gray","Light green","Light blue","Light gray"],gi=[["brightness","Brightness"],["contrast","Contrast"],["saturation","Saturation"]],va=Object.freeze({vice:{prefix:"vice",brightness:{min:0,max:200,step:1},contrast:{min:0,max:200,step:1},saturation:{min:0,max:200,step:1},text:e=>`${e}%`},"crt-geom-deluxe":{prefix:"crtGeomDeluxe",brightness:{min:.1,max:2,step:.01},contrast:{min:.1,max:2,step:.05},saturation:{min:0,max:4,step:.01},text:e=>e.toFixed(2)}}),wa=Object.freeze({c64:"PAL C64","amiga-pal":"PAL Amiga","amiga-ntsc":"NTSC Amiga",snes:"SNES","mega-drive":"Mega Drive","neo-geo":"Neo Geo",vga:"VGA"}),bi=Object.freeze({play:"M4.5 3.5v9L12 8z",pause:"M4.5 3.5H7v9H4.5zM9 3.5h2.5v9H9z",previous:"M4 3.5h1.75v9H4zM12.5 3.5v9L6.5 8z",next:"M10.25 3.5H12v9h-1.75zM3.5 3.5v9L9.5 8z"}),Br=(e,t,r)=>`
    <button type="button" id="${e}" aria-label="${t}" title="${t}">
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="${bi[r]}" fill="currentColor"/></svg>
    </button>`,ya=([e,t])=>`
  <div class="inspector-control">
    <label for="${e}">${ui[e]} ${t}</label>
    <output for="${e}" aria-hidden="true"></output>
    <input type="range" id="${e}" name="vice${t}" min="0" max="200" step="1">
  </div>`,xa=`
  <div class="inspector-bar">
    <h2 class="inspector-filename" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Home"></h2>
    <button type="button" class="inspector-close" aria-label="Close inspector" title="Close">
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      </svg>
    </button>
  </div>
  <dl class="facts">
    <div><dt>Input</dt><dd id="inspector-input"></dd></div>
    <div><dt>Aspect</dt><dd id="inspector-aspect"></dd></div>
    <div id="inspector-original-row"><dt>Original</dt><dd id="inspector-original"></dd></div>
    <div><dt>Rendered</dt><dd id="inspector-rendered"></dd></div>
  </dl>
  <div class="inspector-playback" hidden>${[Br("inspector-previous-frame","Previous frame","previous"),Br("inspector-play","Pause","pause"),Br("inspector-next-frame","Next frame","next")].join("")}
    <span class="inspector-frame" id="inspector-frame"></span>
  </div>
  <section class="palette" aria-labelledby="inspector-palette-heading">
    <h2 id="inspector-palette-heading"><span>Palette</span><span id="inspector-palette-kind"></span></h2>
    <ul class="palette-colors" role="list"></ul>
  </section>
  <div class="inspector-controls">${gi.map(ya).join("")}</div>
  <div class="inspector-buttons">
    <button type="button" id="inspector-crt">Turn off CRT</button>
    <button type="button" id="inspector-reset">Reset</button>
  </div>`,pi=e=>e?`${e.width}\xD7${e.height}`:"",Aa=([e,t,r])=>`#${(e<<16|t<<8|r).toString(16).padStart(6,"0").toUpperCase()}`;function mi(e,t,r){return Math.round(Math.max(fi,Math.min(e,r-t-fi)))}function Oa(e,t){if(!e)return"";let r;try{r=new URL(e,t)}catch{return""}if(["blob:","data:"].includes(r.protocol))return"";let n=r.pathname.split("/").at(-1);try{return decodeURIComponent(n)}catch{return n}}function vi(e,t,{sourceSize:r,defaultLabel:n,localFileName:i}){let o=e.ownerDocument,a=o.defaultView,s=e.shadowRoot,c=a.matchMedia(ma),u=a.matchMedia(ga),d=o.createElement("style");d.textContent=di;let l=o.createElement("button");l.className="artwork",l.type="button",l.setAttribute("part","artwork"),l.setAttribute("aria-controls","display-inspector"),l.setAttribute("aria-expanded","false");let g=o.createElement("slot");g.name="original";let m=o.createElement("slot");m.name="caption";let h=o.createElement("aside");h.className="inspector",h.id="display-inspector",h.hidden=!0,h.setAttribute("part","inspector"),h.setAttribute("aria-label","Artwork inspector"),h.innerHTML=xa,t.before(l),l.append(t,g),s.append(d,m,h);let p=E=>h.querySelector(`#${E}`),b=h.querySelector(".inspector-filename"),w=h.querySelector(".inspector-close"),M=p("inspector-crt"),C=p("inspector-input"),A=p("inspector-aspect"),T=p("inspector-original-row"),S=p("inspector-original"),j=p("inspector-rendered"),re=p("inspector-palette-kind"),ce=h.querySelector(".palette"),te=h.querySelector(".inspector-playback"),L=p("inspector-play"),D=L.querySelector("path"),ne=p("inspector-frame"),J=[...h.querySelectorAll(".inspector-control")].map((E,P)=>({key:gi[P][0],input:E.querySelector("input"),output:E.querySelector("output")})),$=e.settings,_=hi.map(()=>{let E=o.createElement("li"),P=o.createElement("span");return P.setAttribute("role","img"),E.append(P),P});h.querySelector(".palette-colors").append(..._.map(E=>E.parentElement));let K=!1,ie=!1,ee=null,U=null,F=null,oe={x:0,y:0},me=null;function fe(){let E=g.assignedElements().find(I=>I.localName==="img"),P=!!(E&&e.hasAttribute("original-view")),ue=P&&E.alt||e.alt||n();if(l.title=P?"Click for image details":"Click to adjust display",l.setAttribute("aria-label",`Inspect ${ue}`),l.toggleAttribute("data-original",P),g.hidden=!P,l.disabled=e.state.status!=="ready",l.disabled&&K&&pe(!0),!K)return;let be=P?E.currentSrc||E.src:e.src||e.srcA,Te=Oa(be,o.baseURI)||i()||ue;b.textContent!==Te&&(b.textContent=Te,b.title=Te);let Ce=e.state.display,ke=Ce?.pictureKind==="rgb";C.textContent=ke?"RGB":"C64",C.title=ke?"Drawn in its own colors":"Mapped to the C64's sixteen colors";let Ae=Ce?.activePixelAspect??"square",_e=P||!e.aspectCorrection||Ae==="square"||Ae===1;h.dataset.view=P?"original":"display",A.textContent=_e?"1:1":"True",A.title=_e?"Square pixels":`True Aspect (${wa[Ae]??Ae} pixels)`;let ge=E?.naturalWidth?{width:E.naturalWidth,height:E.naturalHeight}:r();T.hidden=!ge,S.textContent=pi(ge);let Xe=Number.parseInt(e.output,10);j.textContent=pi(P&&ge?{width:ge.width*Xe,height:ge.height*Xe}:e.frameSize),ce.hidden=ke;let Ge=e.sourcePalette,Ze=P&&Ge,v=Ze?Ge:e.displayPalette;re.textContent=Ze?"Source":"Normalized";for(let[I,z]of _.entries()){let N=v[I],Q=N&&(!Ge||Ge[I]!==null),B=Q?Aa(N):"#000000",le=`${hi[I]}, ${Q?B:"not used"}`;z.className=Q?"palette-swatch":"palette-swatch palette-unused",z.style.backgroundColor=B,z.title!==le&&(z.title=le,z.setAttribute("aria-label",le))}M.disabled=u.matches&&e.state.display?.sourceKind==="related",M.textContent=e.mode==="pixels"?"Turn on CRT":"Turn off CRT";let O=va[Ce?.activeRenderer??"vice"];for(let{key:I,input:z,output:N}of J){let Q=`${O.prefix}${I[0].toUpperCase()}${I.slice(1)}`;z.name!==Q&&Object.assign(z,{name:Q,min:O[I].min,max:O[I].max,step:O[I].step});let B=e.settings[Q];z.valueAsNumber=B,z.setAttribute("aria-valuetext",O.text(B)),N.textContent=O.text(B)}Ye(),je()}function Ye(){if(!K)return;let E=e.state.display,P=E?.sourceKind==="animation";if(te.hidden===P&&(te.hidden=!P),!P)return;let ue=E.playing&&!E.ended?"Pause":"Play";L.title!==ue&&(L.title=ue,L.setAttribute("aria-label",ue),D.setAttribute("d",bi[ue.toLowerCase()]));let be=`${E.frameIndex+1} / ${E.frameCount}`;ne.textContent!==be&&(ne.textContent=be,ne.title=`Frame ${E.frameIndex+1} of ${E.frameCount}`)}function Be(E){let P=e.state.display;P?.sourceKind==="animation"&&(e.pause(),e.showFrame((P.frameIndex+E+P.frameCount)%P.frameCount))}function je(){if(!K||h.hidden||h.inert||!c.matches)return;let E=l.getBoundingClientRect(),P=F??{x:E.right+ba,y:E.top};oe={x:mi(P.x,h.offsetWidth,o.documentElement.clientWidth),y:mi(P.y,h.offsetHeight,a.innerHeight)},h.style.left=`${oe.x}px`,h.style.top=`${oe.y}px`}function ye(){h.hidden=!0,h.inert=!1,h.removeAttribute("popover"),me=null,delete h.dataset.dragging}function xe(){if(K){if(b.tabIndex=c.matches?0:-1,c.matches&&!ie){if(h.hidden||h.inert)return;let E=q({opacity:a.getComputedStyle(h).opacity},{opacity:0});E?(h.inert=!0,E.onfinish=ye):ye();return}h.inert&&(ee?.cancel(),h.inert=!1),h.hidden=!1,c.matches&&typeof h.showPopover=="function"?h.hasAttribute("popover")||(h.setAttribute("popover","manual"),h.showPopover()):h.removeAttribute("popover"),je()}}function tt(E){F=E,je(),F=oe}function ht(){F=null,je()}function q(E,P){return ee?.cancel(),ee=u.matches||typeof h.animate!="function"?null:h.animate([E,P],{duration:180,easing:"cubic-bezier(0.2, 0.8, 0.2, 1)"}),ee}let V={opacity:0,transform:"translateY(0.5rem) scale(0.98)"},Z={opacity:1,transform:"none"};function he(){if(K||l.disabled)return;let E=tr.get(o);E&&E!==pe&&E(!0,!1),tr.set(o,pe),K=!0,F=null;let P=l.getBoundingClientRect(),ue=Math.min(P.right,o.documentElement.clientWidth)-Math.max(P.left,0),be=Math.min(P.bottom,a.innerHeight)-Math.max(P.top,0);ie=ue>0&&be>0&&ue*be>=P.width*P.height*Nr,l.setAttribute("aria-expanded","true"),xe(),fe(),!h.hidden&&!h.inert&&q(V,Z);let Te=new a.AbortController,{signal:Ce}=Te;o.addEventListener("keydown",ge=>{ge.key==="Escape"&&!ge.defaultPrevented&&(ge.preventDefault(),pe())},{signal:Ce}),c.addEventListener("change",xe,{signal:Ce});let ke=new a.ResizeObserver(je);ke.observe(l),ke.observe(h);let Ae=new a.IntersectionObserver(ge=>{if(Ce.aborted)return;let Xe=ge.at(-1).intersectionRatio>=Nr;Xe!==ie&&(ie=Xe,xe())},{threshold:Nr});Ae.observe(l);let _e=()=>{c.matches&&(Ae.takeRecords(),Ae.unobserve(l),Ae.observe(l),je())};a.addEventListener("resize",_e,{signal:Ce}),a.addEventListener("scroll",_e,{capture:!0,passive:!0,signal:Ce}),U=()=>{Te.abort(),ke.disconnect(),Ae.disconnect()}}function pe(E=!1,P=!0){if(!K&&h.hidden)return;K=!1,U?.(),U=null,l.setAttribute("aria-expanded","false"),P&&h.contains(s.activeElement)&&l.focus({preventScroll:!0});let ue=()=>{ye(),tr.get(o)===pe&&tr.delete(o)};if(E||h.hidden||h.inert)ee?.cancel(),ue();else{let be=q(Z,V);be?be.onfinish=ue:ue()}}let de=new a.AbortController,{signal:Ue}=de;l.addEventListener("click",()=>K?pe():he()),w.addEventListener("click",()=>pe()),g.addEventListener("slotchange",fe),e.addEventListener("load",fe,{capture:!0,signal:Ue}),u.addEventListener("change",fe,{signal:Ue});for(let{input:E}of J)E.addEventListener("input",()=>{e[E.name]=E.valueAsNumber,fe()});p("inspector-reset").addEventListener("click",()=>{let E={...e.settings};for(let{input:P}of J)E[P.name]=$[P.name];e.settings=E,fe()}),L.addEventListener("click",()=>{let E=e.state.display;E?.playing&&!E.ended?e.pause():e.play()}),p("inspector-previous-frame").addEventListener("click",()=>Be(-1)),p("inspector-next-frame").addEventListener("click",()=>Be(1)),M.addEventListener("click",()=>{e.mode=e.mode==="pixels"?"display":"pixels",fe()}),h.addEventListener("pointerdown",E=>{!K||!c.matches||E.button!==0||E.target.closest("input, button, a, label")||(ee?.cancel(),me={pointer:E.pointerId,x:E.clientX-oe.x,y:E.clientY-oe.y},h.setPointerCapture(E.pointerId),h.dataset.dragging="",E.preventDefault())}),h.addEventListener("pointermove",E=>{!K||me?.pointer!==E.pointerId||tt({x:E.clientX-me.x,y:E.clientY-me.y})});let Me=E=>{me?.pointer===E.pointerId&&(me=null,delete h.dataset.dragging)};h.addEventListener("pointerup",Me),h.addEventListener("pointercancel",Me),h.addEventListener("lostpointercapture",Me);let rt={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};return b.addEventListener("keydown",E=>{let P=rt[E.key];if(!K||!c.matches||!P&&E.key!=="Home")return;if(E.preventDefault(),!P){ht();return}let ue=E.shiftKey?40:8;tt({x:oe.x+P[0]*ue,y:oe.y+P[1]*ue})}),b.addEventListener("dblclick",ht),fe(),{update:fe,updatePlayback:Ye,disconnect(){pe(!0,!1),de.abort(),l.before(t),l.remove(),d.remove(),m.remove(),h.remove()}}}var Ea=e=>e[0].toUpperCase()+e.slice(1),rr=Object.freeze(Object.fromEntries(Object.keys(vr).map(e=>[e==="chipRevision"||e.startsWith("crtGeomDeluxe")?e:`vice${Ea(e)}`,e]))),wi=Object.freeze(Object.fromEntries(Object.entries(rr).map(([e,t])=>[e,vr[t]])));function It(e){return Object.fromEntries(Object.entries(e).map(([t,r])=>[rr[t],r]))}function Mt(e={}){if(e===null||typeof e!="object"||Array.isArray(e))throw new TypeError("settings must be an object");for(let t of Object.keys(e))if(!Object.hasOwn(rr,t))throw new TypeError(`unknown setting: ${t}`);return yi(bt(It(e)))}function yi(e){return Object.freeze(Object.fromEntries(Object.entries(rr).map(([t,r])=>[t,e[r]])))}function nr(e){return Object.freeze({...e,settings:yi(e.settings)})}var Ca=Object.freeze(["auto","c64","rgb"]),Ia=e=>e.replace(/[A-Z]/g,t=>`-${t.toLowerCase()}`),Ma=e=>e[0].toUpperCase()+e.slice(1),dt=Object.freeze({"chip-revision":"chipRevision","vice-brightness":"viceBrightness","vice-contrast":"viceContrast","vice-saturation":"viceSaturation","vice-tint":"viceTint","vice-gamma":"viceGamma","vice-blur":"viceBlur","vice-scanline-shade":"viceScanlineShade","vice-odd-line-offset":"viceOddLineOffset","vice-u-only-delay-line":"viceUOnlyDelayLine",...Object.fromEntries(Object.keys(ct).map(e=>[`crt-geom-deluxe-${Ia(e)}`,`crtGeomDeluxe${Ma(e)}`]))}),Ta=Object.freeze({renderer:"renderer",input:"input","pixel-aspect":"pixelAspect",output:"output",mode:"mode","aspect-correction":"aspectCorrection",playing:"playing","phase-duration":"phaseDurationMilliseconds"}),_r=Object.freeze({renderer:Lr,input:"auto",pixelAspect:xr,output:gr,mode:"display",aspectCorrection:!0,playing:!0,phaseDurationMilliseconds:20}),ft=Object.freeze({...dt,...Ta});function se(e,t={},r){let n=new Y("component",e,t);return r!==void 0&&(n.cause=r),n}function za(e){let t=e.trim().toLowerCase();if(t===""||t==="true")return!0;if(t==="false")return!1;throw se("invalidAttribute")}function ir(e,t){let r=ft[e];if(!r)throw se("invalidAttribute",{attribute:e});let n=dt[e]?wi[r]:_r[r];if(t===null)return n;try{let i=t;if(typeof n=="boolean"&&(i=za(t)),typeof n=="number"){if(!t.trim())throw Error("empty numeric value");i=Number(t)}if(dt[e])Mt({[r]:i});else{if(r==="renderer"&&!Pr.includes(i))throw Error("invalid renderer");if(r==="input"&&!Ca.includes(i))throw Error("invalid input");if(r==="pixelAspect")i=i.trim(),/^[a-z]/.test(i)||(i=i?Number(i):NaN),Zt(i);else if(r==="output")Yt(i);else{if(r==="mode"&&!["pixels","display"].includes(i))throw Error("invalid mode");if(r==="phaseDurationMilliseconds"&&(!Number.isFinite(i)||i<1))throw Error("invalid phase duration")}}return i}catch(i){throw se("invalidAttribute",{attribute:e,value:t},i)}}var Gr="crt-monitor",Qr=Symbol.for("CRTMonitor.crt-monitor.contract"),Sa="1.0.0";function xi(){let e,t,r=new Promise((n,i)=>{e=n,t=i});return r.catch(()=>{}),{promise:r,resolve:e,reject:t,started:!1,settled:!1}}function Fr(e){if(typeof Blob<"u"){let t=!1;try{Object.getOwnPropertyDescriptor(Blob.prototype,"size").get.call(e),t=!0}catch{}if(t)return e instanceof Blob?e:new Blob([e],{type:e.type})}return e instanceof Uint8Array?new Uint8Array(e):e instanceof ArrayBuffer?e.slice(0):Ur(e)!==void 0?e:e&&typeof e=="object"&&"rgba"in e?(we(e.width,e.height),ut(e)):e}var Ut=class extends(globalThis.HTMLElement??class{}){static[Qr]=2;static version=Sa;static crtDisplayKitVersion=li;static observedAttributes=["src","src-a","src-b","even-column-phase","alt","inspector","original-view",...Object.keys(ft)];#t;#I;#M;#e=null;#n=!1;#T=!1;#r={..._r,settings:Mt()};#i=null;#w=null;#u=null;#f=0;#o=xi();#p="idle";#d=null;#a=!1;#y=!1;#x="auto";#A;#g=null;#s=null;constructor(){super();let t=this.attachShadow({mode:"open"});t.innerHTML=`<style>
      :host { display:inline-block; max-width:100%; vertical-align:top; }
      :host([hidden]) { display:none; }
      canvas { display:block; width:100%; height:auto; background:var(--crt-monitor-background,transparent); image-rendering:var(--crt-monitor-image-rendering,auto); }
      :host([mode="pixels"]) canvas { image-rendering:var(--crt-monitor-image-rendering,pixelated); }
      [hidden] { display:none; }
      .status { color:var(--crt-monitor-status-color,inherit); font:inherit; padding:0.5em 0; }
    </style><style></style><canvas part="canvas" hidden role="img"></canvas>
    <div class="status" part="status" role="status" aria-live="polite"><slot name="fallback"><span></span></slot></div>`,this.#t=t.querySelector("canvas"),this.#A=t.querySelectorAll("style")[1],this.#I=t.querySelector(".status"),this.#M=t.querySelector("span")}connectedCallback(){if(!this.#n){if(!this.#T){this.#T=!0;for(let t of["settings",...Object.values(ft),"alt","src","srcA","srcB","evenColumnPhase","image"])if(Object.hasOwn(this,t)){let r=this[t];delete this[t],this[t]=r}}this.#n=!0,this.#R(),this.#z(),this.#v(),this.#G(),this.#i?(this.#o.settled&&this.#O(),this.#E(this.#f)):this.#l("idle")}}disconnectedCallback(){this.#L()}adoptedCallback(){this.#L();let t=this.ownerDocument.createElement("canvas");if(t.setAttribute("part","canvas"),t.setAttribute("role","img"),this.#a)try{let r=this.#t.getContext("2d").getImageData(0,0,this.#t.width,this.#t.height);t.width=r.width,t.height=r.height,t.getContext("2d").putImageData(r,0,0)}catch{this.#a=!1}t.hidden=!this.#a,this.#t.replaceWith(t),this.#t=t,this.#v(),this.isConnected&&this.connectedCallback()}#z(){if(this.#e)return;let{settings:t,input:r,...n}=this.#r;this.#e=ci({canvas:this.#t,...n,settings:It(t),deviceScale:this.#S()}),this.#e.addEventListener("render",this.#D),this.#e.addEventListener("statechange",this.#U),this.#e.addEventListener("error",this.#N)}#S(){let t=this.ownerDocument.defaultView?.devicePixelRatio;return Number.isFinite(t)&&t>1?Math.round(t):1}#R(){this.#j();let t=this.ownerDocument.defaultView;typeof t?.matchMedia=="function"&&Number.isFinite(t.devicePixelRatio)&&(this.#g=t.matchMedia(`(resolution: ${t.devicePixelRatio}dppx)`),this.#g.addEventListener("change",this.#k))}#j(){this.#g?.removeEventListener("change",this.#k),this.#g=null}#k=()=>{if(this.#n){this.#R();try{this.#e?.setDeviceScale(this.#S())}catch(t){this.#c(t)}}};#P(){let t=this.#a?this.#e?.frameSize:null,r=t&&this.#t.width!==t.width?`:host { contain: inline-size; contain-intrinsic-inline-size: ${t.width}px; }`:"";this.#A.textContent!==r&&(this.#A.textContent=r)}#L(){this.#n=!1,this.#s?.disconnect(),this.#s=null,this.#j(),this.#f++,this.#u?.abort(),this.#u=null,this.#e&&(this.#e.removeEventListener("render",this.#D),this.#e.removeEventListener("statechange",this.#U),this.#e.removeEventListener("error",this.#N),this.#e.dispose(),this.#e=null),this.#o.started&&!this.#o.settled&&this.#m(!1,se("disconnected")),this.#l("disconnected")}#D=t=>{this.#n&&(this.#a=!0,this.#t.hidden=!1,this.#P(),t.detail.reason==="source"&&this.#v(),t.detail.reason==="frame"?this.#s?.updatePlayback():t.detail.reason!=="phase"&&this.#s?.update(),this.#b("render",{reason:t.detail.reason,canvas:this.#t,state:nr(t.detail.state)}))};#U=()=>{this.#n&&this.#s?.updatePlayback()};#N=t=>{this.#r={...this.#r,playing:!1},this.#h("playing","false"),this.#c(t.detail.error)};#b(t,r={}){this.dispatchEvent(new CustomEvent(t,{bubbles:!0,composed:!0,detail:Object.freeze({...r,status:this.#p})}))}#v(){let t=this.getAttribute("alt");t===""?(this.#t.setAttribute("aria-hidden","true"),this.#t.removeAttribute("aria-label")):(this.#t.removeAttribute("aria-hidden"),this.#t.setAttribute("aria-label",t??this.#B())),this.#s?.update()}#B(){return(this.#e?.state.pictureKind??this.#_(this.#i))==="c64"?"C64 artwork":"Artwork"}#_(t){let{input:r}=this.#r;return r!=="auto"?r:t?.kind==="urls"?"c64":void 0}#G(){!this.#n||!this.ownerDocument.defaultView||(this.hasAttribute("inspector")?this.#s??=vi(this,this.#t,{sourceSize:()=>this.#e?.sourceSize,defaultLabel:()=>this.#B(),localFileName:()=>this.#i?.kind==="image"?this.#i.value?.name:""}):(this.#s?.disconnect(),this.#s=null))}#l(t){this.#p=t,this.setAttribute("aria-busy",t==="loading"?"true":"false");let r={idle:"Choose an image to display.",loading:"Loading image...",error:"Unable to display this image.",disconnected:""};this.#M.textContent=r[t]??"",this.#I.hidden=t==="ready"||t==="disconnected",this.#t.hidden=!this.#a,this.#s?.update()}#c(t){this.#d=t instanceof Y?t:se("displayFailed",{},t),this.#l("error"),this.#b("error",{error:this.#d})}#O(){this.#f++,this.#u?.abort(),this.#u=null,this.#o.started&&!this.#o.settled&&this.#m(!1,se("superseded")),(this.#o.started||this.#o.settled)&&(this.#o=xi()),this.#o.started=!0}#m(t,r){let n=this.#o;n.settled||(n.settled=!0,(t?n.resolve:n.reject)(r))}async#X(t,r){if(await null,r.throwIfAborted(),t.error)throw t.error;let n=this.#_(t);if(t.kind==="urls"&&n!=="c64")throw se("phasesRequireC64Input");let i=t.value,o=null,a;if(t.kind==="urls"&&t.value.some(d=>!d?.trim()))throw se("incompletePhasePair");if(t.kind==="url"||t.kind==="urls")try{t.kind==="urls"?(a=t.value.map(d=>new URL(d,this.ownerDocument.baseURI).href),o=JSON.stringify(a)):o=new URL(t.value,this.ownerDocument.baseURI).href}catch(d){throw se("invalidSourceURL",{},d)}let s=this.#w;if(s?.source===t&&s.url===o&&s.pictureKind===n)return s;if(a){let[d,l]=await Promise.all(a.map(async h=>ii(await this.#F(h,r),{signal:r}))),g=t.role==="auto"?Hn(d.sourceImage,l.sourceImage):t.role==="phaseA"?0:1,m=Yn({phaseA:d,phaseB:l,evenColumnPhase:g===0?"phaseA":"phaseB"});if(g===null)throw se("inconclusivePhaseAlignment");return{source:t,prepared:m,url:o,pictureKind:n}}o!==null&&(i=await this.#F(o,r));let c=Ur(i),u;if(["picture","animation","prepared","accepted","relatedPrepared","relatedAccepted"].includes(c))u=i;else if(c==="decoded"||i&&typeof i=="object"&&"rgba"in i)u=er(i,{kind:n});else if(typeof Blob<"u"&&i instanceof Blob||i instanceof Uint8Array||i instanceof ArrayBuffer)u=await kr(i,{kind:n,signal:r});else throw se("invalidInput");return{source:t,prepared:u,url:o,pictureKind:n}}async#F(t,r){let n;try{n=await this.ownerDocument.defaultView.fetch(t,{signal:r})}catch(i){throw se("sourceLoadFailed",{url:t},i)}if(!n.ok)throw se("httpError",{url:t,status:n.status});return Fr(await n.blob())}async#E(t){if(!this.#n||!this.#i)return;let r=new AbortController,n=this.#i,i=this.#e;this.#u=r,this.#d=null,this.#l("loading"),this.#b("loading");let o=()=>this.#n&&t===this.#f&&!r.signal.aborted;try{if(!o())return;let a=await this.#X(n,r.signal);if(!o()||(await i.setImage(a.prepared,{signal:r.signal}),!o()))return;this.#w=a,this.#u=null,this.#d=null,this.#l("ready"),this.#m(!0,this.#t),this.#b("ready",{canvas:this.#t,state:nr(i.state)})}catch(a){if(!o())return;let s=a instanceof Y?a:se("displayFailed",{},a);r.abort(),this.#u=null,this.#m(!1,s),this.#c(s)}}#C(t){this.#O(),this.#i=t,t?this.#n&&this.#E(this.#f):(this.#w=null,this.#e&&(this.#e.dispose(),this.#e=null),this.#t.width=this.#t.height=0,this.#a=!1,this.#P(),this.#m(!1,se("noSource")),this.#l(this.#n?"idle":"disconnected"),this.#n&&this.#z())}#$(){this.#O(),this.#n&&this.#E(this.#f)}#Q(){let t=this.getAttribute("src-a"),r=this.getAttribute("src-b"),n=this.getAttribute("src"),i=n?.trim()?{kind:"url",value:n}:t?.trim()||r?.trim()?{kind:"urls",value:[t,r],role:this.#x}:null;i&&this.#i?.kind===i.kind&&JSON.stringify(this.#i)===JSON.stringify(i)||this.#C(i)}#h(t,r){this.#y=!0;try{r===null?this.removeAttribute(t):this.setAttribute(t,r)}finally{this.#y=!1}}#V(t,r){let n=this.#r;if(t==="input"&&r!==n.input&&this.#i){this.#r={...n,input:r},this.#$();return}Object.values(dt).includes(t)?this.#r={...n,settings:Mt({...n.settings,[t]:r})}:this.#r={...n,[t]:r};try{this.#e&&t!=="input"&&(Object.values(dt).includes(t)?this.#e.updateSettings(It({[t]:r})):t==="renderer"?this.#e.setRenderer(r):t==="pixelAspect"?this.#e.setPixelAspect(r):t==="output"?this.#e.setOutput(r):t==="mode"?this.#e.setMode(r):t==="aspectCorrection"?this.#e.setAspectCorrection(r):t==="playing"?this.#e[r?"play":"pause"]():this.#e.setPhaseDuration(r))}catch(i){throw this.#r=n,i}this.#d=null,this.#p==="error"&&this.#a&&this.#l("ready")}attributeChangedCallback(t,r,n){if(!(this.#y||r===n)){if(t==="alt"){this.#v();return}if(t==="inspector"){this.#G();return}if(t==="original-view"){this.#s?.update();return}if(["src","src-a","src-b"].includes(t)){if(n?.trim())for(let i of t==="src"?["src-a","src-b"]:["src"])this.#h(i,null);this.#Q();return}if(t==="even-column-phase"){let i=n??"auto";if(!["auto","phaseA","phaseB"].includes(i)){this.#c(se("invalidAttribute",{attribute:t,value:n}));return}this.#x=i,this.#i?.kind==="urls"&&this.#Q();return}try{this.#V(ft[t],ir(t,n))}catch(i){this.#c(i)}}}get canvas(){return this.#t}get ready(){return this.#o.promise}get state(){return Object.freeze({status:this.#p,error:this.#d,display:this.#e?nr(this.#e.state):null})}get image(){return this.#i?.kind==="image"?Fr(this.#i.value):null}set image(t){for(let n of["src","src-a","src-b"])this.#h(n,null);let r=null;if(t!=null)try{r={kind:"image",value:Fr(t)}}catch(n){r={kind:"image",error:n}}this.#C(r)}get src(){return this.getAttribute("src")??""}set src(t){for(let r of["src-a","src-b"])this.#h(r,null);t==null?this.hasAttribute("src")?this.removeAttribute("src"):this.#C(null):this.setAttribute("src",String(t))}get srcA(){return this.getAttribute("src-a")??""}set srcA(t){this.#W("src-a",t)}get srcB(){return this.getAttribute("src-b")??""}set srcB(t){this.#W("src-b",t)}#W(t,r){r==null?this.removeAttribute(t):this.setAttribute(t,String(r))}get evenColumnPhase(){return this.#x}set evenColumnPhase(t){if(t!=null&&!["auto","phaseA","phaseB"].includes(t)){let r=se("invalidAttribute",{attribute:"even-column-phase",value:t});throw this.#c(r),r}t==null?this.removeAttribute("even-column-phase"):this.setAttribute("even-column-phase",t)}get alt(){return this.getAttribute("alt")??""}set alt(t){t==null?this.removeAttribute("alt"):this.setAttribute("alt",String(t))}get settings(){return this.#r.settings}set settings(t){let r;try{r=Mt(t)}catch(i){let o=se("invalidSettings",{},i);throw this.#c(o),o}let n=this.#r;this.#r={...n,settings:r};try{this.#e?.replaceSettings(It(r))}catch(i){throw this.#r=n,this.#c(i),i}for(let[i,o]of Object.entries(dt))this.#h(i,String(r[o]));this.#d=null,this.#p==="error"&&this.#a&&this.#l("ready")}get displayPalette(){let t=this.#e?.state.activeRenderer??yt(this.#r.renderer,"c64");return Dr(It(this.#r.settings),t)}get frameSize(){let t=this.#a?this.#e?.frameSize:null;return t?Object.freeze({width:t.width,height:t.height}):null}get sourcePalette(){return this.#a?this.#e?.sourcePalette??null:null}#q(){if(!this.#e)throw se("disconnected");return this.#e}play(){this.playing=!0}pause(){this.playing=!1}showFrame(t){this.#q().setFrameIndex(t)}readback(){return this.#q().readback()}#K(t){return Object.hasOwn(this.#r.settings,t)?this.#r.settings[t]:this.#r[t]}#H(t,r){let n;try{let i=ir(t,null),o=t==="pixel-aspect"&&typeof r=="number";if(r!=null&&typeof r!=typeof i&&!o)throw se("invalidAttribute",{attribute:t});n=ir(t,r==null?null:String(r)),this.#V(ft[t],n)}catch(i){throw this.#c(i),i}this.#h(t,r==null?null:String(n))}static{for(let[t,r]of Object.entries(ft))Object.defineProperty(this.prototype,r,{configurable:!0,get(){return this.#K(r)},set(n){this.#H(t,n)}})}};function Ra(){if(!globalThis.customElements||!globalThis.HTMLElement)throw se("browserUnavailable");let e=customElements.get(Gr);if(e){if(e[Qr]!==Ut[Qr])throw se("registrationConflict",{name:Gr});return e}return customElements.define(Gr,Ut),Ut}var os=globalThis.customElements&&globalThis.HTMLElement?Ra():null;export{os as CRTMonitorElement,Ra as registerCRTMonitor};

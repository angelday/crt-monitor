// <crt-monitor> 1.0.0 (c59368f)
// CRTDisplayKit 0.4.0 (a1354a0)
// Renderer reproducing VICE 3.10's VIC-II PAL CRT emulation, https://vice-emu.sourceforge.io/
// WebGL 2 adaptation of MAME 0.289's CRT-Geom Deluxe shaders, GPL-2.0-or-later, https://github.com/mamedev/mame
// Copyright (C) 2010-2012 cgwg, Themaister and DOLLS (vertex shader)
// Copyright (C) 2010-2016 cgwg, Themaister and DOLLS (fragment shader)
var ze=new WeakMap,H=class extends Error{constructor(e,t,r={}){super(`${e}: ${t}`),this.name="C64ImportError",this.domain=e,this.code=t,this.details=Object.freeze({...r})}};function k(e,t,r){throw new H(e,t,r)}function F({r:e,g:t,b:r}){return e<<16|t<<8|r}function Ke(e){return(!e||![e.r,e.g,e.b].every(t=>Number.isInteger(t)&&t>=0&&t<=255))&&k("mapping","invalidRGBColor"),Object.freeze({r:e.r,g:e.g,b:e.b})}var Ct=Object.freeze([0,16777215,11484248,8319958,11157749,6477106,2899436,16777030,12018462,7820032,15629205,6447714,9737364,12058502,7570943,13487565].map(e=>Object.freeze({r:e>>16,g:e>>8&255,b:e&255}))),ja=Object.freeze(["black","white","red","cyan","purple","green","blue","yellow","orange","brown","light red","dark gray","gray","light green","light blue","light gray"]),De=Object.freeze({maximumPixelCount:16777216,maximumDimension:16384});function On(e,t){(!Number.isSafeInteger(e)||!Number.isSafeInteger(t)||e<=0||t<=0)&&k("preparation","invalidDimensions",{width:e,height:t});let r=e*t*4;return Number.isSafeInteger(r)||k("preparation","dimensionOverflow",{width:e,height:t}),r}function ge(e,t,r=De){(r===null||typeof r!="object"||Array.isArray(r))&&k("preparation","invalidLimits");let n={maximumPixelCount:r.maximumPixelCount??De.maximumPixelCount,maximumDimension:r.maximumDimension??De.maximumDimension};(!Number.isSafeInteger(n.maximumPixelCount)||!Number.isSafeInteger(n.maximumDimension)||n.maximumPixelCount<=0||n.maximumDimension<=0)&&k("preparation","invalidLimits");let i=On(e,t);return(e>n.maximumDimension||t>n.maximumDimension||i/4>n.maximumPixelCount)&&k("preparation","imageTooLarge",{width:e,height:t,...n}),i}function Yt(e,t="preparation"){return!(e instanceof Uint8Array)&&!(e instanceof Uint8ClampedArray)&&k(t,"invalidByteBuffer"),e}function hr(e,t){Array.isArray(t)||k("mapping","invalidMappings");let r=new Set(e.map(F)),n=new Set,i=new Map;for(let o of t){let a=Ke(o.sourceColor),s=F(a),c=o.targetIndex;r.has(s)||k("mapping","missingSourceColor",{sourceColor:a}),(!Number.isInteger(c)||c<0||c>15)&&k("mapping","invalidTargetIndex",{targetIndex:c}),i.has(s)&&k("mapping","duplicateSourceColor",{sourceColor:a}),n.has(c)&&k("mapping","duplicateTargetIndex",{targetIndex:c}),i.set(s,c),n.add(c)}for(let o of e)i.has(F(o))||k("mapping","missingSourceColor",{sourceColor:o});return i}var zi=16777216,Xr=16384,Ri=Object.freeze(["2x","3x"]),gr="2x";function Zt(e){if(!Ri.includes(e))throw new RangeError(`unsupported output: ${e}`);return e}function En(e,t){if(!Number.isSafeInteger(e)||!Number.isSafeInteger(t)||e<=0||t<=0)throw new RangeError("image dimensions must be positive safe integers");if(e>Xr||t>Xr||e*t>zi)throw new RangeError("Canvas dimensions exceed 16,384 per side or 16,777,216 pixels")}function ji({width:e,height:t,indices:r}){if(En(e,t),!(r instanceof Uint8Array))throw new TypeError("indices must be a Uint8Array");if(r.length!==e*t)throw new RangeError(`expected ${e*t} color indices, got ${r.length}`);let n=new Uint8Array(r);for(let i=0;i<n.length;i++)if(n[i]>15)throw new RangeError(`invalid C64 color index ${n[i]} at offset ${i}`);return Object.freeze({width:e,height:t,indices:n})}function ki(e,{palette:t,width:r,height:n,transparentPixels:i}){let o=ji(e);if(i!==void 0&&i.length!==o.indices.length)throw new RangeError("pixel transparency mask must match the input raster");let a=r*4,s=new Uint8ClampedArray(a*n);for(let c=0;c<n;c++){let u=Math.floor((c+.5)*o.height/n),f=c*a;for(let l=0;l<r;l++){let g=u*o.width+Math.floor((l+.5)*o.width/r),m=f+l*4;if(i?.[g])continue;let h=t[o.indices[g]];s[m]=h[0],s[m+1]=h[1],s[m+2]=h[2],s[m+3]=255}}return{width:r,height:n,rgba:s}}function Pi({width:e,height:t,rgba:r},{width:n,height:i,adjust:o=null}){let a=n*4,s=new Uint8ClampedArray(a*i);for(let c=0;c<i;c++){let u=Math.floor((c+.5)*t/i),f=c*a;for(let l=0;l<n;l++){let g=(u*e+Math.floor((l+.5)*e/n))*4,m=f+l*4;o?o(r[g],r[g+1],r[g+2],s,m):(s[m]=r[g],s[m+1]=r[g+1],s[m+2]=r[g+2]),s[m+3]=r[g+3]}}return{width:n,height:i,rgba:s}}var Cn=Object.freeze({brightness:{min:0,max:200,scale:10,offset:0},contrast:{min:0,max:200,scale:10,offset:0},saturation:{min:0,max:200,scale:10,offset:0},tint:{min:-25,max:25,scale:40,offset:1e3},gamma:{min:0,max:4,scale:1e3,offset:0},blur:{min:0,max:100,scale:10,offset:0},scanlineShade:{min:0,max:100,scale:10,offset:0},oddLineOffset:{min:-50,max:50,scale:20,offset:1e3}}),Xt=Object.freeze({brightness:100,contrast:125,saturation:125,tint:0,gamma:1,blur:50,scanlineShade:75,oddLineOffset:-12.5,uOnlyDelayLine:!1}),Li=1250,In=Object.freeze({"vicii-normal":"8565","vicii-first":"6569R1"});function Di(e={}){if(e===null||typeof e!="object"||Array.isArray(e))throw new TypeError("VICE settings must be an object");for(let r of Object.keys(e))if(!Object.hasOwn(Xt,r))throw new TypeError(`unknown VICE setting: ${r}`);let t={...Xt,...e};for(let[r,n]of Object.entries(Cn)){let i=t[r];if(typeof i!="number"||!Number.isFinite(i)||i<n.min||i>n.max)throw new RangeError(`VICE ${r} must be a finite number from ${n.min} through ${n.max}`)}if(typeof t.uOnlyDelayLine!="boolean")throw new TypeError("VICE uOnlyDelayLine must be a Boolean");return Object.freeze(t)}var Mn="vicii-normal";function Ui(e){if(!Object.hasOwn(In,e))throw new RangeError("chipRevision must be vicii-normal or vicii-first");return e}function br(e,t){let r=In[t];if(!r)throw new RangeError("chipRevision must be vicii-normal or vicii-first");let n={oddLinePhase:Li,uOnlyDelayLine:e.uOnlyDelayLine,model:r};for(let[i,o]of Object.entries(Cn))n[i]=Math.round(o.offset+e[i]*o.scale);return n}var Tn=Object.freeze({brightness:Object.freeze({min:.1,max:2,step:.01}),contrast:Object.freeze({min:.1,max:2,step:.05}),saturation:Object.freeze({min:0,max:4,step:.01}),maskStrength:Object.freeze({min:0,max:1,step:.05}),maskBrightBoost:Object.freeze({min:0,max:1,step:.05}),spotSize:Object.freeze({min:.1,max:.5,step:.01}),spotGrowth:Object.freeze({min:0,max:.4,step:.01}),rasterBloom:Object.freeze({min:0,max:.1,step:.001}),halation:Object.freeze({min:0,max:.3,step:.01}),blurWidth:Object.freeze({min:.1,max:8,step:.1}),radius:Object.freeze({min:.5,max:10,step:.1}),crtGamma:Object.freeze({min:.7,max:4,step:.05})}),st=Object.freeze({curvature:!1,brightness:1,contrast:1,saturation:1,maskStrength:.4,maskBrightBoost:.4,spotSize:.3,spotGrowth:.1,rasterBloom:.01,halation:.1,blurWidth:2,radius:3.5,crtGamma:2.4});function Sn(e={}){if(e===null||typeof e!="object"||Array.isArray(e))throw new TypeError("CRT-Geom Deluxe settings must be an object");for(let r of Object.keys(e))if(!Object.hasOwn(st,r))throw new TypeError(`unknown CRT-Geom Deluxe setting: ${r}`);let t={...st,...e};for(let[r,n]of Object.entries(Tn)){let i=t[r];if(typeof i!="number"||!Number.isFinite(i)||i<n.min||i>n.max)throw new RangeError(`CRT-Geom Deluxe ${r} must be a finite number from ${n.min} through ${n.max}`)}if(typeof t.curvature!="boolean")throw new TypeError("CRT-Geom Deluxe curvature must be a Boolean");return Object.freeze(t)}function Ni(e){return Object.keys(Tn).every(t=>["brightness","contrast","saturation"].includes(t)||e[t]===st[t])}var Bi="crtGeomDeluxe",zn=e=>Bi+e[0].toUpperCase()+e.slice(1),$t=Object.freeze(Object.fromEntries(Object.keys(st).map(e=>[zn(e),e]))),vr=Object.freeze({chipRevision:Mn,...Xt,...Object.fromEntries(Object.entries($t).map(([e,t])=>[e,st[t]]))});function bt(e={}){if(e===null||typeof e!="object"||Array.isArray(e))throw new TypeError("settings must be an object");let t={},r={},n=Mn;for(let[i,o]of Object.entries(e))i==="chipRevision"?n=Ui(o):Object.hasOwn($t,i)?r[$t[i]]=o:t[i]=o;return Object.freeze({chipRevision:n,...Di(t),...Object.fromEntries(Object.entries(Sn(r)).map(([i,o])=>[zn(i),o]))})}function $r(e){return Object.fromEntries(Object.keys(Xt).map(t=>[t,e[t]]))}function Vt(e){return Object.freeze(Object.fromEntries(Object.entries($t).map(([t,r])=>[r,e[t]])))}var y=Math.fround,qe=Math.fround(.93650794);function wr(e,t,r,n,i=qe){let o=Math.trunc(e*r/2),a=Math.trunc(t*r/2);return n==="off"?{width:o,height:a}:{width:Math.ceil(y(o*i)),height:a}}function Kr(e,t,r){let n=Math.min(r,Math.max(0,Math.ceil(y(e-.5)))),i=Math.min(r,Math.max(n,Math.ceil(y(t-.5))));return{first:n,count:i-n}}function _i(e,t,r,n,i,o,a){let s=r*o,c=n*o,u=y(r/n),f=y(y(e/t)*a),l=1,g=1;i==="true"&&(f<u?l=y(f/u):g=y(u/f));let m=y(y(s*y(1-l))/2),h=y(y(s*y(1+l))/2),p=y(y(c*y(1-g))/2),b=y(y(c*y(1+g))/2),w=(M,C,A,T,z)=>{let j=y(y(M-C)/y(A-C));return y(y(y(.5+y(j*(T-1)))/T)*z)};return{width:s,height:c,columns:Kr(m,h,s),rows:Kr(p,b,c),textureX:M=>w(y(M+.5),m,h,r,e),textureY:M=>w(y(M+.5),p,b,n,t)}}var ot=y(1/3),vt=y(1/3),sr=[y(y(12-y(9*ot))-y(6*vt)),y(y(-18+y(12*ot))+y(6*vt)),y(6-y(2*ot))],_t=[y(-ot-y(6*vt)),y(y(6*ot)+y(30*vt)),y(y(-12*ot)-y(48*vt)),y(y(8*ot)+y(24*vt))];function Gt(e){let t=Math.abs(e);if(t<1)return y(y(y(y(y(y(sr[0]*t)*t)*t)+y(y(sr[1]*t)*t))+sr[2])/6);if(t<2){let r=y(y(y(_t[0]*t)*t)*t);return y(y(y(y(r+y(y(_t[1]*t)*t))+y(_t[2]*t))+_t[3])/6)}return 0}function Hr(e,t){let r=new Int32Array(e.length*4),n=new Float32Array(e.length*4);return e.forEach((i,o)=>{let a=y(i+.5),s=Math.floor(a),c=y(a-s),u=[Gt(y(c+1)),Gt(c),Gt(y(1-c)),Gt(y(2-c))],f=y(y(y(u[0]+u[1])+u[2])+u[3]);for(let l=0;l<4;l++)r[o*4+l]=Math.min(Math.max(s-2+l,0),t-1),n[o*4+l]=y(u[l]/f)}),{index:r,weight:n}}var Wt=Float32Array.from({length:256},(e,t)=>y(t/255));function cr(e){return Math.round(y(255*Math.min(1,Math.max(0,e))))}function Rn(e,t,r){if(!Number.isSafeInteger(r)||r<1)throw new RangeError(`invalid device scale: ${r}`);return e===2&&t==="off"&&r===1}function yr(e,t,r,n=1,i=qe){let o=wr(e.width,e.height,t,r,i),a=_i(e.width,e.height,o.width,o.height,r,n,i),{columns:s,rows:c}=a,u=s.count===0||c.count===0;return{width:a.width,height:a.height,columns:s,rows:c,columnTaps:u?null:Hr(Array.from({length:s.count},(f,l)=>a.textureX(s.first+l)),e.width),rowTaps:u?null:Hr(Array.from({length:c.count},(f,l)=>a.textureY(c.first+l)),e.height)}}function xt(e,t,r,n=1,i=qe){if(Rn(t,r,n))return e;let{width:o,height:a,columns:s,rows:c,columnTaps:u,rowTaps:f}=yr(e,t,r,n,i),l=new Uint8ClampedArray(o*a*4);if(s.count===0||c.count===0)return{width:o,height:a,rgba:l};let g=s.count,m=e.rgba,h=new Float32Array(e.height*g*3);for(let p=0;p<e.height;p++){let b=p*e.width*4,w=p*g*3;for(let M=0;M<g;M++,w+=3){let C=0,A=0,T=0;for(let z=M*4;z<M*4+4;z++){let j=u.weight[z],re=b+u.index[z]*4;C=y(C+y(j*Wt[m[re]])),A=y(A+y(j*Wt[m[re+1]])),T=y(T+y(j*Wt[m[re+2]]))}h[w]=C,h[w+1]=A,h[w+2]=T}}for(let p=0;p<c.count;p++){let b=((c.first+p)*o+s.first)*4;for(let w=0;w<g;w++,b+=4){let M=0,C=0,A=0;for(let T=p*4;T<p*4+4;T++){let z=f.weight[T],j=(f.index[T]*g+w)*3;M=y(M+y(z*h[j])),C=y(C+y(z*h[j+1])),A=y(A+y(z*h[j+2]))}l[b]=cr(M),l[b+1]=cr(C),l[b+2]=cr(A),l[b+3]=255}}return{width:o,height:a,rgba:l}}var it=Math.fround,jt=Object.freeze({square:1,c64:qe,"amiga-pal":it(7.375/7.09379),"amiga-ntsc":it(6/7),snes:it(8/7),"mega-drive":it(32/35),"neo-geo":it(45/44),vga:it(5/6)}),xr="auto";function jn(e,t){return e!=="auto"?e:t==="c64"?"c64":"square"}function Jt(e,t){let r=jn(e,t);if(typeof r=="string"&&Object.hasOwn(jt,r))return jt[r];let n=typeof r=="number"?it(r):NaN;if(!Number.isFinite(n)||n<.25||n>4)throw new RangeError(`pixel aspect must be auto, ${Object.keys(jt).join(", ")}, or a number from 0.25 through 4`);return n}function Gi(e){return Zt(e)==="2x"?2:3}function Ar(e,{width:t,height:r},n,i=qe){let o=Gi(e),a=n&&i!==1?"true":"off";return{scale:o,aspectMode:a,pixelAspect:i,...wr(2*t,2*r,o,a,i)}}var R=Math.fround,We=e=>Math.fround(Number(e)),K=(e,t,r,n,i,o)=>({luminance:e,evenAngle:t,evenAmplitude:r,oddAngle:n,oddAmplitude:i,sign:o}),Yr=[K("0.000","0","0.000","0","0.000",0),K("1.000","0","0.000","0","0.000",0),K("0.306","89.00","0.202","102.00","0.232",1),K("0.639","89.25","0.191","101.75","0.228",-1),K("0.363","-131.50","0.226","-120.50","0.211",-1),K("0.500","235.45","0.222","247.95","0.205",1),K("0.237","-372.40","0.234","3.60","0.200",1),K("0.763","-11.40","0.231","2.60","0.191",-1),K("0.363","-58.00","0.213","-45.50","0.221",-1),K("0.237","140.00","0.226","153.00","0.202",1),K("0.500","89.00","0.202","102.00","0.232",1),K("0.306","0","0.000","0","0.000",0),K("0.461","0","0.000","0","0.000",0),K("0.763","-124.55","0.222","-112.05","0.205",1),K("0.461","-372.40","0.234","3.60","0.200",1),K("0.639","0","0.000","0","0.000",0)],Fi=[K("0.000","0","0.000","0","0.000",0),K("1.000","0","0.000","0","0.000",0),K("0.306","93.50","0.212","111.50","0.215",1),K("0.639","93.00","0.215","110.00","0.217",-1),K("0.363","-137.00","0.214","-121.00","0.213",-1),K("0.500","231.70","0.216","245.70","0.212",1),K("0.237","-384.40","0.215","-5.40","0.213",1),K("0.763","-10.40","0.215","-19.40","0.214",-1),K("0.363","-60.00","0.211","-48.00","0.215",-1),K("0.237","146.50","0.212","145.50","0.213",1),K("0.500","93.50","0.212","111.50","0.215",1),K("0.306","0","0.000","0","0.000",0),K("0.461","0","0.000","0","0.000",0),K("0.763","-128.30","0.216","-114.30","0.212",1),K("0.461","-384.40","0.215","-5.40","0.213",1),K("0.639","0","0.000","0","0.000",0)],Qi=["0.000","1.000","0.237","0.763","0.500","0.500","0.237","0.763","0.500","0.237","0.500","0.237","0.500","0.763","0.500","0.763"],kn={"6569R1":Yr.map((e,t)=>({...e,luminance:Qi[t]})),6569:Yr,8565:Fi},ka=Object.freeze(Object.keys(kn));function Zr(e,t){let r=R(Number(e.luminance)*256),n=R(Number(t?e.oddAmplitude:e.evenAmplitude)*256),i=R(n/We("1.75")),o=R(We(t?e.oddAngle:e.evenAngle)+(t?180:0)),a=Math.PI/180,s=R(i*Math.cos(o*a)),c=R(i*Math.sin(o*a)),u=R(s/We("0.493111")),f=R(c/We("0.877283"));return e.sign===0?(u=0,f=0):e.sign===-1&&(u=-u,f=-f),{y:r,p:u,q:f}}var Pn=Object.fromEntries(Object.entries(kn).map(([e,t])=>[e,{even:t.map(r=>Zr(r,!1)),odd:t.map(r=>Zr(r,!0))}]));function Vi(e){return Pn[e].even}function Be(e){if(Number.isNaN(e))return 0;if(e===1/0)return 2147483647;if(e===-1/0)return-2147483648;let t=Math.trunc(e);return t>=2147483648?2147483647:t<-2147483648?-2147483648:t}function Ln(e){let t=R((e.brightness-1e3)*We("0.128")),r=R(e.contrast/1e3),n=R(e.gamma/1e3),i=R(e.scanlineShade/1e3),o=Math.pow(255,R(1-n));return{g:s=>{let c=R(R(s+t)*r);return c<=0?0:Math.max(0,R(o*Math.pow(c,n)))},shade:i}}var Wi=(()=>{let[r,n,i]=[.299,.587,.114],o=1.25*1.772*1.25,a=1.25*1.402*1.25;return Object.freeze({yR:R(r/1.25),yG:R(n/1.25),yB:R(i/1.25),pR:R(-r/o),pG:R(-n/o),pB:R((1-i)/o),qR:R((1-r)/a),qG:R(-n/a),qB:R(-i/a)})})();function Jr(e,t,r){let n=Wi;return{y:R(R(R(n.yR*e)+R(n.yG*t))+R(n.yB*r)),p:R(R(R(n.pR*e)+R(n.pG*t))+R(n.pB*r)),q:R(R(R(n.qR*e)+R(n.qG*t))+R(n.qB*r))}}var en=new WeakMap;function pr(e){let t=en.get(e);return t||(t=Object.freeze(qi(e)),en.set(e,t)),t}function qi({width:e,height:t,rgba:r}){let n=new Uint32Array(e*t),i=new Map([[0,0]]),o=[Jr(0,0,0)];for(let a=0,s=0;a<n.length;a++,s+=4){let c=r[s]|r[s+1]<<8|r[s+2]<<16,u=i.get(c);u===void 0&&(u=o.length,i.set(c,u),o.push(Jr(r[s],r[s+1],r[s+2]))),n[a]=u}return{entries:n,colors:o}}function Dn(e,t=null){let r=R(R(e.saturation*We("0.256"))*We("1.75")),n=Be(R(R(e.tint*We("0.025"))-25)),i=Math.trunc(64*e.blur/1e3)|0,o=Be(R(R(R(e.oddLineOffset*We("0.00075"))+We("0.25"))*32)),{even:a,odd:s}=t?{even:t,odd:null}:Pn[e.model],c=Int32Array.from(a,h=>Be(R(h.y*256))),u=Ln(e),f=new Uint8Array(768);for(let h=-256;h<=511;h++)f[h+256]=Math.min(255,Be(u.g(h)));let l=new Uint8Array(1536);for(let h=-512;h<=1023;h++)l[h+512]=Math.min(255,Be(R(u.g(R(h/2))*u.shade)));let g=Int32Array.from(a,h=>Be(R(h.p*r))),m=Int32Array.from(a,h=>Be(R(R(h.q+n)*r)));return{chromaScale:r,tint:n,sideWeight:i,centerWeight:255-2*i|0,side:c.map(h=>Math.imul(h,i)),center:c.map(h=>Math.imul(h,255-2*i|0)),evenU:g,evenV:m,oddU:s?Int32Array.from(s,h=>0-Be(R(h.p*r))|0):g,oddV:s?Int32Array.from(s,h=>0-Be(R(R(h.q-n)*r))|0):m,oddLineGain:o,picture:f,between:l}}function Un(e,t){return e===384&&t===272?16:e===408&&t===293?8:51}function Or(e,t,r=Un(e.width,e.height)){let{width:n,height:i}=e,o=e.rgba?pr(e):null,a=Dn(t,o?.colors),s=G=>(r+G&1)!==0,c=2*n+2,u=new(o?Uint32Array:Uint8Array)(n*i+2*c);if(o)u.set(o.entries,c);else for(let G=0;G<e.indices.length;G++)u[c+G]=Math.min(e.indices[G],15);let f=G=>(G+2)*n+2,l=2*n,g=new Uint8ClampedArray(l*2*i*4),m=new Int32Array(n+1),h=new Int32Array(n+1),p=new Int32Array(n+1);function b(G,D,ne,ee){let q=D?a.oddU:a.evenU,L=D?a.oddV:a.evenV,ae=f(G);for(let te=0;te<=n;te++){let ie=0,U=0;for(let B=ae+te-2;B<=ae+te+1;B++)ie=ie+q[u[B]]|0,U=U+L[u[B]]|0;ne[te]=ie,ee[te]=U}}function w(G,D,ne,ee,q,L,ae){let te=f(G),ie=L?a.oddLineGain:32;for(let U=0;U<=n;U++)m[U]=(a.side[u[te+U-1]]+a.center[u[te+U]]|0)+a.side[u[te+U+1]]|0,h[U]=Math.imul(D[U]+ee[U]|0,ie),p[U]=t.uOnlyDelayLine?Math.imul(ne[U]+ne[U]|0,ie):Math.imul(ne[U]+q[U]|0,ie);for(let U=0;U<l;U++){let B=U>>1,ue,fe,Re;(U&1)===0?(ue=m[B],fe=h[B],Re=p[B]):(ue=(m[B]+m[B+1]|0)>>1,fe=(h[B]+h[B+1]|0)>>1,Re=(p[B]+p[B+1]|0)>>1),ae.r[U]=lr((ue+Re|0)>>16),ae.b[U]=lr((ue+fe|0)>>16),ae.g[U]=lr((ue-((Math.imul(50,fe)+Math.imul(130,Re)|0)>>8)|0)>>16)}}function M(G,D,ne){let ee=2*G*l*4;for(let q=0;q<l;q++,ee+=4)g[ee]=a.picture[mt(D.r[q],-256,511)+256],g[ee+1]=a.picture[mt(D.g[q],-256,511)+256],g[ee+2]=a.picture[mt(D.b[q],-256,511)+256],g[ee+3]=255;for(let q=0;q<l;q++,ee+=4)g[ee]=a.between[mt(D.r[q]+ne.r[q]|0,-512,1023)+512],g[ee+1]=a.between[mt(D.g[q]+ne.g[q]|0,-512,1023)+512],g[ee+2]=a.between[mt(D.b[q]+ne.b[q]|0,-512,1023)+512],g[ee+3]=255}let C=()=>new Int32Array(n+1),A=()=>({r:new Int32Array(l),g:new Int32Array(l),b:new Int32Array(l)}),T=C(),z=C(),j=C(),re=C();b(r>0?-1:0,s(-1),T,z);let oe=A(),Y=A();for(let G=0;G<=i;G++){let D=s(G);G<i?(b(G,D,j,re),w(G,j,re,T,z,D,Y),[T,j]=[j,T],[z,re]=[re,z]):(b(G-1,D,j,re),w(G-1,j,re,T,z,D,Y)),G>0&&M(G-1,oe,Y),[oe,Y]=[Y,oe]}return{width:l,height:2*i,rgba:g}}function lr(e){return e<<16>>16}function mt(e,t,r){return e<t?t:e>r?r:e}var Xi=`#version 300 es
// One triangle that covers the viewport.
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`,At=class extends Error{};function $i(e){let t=e.createElement("canvas");t.width=t.height=1;let r=t.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,preserveDrawingBuffer:!1,powerPreference:"default"});if(!r)return null;let n=!1,i=0,o=-1;t.addEventListener("webglcontextlost",u=>{u.preventDefault(),n=!0,i+=1}),t.addEventListener("webglcontextrestored",()=>{n=!1});function a(u,f){let l=r.createShader(u);if(r.shaderSource(l,f),r.compileShader(l),!r.getShaderParameter(l,r.COMPILE_STATUS))throw new At(r.getShaderInfoLog(l)??"shader compilation failed");return l}function s(u){let f=r.createTexture();return r.activeTexture(r.TEXTURE0+u),r.bindTexture(r.TEXTURE_2D,f),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),f}function c(u,f,l,g,m,h,p,b){r.activeTexture(r.TEXTURE0+u),r.bindTexture(r.TEXTURE_2D,f),r.texImage2D(r.TEXTURE_2D,0,l,g,m,0,h,p,b)}return{canvas:t,gl:r,get usable(){return!n&&!r.isContextLost()},get generation(){return i},get limit(){return Math.min(r.getParameter(r.MAX_TEXTURE_SIZE),...r.getParameter(r.MAX_VIEWPORT_DIMS))},prepare(){o!==i&&(r.pixelStorei(r.UNPACK_ALIGNMENT,1),r.pixelStorei(r.PACK_ALIGNMENT,1),r.disable(r.BLEND),r.disable(r.DITHER),r.bindVertexArray(r.createVertexArray()),o=i)},program(u,f){let l=r.createProgram();if(r.attachShader(l,a(r.VERTEX_SHADER,Xi)),r.attachShader(l,a(r.FRAGMENT_SHADER,u)),r.linkProgram(l),!r.getProgramParameter(l,r.LINK_STATUS))throw new At(r.getProgramInfoLog(l)??"program link failed");let g=new Proxy({},{get:(m,h)=>m[h]??=r.getUniformLocation(l,h)});r.useProgram(l);for(let[m,h]of Object.entries(f))r.uniform1i(g[m],h);return{program:l,uniforms:g}},texture:s,upload:c,target(u,f,l,g){let m=s(u),h=r.createFramebuffer(),p="";return{handle:m,framebuffer:h,resize(b,w){if(p!==`${b}x${w}`){if(c(u,m,f,b,w,l,g,null),r.bindFramebuffer(r.FRAMEBUFFER,h),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,m,0),r.checkFramebufferStatus(r.FRAMEBUFFER)!==r.FRAMEBUFFER_COMPLETE)throw new At("incomplete framebuffer");p=`${b}x${w}`}}}},fit(u,f){return(t.width<u||t.height<f)&&(t.width=Math.max(t.width,u),t.height=Math.max(t.height,f)),r.drawingBufferWidth>=t.width&&r.drawingBufferHeight>=t.height},copy(u,f,l){u.drawImage(t,0,t.height-l,f,l,0,0,f,l)},read(u,f){let l=new Uint8Array(u*f*4);r.readPixels(0,0,u,f,r.RGBA,r.UNSIGNED_BYTE,l);let g=new Uint8ClampedArray(l.length),m=u*4;for(let h=0;h<f;h++)g.set(l.subarray((f-1-h)*m,(f-h)*m),h*m);return g}}}var Tt;function Nn(){if(Tt===void 0){Tt=null;try{Tt=typeof document>"u"?null:$i(document)}catch{Tt=null}}return Tt}var Bn=`
int add(int a, int b) { return int(uint(a) + uint(b)); }
int subtract(int a, int b) { return int(uint(a) - uint(b)); }
int multiply(int a, int b) { return int(uint(a) * uint(b)); }
int shiftRight(int value, int bits) { return value >= 0 ? value >> bits : ~((~value) >> bits); }
int wrap16(int value) {
  int low = int(uint(value) & 0xffffu);
  return low >= 0x8000 ? low - 0x10000 : low;
}`,Ki=`#version 300 es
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
${Bn}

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
}`,Hi=`#version 300 es
precision highp float;
precision highp int;
precision highp isampler2D;
precision highp usampler2D;

uniform isampler2D channels;
uniform usampler2D pictureCurve;
uniform usampler2D betweenCurve;
out uvec4 frame;
${Bn}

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
}`,Yi=`#version 300 es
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
}`,X=Object.freeze({indices:0,channels:1,pictureCurve:2,betweenCurve:3,frame:4,columnIndices:5,columnWeights:6,rowIndices:7,rowWeights:8,unitValues:9,entryTable:10}),Zi=8,ur=1024;function Ji(e){let{gl:t}=e,r=null,n=!1,i=m=>Object.fromEntries(m.map(h=>[h,X[h]]));function o(){e.prepare();let m=e.program(Ki,i(["indices","entryTable"])),h=e.program(Hi,i(["channels","pictureCurve","betweenCurve"])),p=e.program(Yi,i(["frame","columnIndices","columnWeights","rowIndices","rowWeights","unitValues"]));t.uniform1ui(p.uniforms.zero,0);let b={picture:e.texture(X.pictureCurve),between:e.texture(X.betweenCurve)},w={columnIndices:e.texture(X.columnIndices),columnWeights:e.texture(X.columnWeights),rowIndices:e.texture(X.rowIndices),rowWeights:e.texture(X.rowWeights)},M=e.texture(X.unitValues);return e.upload(X.unitValues,M,t.R32F,256,1,t.RED,t.FLOAT,Wt),{generation:e.generation,unitValues:M,limit:e.limit,channels:m,frame:h,present:p,curves:b,taps:w,entryTable:e.texture(X.entryTable),channelRows:e.target(X.channels,t.RGBA16I,t.RGBA_INTEGER,t.SHORT),frameTexture:e.target(X.frame,t.RGBA8UI,t.RGBA_INTEGER,t.UNSIGNED_BYTE),images:new Map,boundImage:null,tablesKey:null,tablesPicture:null,tapsKey:null}}function a(m,h){let p=m.images.get(h);if(p)m.images.delete(h);else{if(p=e.texture(X.indices),h.rgba){let{entries:b}=pr(h);e.upload(X.indices,p,t.R32UI,h.width,h.height,t.RED_INTEGER,t.UNSIGNED_INT,b)}else e.upload(X.indices,p,t.R8UI,h.width,h.height,t.RED_INTEGER,t.UNSIGNED_BYTE,h.indices);if(m.images.size>=Zi){let[b,w]=m.images.entries().next().value;m.images.delete(b),t.deleteTexture(w)}m.boundImage=null}m.images.set(h,p),m.boundImage!==h&&(t.activeTexture(t.TEXTURE0+X.indices),t.bindTexture(t.TEXTURE_2D,p),m.boundImage=h)}function s(m,h,p){let b=JSON.stringify(h),w=p.rgba?p:null;if(m.tablesKey===b&&m.tablesPicture===w)return;let M=w?pr(w).colors:null,C=Dn(h,M),{uniforms:A}=m.channels;if(t.useProgram(m.channels.program),t.uniform1i(A.fullColor,w?1:0),w){let T=Math.ceil(M.length/ur),z=new Int32Array(ur*T*4);for(let j=0;j<M.length;j++)z.set([C.side[j],C.center[j],C.evenU[j],C.evenV[j]],j*4);if(T>m.limit)throw new At("too many colors for the entry table");e.upload(X.entryTable,m.entryTable,t.RGBA32I,ur,T,t.RGBA_INTEGER,t.INT,z)}else for(let T of["side","center","evenU","evenV","oddU","oddV"])t.uniform1iv(A[T],C[T]);t.uniform1i(A.oddLineGain,C.oddLineGain),t.uniform1i(A.uOnlyDelayLine,h.uOnlyDelayLine?1:0),e.upload(X.pictureCurve,m.curves.picture,t.R8UI,768,1,t.RED_INTEGER,t.UNSIGNED_BYTE,C.picture),e.upload(X.betweenCurve,m.curves.between,t.R8UI,1536,1,t.RED_INTEGER,t.UNSIGNED_BYTE,C.between),m.tablesKey=b,m.tablesPicture=w}function c(m,h,p){if(m.tapsKey===p)return;let{columns:b,rows:w,columnTaps:M,rowTaps:C}=h;if(M){let{taps:A}=m;e.upload(X.columnIndices,A.columnIndices,t.RGBA32I,b.count,1,t.RGBA_INTEGER,t.INT,M.index),e.upload(X.columnWeights,A.columnWeights,t.RGBA32F,b.count,1,t.RGBA,t.FLOAT,M.weight),e.upload(X.rowIndices,A.rowIndices,t.RGBA32I,w.count,1,t.RGBA_INTEGER,t.INT,C.index),e.upload(X.rowWeights,A.rowWeights,t.RGBA32F,w.count,1,t.RGBA,t.FLOAT,C.weight)}m.tapsKey=p}function u(m){let h=[[X.channels,m.channelRows.handle],[X.pictureCurve,m.curves.picture],[X.betweenCurve,m.curves.between],[X.frame,m.frameTexture.handle],[X.columnIndices,m.taps.columnIndices],[X.columnWeights,m.taps.columnWeights],[X.rowIndices,m.taps.rowIndices],[X.rowWeights,m.taps.rowWeights],[X.unitValues,m.unitValues],[X.entryTable,m.entryTable]];for(let[p,b]of h)t.activeTexture(t.TEXTURE0+p),t.bindTexture(t.TEXTURE_2D,b);m.boundImage=null}function f(m,h,p,b,w){t.bindFramebuffer(t.FRAMEBUFFER,p),t.viewport(0,0,b,w),t.useProgram(m[h].program),t.drawArrays(t.TRIANGLES,0,3)}function l(m,h,p,b,w,M,C){r?.generation!==e.generation&&(r=o());let A=r,{width:T,height:z}=m,j=2*T;if([T,z,j,2*z,p.width,p.height].some(G=>G>A.limit)||Math.max(p.columns.count,p.rows.count)>A.limit||!e.fit(p.width,p.height))return!1;u(A),a(A,m),s(A,h,m),c(A,p,JSON.stringify([T,z,b,w,M,C])),A.channelRows.resize(j,z+1),t.useProgram(A.channels.program);let{uniforms:oe}=A.channels;t.uniform1i(oe.width,T),t.uniform1i(oe.height,z),t.uniform1i(oe.firstRasterLine,Un(T,z)),f(A,"channels",A.channelRows.framebuffer,j,z+1),A.frameTexture.resize(j,2*z),f(A,"frame",A.frameTexture.framebuffer,j,2*z),t.useProgram(A.present.program);let Y=A.present.uniforms;return t.uniform1i(Y.outputHeight,p.height),t.uniform1i(Y.unfiltered,Rn(b,w,M)?1:0),t.uniform2i(Y.firstPixel,p.columns.first,p.rows.first),t.uniform2i(Y.pixelCount,p.columnTaps?p.columns.count:0,p.rowTaps?p.rows.count:0),f(A,"present",null,p.width,p.height),!t.isContextLost()}function g(m){if(n||!e.usable)return null;try{return m()}catch(h){if(h instanceof At)return r=null,n=!0,null;throw h}}return{get usable(){return!n&&e.usable},draw(m,h,p,b,w,M,C,A){return g(()=>l(h,p,b,w,M,C,A)?(e.copy(m,b.width,b.height),!0):!1)??!1},read(m,h,p,b,w,M,C){return g(()=>l(m,h,p,b,w,M,C)?e.read(p.width,p.height):null)}}}function eo(){let r=new Uint8Array(1248),n=new Uint8Array(1248*4);for(let i=0;i<r.length;i++)r[i]=i*7+Math.floor(i/48)*5&15,n.set([i*37&255,i*11+64&255,i*5+Math.floor(i/48)*29&255,255],i*4);return[{width:48,height:26,indices:r},{width:48,height:26,rgba:n}]}function to(e){return ro(e).every(t=>t.differences===0)}function ro(e){let t={brightness:1100,contrast:1300,saturation:1400,tint:1080,gamma:1100,blur:600,scanlineShade:700,oddLineOffset:900,oddLinePhase:1250,uOnlyDelayLine:!1,model:"6569R1"},r=[];for(let n of eo()){let i=Or(n,t);for(let[o,a,s,c]of[[3,"true",1,qe],[2,"true",2,qe],[2,"off",1,1],[3,"true",1,Math.fround(8/7)]]){let u=xt(i,o,a,s,c),f=yr(i,o,a,s,c),l=e.read(n,t,f,o,a,s,c),g=l?.length===u.rgba.length?0:1/0,m=0,h=null;for(let b=0;l&&g!==1/0&&b<l.length;b++){let w=Math.abs(l[b]-u.rgba[b]);w&&(g+=1,m=Math.max(m,w),h??={index:b,actual:l[b],expected:u.rgba[b]})}let p=n.rgba?"rgb":"c64";r.push({picture:p,scale:o,aspectMode:a,deviceScale:s,pixelAspect:c,differences:g,largest:m,first:h})}}return r}var kt,St;function no(){if(kt===void 0){let e=Nn();kt=e?Ji(e):null}return kt}function io(){if(St===void 0){St=!1;try{let e=no();St=!!(e&&to(e))}catch{St=!1}}return St&&kt?.usable?kt:null}function oo(e,{settings:t,scale:r,aspectMode:n,deviceScale:i,pixelAspect:o=qe}){let a=io();if(!a)return null;let s={width:2*e.width,height:2*e.height},c=yr(s,r,n,i,o),u=wr(s.width,s.height,r,n,o),f=null,l=null,g=null,m=()=>f??=Or(e,t);return{width:u.width,height:u.height,get rgba(){return l??=xt(m(),r,n,1,o),l.rgba},device:{width:c.width,height:c.height,draw(h){if(a.draw(h,e,t,c,r,n,i,o))return!0;g??=xt(m(),r,n,i,o);let p=h.createImageData(c.width,c.height);return p.data.set(g.rgba),h.putImageData(p,0,0),!1}}}}function ao(e,{settings:t,chipRevision:r,output:n,aspectCorrection:i,deviceScale:o,pixelAspect:a=qe}){let{scale:s,aspectMode:c}=Ar(n,e,i,a);return oo(e,{settings:br(t,r),scale:s,aspectMode:c,deviceScale:o,pixelAspect:a})}function so(e,{settings:t,chipRevision:r,output:n,aspectCorrection:i,deviceScale:o,pixelAspect:a=qe}){let s=Ar(n,e,i,a),{scale:c,aspectMode:u}=s,f=Or(e,br(t,r));if(o===1)return xt(f,c,u,1,a);let l=xt(f,c,u,o,a),g=null;return{width:s.width,height:s.height,device:l,get rgba(){return g??=xt(f,c,u,1,a),g.rgba}}}var me=Math.fround,Ft=e=>Math.fround(Number(e));function co(e){let t=me(e.saturation/1e3),r=me(me(e.tint/me(2e3/50))-25),n=Ln(e),i=o=>{let a=Math.min(Math.max(Be(me(o+.5)),0),255);return Math.min(Be(me(n.g(a)+.5)),255)};return Vi(e.model).map(o=>{let a=me(o.p*t),s=me(me(o.q+r)*t),c=me(o.y+me(Ft("1.402")*s)),u=me(me(o.y-me(Ft("0.344136")*a))-me(Ft("0.714136")*s)),f=me(o.y+me(Ft("1.772")*a));return Uint8ClampedArray.of(i(c),i(u),i(f))})}var Er=Object.freeze([Object.freeze({id:"vice-default",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([16777215,1]),Object.freeze([11484248,2]),Object.freeze([8319958,3]),Object.freeze([11157749,4]),Object.freeze([6477106,5]),Object.freeze([2899436,6]),Object.freeze([16777030,7]),Object.freeze([12018462,8]),Object.freeze([7820032,9]),Object.freeze([15629205,10]),Object.freeze([6447714,11]),Object.freeze([9737364,12]),Object.freeze([12058502,13]),Object.freeze([7570943,14]),Object.freeze([13487565,15])])}),Object.freeze({id:"hawkeye",entries:Object.freeze([Object.freeze([13013554,8]),Object.freeze([16777083,7]),Object.freeze([16777215,1]),Object.freeze([12282449,2]),Object.freeze([0,0]),Object.freeze([8487297,11]),Object.freeze([14417822,13]),Object.freeze([11974326,12]),Object.freeze([14737632,15]),Object.freeze([11640575,14]),Object.freeze([11138047,3]),Object.freeze([9271552,9]),Object.freeze([16100246,10]),Object.freeze([6902773,6]),Object.freeze([10020177,5]),Object.freeze([12545787,4])])}),Object.freeze({id:"iron-lord",entries:Object.freeze([Object.freeze([12057535,13]),Object.freeze([16513931,7]),Object.freeze([15722983,15]),Object.freeze([15696799,10]),Object.freeze([14195803,8]),Object.freeze([16579068,1]),Object.freeze([8344327,9]),Object.freeze([5723987,11]),Object.freeze([1645849,0]),Object.freeze([10725287,12]),Object.freeze([9648716,2]),Object.freeze([5194968,6]),Object.freeze([13794797,4]),Object.freeze([10721279,14]),Object.freeze([11991802,3]),Object.freeze([6999919,5])])}),Object.freeze({id:"armalyte",entries:Object.freeze([Object.freeze([1645849,0]),Object.freeze([10725287,12]),Object.freeze([15727079,15]),Object.freeze([5723987,11]),Object.freeze([5194968,6]),Object.freeze([8344327,9]),Object.freeze([10721279,14]),Object.freeze([15696799,10]),Object.freeze([11991802,3]),Object.freeze([16579068,1]),Object.freeze([14195803,8]),Object.freeze([16513931,7]),Object.freeze([9648716,2]),Object.freeze([6999919,5]),Object.freeze([12057535,13])])}),Object.freeze({id:"c64gfx",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([3421059,6]),Object.freeze([5131854,11]),Object.freeze([5389824,9]),Object.freeze([6068316,5]),Object.freeze([7171260,14]),Object.freeze([7683389,2]),Object.freeze([7763574,12]),Object.freeze([8107188,3]),Object.freeze([8148271,8]),Object.freeze([8209544,4]),Object.freeze([10476447,13]),Object.freeze([10724259,15]),Object.freeze([10973039,10]),Object.freeze([13356156,7]),Object.freeze([16777215,1])])}),Object.freeze({id:"pepto-default",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([16777215,1]),Object.freeze([8467256,2]),Object.freeze([7720648,3]),Object.freeze([9321623,4]),Object.freeze([5680205,5]),Object.freeze([3026075,6]),Object.freeze([15593841,7]),Object.freeze([9326633,8]),Object.freeze([5584896,9]),Object.freeze([12872817,10]),Object.freeze([4868682,11]),Object.freeze([8092539,12]),Object.freeze([11141023,13]),Object.freeze([7368171,14]),Object.freeze([11711154,15])])}),Object.freeze({id:"source-56f2",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([16777215,1]),Object.freeze([12282449,2]),Object.freeze([11138047,3]),Object.freeze([13463508,4]),Object.freeze([9037185,5]),Object.freeze([6902773,6]),Object.freeze([16777083,7]),Object.freeze([13013554,8]),Object.freeze([9271552,9]),Object.freeze([16100246,10]),Object.freeze([8487297,11]),Object.freeze([11974326,12]),Object.freeze([13500358,13]),Object.freeze([11640575,14]),Object.freeze([14737632,15])])}),Object.freeze({id:"source-249805",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([9689580,3]),Object.freeze([10771396,4]),Object.freeze([5783995,6]),Object.freeze([15400328,7]),Object.freeze([10442049,8]),Object.freeze([10132122,12])])}),Object.freeze({id:"aseprite",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([16777215,1]),Object.freeze([8535605,2]),Object.freeze([7582908,3]),Object.freeze([8669074,4]),Object.freeze([6528339,5]),Object.freeze([3946120,6]),Object.freeze([12766333,7]),Object.freeze([8803889,8]),Object.freeze([5587472,9]),Object.freeze([11627876,10]),Object.freeze([5263440,11]),Object.freeze([7895160,12]),Object.freeze([10607762,13]),Object.freeze([7630271,14]),Object.freeze([10461087,15])])})]);function Kt({r:e,g:t,b:r}){let n=h=>{let p=h/255;return p<=.04045?p/12.92:Math.pow((p+.055)/1.055,2.4)},i=n(e),o=n(t),a=n(r),s=i*.4124564+o*.3575761+a*.1804375,c=i*.2126729+o*.7151522+a*.072175,u=i*.0193339+o*.119192+a*.9503041,f=h=>h>.008856?Math.pow(h,1/3):7.787*h+16/116,l=f(s/.95047),g=f(c),m=f(u/1.08883);return{L:116*g-16,a:500*(l-g),b:200*(g-m)}}function _n(e,t){let r=Math.sqrt(e.a*e.a+e.b*e.b),n=Math.sqrt(t.a*t.a+t.b*t.b),i=(r+n)/2,o=.5*(1-Math.sqrt(Math.pow(i,7)/(Math.pow(i,7)+Math.pow(25,7)))),a=e.a*(1+o),s=t.a*(1+o),c=Math.sqrt(a*a+e.b*e.b),u=Math.sqrt(s*s+t.b*t.b),f=(q,L)=>{if(q===0&&L===0)return 0;let ae=Math.atan2(L,q)*180/Math.PI;return ae<0&&(ae+=360),ae},l=f(a,e.b),g=f(s,t.b),m=t.L-e.L,h=u-c,p;c*u===0?p=0:Math.abs(g-l)<=180?p=g-l:g-l>180?p=g-l-360:p=g-l+360;let b=2*Math.sqrt(c*u)*Math.sin(p*Math.PI/360),w=(e.L+t.L)/2,M=(c+u)/2,C;c*u===0?C=l+g:Math.abs(l-g)<=180?C=(l+g)/2:l+g<360?C=(l+g+360)/2:C=(l+g-360)/2;let A=1-.17*Math.cos((C-30)*Math.PI/180)+.24*Math.cos(2*C*Math.PI/180)+.32*Math.cos((3*C+6)*Math.PI/180)-.2*Math.cos((4*C-63)*Math.PI/180),T=30*Math.exp(-Math.pow((C-275)/25,2)),z=2*Math.sqrt(Math.pow(M,7)/(Math.pow(M,7)+Math.pow(25,7))),j=(w-50)*(w-50),re=1+.015*j/Math.sqrt(20+j),oe=1+.045*M,Y=1+.015*M*A,G=-Math.sin(2*T*Math.PI/180)*z,D=m/re,ne=h/oe,ee=b/Y;return Math.sqrt(D*D+ne*ne+ee*ee+G*ne*ee)}function lo(e){let t=e.length;if(t===0)return[];let r=e[0].length;if(r<t)throw new RangeError("assignment requires at least as many columns as rows");let n=new Float64Array(t+1),i=new Float64Array(r+1),o=new Int32Array(r+1),a=new Int32Array(r+1);for(let c=1;c<=t;c++){o[0]=c;let u=0,f=new Float64Array(r+1).fill(Number.MAX_VALUE),l=new Uint8Array(r+1);do{l[u]=1;let g=o[u],m=Number.MAX_VALUE,h=0;for(let p=1;p<=r;p++){if(l[p])continue;let b=e[g-1][p-1]-n[g]-i[p];b<f[p]&&(f[p]=b,a[p]=u),f[p]<m&&(m=f[p],h=p)}for(let p=0;p<=r;p++)l[p]?(n[o[p]]+=m,i[p]-=m):f[p]-=m;u=h}while(o[u]!==0);do{let g=a[u];o[u]=o[g],u=g}while(u!==0)}let s=new Array(t).fill(0);for(let c=1;c<=r;c++)o[c]>0&&o[c]<=t&&(s[o[c]-1]=c-1);return s}function uo(e,t,r=Er){return Cr(e,t,r)?.targets??null}function Cr(e,t,r=Er){if(e.length===0)return null;let n=[],i=null;for(let a of r){let s=new Map(a.entries),c=new Set(a.ambiguousColors??[]);if(!e.every(f=>s.has(F(f))||c.has(F(f))))continue;if(e.some(f=>c.has(F(f))))return null;let u=e.map(f=>s.get(F(f)));if(!u.some(f=>f===void 0)){if(new Set(u).size!==u.length||i&&u.some((f,l)=>f!==i[l]))return null;i=u,n.push(a.id),n.push(...a.aliases??[])}}if(!i)return null;let o=new Set(t);return i.every(a=>o.has(a))?{targets:i,paletteIDs:n.sort()}:null}function fo(e,t){let r=[...new Map(t.map(o=>[F(o),o])).values()],n=[],i=new Set;for(let o of e){let a=null,s=1/0,c=!1;for(let u of r){let f=(o.r-u.r)**2+(o.g-u.g)**2+(o.b-u.b)**2;f<s?(a=u,s=f,c=!1):f===s&&(c=!0)}if(!a||s>48||c||i.has(F(a)))return null;n.push(a),i.add(F(a))}return n}function ho(e,t){if(!t?.isIndexed||!t.palette)return null;let r=fo(e,t.palette);return r?Cr(r,Array.from({length:16},(n,i)=>i)):null}var Gn=new WeakSet;function po(e){return Gn.has(e)}function mo(e){let t=Yt(e,"pngMetadata"),r=[137,80,78,71,13,10,26,10];(t.length<8||!r.every((o,a)=>t[a]===o))&&k("pngMetadata","invalidSignature"),t.length<33&&k("pngMetadata","truncatedChunk");let n=o=>t[o]*16777216+(t[o+1]<<16)+(t[o+2]<<8)+t[o+3];String.fromCharCode(...t.subarray(12,16))!=="IHDR"&&k("pngMetadata","invalidChunkOrder",{chunk:String.fromCharCode(...t.subarray(12,16))}),n(8)!==13&&k("pngMetadata","invalidHeader");let i=4294967295;for(let o=12;o<29;o++){i^=t[o];for(let a=0;a<8;a++)i=i&1?3988292384^i>>>1:i>>>1}return(i^4294967295)>>>0!==n(29)&&k("pngMetadata","invalidChunkChecksum",{chunk:"IHDR"}),Fn(t,16)}function Fn(e,t){let r=c=>e[c]*16777216+(e[c+1]<<16)+(e[c+2]<<8)+e[c+3],n=r(t),i=r(t+4),o=e[t+8],a=e[t+9],s={0:[1,2,4,8,16],2:[8,16],3:[1,2,4,8],4:[8,16],6:[8,16]};return(!n||!i||n>2147483647||i>2147483647||!s[a]?.includes(o)||e[t+10]!==0||e[t+11]!==0||e[t+12]>1)&&k("pngMetadata","invalidHeader"),{width:n,height:i,bitDepth:o,colorType:a,interlaceMethod:e[t+12]}}function go(e){let t=Yt(e,"pngMetadata"),r=[137,80,78,71,13,10,26,10],n=(l,g)=>k("pngMetadata",l,g===void 0?{}:{chunk:g});(t.length<8||!r.every((l,g)=>t[g]===l))&&n("invalidSignature");let i=l=>t[l]*16777216+(t[l+1]<<16)+(t[l+2]<<8)+t[l+3],o=(l,g)=>{let m=4294967295;for(let h=l;h<g;h++){m^=t[h];for(let p=0;p<8;p++)m=m&1?3988292384^m>>>1:m>>>1}return(m^4294967295)>>>0},a=8,s=null,c=null,u=null,f=!1;for(;a<t.length;){t.length-a<12&&n("truncatedChunk");let l=i(a),g=a+8,m=g+l;(l>2147483647||l>t.length-a-12)&&n("truncatedChunk");let h=Array.from(t.subarray(a+4,g));(!h.every(b=>b>=65&&b<=90||b>=97&&b<=122)||h[2]&32)&&n("invalidChunkType");let p=String.fromCharCode(...h);if(!s&&p!=="IHDR"&&n("invalidChunkOrder",p),p==="IHDR"&&l!==13&&n("invalidHeader"),p==="PLTE"&&(l===0||l>768||l%3)&&n("invalidPalette"),p==="tRNS"&&(l===0||l>256)&&n("invalidTransparency"),p==="IEND"&&l!==0&&n("invalidChunkOrder",p),["IHDR","PLTE","tRNS","IEND"].includes(p)&&o(a+4,m)!==i(m)&&n("invalidChunkChecksum",p),p==="IHDR")(s||a!==8)&&n("invalidChunkOrder",p),s=Fn(t,g);else if(p==="PLTE"){(f||c||u)&&n("invalidChunkOrder",p),([0,4].includes(s.colorType)||s.colorType===3&&l/3>2**s.bitDepth)&&n("invalidPalette"),c=[];for(let b=g;b<m;b+=3)c.push(Object.freeze({r:t[b],g:t[b+1],b:t[b+2]}))}else if(p==="tRNS")(f||u)&&n("invalidChunkOrder",p),s.colorType===3?(!c||l>c.length)&&n("invalidTransparency"):s.colorType===0?l!==2&&n("invalidTransparency"):s.colorType===2?l!==6&&n("invalidTransparency"):n("invalidTransparency"),u=Array.from(t.subarray(g,m));else if(p==="IDAT")s.colorType===3&&!c&&n("invalidPalette"),f=!0;else if(p==="IEND"){f||n("missingImageData");let b=s.colorType===3,w=b?[...u??[],...new Array(c.length-(u?.length??0)).fill(255)]:null,M=null;b&&[16,17].includes(c.length)&&Ct.every((A,T)=>F(A)===F(c[T]))&&(c.length===16?M="sixteenColors":u?.length===17&&u.slice(0,16).every(A=>A===255)&&u[16]===0&&(M="sixteenColorsAndTransparency"));let C=Object.freeze({...s,palette:c&&Object.freeze(c),transparencyBytes:u&&Object.freeze(u),isIndexed:b,paletteEntryCount:c?.length??null,indexedPaletteAlpha:w&&Object.freeze(w),hasPartialPaletteTransparency:w?.some(A=>A!==0&&A!==255)??!1,canonicalPaletteLayout:M,declaresCanonicalC64Palette:M!==null});return Gn.add(C),C}else h[0]&32||n("unsupportedCriticalChunk",p);a=m+4}n("missingEnd")}var Se=new WeakMap,Le=new WeakMap,Pe=new WeakMap,Ce=new WeakMap,nt=new WeakMap,Ir=e=>Object.freeze(e.map(Ke)),Je=e=>Object.freeze(e.map(t=>Object.freeze({sourceColor:Ke(t.sourceColor),targetIndex:t.targetIndex}))),tn=new Map(Ct.map((e,t)=>[F(e),t])),bo=Er.find(e=>e.id==="pepto-default").entries,Qn=[[...bo].sort((e,t)=>e[1]-t[1]).map(([e])=>Kt({r:e>>16,g:e>>8&255,b:e&255})),Ct.map(e=>Kt(e))],er=Array.from({length:16},(e,t)=>t),vo=class{constructor(e){Se.set(this,e),ze.set(this,"decoded"),Object.freeze(this)}get width(){return Se.get(this).width}get height(){return Se.get(this).height}get rowBytes(){return this.width*4}get colorSpace(){return Se.get(this).colorSpace}get alphaMode(){return Se.get(this).alphaMode}get rgba(){return new Uint8Array(Se.get(this).rgba)}};function lt({width:e,height:t,rgba:r,colorSpace:n="sRGB",alphaMode:i="straight"}){let o=On(e,t),a=Yt(r);o!==a.length&&k("preparation","invalidRGBACount",{expected:o,actual:a.length});let s=new Uint8Array(a);if(o!==s.length&&k("preparation","invalidRGBACount",{expected:o,actual:s.length}),["sRGB","deviceRGB"].includes(n)||k("preparation","invalidColorSpace"),["straight","premultiplied"].includes(i)||k("preparation","invalidAlphaMode"),i==="premultiplied")for(let c=0;c<o;c+=4)[0,1,2].some(u=>s[c+u]>s[c+3])&&k("preparation","invalidPremultipliedPixel",{offset:c});return new vo({width:e,height:t,rgba:s,colorSpace:n,alphaMode:i})}function ct(e){return Se.has(e)?e:lt(e)}function Vn(e,{stoppingAfter:t=Number.MAX_SAFE_INTEGER}={}){let r=Yt(e,"mapping");r.length%4&&k("mapping","invalidRGBACount",{expected:Math.floor(r.length/4)*4,actual:r.length}),(!Number.isSafeInteger(t)||t<0)&&k("mapping","invalidScanLimit");let n=new Set,i=[];for(let o=0;o<r.length;o+=4){let a=r[o+3];if(a===0)continue;a!==255&&k("mapping","partiallyTransparentPixel",{alpha:a});let s={r:r[o],g:r[o+1],b:r[o+2]},c=F(s);if(!n.has(c)&&(n.add(c),i.push(Ke(s)),i.length>t))return Object.freeze({colors:Object.freeze(i),exceededLimit:!0})}return i.length||k("mapping","noPixels"),Object.freeze({colors:Object.freeze(i),exceededLimit:!1})}function wo(e,t=null){let r=Ir(e).slice(),n=[];if(!t?.isIndexed||!t.palette)return Object.freeze(r);let i=(o,a)=>(o.r-a.r)**2+(o.g-a.g)**2+(o.b-a.b)**2;for(let o of t.palette){let a=-1,s=Number.MAX_VALUE;for(let c=0;c<r.length;c++){let u=i(r[c],o);u<s&&(s=u,a=c)}a>=0&&s<=48&&n.push(r.splice(a,1)[0])}return Object.freeze([...n,...r])}function Wn(e,t=er){if(!e.length)return Object.freeze([]);let r=uo(e,t);if(r)return Je(e.map((o,a)=>({sourceColor:o,targetIndex:r[a]})));let n=e.map(o=>Kt(o)),i=null;for(let o of Qn){let a=n.map(u=>t.map(f=>_n(u,o[f]))),s=lo(a),c=0;for(let u=0;u<a.length;u+=1)c+=a[u][s[u]];(i===null||c<i.cost)&&(i={cost:c,assignment:s})}return Je(e.map((o,a)=>({sourceColor:o,targetIndex:t[i.assignment[a]]})))}var yo=22;function xo(e){let t=0;for(let{sourceColor:r,targetIndex:n}of e){let i=Kt(r);t=Math.max(t,Math.min(...Qn.map(o=>_n(i,o[n]))))}return t}function Dt(e){return e.sourcePaletteRecognition.isRecognized||xo(e.proposedMappings)<=yo}var qn=class{constructor(e,t){e.length||k("mapping","noPixels"),e.length>16&&k("mapping","tooManyColors",{count:e.length,maximum:16});let r=new Set;for(let a of e){let s=F(a);r.has(s)&&k("mapping","duplicateSourceColor",{sourceColor:a}),r.add(s)}let n=hr(e,t),i=e.map(a=>n.get(F(a))),o=er.filter(a=>!i.includes(a));Ce.set(this,{colors:e,targets:i,unused:o,initialTargets:[...i],initialUnused:[...o]}),ze.set(this,"mapping"),Object.freeze(this)}get sourceColors(){return Ce.get(this).colors}get mappings(){let e=Ce.get(this);return Je(e.colors.map((t,r)=>({sourceColor:t,targetIndex:e.targets[r]})))}get usedTargetIndices(){return Uint8Array.from(Ce.get(this).targets).sort()}get unusedTargetIndices(){return Uint8Array.from(Ce.get(this).unused)}get targetPaletteIndices(){let e=Ce.get(this);return Uint8Array.from([...e.targets,...e.unused])}get targetPalette(){return Object.freeze(Array.from(this.targetPaletteIndices,e=>Ct[e]))}targetIndexFor(e){let t=Ce.get(this),r=t.colors.findIndex(n=>F(n)===F(Ke(e)));return r<0?null:t.targets[r]}sourceColorAssignedTo(e){let t=Ce.get(this),r=t.targets.indexOf(e);return r<0?null:t.colors[r]}assign(e,t){(!Number.isInteger(t)||t<0||t>15)&&k("mapping","invalidTargetIndex",{targetIndex:t});let r=Ce.get(this),n=Ke(e),i=r.colors.findIndex(a=>F(a)===F(n));if(i<0&&k("mapping","missingSourceColor",{sourceColor:n}),r.targets[i]===t)return;let o=r.targets.indexOf(t);if(o>=0)[r.targets[i],r.targets[o]]=[r.targets[o],r.targets[i]];else{let a=r.unused.indexOf(t),s=r.targets[i];r.targets[i]=t,r.unused[a]=s}}swap(e,t){let r=Ce.get(this),n=a=>{let s=Ke(a),c=r.colors.findIndex(u=>F(u)===F(s));return c<0&&k("mapping","missingSourceColor",{sourceColor:s}),c},i=n(e),o=n(t);[r.targets[i],r.targets[o]]=[r.targets[o],r.targets[i]]}replaceMappings(e){let t=Ce.get(this),r=hr(t.colors,e),n=t.colors.map(a=>r.get(F(a))),i=new Set(n),o=[...t.unused.filter(a=>!i.has(a)),...t.targets.filter(a=>!i.has(a))];t.targets=n,t.unused=o}resetToInitialMappings(){let e=Ce.get(this);e.targets=[...e.initialTargets],e.unused=[...e.initialUnused]}};function Xn({sourceColors:e,mappings:t}){return new qn(Ir(e),t)}var $n=class{constructor(e){Le.set(this,e),ze.set(this,"prepared"),Object.freeze(this)}get sourceImage(){return Le.get(this).sourceImage}get pngMetadata(){return Le.get(this).metadata}get sourceColors(){return Le.get(this).colors}get sourceColorCount(){return this.sourceColors.length}get status(){return Le.get(this).status}get sourcePaletteRecognition(){return Le.get(this).recognition}get proposedMappings(){return Le.get(this).mappings}get transparentPixelMask(){return new Uint8Array(Le.get(this).mask)}get hasTransparency(){return Le.get(this).mask.includes(1)}get proposedTargetPalette(){return this.makeMappingState().targetPalette}get canonicalImage(){return this.status==="alreadyCanonical"?this.accept().indexedImage:null}makeMappingState(){return new qn(this.sourceColors,this.proposedMappings)}accept(e=this.proposedMappings){let t=Ce.has(e)?e.mappings:e,r=Le.get(this),n=hr(r.colors,t),i=Se.get(r.sourceImage),o=new Uint8Array(i.width*i.height);for(let s=0;s<o.length;s++){if(r.mask[s])continue;let c=s*4,u=i.rgba[c]<<16|i.rgba[c+1]<<8|i.rgba[c+2],f=n.get(u);f===void 0&&k("mapping","missingSourceColor",{sourceColor:Ke({r:i.rgba[c],g:i.rgba[c+1],b:i.rgba[c+2]})}),o[s]=f}let a=Je(r.colors.map(s=>({sourceColor:s,targetIndex:n.get(F(s))})));return new Ao({...r,prepared:this,mappings:a,indices:o,usesProposedMapping:a.every((s,c)=>s.targetIndex===r.mappings[c].targetIndex)})}},Ao=class{constructor(e){Pe.set(this,e),ze.set(this,"accepted"),Object.freeze(this)}get sourceImage(){return Pe.get(this).sourceImage}get pngMetadata(){return Pe.get(this).metadata}get sourceColors(){return Pe.get(this).colors}get preparedImport(){return Pe.get(this).prepared}get acceptedMappings(){return Pe.get(this).mappings}get sourcePaletteRecognition(){return Pe.get(this).recognition}get usesProposedMapping(){return Pe.get(this).usesProposedMapping}get indexedImage(){let e=Pe.get(this);return Object.freeze({width:e.sourceImage.width,height:e.sourceImage.height,indices:new Uint8Array(e.indices)})}get transparentPixelMask(){return new Uint8Array(Pe.get(this).mask)}get hasTransparency(){return Pe.get(this).mask.includes(1)}get usedCanonicalIndices(){return Uint8Array.from(this.acceptedMappings.map(e=>e.targetIndex)).sort()}get unusedCanonicalIndices(){let e=new Set(this.usedCanonicalIndices);return Uint8Array.from(er.filter(t=>!e.has(t)))}canonicalPreview(){let e=Pe.get(this),t=new Uint8Array(e.indices.length*4);for(let r=0;r<e.indices.length;r++){if(e.mask[r])continue;let n=Ct[e.indices[r]],i=r*4;t[i]=n.r,t[i+1]=n.g,t[i+2]=n.b,t[i+3]=255}return lt({width:e.sourceImage.width,height:e.sourceImage.height,rgba:t,colorSpace:"deviceRGB",alphaMode:"premultiplied"})}};function Mr(e,{metadata:t=null,diagnosticColorLimit:r=256,limits:n=De}={}){ge(e.width,e.height,n),(!Number.isSafeInteger(r)||r<16)&&k("preparation","invalidDiagnosticColorLimit",{limit:r});let i=ct(e),o=Se.get(i),a;try{a=Vn(o.rgba,{stoppingAfter:r})}catch(l){throw l.code==="noPixels"&&k("preparation","noVisiblePixels"),l.code==="partiallyTransparentPixel"&&k("preparation",l.code,l.details),l}a.exceededLimit&&k("preparation","tooManyColors",{count:Object.freeze({kind:"exceeds",value:r}),maximum:16}),a.colors.length>16&&k("preparation","tooManyColors",{count:Object.freeze({kind:"exact",value:a.colors.length}),maximum:16}),t!==null&&!po(t)&&k("preparation","invalidPNGMetadata");let s=t,c=wo(a.colors,s),{recognition:u,mappings:f}=Kn(c,s);return new $n({sourceImage:i,metadata:s,colors:c,mappings:f,mask:Hn(o),status:u.kind==="canonical"?"alreadyCanonical":"needsMapping",recognition:u})}function Kn(e,t){let r=e.every(a=>tn.has(F(a))),n=r?null:ho(e,t)??Cr(e,er),i=Object.freeze({kind:r?"canonical":n?"known":"inferred",isRecognized:r||n!==null,paletteIDs:Object.freeze(n?[...n.paletteIDs]:[])}),o=r?Je(e.map(a=>({sourceColor:a,targetIndex:tn.get(F(a))}))):n?Je(e.map((a,s)=>({sourceColor:a,targetIndex:n.targets[s]}))):Wn(e);return{recognition:i,mappings:o}}function Hn(e){let t=new Uint8Array(e.width*e.height);for(let r=0;r<t.length;r++)t[r]=e.rgba[r*4+3]===0?1:0;return t}function Oo(e,{diagnosticColorLimit:t=256,limits:r=De}={}){(!Number.isSafeInteger(t)||t<16)&&k("preparation","invalidDiagnosticColorLimit",{limit:t});let n=new Map,i=()=>k("preparation","tooManyColors",{count:Object.freeze({kind:"exceeds",value:t}),maximum:16}),o=e.map(l=>{ge(l.width,l.height,r);let g=ct(l),m=Se.get(g),h=Object.freeze([]);try{let p=Vn(m.rgba,{stoppingAfter:t});p.exceededLimit&&i(),h=p.colors}catch(p){if(p.code==="partiallyTransparentPixel"&&k("preparation",p.code,p.details),p.code!=="noPixels")throw p}for(let p of h)n.set(F(p),p);return n.size>t&&i(),{sourceImage:g,raw:m,colors:h}});n.size||k("preparation","noVisiblePixels"),n.size>16&&k("preparation","tooManyColors",{count:Object.freeze({kind:"exact",value:n.size}),maximum:16});let a=Object.freeze([...n.values()]),{recognition:s,mappings:c}=Kn(a,null),u=new Map(c.map(l=>[F(l.sourceColor),l.targetIndex])),f=o.map(({sourceImage:l,raw:g,colors:m})=>new $n({sourceImage:l,metadata:null,colors:m,mappings:Je(m.map(h=>({sourceColor:h,targetIndex:u.get(F(h))}))),mask:Hn(g),status:s.kind==="canonical"?"alreadyCanonical":"needsMapping",recognition:s}));return Object.freeze({sourceColors:a,proposedMappings:c,sourcePaletteRecognition:s,pictures:Object.freeze(f)})}function rn(e){let t=Se.get(ct(e));if(t.width<3)return null;let r=0,n=0,i=0,o=0;for(let a=0;a<t.height;a++)for(let s=0;s<t.width-1;s++){let c=(a*t.width+s)*4,u=c+4,f=[0,1,2,3].every(l=>t.rgba[c+l]===t.rgba[u+l]);s%2===0?(n++,f&&r++):(o++,f&&i++)}return r/n-i/o}function Yn(e,t){let r=ct(e),n=ct(t);if(r.width!==n.width||r.height!==n.height||r.colorSpace!==n.colorSpace||r.alphaMode!==n.alphaMode)return null;let i=rn(r),o=rn(n);return i===null||o===null||Math.abs(i-o)<.02?null:i>o?0:1}function Eo({evenColumns:e,oddColumns:t,limits:r=De}){let n=Se.get(ct(e)),i=Se.get(ct(t));(n.width!==i.width||n.height!==i.height)&&k("relatedPhase","mismatchedDimensions"),(n.colorSpace!==i.colorSpace||n.alphaMode!==i.alphaMode)&&k("relatedPhase","incompatiblePixelFormat"),ge(n.width,n.height,r);let o=new Uint8Array(n.rgba);for(let a=0;a<n.height;a++)for(let s=1;s<n.width;s+=2){let c=(a*n.width+s)*4;o.set(i.rgba.subarray(c,c+4),c)}return lt({width:n.width,height:n.height,rgba:o,colorSpace:n.colorSpace,alphaMode:n.alphaMode})}var Co=class{constructor(e){nt.set(this,e),ze.set(this,"relatedPrepared"),Object.freeze(this)}get phaseA(){return nt.get(this).phaseA}get phaseB(){return nt.get(this).phaseB}get intent(){return nt.get(this).intent}get evenColumnPhase(){return nt.get(this).evenColumnPhase}get phaseOnlyColors(){return nt.get(this).phaseOnlyColors}accept(e=this.intent.makeMappingState()){Ce.has(e)||k("mapping","invalidMappingState");let t=this.intent.accept(e),r=Array.from(t.unusedCanonicalIndices),n=new Set(this.phaseOnlyColors.map(F)),i=nt.get(this).matchingPaletteMappings?.filter(f=>n.has(F(f.sourceColor))),o=i?.every(f=>r.includes(f.targetIndex))?i:Wn(this.phaseOnlyColors,r),a=Je([...t.acceptedMappings,...o]),s=new Map(a.map(f=>[F(f.sourceColor),f.targetIndex])),c=f=>f.accept(f.sourceColors.map(l=>({sourceColor:l,targetIndex:s.get(F(l))}))),u=Object.freeze({intent:t,phaseA:c(this.phaseA),phaseB:c(this.phaseB),evenColumnPhase:this.evenColumnPhase,sharedMappings:a,phaseOnlyMappings:o});return ze.set(u,"relatedAccepted"),u}};function Zn({phaseA:e,phaseB:t,evenColumnPhase:r="phaseB",limits:n=De}){(!Le.has(e)||!Le.has(t))&&k("relatedPhase","invalidPreparedImport"),["phaseA","phaseB"].includes(r)||k("relatedPhase","invalidPhaseRole");let i=r==="phaseA"?e:t,o=r==="phaseA"?t:e,a=Eo({evenColumns:i.sourceImage,oddColumns:o.sourceImage,limits:n}),s=new Map([...e.sourceColors,...t.sourceColors].map(l=>[F(l),l]));s.size>16&&k("relatedPhase","tooManySourceColors",{count:s.size,maximum:16});let c=Mr(a,{limits:n}),u=new Set(c.sourceColors.map(F)),f=Ir([...s.values()].filter(l=>!u.has(F(l))).sort((l,g)=>l.r-g.r||l.g-g.g||l.b-g.b));return new Co({phaseA:e,phaseB:t,intent:c,evenColumnPhase:r,phaseOnlyColors:f})}var x=Math.fround,Tr=3.141592502593994,xe=Float32Array.from({length:256},(e,t)=>x(t/255));function Jn(e){let t=Math.round(e);return t-e===.5&&t%2!==0?t-1:t}function at(e){return e>0?e<1?Jn(x(e*255)):255:0}function Io(e){return{radius:x(e.radius),tubeGamma:x(e.crtGamma),spotSize:x(e.spotSize),spotGrowth:x(e.spotGrowth),maskStrength:x(e.maskStrength),maskBrightBoost:x(e.maskBrightBoost),halation:x(e.halation),blurWidth:x(e.blurWidth),rasterBloom:x(e.rasterBloom),overscan:1}}function ei(e){let t=x(x(Math.round(e.brightness*1e3))*x(.001)),r=x(x(Math.round(e.contrast*1e3))*x(.001)),n=null;if(t!==1||r!==1){let c=x(.00392156862745098);n=Uint8Array.from({length:256},(u,f)=>{let l=x(f*c),g=Math.min(Math.max(x(x(x(l*r)+t)-1),0),1);return Math.trunc(x(g*255))})}let i=e.saturation===1?null:x(e.saturation);if(!n&&i===null)return null;let[o,a,s]=[x(.299),x(.587),x(.114)];return(c,u,f,l,g)=>{if(n&&([c,u,f]=[n[c],n[u],n[f]]),i===null){l[g]=c,l[g+1]=u,l[g+2]=f;return}let[m,h,p]=[xe[c],xe[u],xe[f]],b=x(x(x(m*o)+x(h*a))+x(p*s));l[g]=at(x(b+x(x(m-b)*i))),l[g+1]=at(x(b+x(x(h-b)*i))),l[g+2]=at(x(b+x(x(p-b)*i)))}}function Mo(e){if(e<960)return null;let t=x(500/e),r=x(40/e),n=x(t-x(.5*r)),i=x(t+x(.5*r)),o=Math.max(0,x(i-.5)),a=[x(x(i+n)-x(x(o*o)/x(i-n)))],s=x(2*Tr);for(let c=1;c<=7;c++){let u=x(s*c),f=x(x(Math.cos(x(u*n)))-x(Math.cos(x(u*Math.min(i,.5)))));a.push(x(x(2*f)/x(x(u*u)*x(i-n))))}return Float32Array.from(a)}function To(e,t,r){return[x(e),x(x(t)/x(.75))].map(n=>{let i=x(x(r*n)/320),o=Array.from({length:9},(s,c)=>x(Math.exp(x(x(-(c*c)/i)/i)))),a=0;for(let s=1;s<=8;s++)a=x(a+o[s]);return o.push(x(1/x(1+x(2*a)))),Float32Array.from(o)})}function So(e,t){let r=[],n=e,i=t,o=x(1/(e*t));do{n=Math.trunc((n+7)/8),i=Math.trunc((i+7)/8),o=x(o*64);let a=n===1&&i===1;r.push({width:n,height:i,gain:a?o:1})}while(n>1||i>1);return r}function zo(e){let t=x(1/e),r=x(.04),n=(i,o)=>at(x(Math.pow(x(x(Math.pow(i,e))+x(r*x(Math.pow(o,e)))),t)));return{redGreen:Uint8Array.from({length:256},(i,o)=>n(xe[o],xe[o])),blue:Uint8Array.from({length:256},(i,o)=>n(xe[o],xe[o&252]))}}function Ro(e){return Float32Array.from(xe,t=>x(Math.pow(t,e)))}var d=Math.fround,nn=d(1-2**-24),Ut=(e,t)=>Number.isNaN(e)?t:Number.isNaN(t)?e:Math.max(e,t),Ht=(e,t)=>Number.isNaN(e)?t:Number.isNaN(t)?e:Math.min(e,t),ti=e=>Ht(Ut(e,0),1),wt=(e,t)=>t<e?t:e;function ri(e,t){let{width:r,height:n}=e,i=ei(t),o=new Uint8Array(r*n*3);if(e.rgba){let{rgba:a}=e;for(let s=0,c=0;c<o.length;s+=4,c+=3)i?i(a[s],a[s+1],a[s+2],o,c):[o[c],o[c+1],o[c+2]]=[a[s],a[s+1],a[s+2]]}else{let a=new Uint8Array(48);Ct.forEach(({r:s,g:c,b:u},f)=>{i?i(s,c,u,a,f*3):a.set([s,c,u],f*3)});for(let s=0,c=0;s<e.indices.length;s++,c+=3){let u=e.indices[s]*3;o[c]=a[u],o[c+1]=a[u+1],o[c+2]=a[u+2]}}return{width:r,height:n,rgb:o}}function jo(e){let t=ri({width:16,height:1,indices:Uint8Array.from({length:16},(r,n)=>n)},e);return Array.from({length:16},(r,n)=>({r:t.rgb[n*3],g:t.rgb[n*3+1],b:t.rgb[n*3+2]}))}function ko({width:e,height:t,rgb:r},n){let i=new Uint8Array(r.length);for(let o=0;o<t;o++){let a=o*e;for(let s=0;s<e;s++)for(let c=0;c<3;c++){let u=l=>l<0||l>=e?0:xe[r[(a+l)*3+c]],f=d(u(s)*n[0]);for(let l=1;l<=7;l++)f=d(f+d(u(s-l)*n[l])),f=d(f+d(u(s+l)*n[l]));i[(a+s)*3+c]=at(f)}}return{width:e,height:t,rgb:i}}function Po(e){let t=e;for(let r of So(e.width,e.height)){let n=t,i=d(r.gain/64),o=new Uint8Array(r.width*r.height*3);for(let a=0;a<r.height;a++)for(let s=0;s<r.width;s++)for(let c=0;c<3;c++){let u=0;for(let l=a*8;l<Math.min(a*8+8,n.height);l++)for(let g=s*8;g<Math.min(s*8+8,n.width);g++)u+=n.rgb[(l*n.width+g)*3+c];let f=Jn(d(u*i));o[(a*r.width+s)*3+c]=Math.min(f,255)}t={width:r.width,height:r.height,rgb:o}}return d(d(d(xe[t.rgb[0]]+xe[t.rgb[1]])+xe[t.rgb[2]])/3)}function Lo({width:e,height:t,rgb:r},n){let{redGreen:i,blue:o}=zo(n),a=new Uint8Array(r.length);for(let s=0;s<r.length;s+=3)a[s]=i[r[s]],a[s+1]=i[r[s+1]],a[s+2]=o[r[s+2]];return{width:e,height:t,rgb:a}}function on({width:e,height:t,rgb:r},n,i,o){let a=Ro(o),s=d(1/o),c=new Uint8Array(r.length);for(let u=0;u<t;u++)for(let f=0;f<e;f++)for(let l=0;l<3;l++){let g=0;for(let m=-8;m<=8;m++){let h=n?f:Math.min(Math.max(f+m,0),e-1),p=n?Math.min(Math.max(u+m,0),t-1):u;g=d(g+d(a[r[(p*e+h)*3+l]]*i[Math.abs(m)]))}c[(u*e+f)*3+l]=at(d(Math.pow(d(g*i[9]),s)))}return{width:e,height:t,rgb:c}}var an=new WeakMap;function Sr(e,t){let r=Io(t),n=JSON.stringify([t.brightness,t.contrast,t.saturation,t.crtGamma,t.blurWidth]),i=an.get(e);if(i?.key!==n){let o=r.tubeGamma,a=ri(e,t),s=Mo(a.width),c=s?ko(a,s):a,[u,f]=To(a.width,a.height,r.blurWidth),l=Lo(c,o),g=on(on(l,!1,u,o),!0,f,o);i={key:n,image:l,blur:g,meanBrightness:Po(c)},an.set(e,i)}return{parameters:r,image:i.image,blur:i.blur,meanBrightness:i.meanBrightness}}var qt=2,Et=d(.75);function sn(e,t,r){let n=Ut(d(Math.sqrt(d(d(e*e)+d(t*t)))),d(1e-5)),i=d(d(Math.sin(d(n/r)))/n),o=d(1-d(Math.cos(d(n/r)))),a=d(d(qt/r)+o);return[d(d(qt*d(e*i))/a),d(d(qt*d(t*i))/a)]}function ni(e,t){let r=d(1-d(e.rasterBloom*d(t-.5))),n=sn(.5,0,e.radius)[0],i=sn(0,d(.5*Et),e.radius)[1],o=d(d(2*n)/1),a=d(d(2*i)/Et),s=a>=o?a:o,c=d(e.spotSize+e.spotGrowth),u=d(c/d(1+d(Math.exp(d(-1/d(c*c))))));return{rasterBloom:r,stretch:s,beamNorm:u}}function Do(e,t,r,n,i,o,a,s){let c=d(d(e+.5)/r),u=d(d(t+.5)/n);if(!i){s[0]=d(d(d(c-.5)/o.overscan)+.5),s[1]=d(d(d(u-.5)/o.overscan)+.5);return}let f=o.radius,l=qt,g=d(d(d(c-.5)*1)*a),m=d(d(d(u-.5)*Et)*a),h=d(d(d(g*g)+d(m*m))+d(l*l)),p=d(-2*d(d(f*l)+d(l*l))),b=d(d(l*l)+d(d(2*f)*l)),w=d(d(d(-p)-d(Math.sqrt(d(d(p*p)-d(d(4*h)*b)))))/d(2*h)),M=d(d(w*g)/f),C=d(d(w*m)/f),A=Ut(Math.abs(d(f*d(Math.acos(d(Math.sqrt(d(1-d(d(M*M)+d(C*C))))))))),d(1e-5)),T=d(Math.sin(d(A/f)));s[0]=d(d(d(d(M*A)/T)/1)+.5),s[1]=d(d(d(d(C*A)/T)/Et)+.5)}function Uo(e,t){let r=d(.01),n=d(wt(e,d(1-e))*1),i=d(wt(t,d(1-t))*Et),o=d(r-wt(n,r)),a=d(r-wt(i,r));return ti(d(d(r-d(Math.sqrt(d(d(o*o)+d(a*a)))))*1e3))}function Qt(e){let t=Ut(Math.abs(d(e*Tr)),d(1e-5));return d(d(d(2*d(Math.sin(t)))*d(Math.sin(d(t*.5))))/d(t*t))}var cn=e=>Math.trunc(Ht(Ut(e,-1e6),1e6));function Ot({parameters:e,image:t,blur:r,meanBrightness:n},i,o,a){let{rasterBloom:s,stretch:c,beamNorm:u}=ni(e,n),f=e.tubeGamma,{spotSize:l,spotGrowth:g,halation:m,maskStrength:h,maskBrightBoost:p}=e,b=d(e.blurWidth/320),w=d(1-d(h*d(1-p))),M=d(w+d(d(1-w)*.5)),C=d(M/.5),A=d(1-h),T=d(h*p),z=d(.0031308),j=d(12.92),re=d(1.055),oe=d(.055),Y=d(1/d(2.4)),G=d(.1749),D=t.width,ne=t.height,ee=d(ne),q=new Uint8Array(o*a*4).fill(255),L=o+o%2,ae=new Float32Array(L*2),te=new Float32Array(L*2),ie=new Float32Array(L*2),U=[0,0],B=[0,0,0,0],ue=[[0,0,0],[0,0,0],[0,0,0]],fe=[0,0,0],Re=[0,0,0],Ye=($,V,Z)=>{for(let J=0;J<3;J++){let Ie=0;for(let he=0;he<4;he++){let je=$-1+he,Ue=je>=0&&V>=0&&je<D&&V<ne?xe[t.rgb[(V*D+je)*3+J]]:0;Ie=d(he===0?Ue*B[0]:Ie+d(Ue*B[he]))}Z[J]=d(Math.pow(ti(Ie),f))}},Ae=($,V)=>{let Z=d($/V);return d(d(u*d(Math.exp(d(-Z*Z))))/V)},Xe=($,V,Z)=>{let J=d(l+d(g*d(Math.pow(Z,3)))),Ie=d(d(d(Ae($,J)+Ae(d($+V),J))/3)+d(Ae(d($-V),J)/3));return d(Z*Ie)},ve=($,V,Z)=>xe[r.rgb[(V*r.width+$)*3+Z]],Oe=($,V)=>$<=0?0:$>=V-1?V-1:Math.trunc($),et=$=>{let V=d(Math.exp(d(-$*$)));return d(d(d(($<0?-.5:.5)*d(Math.sqrt(d(1-V))))*d(1+d(G*V)))+.5)},tt=$=>$<z?d(j*$):d(d(re*d(Math.pow($,Y)))-oe);for(let $=0;$<a;$+=2){for(let V=0;V<2;V++)for(let Z=0;Z<L;Z++){let J=V*L+Z;Do(Z,$+V,o,a,i,e,c,U),ae[J]=U[0],te[J]=U[1],ie[J]=d(d(d(d(U[1]-.5)*s)+.5)*ee)}for(let V=0;V<2&&$+V<a;V++)for(let Z=0;Z<o;Z++){let J=V*L+Z,Ie=V*L+(Z&-2),he=d(ie[Ie+1]-ie[Ie]),je=d(ie[L+Z]-ie[Z]),Ue=(($+V)*o+Z)*4,E=ae[J],P=te[J];if(!Number.isFinite(E)||!Number.isFinite(P)){q[Ue]=0,q[Ue+1]=0,q[Ue+2]=0;continue}let se=d(d(Math.abs(he)+Math.abs(je))/3),Ee=Uo(E,P),Me=d(d(d(E-.5)*s)+.5),be=d(d(d(P-.5)*s)+.5),_e=d(d(Me*D)-.5),pe=d(d(be*ne)-0),Ne=Math.floor(_e),ke=Math.floor(pe),we=Ht(d(_e-Ne),nn),ft=Ht(d(pe-ke),nn),Ge=cn(Ne),ht=cn(ke);B[0]=Qt(d(1+we)),B[1]=Qt(we),B[2]=Qt(d(1-we)),B[3]=Qt(d(2-we));let v=d(d(d(B[0]+B[1])+B[2])+B[3]);for(let ce=0;ce<4;ce++)B[ce]=d(B[ce]/v);let O=d(ft-.5);Ye(Ge,ht,ue[0]),Ye(Ge,ht-1,ue[1]),Ye(Ge,ht+1,ue[2]);let I=d(d(Me*r.width)-.5),S=d(d(be*r.height)-.5),N=Math.floor(I),Q=Math.floor(S),_=d(I-N),de=d(S-Q),ye=Oe(N,r.width),Fe=Oe(d(N+1),r.width),rt=Oe(Q,r.height),Wr=Oe(d(Q+1),r.height),Oi=d(d(wt(Me,d(1-Me))*1)/b),Ei=d(d(wt(be,d(1-be))*Et)/b),Ci=d(et(Oi)*et(Ei)),Ii=d(Ee*s);for(let ce=0;ce<3;ce++){let $e=d(d(Xe(O,se,ue[0][ce])+Xe(d(O+1),se,ue[1][ce]))+Xe(d(O-1),se,ue[2][ce])),pt=ve(ye,rt,ce),ar=ve(Fe,rt,ce),Bt=ve(ye,Wr,ce),Ti=ve(Fe,Wr,ce),qr=d(pt+d(d(ar-pt)*_)),Si=d(Bt+d(d(Ti-Bt)*_));Re[ce]=d(Math.pow(d(qr+d(d(Si-qr)*de)),f)),$e=d($e+d(d(d(Re[ce]*Ci)-$e)*m)),fe[ce]=d($e*Ii)}let Mi=(Z&1)===0;for(let ce=0;ce<3;ce++){let $e=fe[ce],pt=d(d(A*$e)+d(d(T*$e)*$e)),ar=d(d(C*$e)-d(d(d(1/.5)-1)*pt)),Bt=ce===1===Mi?0:1;q[Ue+ce]=at(tt(d(pt+d(d(ar-pt)*Bt))))}}}return{width:o,height:a,rgba:q}}function No(e,{settings:t,width:r,height:n,deviceScale:i}){let o=Sr(e,t);if(i===1)return Ot(o,t.curvature,r,n);let a=Ot(o,t.curvature,r*i,n*i),s=null;return{width:r,height:n,device:a,get rgba(){return s??=Ot(o,t.curvature,r,n),s.rgba}}}var dr=Object.freeze({presetMaximum:1,shareOverOne:.001,mean:.03});function Bo(e,t){if(e.length!==t.length)return{maximum:1/0,shareOverOne:1,mean:1/0};let r=0,n=0,i=0;for(let a=0;a<e.length;a+=4){let s=0;for(let c=0;c<3;c++){let u=Math.abs(e[a+c]-t[a+c]);s=Math.max(s,u),i+=u}r=Math.max(r,s),s>1&&(n+=1)}let o=e.length/4;return{maximum:r,shareOverOne:n/o,mean:i/(o*3)}}function _o(e,t){return Ni(t)?e.maximum<=dr.presetMaximum:e.shareOverOne<=dr.shareOverOne&&e.mean<=dr.mean}var Qe=Math.fround,Go=`#version 300 es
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
}`,Ve=Object.freeze({image:11,blur:12,unitValues:13});function Fo(e){let{gl:t}=e,r=null,n=!1;function i(){e.prepare();let c=e.program(Go,Ve);t.uniform1ui(c.uniforms.zero,0);let u=e.texture(Ve.unitValues);return e.upload(Ve.unitValues,u,t.R32F,256,1,t.RED,t.FLOAT,xe),{generation:e.generation,limit:e.limit,final:c,unitValues:u,image:e.texture(Ve.image),blur:e.texture(Ve.blur),planes:null}}function o(c,u){if(c.planes?.image===u.image&&c.planes?.blur===u.blur)return;let{width:f,height:l}=u.image;e.upload(Ve.image,c.image,t.RGB8UI,f,l,t.RGB_INTEGER,t.UNSIGNED_BYTE,u.image.rgb),e.upload(Ve.blur,c.blur,t.RGB8UI,f,l,t.RGB_INTEGER,t.UNSIGNED_BYTE,u.blur.rgb),c.planes={image:u.image,blur:u.blur}}function a(c,u,f,l){r?.generation!==e.generation&&(r=i());let g=r,{image:m}=c;if([m.width,m.height,f,l].some(j=>j>g.limit)||!e.fit(f,l))return!1;for(let[j,re]of[[Ve.image,g.image],[Ve.blur,g.blur],[Ve.unitValues,g.unitValues]])t.activeTexture(t.TEXTURE0+j),t.bindTexture(t.TEXTURE_2D,re);o(g,c);let{parameters:h}=c,{rasterBloom:p,stretch:b,beamNorm:w}=ni(h,c.meanBrightness),{maskStrength:M,maskBrightBoost:C}=h,A=Qe(1-Qe(M*Qe(1-C))),T=Qe(A+Qe(Qe(1-A)*.5)),z=g.final.uniforms;t.useProgram(g.final.program),t.uniform2i(z.imageSize,m.width,m.height),t.uniform2i(z.outputSize,f,l),t.uniform1i(z.curvature,u?1:0);for(let j of["radius","tubeGamma","spotSize","spotGrowth","halation","overscan"])t.uniform1f(z[j],h[j]);return t.uniform1f(z.rasterBloom,p),t.uniform1f(z.stretch,b),t.uniform1f(z.beamNorm,w),t.uniform1f(z.blurScale,Qe(h.blurWidth/320)),t.uniform1f(z.darkGain,Qe(1-M)),t.uniform1f(z.boost,Qe(M*C)),t.uniform1f(z.brightGain,Qe(T/.5)),t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,f,l),t.drawArrays(t.TRIANGLES,0,3),!t.isContextLost()}function s(c){if(n||!e.usable)return null;try{return c()}catch(u){if(u instanceof At)return r=null,n=!0,null;throw u}}return{get usable(){return!n&&e.usable},draw(c,u,f,l,g){return s(()=>a(u,f,l,g)?(e.copy(c,l,g),!0):!1)??!1},read(c,u,f,l){return s(()=>a(c,u,f,l)?e.read(f,l):null)}}}function Qo(){let r=new Uint8Array(4e3);for(let o=0;o<1e3;o++){let a=o%40,s=Math.floor(o/40);r.set([a*6&255,s*10&255,(a+s)*13&255,255],o*4)}let n={width:40,height:25,rgba:r};return[[n,{curvature:!0},75,51],[n,{curvature:!1,saturation:1.6},80,50],[n,{curvature:!0,maskStrength:.6,maskBrightBoost:.25,spotSize:.38,spotGrowth:.2,rasterBloom:.04,halation:.2,blurWidth:3.5,radius:2.2,crtGamma:2.8,brightness:.9,contrast:1.15,saturation:.7},113,75]].map(([o,a,s,c])=>({picture:o,settings:Sn(a),width:s,height:c}))}function Vo(e){return Qo().map(({picture:t,settings:r,width:n,height:i})=>{let o=Sr(t,r),a=Ot(o,r.curvature,n,i).rgba,s=e.read(o,r.curvature,n,i),c=s?Bo(a,s):null;return{width:n,height:i,curvature:r.curvature,difference:c,passes:c!==null&&_o(c,r)}})}var Pt,zt;function Wo(){if(Pt===void 0){let e=Nn();Pt=e?Fo(e):null}return Pt}function qo(){if(zt===void 0){zt=!1;try{let e=Wo();zt=!!(e&&Vo(e).every(t=>t.passes))}catch{zt=!1}}return zt&&Pt?.usable?Pt:null}function Xo(e,{settings:t,width:r,height:n,deviceScale:i}){let o=qo();if(!o)return null;let a=Sr(e,t),s={width:r*i,height:n*i},c=null,u=null;return{width:r,height:n,get rgba(){return c??=Ot(a,t.curvature,r,n),c.rgba},device:{...s,draw(f){if(o.draw(f,a,t.curvature,s.width,s.height))return!0;u??=Ot(a,t.curvature,s.width,s.height);let l=f.createImageData(s.width,s.height);return l.data.set(u.rgba),f.putImageData(l,0,0),!1}}}}var Lt=new WeakMap;function He(e){if(e?.aborted)throw new H("pngAdapter","aborted")}function mr(e,t,r=()=>{}){if(!t)return e;let n,i=new Promise((o,a)=>{n=()=>{r(),a(new H("pngAdapter","aborted"))},t.addEventListener("abort",n,{once:!0}),t.aborted&&n()});return Promise.race([e,i]).finally(()=>t.removeEventListener("abort",n))}var $o=class{constructor(e,t){Lt.set(this,{bytes:e,metadata:t}),Object.freeze(this)}get metadata(){return Lt.get(this).metadata}get bytes(){return new Uint8Array(Lt.get(this).bytes)}};async function Ko(e,{signal:t,limits:r=De}={}){if(He(t),Lt.has(e))return ge(e.metadata.width,e.metadata.height,r),e;let n;if(typeof Blob<"u"&&e instanceof Blob){let o=new Uint8Array(await mr(e.slice(0,33).arrayBuffer(),t));He(t);let a=mo(o);ge(a.width,a.height,r),n=new Uint8Array(await mr(e.arrayBuffer(),t))}else if(e instanceof ArrayBuffer)n=new Uint8Array(e.slice(0));else if(e instanceof Uint8Array)n=new Uint8Array(e);else throw new H("pngAdapter","invalidPNGInput");He(t);let i=go(n);return ge(i.width,i.height,r),new $o(n,i)}async function ii(e,{signal:t,limits:r=De}={}){let n=await Ko(e,{signal:t,limits:r});if(He(t),typeof document>"u"||typeof Image>"u")throw new H("pngAdapter","browserUnavailable");let i=new Image,o=URL.createObjectURL(new Blob([Lt.get(n).bytes],{type:"image/png"})),a;try{i.src=o;try{await mr(i.decode(),t,()=>{i.src=""})}catch(l){throw l instanceof H?l:new H("pngAdapter","unreadableImage")}He(t);let s=i.naturalWidth,c=i.naturalHeight;ge(s,c,r),a=document.createElement("canvas"),a.width=s,a.height=c;let u=a.getContext("2d",{willReadFrequently:!0,colorSpace:"srgb"});if(!u)throw new H("pngAdapter","imageConversionFailed");u.imageSmoothingEnabled=!1,u.drawImage(i,0,0);let f=lt({width:s,height:c,rgba:u.getImageData(0,0,s,c).data,colorSpace:"sRGB",alphaMode:"straight"});return He(t),Object.freeze({image:f,metadata:n.metadata})}finally{i.src="",URL.revokeObjectURL(o),a&&(a.width=0,a.height=0)}}async function oi(e,{signal:t,limits:r=De,diagnosticColorLimit:n=256}={}){if(He(t),!Number.isSafeInteger(n)||n<16)throw new H("preparation","invalidDiagnosticColorLimit",{limit:n});let i=await ii(e,{signal:t,limits:r});He(t);let o=Mr(i.image,{metadata:i.metadata,limits:r,diagnosticColorLimit:n});return He(t),o}var gt=new WeakMap,zr=Object.freeze(["c64","rgb"]),Rr=class{constructor(e){gt.set(this,e),ze.set(this,"picture"),Object.freeze(this)}get kind(){return gt.get(this).kind}get width(){return gt.get(this).width}get height(){return gt.get(this).height}get preparedImport(){return gt.get(this).prepared??null}get hasC64Colors(){let e=this.preparedImport;return e&&Dt(e)}};function ai(e){return gt.get(e)}function ln(e){return new Rr(e)}function un(e){let{width:t,height:r,alphaMode:n}=e,i=e.rgba,o=new Uint8Array(i.length),a=new Uint8Array(i.length),s=!1;for(let c=0;c<i.length;c+=4){let u=i[c+3];s||=u!==0,o[c+3]=a[c+3]=u;for(let f=c;f<c+3;f++)n==="premultiplied"?(a[f]=i[f],o[f]=u?Math.round(i[f]*255/u):0):(o[f]=i[f],a[f]=Math.round(i[f]*u/255))}if(!s)throw new H("preparation","noVisiblePixels");return new Rr({kind:"rgb",width:t,height:r,straight:o,premultiplied:a})}function tr(e,{kind:t,metadata:r=null,limits:n,diagnosticColorLimit:i=256}={}){if(t!==void 0&&!zr.includes(t))throw new H("preparation","invalidPictureKind",{kind:t});let o=ze.get(e)==="decoded"?e:lt(e);if(t==="rgb")return ge(o.width,o.height,n),un(o);try{let a=Mr(o,{metadata:r,limits:n,diagnosticColorLimit:i});if(t==="c64"||Dt(a))return new Rr({kind:"c64",width:o.width,height:o.height,prepared:a})}catch(a){if(t==="c64"||!(a instanceof H)||!["tooManyColors","partiallyTransparentPixel"].includes(a.code))throw a}return un(o)}async function Ho(e,{kind:t,signal:r,limits:n,diagnosticColorLimit:i=256}={}){let o=await ii(e,{signal:r,limits:n});if(r?.aborted)throw new H("pngAdapter","aborted");return tr(o.image,{kind:t,metadata:o.metadata,limits:n,diagnosticColorLimit:i})}var dn=33554432;function Rt(e,t){throw new H("gifAdapter",e,t)}function jr(e){return e.length>=6&&e[0]===71&&e[1]===73&&e[2]===70&&e[3]===56&&(e[4]===55||e[4]===57)&&e[5]===97}function Yo(e){return(!jr(e)||e.length<10)&&Rt("invalidGIF"),{width:e[6]|e[7]<<8,height:e[8]|e[9]<<8}}var kr=Symbol("truncated");function Zo(e){let t=0,r=n=>{if(t+n>e.length)throw kr};return{get offset(){return t},byte(){return r(1),e[t++]},short(){return r(2),t+=2,e[t-2]|e[t-1]<<8},bytes(n){return r(n),t+=n,e.subarray(t-n,t)},subBlocks(){let n=[],i=0;for(let s=this.byte();s!==0;s=this.byte())n.push(this.bytes(s)),i+=s;if(n.length===1)return n[0];let o=new Uint8Array(i),a=0;for(let s of n)o.set(s,a),a+=s.length;return o}}}function fn(e,t){let r=e.bytes(t*3),n=new Int32Array(t);for(let i=0;i<t;i++)n[i]=r[i*3]<<16|r[i*3+1]<<8|r[i*3+2];return n}function Jo(e,t,r){let n=new Uint8Array(r);if(t<1||t>11)return{indices:n,count:0};let i=1<<t,o=i+1,a=new Uint16Array(4096),s=new Uint8Array(4096),c=new Uint8Array(4096),u=new Uint16Array(4096);for(let b=0;b<i;b++)s[b]=c[b]=b,u[b]=1;let f=t+1,l=o+1,g=-1,m=0,h=0,p=0;for(let b=0;b<e.length&&p<r;b++)for(m|=e[b]<<h,h+=8;h>=f&&p<r;){let w=m&(1<<f)-1;if(m>>>=f,h-=f,w===i){f=t+1,l=o+1,g=-1;continue}if(w===o)return{indices:n,count:p};if(g===-1){if(w>=i)return{indices:n,count:p};n[p++]=w,g=w;continue}if(w>l||w===l&&l===4096)return{indices:n,count:p};l<4096&&(a[l]=g,s[l]=w===l?c[g]:c[w],c[l]=c[g],u[l]=u[g]+1,l++,l===1<<f&&f<12&&f++);let M=u[w],C=p+M-1;for(let A=w;C<r&&(n[C]=s[A]),u[A]!==1;A=a[A])C--;p=Math.min(r,p+M),g=w}return{indices:n,count:p}}function ea(e,t){let r=new Uint32Array(e);if(!t){for(let i=0;i<e;i++)r[i]=i;return r}let n=0;for(let[i,o]of[[0,8],[4,8],[2,4],[1,2]])for(let a=i;a<e;a+=o)r[n++]=a;return r}function ta(e){let t=Zo(e);t.bytes(6);let r=t.short(),n=t.short(),i=t.byte();t.byte(),t.byte();let o=i&128?fn(t,2<<(i&7)):null,a=[],s=null,c=null;try{for(;;){let u=t.byte();if(u===59)break;if(u===33){let f=t.byte();if(f===249){let l=t.subBlocks();l.length>=4&&(s={disposal:l[0]>>2&7,transparentIndex:l[0]&1?l[3]:-1,delayMilliseconds:(l[1]|l[2]<<8)*10})}else if(f===255){let l=t.byte(),g=String.fromCharCode(...t.bytes(l));for(let m=t.byte();m!==0;m=t.byte()){let h=t.bytes(m);c===null&&(g==="NETSCAPE2.0"||g==="ANIMEXTS1.0")&&h.length>=3&&h[0]===1&&(c=h[1]|h[2]<<8)}}else t.subBlocks()}else if(u===44){let f=t.short(),l=t.short(),g=t.short(),m=t.short(),h=t.byte(),p=h&128?fn(t,2<<(h&7)):o,b=t.byte(),w=t.subBlocks();a.push({left:f,top:l,width:g,height:m,interlaced:(h&64)!==0,table:p,minimumCodeSize:b,data:w,control:s}),s=null}else break}}catch(u){if(u!==kr)throw u}return{screenWidth:r,screenHeight:n,images:a,loopCount:c}}function ra(e,{limits:t=De}={}){jr(e)||Rt("invalidGIF");let r;try{r=ta(e)}catch(f){throw f===kr&&Rt("unreadableImage"),f}let{images:n,loopCount:i}=r;n.length||Rt("noFrames");let{screenWidth:o,screenHeight:a}=r;(o===0||a===0)&&(o=Math.max(...n.map(f=>f.left+f.width)),a=Math.max(...n.map(f=>f.top+f.height))),ge(o,a,t),n.length*o*a>dn&&Rt("animationTooLarge",{frameCount:n.length,width:o,height:a,maximumPixelCount:dn});let s=new Uint8Array(o*a*4),c=[],u=null;for(let f of n){if(u?.saved)s.set(u.saved);else if(u?.clear){let{left:w,top:M,right:C,bottom:A}=u.clear;for(let T=M;T<A;T++)s.fill(0,(T*o+w)*4,(T*o+C)*4)}let l=f.control??{disposal:0,transparentIndex:-1,delayMilliseconds:0},g=l.disposal===3?s.slice():null,{indices:m,count:h}=Jo(f.data,f.minimumCodeSize,f.width*f.height),p=ea(f.height,f.interlaced),b=f.table;for(let w=0;w<h;w++){let M=m[w];if(M===l.transparentIndex)continue;let C=f.left+w%f.width,A=f.top+p[Math.floor(w/f.width)];if(C>=o||A>=a)continue;let T=b&&M<b.length?b[M]:0,z=(A*o+C)*4;s[z]=T>>16,s[z+1]=T>>8&255,s[z+2]=T&255,s[z+3]=255}c.push(Object.freeze({rgba:s.slice(),delayMilliseconds:l.delayMilliseconds})),u=l.disposal===3?{saved:g}:l.disposal===2?{clear:{left:Math.min(f.left,o),top:Math.min(f.top,a),right:Math.min(f.left+f.width,o),bottom:Math.min(f.top+f.height,a)}}:null}return Object.freeze({width:o,height:a,frames:Object.freeze(c),loopCount:i})}var Ze=new WeakMap;function na(e){return e<=10?100:e}var ia=class{constructor(e){Ze.set(this,e),ze.set(this,"animation"),Object.freeze(this)}get kind(){return Ze.get(this).kind}get width(){return Ze.get(this).width}get height(){return Ze.get(this).height}get frames(){return Ze.get(this).frames}get iterations(){return Ze.get(this).iterations}get hasC64Colors(){let{shared:e}=Ze.get(this);return e&&Dt(e)}};function oa(e){return Ze.get(e)}function aa(e){for(let t=3;t<e.length;t+=4)if(e[t]!==0)return!0;return!1}function sa({width:e,height:t,frames:r,loopCount:n},{kind:i,limits:o,diagnosticColorLimit:a}){ge(e,t,o);let s=null;if(i!=="rgb")try{let u=Oo(r.map(({rgba:f})=>({width:e,height:t,rgba:f})),{limits:o,diagnosticColorLimit:a});(i==="c64"||Dt(u))&&(s=u)}catch(u){if(i==="c64"||!(u instanceof H)||!["tooManyColors","partiallyTransparentPixel"].includes(u.code))throw u}if(!s&&!r.some(({rgba:u})=>aa(u)))throw new H("preparation","noVisiblePixels");let c=s?s.pictures.map(u=>ln({kind:"c64",width:e,height:t,prepared:u})):r.map(({rgba:u})=>ln({kind:"rgb",width:e,height:t,straight:u,premultiplied:u}));return new ia({kind:s?"c64":"rgb",width:e,height:t,shared:s,sourceColors:s?.sourceColors??null,frames:Object.freeze(r.map(({delayMilliseconds:u},f)=>Object.freeze({picture:c[f],delayMilliseconds:u,durationMilliseconds:na(u)}))),iterations:n===null?1:n===0?1/0:n+1})}function hn(e){if(e?.aborted)throw new H("gifAdapter","aborted")}function pn(e,t){if(!t)return e;let r,n=new Promise((i,o)=>{r=()=>o(new H("gifAdapter","aborted")),t.addEventListener("abort",r,{once:!0}),t.aborted&&r()});return Promise.race([e,n]).finally(()=>t.removeEventListener("abort",r))}async function ca(e,t,r){hn(t);let n;if(typeof Blob<"u"&&e instanceof Blob){let{width:i,height:o}=Yo(new Uint8Array(await pn(e.slice(0,10).arrayBuffer(),t)));i&&o&&ge(i,o,r),n=new Uint8Array(await pn(e.arrayBuffer(),t))}else if(e instanceof ArrayBuffer)n=new Uint8Array(e.slice(0));else if(e instanceof Uint8Array)n=new Uint8Array(e);else throw new H("gifAdapter","invalidGIFInput");return hn(t),n}async function la(e,{kind:t,signal:r,limits:n,diagnosticColorLimit:i=256}={}){if(t!==void 0&&!zr.includes(t))throw new H("preparation","invalidPictureKind",{kind:t});let o=await ca(e,r,n),a=ra(o,{limits:n});return sa(a,{kind:t,limits:n,diagnosticColorLimit:i})}async function Pr(e,t={}){let r=e;return typeof Blob<"u"&&e instanceof Blob?r=new Uint8Array(await e.slice(0,6).arrayBuffer()):e instanceof ArrayBuffer&&(r=new Uint8Array(e,0,Math.min(6,e.byteLength))),r instanceof Uint8Array&&jr(r)?la(e,t):Ho(e,t)}function W(e,t={},r){let n=new H("controller",e,t);return r!==void 0&&(n.cause=r),n}function Te(e,t){try{return t()}catch(r){throw r instanceof H?r:W(e,{},r)}}function si(e,t){if(!e||typeof e!="object"||Array.isArray(e))throw W("invalidOptions");for(let r of Object.keys(e))if(!t.includes(r))throw W("invalidOptions",{key:r})}function mn(e){return Te("invalidOutput",()=>Zt(e))}var Lr=Object.freeze(["auto","vice","crt-geom-deluxe"]),Dr="auto";function yt(e,t){return e!=="auto"?e:t==="rgb"?"crt-geom-deluxe":"vice"}function Ur(e,t="vice"){return t==="crt-geom-deluxe"?jo(Vt(e)).map(({r,g:n,b:i})=>Uint8ClampedArray.of(r,n,i)):co(br(e,e.chipRevision))}function gn(e){if(!["pixels","display"].includes(e))throw W("invalidMode");return e}function bn(e){if(!Lr.includes(e))throw W("invalidRenderer");return e}function vn(e){return Te("invalidPixelAspect",()=>Jt(e)),e}function wn(e){if(typeof e!="boolean")throw W("invalidAspectCorrection");return e}function yn(e){if(!Number.isSafeInteger(e)||e<1)throw W("invalidDeviceScale");return e}function xn(e){if(typeof e!="number"||!Number.isFinite(e)||e<1)throw W("invalidPhaseDuration");return e}function ua(e){if(e!==void 0){if(ze.get(e)==="mapping"&&(e=e.mappings),!Array.isArray(e))throw W("invalidMapping");return Te("invalidMapping",()=>e.map(t=>({sourceColor:Ke(t.sourceColor),targetIndex:t.targetIndex})))}}function da(e){si(e,["kind","mapping","signal","limits","diagnosticColorLimit"]);let{kind:t,signal:r,diagnosticColorLimit:n=256}=e;if(t!==void 0&&!zr.includes(t))throw W("invalidOptions",{key:"kind"});if(r!==void 0&&(!r||typeof r.aborted!="boolean"||typeof r.addEventListener!="function"||typeof r.removeEventListener!="function"))throw W("invalidSignal");if(r?.aborted)throw W("aborted");if(ge(1,1,e.limits),!Number.isSafeInteger(n)||n<16)throw W("invalidOptions",{key:"diagnosticColorLimit"});return{kind:t,signal:r,mapping:ua(e.mapping),limits:e.limits===void 0?void 0:{...e.limits},diagnosticColorLimit:n}}function fa(e,{mapping:t,limits:r}){if(t!==void 0)throw W("invalidMapping",{reason:"notC64Art"});let{width:n,height:i,straight:o,premultiplied:a}=ai(e);return ge(n,i,r),{kind:"still",pictureKind:"rgb",hasC64Colors:null,values:{},images:{intent:Object.freeze({width:n,height:i,rgba:a})},straight:Object.freeze({width:n,height:i,rgba:o}),frameKey:null,displayFrames:new Map}}function ha(e,{mapping:t,limits:r}){let{width:n,height:i}=e;ge(n,i,r);let o=null;if(e.kind==="rgb"){if(t!==void 0)throw W("invalidMapping",{reason:"notC64Art"})}else if(t!==void 0){let c=Xn({sourceColors:oa(e).sourceColors,mappings:t});o=new Map(c.mappings.map(u=>[F(u.sourceColor),u.targetIndex]))}let a=e.frames.map(({picture:c})=>{if(c.kind==="rgb"){let{straight:l,premultiplied:g}=ai(c);return{values:{},images:{intent:Object.freeze({width:n,height:i,rgba:g})},straight:Object.freeze({width:n,height:i,rgba:l})}}let u=c.preparedImport,f=u.accept(o?u.sourceColors.map(l=>({sourceColor:l,targetIndex:o.get(F(l))})):void 0);return{values:{intent:f},images:{intent:f.indexedImage}}}),s=e.frames.map(c=>c.durationMilliseconds);return{kind:"animation",pictureKind:e.kind,hasC64Colors:e.hasC64Colors,frames:a,durations:s,cycle:s.reduce((c,u)=>c+u,0),iterations:e.iterations,frameKey:null,displayFrames:new Map}}function fr(e,t){return e.kind==="animation"?e.frames[t]:e}var pa=134217728;function An(e){return 4*(e.width*e.height+(e.device?e.device.width*e.device.height:0))}async function ma(e,{kind:t,mapping:r,limits:n,diagnosticColorLimit:i},o){let a=ze.get(e),s,c=!1;if(["picture","animation","prepared","accepted","relatedAccepted","relatedPrepared"].includes(a)){if(t!==void 0&&t!==(["picture","animation"].includes(a)?e.kind:"c64"))throw W("invalidOptions",{key:"kind",reason:"preparedAsOtherKind"})}else{if(a==="decoded"||e&&typeof e=="object"&&"rgba"in e)e=Te("invalidInput",()=>tr(e,{kind:t,limits:n,diagnosticColorLimit:i}));else if(typeof Blob<"u"&&e instanceof Blob||e instanceof Uint8Array||e instanceof ArrayBuffer)e=await Pr(e,{kind:t,signal:o,limits:n,diagnosticColorLimit:i});else throw W("invalidInput");a=ze.get(e)}if(a==="animation"){if(e.frames.length>1)return ha(e,{mapping:r,limits:n});e=e.frames[0].picture,a="picture"}if(a==="picture"){if(e.kind==="rgb")return fa(e,{mapping:r,limits:n});e=e.preparedImport,a="prepared"}if(a==="accepted"||a==="relatedAccepted"){if(r!==void 0)throw W("invalidMapping",{reason:"acceptedInputAlreadyMapped"});s=e,c=a==="relatedAccepted"}else if(a==="relatedPrepared"){let l=r===void 0?void 0:Xn({sourceColors:e.intent.sourceColors,mappings:r});s=e.accept(l),c=!0}else s=e.accept(r);let u=c?{intent:s.intent,phaseA:s.phaseA,phaseB:s.phaseB}:{intent:s},f={};for(let[l,g]of Object.entries(u)){let m=g.indexedImage;ge(m.width,m.height,n),f[l]=m}return{kind:c?"related":"still",pictureKind:"c64",hasC64Colors:Object.values(u).every(l=>Dt(l.preparedImport)),values:u,images:f,frameKey:null,displayFrames:new Map}}function ci(e={}){si(e,["canvas","settings","output","mode","aspectCorrection","playing","phaseDurationMilliseconds","deviceScale","webgl","renderer","pixelAspect"]);let t=Te("invalidSettings",()=>bt(e.settings)),r=bn(e.renderer===void 0?Dr:e.renderer),n=vn(e.pixelAspect===void 0?xr:e.pixelAspect),i=mn(e.output===void 0?gr:e.output),o=gn(e.mode===void 0?"display":e.mode),a=wn(e.aspectCorrection===void 0?!0:e.aspectCorrection),s=e.playing===void 0?!0:e.playing;if(typeof s!="boolean")throw W("invalidPlaying");let c=xn(e.phaseDurationMilliseconds===void 0?20:e.phaseDurationMilliseconds),u=yn(e.deviceScale===void 0?1:e.deviceScale),f=e.webgl===void 0?!0:e.webgl;if(typeof f!="boolean")throw W("invalidOptions",{key:"webgl"});if(typeof document>"u"||!document.createElement)throw W("browserUnavailable");let l=e.canvas===void 0?document.createElement("canvas"):e.canvas,g=l?.ownerDocument?.defaultView?.HTMLCanvasElement;if(!g||!(l instanceof g))throw W("invalidCanvas");let m=Te("contextUnavailable",()=>l.getContext("2d",{willReadFrequently:!1}));if(!m)throw W("contextUnavailable");let h=l.ownerDocument.defaultView;if(!h?.requestAnimationFrame||!h.cancelAnimationFrame)throw W("browserUnavailable");let p=new EventTarget,b=null,w=null,M=!1,C="phaseA",A=!1,T=0,z=0,j=!1,re=0,oe=null,Y=null,G=0,D=()=>{if(A)throw W("disposed")},ne=()=>!A&&s&&(b?.kind==="related"&&o==="display"||b?.kind==="animation"&&!j),ee=()=>b?.kind==="animation"?T:C,q=()=>Object.freeze({hasImage:b!==null,sourceKind:b?.kind??null,pictureKind:b?.pictureKind??null,hasC64Colors:b?.hasC64Colors??null,renderer:r,activeRenderer:b?yt(r,b.pictureKind):null,pixelAspect:n,activePixelAspect:b?jn(n,b.pictureKind):null,settings:t,output:i,mode:o,aspectCorrection:a,playing:s,phase:b?.kind==="related"&&o==="display"?C:null,phaseDurationMilliseconds:c,frameIndex:b?.kind==="animation"?T:null,frameCount:b?.kind==="animation"?b.frames.length:null,ended:b?.kind==="animation"?j:null,loading:oe!==null,animating:Y!==null,accelerated:M,disposed:A});function L(v,O={}){p.dispatchEvent(new CustomEvent(v,{detail:Object.freeze({...O,state:q()})}))}function ae(){Y!==null&&h.cancelAnimationFrame(Y),Y=null}function te(){ne()&&Y===null&&(Y=h.requestAnimationFrame($))}function ie(){ae(),G=h.performance.now(),te()}let U=()=>({settings:t,output:i,mode:o,aspectCorrection:a,deviceScale:u,renderer:r,pixelAspect:n}),B=(v,O)=>Jt(O.pixelAspect,v?.pictureKind);function ue({width:v,height:O},I){if(I.deviceScale===1)return 1;let S=De,N=v*I.deviceScale,Q=O*I.deviceScale;return N<=S.maximumDimension&&Q<=S.maximumDimension&&N*Q<=S.maximumPixelCount?I.deviceScale:1}function fe(v,O,I){let S=Ar(I.output,O,I.aspectCorrection,B(v,I));return En(S.width,S.height),S}function Re(v,O,I){let S=fr(v,I),N=S.images.intent,{width:Q,height:_}=fe(v,N,O),de=yt(O.renderer,v.pictureKind);if(v.pictureKind==="rgb"){let ye=de==="crt-geom-deluxe"?ei(Vt(O.settings)):null;return Pi(S.straight,{width:Q,height:_,adjust:ye})}return ki(N,{palette:Ur(O.settings,de),width:Q,height:_,transparentPixels:S.values.intent.transparentPixelMask})}function Ye(v,O,I){let S=B(v,I),N=fe(v,O,I),Q=ue(N,I);if(yt(I.renderer,v.pictureKind)==="crt-geom-deluxe"){let de={settings:Vt(I.settings),width:N.width,height:N.height,deviceScale:Q};return f&&Xo(O,de)||No(O,de)}let _={settings:$r(I.settings),chipRevision:I.settings.chipRevision,output:I.output,aspectCorrection:I.aspectCorrection,deviceScale:Q,pixelAspect:S};return f&&ao(O,_)||so(O,_)}function Ae(v,O){let I=yt(O.renderer,v?.pictureKind),S=I==="vice"?{chipRevision:O.settings.chipRevision,...$r(O.settings)}:Vt(O.settings);return JSON.stringify([O.mode,O.output,O.aspectCorrection,I,S,B(v,O),O.mode==="display"?O.deviceScale:null])}function Xe(v,O){return Ae(v,{...O,mode:"display"})}function ve(v,O,I){if(O.mode==="pixels")return Te("renderFailed",()=>Re(v,O,I));let S=v.kind==="still"?"intent":I,N=Xe(v,O),Q=v.displayFrames;if(v.frameKey===N&&Q.has(S)){let ye=Q.get(S);return Q.delete(S),Q.set(S,ye),ye}let _=v.kind==="related"?v.images[S]:fr(v,I).images.intent,de=Te("renderFailed",()=>Ye(v,_,O));if(v.frameKey!==N&&(v.frameKey=N,v.displayFrames=new Map),v.displayFrames.set(S,de),v.kind==="animation"){let ye=0;for(let Fe of v.displayFrames.values())ye+=An(Fe);for(let[Fe,rt]of v.displayFrames){if(ye<=pa||Fe===S)break;v.displayFrames.delete(Fe),ye-=An(rt)}}return de}function Oe(v){let O=v.device??v,I=null;O.draw||(I=m.createImageData(O.width,O.height),I.data.set(O.rgba)),l.width=O.width,l.height=O.height,I?(m.putImageData(I,0,0),M=!1):M=O.draw(m),w=v}function et(v){let O=Math.max(0,v-G),I=Math.floor(O/c);if(I>0&&(G+=I*c),I%2===1){let S=C==="phaseA"?"phaseB":"phaseA",N=ve(b,U(),S);Oe(N),C=S,te(),L("render",{reason:"phase"})}else te()}function tt(v){let{durations:O,cycle:I,iterations:S}=b,N=O.length-1,Q=Math.max(0,v-G),_=T,de=z,ye=!1;if(Q>=I){let rt=Math.min(Math.floor(Q/I),Math.max(0,S-1-de));Q-=rt*I,de+=rt}for(;Q>=O[_];){if(_===N&&de+1>=S){ye=!0;break}Q-=O[_],_=_===N?0:_+1,_===0&&de++}let Fe=_!==T;Fe&&Oe(ve(b,U(),_)),T=_,z=de,G=v-Q,ye?j=!0:te(),Fe&&L("render",{reason:"frame"}),ye&&L("statechange")}function $(v){if(Y=null,!!ne())try{b.kind==="animation"?tt(v):et(v)}catch(O){s=!1,ae(),L("statechange"),L("error",{error:O instanceof H?O:W("renderFailed",{},O)})}}function V(v){if(D(),v.id!==re)throw W("superseded");if(v.abort.signal.aborted)throw W("aborted")}async function Z(v,O={}){D();let I=da(O),S=oe,N={id:++re,abort:new AbortController};oe=N,S?.abort.abort();let Q=()=>N.abort.abort();I.signal?.addEventListener("abort",Q,{once:!0}),L("statechange");try{V(N);let _=await ma(v,I,N.abort.signal);V(N);let de=ve(_,U(),_.kind==="animation"?0:"phaseA");return V(N),Oe(de),b=_,C="phaseA",T=0,z=0,j=!1,oe=null,ie(),L("render",{reason:"source"}),L("statechange"),l}catch(_){throw A?W("disposed"):N.id!==re?W("superseded"):N.abort.signal.aborted?W("aborted"):_ instanceof H?_:W("renderFailed",{},_)}finally{I.signal?.removeEventListener("abort",Q),oe===N&&(oe=null,L("statechange"))}}let J=(v,O)=>Object.keys(v).every(I=>v[I]===O[I]);function Ie(v){return Ae(b,v)!==Ae(b,U())}function he(v,O){D();let I=U(),S={...I,...v};if(Object.keys(S).every(_=>_==="settings"?J(t,S.settings):S[_]===I[_]))return l;let N=b&&Ie(S)?ve(b,S,ee()):null;N&&Te("renderFailed",()=>Oe(N));let Q=o!==S.mode;return{settings:t,output:i,mode:o,aspectCorrection:a,deviceScale:u,renderer:r,pixelAspect:n}=S,Q&&ie(),N&&L("render",{reason:O}),L("statechange"),l}function je(v){if(!v||typeof v!="object"||Array.isArray(v))throw W("invalidSettings");return v}function Ue(v){D(),je(v);let O=Te("invalidSettings",()=>bt({...t,...v}));return he({settings:O},"settings")}function E(v={}){D(),je(v);let O=Te("invalidSettings",()=>bt(v));return he({settings:O},"settings")}function P(){return D(),he({settings:bt()},"settings")}function se(v){return D(),he({output:mn(v)},"output")}function Ee(v){return D(),he({mode:gn(v)},"mode")}function Me(v){return D(),he({deviceScale:yn(v)},"devicePixelRatio")}function be(v){return D(),he({renderer:bn(v)},"renderer")}function _e(v){return D(),he({pixelAspect:vn(v)},"pixelAspect")}function pe(v){return D(),he({aspectCorrection:wn(v)},"aspectCorrection")}function Ne(){if(D(),b?.kind==="animation"&&j){let v=ve(b,U(),0);Te("renderFailed",()=>Oe(v)),T=0,z=0,j=!1,s=!0,ie(),L("render",{reason:"frame"}),L("statechange")}else s||(s=!0,ie(),L("statechange"))}function ke(){D(),s&&(s=!1,ae(),L("statechange"))}function we(v){if(D(),b?.kind!=="animation")throw W("noAnimation");let O=b.frames.length;if(!Number.isSafeInteger(v)||v<0||v>=O)throw W("invalidFrameIndex",{frameIndex:v,frameCount:O});if(v===T&&!j)return l;let I=v!==T;if(I){let S=ve(b,U(),v);Te("renderFailed",()=>Oe(S))}return T=v,j=!1,ie(),I&&L("render",{reason:"frame"}),L("statechange"),l}function ft(v){D(),c=xn(v),ie(),L("statechange")}function Ge(){if(D(),!w)throw W("noImage");return{width:w.width,height:w.height,rgba:new Uint8ClampedArray(w.rgba)}}function ht(){A||(A=!0,s=!1,re++,oe?.abort.abort(),oe=null,ae(),b=null,w=null,L("statechange"))}return Object.freeze({get canvas(){return l},get state(){return q()},get frameSize(){return w?{width:w.width,height:w.height}:null},get sourceSize(){let v=b&&fr(b,ee()).images.intent;return v?{width:v.width,height:v.height}:null},get sourcePalette(){if(!b||b.pictureKind!=="c64")return null;let v=Array(16).fill(null),O=b.kind==="animation"?b.frames.map(I=>I.values.intent):Object.values(b.values);for(let I of O)for(let{sourceColor:S,targetIndex:N}of I.acceptedMappings)v[N]??=Uint8ClampedArray.of(S.r,S.g,S.b);return v},setImage:Z,updateSettings:Ue,replaceSettings:E,resetSettings:P,setOutput:se,setMode:Ee,setAspectCorrection:pe,setDeviceScale:Me,setRenderer:be,setPixelAspect:_e,play:Ne,pause:ke,setFrameIndex:we,setPhaseDuration:ft,readback:Ge,dispose:ht,addEventListener:p.addEventListener.bind(p),removeEventListener:p.removeEventListener.bind(p)})}var li="0.4.0";function Nr(e){return ze.get(e)}var ui={brightness:'<svg viewBox="-177.003 -1377.001 1554.003 1554.001" aria-hidden="true"><path transform="scale(1 -1)" d=" M 1347 550 L 1174.857 550 Q 1159.2843 368.575 1041.824 228.884 L 1163.562 107.147 Q 1169.29946 101.41003 1171.34067 93.672 Q 1173.38188 85.93397 1171.34067 78.1957 Q 1169.29946 70.45743 1163.562 64.72 L 1135.279 36.437 Q 1126.528 27.68675 1114.0652 27.68675 Q 1101.6025 27.68675 1092.853 36.437 L 971.113 158.174 Q 831.422 40.718 649.998 25.145 L 649.998 -147 Q 649.998 -159.375 641.1855 -168.1875 Q 632.373 -177 619.998 -177 L 579.998 -177 Q 567.623 -177 558.8105 -168.1875 Q 549.998 -159.375 549.998 -147 L 549.998 25.145 Q 368.575 40.7177 228.884 158.176 L 107.144 36.436 Q 98.39375 27.68575 85.9309 27.68575 Q 73.468 27.68575 64.717 36.436 L 36.434 64.719 Q 27.68375 73.46925 27.68375 85.9321 Q 27.68375 98.395 36.434 107.146 L 158.174 228.887 Q 40.718 368.577 25.144 550 L -147.003 550 Q -159.378 550 -168.1905 558.8125 Q -177.003 567.625 -177.003 580 L -177.003 620 Q -177.003 632.375 -168.1905 641.1875 Q -159.378 650 -147.003 650 L 25.144 650 Q 40.717 831.425 158.174 971.115 L 36.432 1092.855 Q 27.68175 1101.606 27.68175 1114.0687 Q 27.68175 1126.5315 36.432 1135.281 L 64.716 1163.566 Q 68.15706 1167.00736 72.46622 1169.16664 Q 76.77538 1171.32592 81.35224 1171.96696 Q 85.9291 1172.608 90.50602 1171.96696 Q 95.08294 1171.325921 99.39228 1169.16664 Q 103.70162 1167.007359 107.14298 1163.566 L 228.88398 1041.824 Q 368.57298 1159.282 549.99798 1174.855 L 549.99798 1347.001 Q 549.99798 1359.376 558.81048 1368.1885 Q 567.62298 1377.001 579.99798 1377.001 L 619.99798 1377.001 Q 632.37298 1377.001 641.18548 1368.1885 Q 649.99798 1359.376 649.99798 1347.001 L 649.99798 1174.855 Q 831.42098 1159.2824 971.11498 1041.826 L 1092.85298 1163.566 Q 1097.1492 1167.86296 1102.76283 1170.10307 Q 1108.37645 1172.34318 1114.06523 1172.34318 Q 1119.75401 1172.34318 1125.36803 1170.10307 Q 1130.98204 1167.86296 1135.279 1163.566 L 1163.564 1135.281 Q 1167.86022 1130.98478 1170.09995 1125.37115 Q 1172.33968 1119.75753 1172.33968 1114.06875 Q 1172.33968 1108.37997 1170.09995 1102.76595 Q 1167.86022 1097.15194 1163.564 1092.85498 L 1041.824 971.11698 Q 1159.284 831.42698 1174.857 649.99998 L 1347 649.99998 Q 1359 649.99998 1368 640.99998 Q 1377 631.99998 1377 619.99998 L 1377 579.99998 Q 1377 567.99998 1368 558.99998 Q 1359 549.99998 1347 549.99998 Z M 600 1027 Q 513.1279 1027 434.053 993.1839 Q 354.9783 959.3678 297.804 902.1948 Q 240.6301 845.0218 206.8132 765.9468 Q 172.9963 686.8718 172.9963 599.9978 Q 172.9963 484.0058 230.1376 385.6428 Q 287.2789 287.2801 385.6426 230.1398 Q 484.0063 172.9995 599.9996 172.9996 Q 715.9926 172.9996 814.3556 230.1399 Q 912.7187 287.2802 969.8586 385.6429 Q 1026.9989 484.0055 1026.9989 599.9979 Q 1026.9989 715.9929 969.8585 814.3569 Q 912.7181 912.7209 814.3555 969.8599 Q 715.9927 1026.9998 599.9995 1026.9998 Z "/></svg>',contrast:'<svg viewBox="23 -1177 1154 1154" aria-hidden="true"><path transform="scale(1 -1)" d=" M 600 1177 Q 717 1177 824 1131.5 Q 931 1086 1008.5 1008.5 Q 1086 931 1131.5 824 Q 1177 717 1177 600 Q 1177 483 1131.5 376 Q 1086 269 1008.5 191.5 Q 931 114 824 68.5 Q 717 23 600 23 Q 483 23 376 68.5 Q 269 114 191.5 191.5 Q 114 269 68.5 376 Q 23 483 23 600 Q 23 717 68.5 824 Q 114 931 191.5 1008.5 Q 269 1086 376 1131.5 Q 483 1177 600 1177 Z M 600 173 L 600 1027 Q 484 1027 385.5 970 Q 287 913 230 814.5 Q 173 716 173 600 Q 173 484 230 385.5 Q 287 287 385.5 230 Q 484 173 600 173 Z "/></svg>',saturation:'<svg viewBox="22.999 -1177.001 1154.0018 1154.0006" aria-hidden="true"><path transform="scale(1 -1)" d=" M 1177 600 Q 1177 521.5411 1156.2682 446.732 Q 1135.5364 371.9227 1098.3432 308.657 Q 1061.15 245.3913 1007.8792 192.121 Q 954.6084 138.8507 891.3422 101.6573 Q 828.076 64.4639 753.2662 43.7323 Q 678.456 23.0004 599.9962 23.0004 Q 482.6072 23.0004 375.7552 68.6957 Q 268.9032 114.391 191.6462 191.6477 Q 114.3891 268.9049 68.6942 375.7577 Q 22.9993 482.6105 22.999 600.0007 Q 22.999 717.3907 68.6943 824.2437 Q 114.3896 931.0967 191.6463 1008.3537 Q 268.9034 1085.6109 375.7553 1131.3057 Q 482.6073 1177.001 599.9973 1177.001 Q 717.3883 1177.001 824.2413 1131.3056 Q 931.0943 1085.6102 1008.3523 1008.3526 Q 1085.6098 931.0952 1131.3053 824.2426 Q 1177.0008 717.39 1177.0006 600.0006 Z M 600 702 Q 646.5994 702 679.5497 734.9507 Q 712.5 767.9014 712.5 814.5 Q 712.5 861.099 679.5499 894.0491 Q 646.5998 926.9992 600 927 L 600 1027 Q 484.007 1027 385.643 969.8598 Q 287.2792 912.7196 230.138 814.3568 Q 172.9968 715.994 172.9967 600.0018 Q 172.9967 484.0068 230.1381 385.6428 Q 287.2795 287.2792 385.6431 230.1388 Q 484.0066 172.9989 600.0001 172.9989 L 600.0001 701.9989 Z M 839.232 562.134 Q 801.855 589.9627 755.748 583.2114 Q 709.641 576.4601 681.81 539.083 Q 663.5598 514.5713 660.1583 484.7951 Q 656.7568 455.0189 668.55266 427.4672 Q 680.34846 399.9155 704.86096 381.664 Q 742.23806 353.8354 788.34466 360.5864 Q 834.45126 367.3374 862.28086 404.713 Q 890.11046 442.0892 883.35966 488.1973 Q 876.60886 534.3054 839.23196 562.1341 Z M 599.998 927 Q 553.3998 927 520.4499 894.0495 Q 487.5 861.099 487.5 814.5 Q 487.5 767.901 520.4499 734.9505 Q 553.3998 702 599.998 702 L 600 702 L 600 927 L 599.998 927 Z M 518.186 539.085 Q 490.3578 576.4608 444.251 583.2114 Q 398.1442 589.962 360.767 562.132 Q 323.3907 534.3032 316.6395 488.1965 Q 309.8883 442.0898 337.717 404.715 Q 365.5454 367.337 411.6538 360.5859 Q 457.7622 353.8348 495.138 381.664 Q 532.5151 409.4935 539.2656 455.6004 Q 546.0161 501.7073 518.186 539.085 Z "/></svg>'};var di=`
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

.inspector-aspect {
    display: grid;
    justify-items: end;
}

#inspector-aspect-name {
    color: #a3a3a3;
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

`;var rr=new WeakMap,ga="(min-width: 48rem) and (min-height: 32rem)",ba="(prefers-reduced-motion: reduce)",va=16,fi=8,Br=.5,hi=["Black","White","Red","Cyan","Purple","Green","Blue","Yellow","Orange","Brown","Light red","Dark gray","Gray","Light green","Light blue","Light gray"],bi=[["brightness","Brightness"],["contrast","Contrast"],["saturation","Saturation"]],wa=Object.freeze({vice:{prefix:"vice",brightness:{min:0,max:200,step:1},contrast:{min:0,max:200,step:1},saturation:{min:0,max:200,step:1},text:e=>`${e}%`},"crt-geom-deluxe":{prefix:"crtGeomDeluxe",brightness:{min:.1,max:2,step:.01},contrast:{min:.1,max:2,step:.05},saturation:{min:0,max:4,step:.01},text:e=>e.toFixed(2)}}),pi=Object.freeze({c64:"PAL C64","amiga-pal":"PAL Amiga","amiga-ntsc":"NTSC Amiga",snes:"SNES","mega-drive":"Mega Drive","neo-geo":"Neo Geo",vga:"VGA"}),vi=Object.freeze({play:"M4.5 3.5v9L12 8z",pause:"M4.5 3.5H7v9H4.5zM9 3.5h2.5v9H9z",previous:"M4 3.5h1.75v9H4zM12.5 3.5v9L6.5 8z",next:"M10.25 3.5H12v9h-1.75zM3.5 3.5v9L9.5 8z"}),_r=(e,t,r)=>`
    <button type="button" id="${e}" aria-label="${t}" title="${t}">
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="${vi[r]}" fill="currentColor"/></svg>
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
    <div>
      <dt>Aspect</dt>
      <dd class="inspector-aspect"><span id="inspector-aspect"></span><span id="inspector-aspect-name" hidden></span></dd>
    </div>
    <div id="inspector-original-row"><dt>Original</dt><dd id="inspector-original"></dd></div>
    <div><dt>Rendered</dt><dd id="inspector-rendered"></dd></div>
  </dl>
  <div class="inspector-playback" hidden>${[_r("inspector-previous-frame","Previous frame","previous"),_r("inspector-play","Pause","pause"),_r("inspector-next-frame","Next frame","next")].join("")}
    <span class="inspector-frame" id="inspector-frame"></span>
  </div>
  <section class="palette" aria-label="Palette">
    <ul class="palette-colors" role="list"></ul>
  </section>
  <div class="inspector-controls">${bi.map(ya).join("")}</div>
  <div class="inspector-buttons">
    <button type="button" id="inspector-crt">Turn off CRT</button>
    <button type="button" id="inspector-reset">Reset</button>
  </div>`,mi=e=>e?`${e.width}\xD7${e.height}`:"",Aa=([e,t,r])=>`#${(e<<16|t<<8|r).toString(16).padStart(6,"0").toUpperCase()}`;function gi(e,t,r){return Math.round(Math.max(fi,Math.min(e,r-t-fi)))}function Oa(e,t){if(!e)return"";let r;try{r=new URL(e,t)}catch{return""}if(["blob:","data:"].includes(r.protocol))return"";let n=r.pathname.split("/").at(-1);try{return decodeURIComponent(n)}catch{return n}}function wi(e,t,{sourceSize:r,defaultLabel:n,localFileName:i}){let o=e.ownerDocument,a=o.defaultView,s=e.shadowRoot,c=a.matchMedia(ga),u=a.matchMedia(ba),f=o.createElement("style");f.textContent=di;let l=o.createElement("button");l.className="artwork",l.type="button",l.setAttribute("part","artwork"),l.setAttribute("aria-controls","display-inspector"),l.setAttribute("aria-expanded","false");let g=o.createElement("slot");g.name="original";let m=o.createElement("slot");m.name="caption";let h=o.createElement("aside");h.className="inspector",h.id="display-inspector",h.hidden=!0,h.setAttribute("part","inspector"),h.setAttribute("aria-label","Artwork inspector"),h.innerHTML=xa,t.before(l),l.append(t,g),s.append(f,m,h);let p=E=>h.querySelector(`#${E}`),b=h.querySelector(".inspector-filename"),w=h.querySelector(".inspector-close"),M=p("inspector-crt"),C=p("inspector-aspect"),A=p("inspector-aspect-name"),T=p("inspector-original-row"),z=p("inspector-original"),j=p("inspector-rendered"),re=h.querySelector(".palette"),oe=h.querySelector(".inspector-playback"),Y=p("inspector-play"),G=Y.querySelector("path"),D=p("inspector-frame"),ne=[...h.querySelectorAll(".inspector-control")].map((E,P)=>({key:bi[P][0],input:E.querySelector("input"),output:E.querySelector("output")})),ee=e.settings,q=hi.map(()=>{let E=o.createElement("li"),P=o.createElement("span");return P.setAttribute("role","img"),E.append(P),P});h.querySelector(".palette-colors").append(...q.map(E=>E.parentElement));let L=!1,ae=!1,te=null,ie=null,U=null,B={x:0,y:0},ue=null;function fe(){let E=g.assignedElements().find(I=>I.localName==="img"),P=!!(E&&e.hasAttribute("original-view")),se=P&&E.alt||e.alt||n();if(l.title=P?"Click for image details":"Click to adjust display",l.setAttribute("aria-label",`Inspect ${se}`),l.toggleAttribute("data-original",P),g.hidden=!P,l.disabled=e.state.status!=="ready",l.disabled&&L&&J(!0),!L)return;let Ee=P?E.currentSrc||E.src:e.src||e.srcA,Me=Oa(Ee,o.baseURI)||i()||se;b.textContent!==Me&&(b.textContent=Me,b.title=Me);let be=e.state.display,_e=be?.pictureKind==="rgb",pe=be?.activePixelAspect??"square",Ne=P||!e.aspectCorrection||pe==="square"||pe===1;h.dataset.view=P?"original":"display";let ke=typeof pe=="number"?pe:jt[pe];C.textContent=Ne?"1:1":`True (${ke.toFixed(2)})`,C.title=Ne?"Square pixels":`True Aspect (${pi[pe]??pe} pixels)`,A.textContent=Ne?"":pi[pe]??"",A.hidden=!A.textContent;let we=E?.naturalWidth?{width:E.naturalWidth,height:E.naturalHeight}:r();T.hidden=!we,z.textContent=mi(we);let ft=Number.parseInt(e.output,10);j.textContent=mi(P&&we?{width:we.width*ft,height:we.height*ft}:e.frameSize),re.hidden=_e;let Ge=e.sourcePalette,v=P&&Ge?Ge:e.displayPalette;for(let[I,S]of q.entries()){let N=v[I],Q=N&&(!Ge||Ge[I]!==null),_=Q?Aa(N):"#000000",de=`${hi[I]}, ${Q?_:"not used"}`;S.className=Q?"palette-swatch":"palette-swatch palette-unused",S.style.backgroundColor=_,S.title!==de&&(S.title=de,S.setAttribute("aria-label",de))}M.disabled=u.matches&&e.state.display?.sourceKind==="related",M.textContent=e.mode==="pixels"?"Turn on CRT":"Turn off CRT";let O=wa[be?.activeRenderer??"vice"];for(let{key:I,input:S,output:N}of ne){let Q=`${O.prefix}${I[0].toUpperCase()}${I.slice(1)}`;S.name!==Q&&Object.assign(S,{name:Q,min:O[I].min,max:O[I].max,step:O[I].step});let _=e.settings[Q];S.valueAsNumber=_,S.setAttribute("aria-valuetext",O.text(_)),N.textContent=O.text(_)}Re(),Ae()}function Re(){if(!L)return;let E=e.state.display,P=E?.sourceKind==="animation";if(oe.hidden===P&&(oe.hidden=!P),!P)return;let se=E.playing&&!E.ended?"Pause":"Play";Y.title!==se&&(Y.title=se,Y.setAttribute("aria-label",se),G.setAttribute("d",vi[se.toLowerCase()]));let Ee=`${E.frameIndex+1} / ${E.frameCount}`;D.textContent!==Ee&&(D.textContent=Ee,D.title=`Frame ${E.frameIndex+1} of ${E.frameCount}`)}function Ye(E){let P=e.state.display;P?.sourceKind==="animation"&&(e.pause(),e.showFrame((P.frameIndex+E+P.frameCount)%P.frameCount))}function Ae(){if(!L||h.hidden||h.inert||!c.matches)return;let E=l.getBoundingClientRect(),P=U??{x:E.right+va,y:E.top};B={x:gi(P.x,h.offsetWidth,o.documentElement.clientWidth),y:gi(P.y,h.offsetHeight,a.innerHeight)},h.style.left=`${B.x}px`,h.style.top=`${B.y}px`}function Xe(){h.hidden=!0,h.inert=!1,h.removeAttribute("popover"),ue=null,delete h.dataset.dragging}function ve(){if(L){if(b.tabIndex=c.matches?0:-1,c.matches&&!ae){if(h.hidden||h.inert)return;let E=tt({opacity:a.getComputedStyle(h).opacity},{opacity:0});E?(h.inert=!0,E.onfinish=Xe):Xe();return}h.inert&&(te?.cancel(),h.inert=!1),h.hidden=!1,c.matches&&typeof h.showPopover=="function"?h.hasAttribute("popover")||(h.setAttribute("popover","manual"),h.showPopover()):h.removeAttribute("popover"),Ae()}}function Oe(E){U=E,Ae(),U=B}function et(){U=null,Ae()}function tt(E,P){return te?.cancel(),te=u.matches||typeof h.animate!="function"?null:h.animate([E,P],{duration:180,easing:"cubic-bezier(0.2, 0.8, 0.2, 1)"}),te}let $={opacity:0,transform:"translateY(0.5rem) scale(0.98)"},V={opacity:1,transform:"none"};function Z(){if(L||l.disabled)return;let E=rr.get(o);E&&E!==J&&E(!0,!1),rr.set(o,J),L=!0,U=null;let P=l.getBoundingClientRect(),se=Math.min(P.right,o.documentElement.clientWidth)-Math.max(P.left,0),Ee=Math.min(P.bottom,a.innerHeight)-Math.max(P.top,0);ae=se>0&&Ee>0&&se*Ee>=P.width*P.height*Br,l.setAttribute("aria-expanded","true"),ve(),fe(),!h.hidden&&!h.inert&&tt($,V);let Me=new a.AbortController,{signal:be}=Me;o.addEventListener("keydown",ke=>{ke.key==="Escape"&&!ke.defaultPrevented&&(ke.preventDefault(),J())},{signal:be}),c.addEventListener("change",ve,{signal:be});let _e=new a.ResizeObserver(Ae);_e.observe(l),_e.observe(h);let pe=new a.IntersectionObserver(ke=>{if(be.aborted)return;let we=ke.at(-1).intersectionRatio>=Br;we!==ae&&(ae=we,ve())},{threshold:Br});pe.observe(l);let Ne=()=>{c.matches&&(pe.takeRecords(),pe.unobserve(l),pe.observe(l),Ae())};a.addEventListener("resize",Ne,{signal:be}),a.addEventListener("scroll",Ne,{capture:!0,passive:!0,signal:be}),ie=()=>{Me.abort(),_e.disconnect(),pe.disconnect()}}function J(E=!1,P=!0){if(!L&&h.hidden)return;L=!1,ie?.(),ie=null,l.setAttribute("aria-expanded","false"),P&&h.contains(s.activeElement)&&l.focus({preventScroll:!0});let se=()=>{Xe(),rr.get(o)===J&&rr.delete(o)};if(E||h.hidden||h.inert)te?.cancel(),se();else{let Ee=tt(V,$);Ee?Ee.onfinish=se:se()}}let Ie=new a.AbortController,{signal:he}=Ie;l.addEventListener("click",()=>L?J():Z()),w.addEventListener("click",()=>J()),g.addEventListener("slotchange",fe),e.addEventListener("load",fe,{capture:!0,signal:he}),u.addEventListener("change",fe,{signal:he});for(let{input:E}of ne)E.addEventListener("input",()=>{e[E.name]=E.valueAsNumber,fe()});p("inspector-reset").addEventListener("click",()=>{let E={...e.settings};for(let{input:P}of ne)E[P.name]=ee[P.name];e.settings=E,fe()}),Y.addEventListener("click",()=>{let E=e.state.display;E?.playing&&!E.ended?e.pause():e.play()}),p("inspector-previous-frame").addEventListener("click",()=>Ye(-1)),p("inspector-next-frame").addEventListener("click",()=>Ye(1)),M.addEventListener("click",()=>{e.mode=e.mode==="pixels"?"display":"pixels",fe()}),h.addEventListener("pointerdown",E=>{!L||!c.matches||E.button!==0||E.target.closest("input, button, a, label")||(te?.cancel(),ue={pointer:E.pointerId,x:E.clientX-B.x,y:E.clientY-B.y},h.setPointerCapture(E.pointerId),h.dataset.dragging="",E.preventDefault())}),h.addEventListener("pointermove",E=>{!L||ue?.pointer!==E.pointerId||Oe({x:E.clientX-ue.x,y:E.clientY-ue.y})});let je=E=>{ue?.pointer===E.pointerId&&(ue=null,delete h.dataset.dragging)};h.addEventListener("pointerup",je),h.addEventListener("pointercancel",je),h.addEventListener("lostpointercapture",je);let Ue={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};return b.addEventListener("keydown",E=>{let P=Ue[E.key];if(!L||!c.matches||!P&&E.key!=="Home")return;if(E.preventDefault(),!P){et();return}let se=E.shiftKey?40:8;Oe({x:B.x+P[0]*se,y:B.y+P[1]*se})}),b.addEventListener("dblclick",et),fe(),{update:fe,updatePlayback:Re,disconnect(){J(!0,!1),Ie.abort(),l.before(t),l.remove(),f.remove(),m.remove(),h.remove()}}}var Ea=e=>e[0].toUpperCase()+e.slice(1),nr=Object.freeze(Object.fromEntries(Object.keys(vr).map(e=>[e==="chipRevision"||e.startsWith("crtGeomDeluxe")?e:`vice${Ea(e)}`,e]))),yi=Object.freeze(Object.fromEntries(Object.entries(nr).map(([e,t])=>[e,vr[t]])));function It(e){return Object.fromEntries(Object.entries(e).map(([t,r])=>[nr[t],r]))}function Mt(e={}){if(e===null||typeof e!="object"||Array.isArray(e))throw new TypeError("settings must be an object");for(let t of Object.keys(e))if(!Object.hasOwn(nr,t))throw new TypeError(`unknown setting: ${t}`);return xi(bt(It(e)))}function xi(e){return Object.freeze(Object.fromEntries(Object.entries(nr).map(([t,r])=>[t,e[r]])))}function ir(e){return Object.freeze({...e,settings:xi(e.settings)})}var Ca=Object.freeze(["auto","c64","rgb"]),Ia=e=>e.replace(/[A-Z]/g,t=>`-${t.toLowerCase()}`),Ma=e=>e[0].toUpperCase()+e.slice(1),ut=Object.freeze({"chip-revision":"chipRevision","vice-brightness":"viceBrightness","vice-contrast":"viceContrast","vice-saturation":"viceSaturation","vice-tint":"viceTint","vice-gamma":"viceGamma","vice-blur":"viceBlur","vice-scanline-shade":"viceScanlineShade","vice-odd-line-offset":"viceOddLineOffset","vice-u-only-delay-line":"viceUOnlyDelayLine",...Object.fromEntries(Object.keys(st).map(e=>[`crt-geom-deluxe-${Ia(e)}`,`crtGeomDeluxe${Ma(e)}`]))}),Ta=Object.freeze({renderer:"renderer",input:"input","pixel-aspect":"pixelAspect",output:"output",mode:"mode","aspect-correction":"aspectCorrection",playing:"playing","phase-duration":"phaseDurationMilliseconds"}),Gr=Object.freeze({renderer:Dr,input:"auto",pixelAspect:xr,output:gr,mode:"display",aspectCorrection:!0,playing:!0,phaseDurationMilliseconds:20}),dt=Object.freeze({...ut,...Ta});function le(e,t={},r){let n=new H("component",e,t);return r!==void 0&&(n.cause=r),n}function Sa(e){let t=e.trim().toLowerCase();if(t===""||t==="true")return!0;if(t==="false")return!1;throw le("invalidAttribute")}function or(e,t){let r=dt[e];if(!r)throw le("invalidAttribute",{attribute:e});let n=ut[e]?yi[r]:Gr[r];if(t===null)return n;try{let i=t;if(typeof n=="boolean"&&(i=Sa(t)),typeof n=="number"){if(!t.trim())throw Error("empty numeric value");i=Number(t)}if(ut[e])Mt({[r]:i});else{if(r==="renderer"&&!Lr.includes(i))throw Error("invalid renderer");if(r==="input"&&!Ca.includes(i))throw Error("invalid input");if(r==="pixelAspect")i=i.trim(),/^[a-z]/.test(i)||(i=i?Number(i):NaN),Jt(i);else if(r==="output")Zt(i);else{if(r==="mode"&&!["pixels","display"].includes(i))throw Error("invalid mode");if(r==="phaseDurationMilliseconds"&&(!Number.isFinite(i)||i<1))throw Error("invalid phase duration")}}return i}catch(i){throw le("invalidAttribute",{attribute:e,value:t},i)}}var Fr="crt-monitor",Vr=Symbol.for("CRTMonitor.crt-monitor.contract"),za="1.0.0";function Ai(){let e,t,r=new Promise((n,i)=>{e=n,t=i});return r.catch(()=>{}),{promise:r,resolve:e,reject:t,started:!1,settled:!1}}function Qr(e){if(typeof Blob<"u"){let t=!1;try{Object.getOwnPropertyDescriptor(Blob.prototype,"size").get.call(e),t=!0}catch{}if(t)return e instanceof Blob?e:new Blob([e],{type:e.type})}return e instanceof Uint8Array?new Uint8Array(e):e instanceof ArrayBuffer?e.slice(0):Nr(e)!==void 0?e:e&&typeof e=="object"&&"rgba"in e?(ge(e.width,e.height),lt(e)):e}var Nt=class extends(globalThis.HTMLElement??class{}){static[Vr]=2;static version=za;static crtDisplayKitVersion=li;static observedAttributes=["src","src-a","src-b","even-column-phase","alt","inspector","original-view",...Object.keys(dt)];#t;#I;#M;#e=null;#n=!1;#T=!1;#r={...Gr,settings:Mt()};#i=null;#w=null;#u=null;#f=0;#o=Ai();#p="idle";#d=null;#a=!1;#y=!1;#x="auto";#A;#g=null;#s=null;constructor(){super();let t=this.attachShadow({mode:"open"});t.innerHTML=`<style>
      :host { display:inline-block; max-width:100%; vertical-align:top; }
      :host([hidden]) { display:none; }
      canvas { display:block; width:100%; height:auto; background:var(--crt-monitor-background,transparent); image-rendering:var(--crt-monitor-image-rendering,auto); }
      :host([mode="pixels"]) canvas { image-rendering:var(--crt-monitor-image-rendering,pixelated); }
      [hidden] { display:none; }
      .status { color:var(--crt-monitor-status-color,inherit); font:inherit; padding:0.5em 0; }
    </style><style></style><canvas part="canvas" hidden role="img"></canvas>
    <div class="status" part="status" role="status" aria-live="polite"><slot name="fallback"><span></span></slot></div>`,this.#t=t.querySelector("canvas"),this.#A=t.querySelectorAll("style")[1],this.#I=t.querySelector(".status"),this.#M=t.querySelector("span")}connectedCallback(){if(!this.#n){if(!this.#T){this.#T=!0;for(let t of["settings",...Object.values(dt),"alt","src","srcA","srcB","evenColumnPhase","image"])if(Object.hasOwn(this,t)){let r=this[t];delete this[t],this[t]=r}}this.#n=!0,this.#R(),this.#S(),this.#v(),this.#G(),this.#i?(this.#o.settled&&this.#O(),this.#E(this.#f)):this.#l("idle")}}disconnectedCallback(){this.#L()}adoptedCallback(){this.#L();let t=this.ownerDocument.createElement("canvas");if(t.setAttribute("part","canvas"),t.setAttribute("role","img"),this.#a)try{let r=this.#t.getContext("2d").getImageData(0,0,this.#t.width,this.#t.height);t.width=r.width,t.height=r.height,t.getContext("2d").putImageData(r,0,0)}catch{this.#a=!1}t.hidden=!this.#a,this.#t.replaceWith(t),this.#t=t,this.#v(),this.isConnected&&this.connectedCallback()}#S(){if(this.#e)return;let{settings:t,input:r,...n}=this.#r;this.#e=ci({canvas:this.#t,...n,settings:It(t),deviceScale:this.#z()}),this.#e.addEventListener("render",this.#D),this.#e.addEventListener("statechange",this.#U),this.#e.addEventListener("error",this.#N)}#z(){let t=this.ownerDocument.defaultView?.devicePixelRatio;return Number.isFinite(t)&&t>1?Math.round(t):1}#R(){this.#j();let t=this.ownerDocument.defaultView;typeof t?.matchMedia=="function"&&Number.isFinite(t.devicePixelRatio)&&(this.#g=t.matchMedia(`(resolution: ${t.devicePixelRatio}dppx)`),this.#g.addEventListener("change",this.#k))}#j(){this.#g?.removeEventListener("change",this.#k),this.#g=null}#k=()=>{if(this.#n){this.#R();try{this.#e?.setDeviceScale(this.#z())}catch(t){this.#c(t)}}};#P(){let t=this.#a?this.#e?.frameSize:null,r=t&&this.#t.width!==t.width?`:host { contain: inline-size; contain-intrinsic-inline-size: ${t.width}px; }`:"";this.#A.textContent!==r&&(this.#A.textContent=r)}#L(){this.#n=!1,this.#s?.disconnect(),this.#s=null,this.#j(),this.#f++,this.#u?.abort(),this.#u=null,this.#e&&(this.#e.removeEventListener("render",this.#D),this.#e.removeEventListener("statechange",this.#U),this.#e.removeEventListener("error",this.#N),this.#e.dispose(),this.#e=null),this.#o.started&&!this.#o.settled&&this.#m(!1,le("disconnected")),this.#l("disconnected")}#D=t=>{this.#n&&(this.#a=!0,this.#t.hidden=!1,this.#P(),t.detail.reason==="source"&&this.#v(),t.detail.reason==="frame"?this.#s?.updatePlayback():t.detail.reason!=="phase"&&this.#s?.update(),this.#b("render",{reason:t.detail.reason,canvas:this.#t,state:ir(t.detail.state)}))};#U=()=>{this.#n&&this.#s?.updatePlayback()};#N=t=>{this.#r={...this.#r,playing:!1},this.#h("playing","false"),this.#c(t.detail.error)};#b(t,r={}){this.dispatchEvent(new CustomEvent(t,{bubbles:!0,composed:!0,detail:Object.freeze({...r,status:this.#p})}))}#v(){let t=this.getAttribute("alt");t===""?(this.#t.setAttribute("aria-hidden","true"),this.#t.removeAttribute("aria-label")):(this.#t.removeAttribute("aria-hidden"),this.#t.setAttribute("aria-label",t??this.#B())),this.#s?.update()}#B(){return(this.#e?.state.pictureKind??this.#_(this.#i))==="c64"?"C64 artwork":"Artwork"}#_(t){let{input:r}=this.#r;return r!=="auto"?r:t?.kind==="urls"?"c64":void 0}#G(){!this.#n||!this.ownerDocument.defaultView||(this.hasAttribute("inspector")?this.#s??=wi(this,this.#t,{sourceSize:()=>this.#e?.sourceSize,defaultLabel:()=>this.#B(),localFileName:()=>this.#i?.kind==="image"?this.#i.value?.name:""}):(this.#s?.disconnect(),this.#s=null))}#l(t){this.#p=t,this.setAttribute("aria-busy",t==="loading"?"true":"false");let r={idle:"Choose an image to display.",loading:"Loading image...",error:"Unable to display this image.",disconnected:""};this.#M.textContent=r[t]??"",this.#I.hidden=t==="ready"||t==="disconnected",this.#t.hidden=!this.#a,this.#s?.update()}#c(t){this.#d=t instanceof H?t:le("displayFailed",{},t),this.#l("error"),this.#b("error",{error:this.#d})}#O(){this.#f++,this.#u?.abort(),this.#u=null,this.#o.started&&!this.#o.settled&&this.#m(!1,le("superseded")),(this.#o.started||this.#o.settled)&&(this.#o=Ai()),this.#o.started=!0}#m(t,r){let n=this.#o;n.settled||(n.settled=!0,(t?n.resolve:n.reject)(r))}async#X(t,r){if(await null,r.throwIfAborted(),t.error)throw t.error;let n=this.#_(t);if(t.kind==="urls"&&n!=="c64")throw le("phasesRequireC64Input");let i=t.value,o=null,a;if(t.kind==="urls"&&t.value.some(f=>!f?.trim()))throw le("incompletePhasePair");if(t.kind==="url"||t.kind==="urls")try{t.kind==="urls"?(a=t.value.map(f=>new URL(f,this.ownerDocument.baseURI).href),o=JSON.stringify(a)):o=new URL(t.value,this.ownerDocument.baseURI).href}catch(f){throw le("invalidSourceURL",{},f)}let s=this.#w;if(s?.source===t&&s.url===o&&s.pictureKind===n)return s;if(a){let[f,l]=await Promise.all(a.map(async h=>oi(await this.#F(h,r),{signal:r}))),g=t.role==="auto"?Yn(f.sourceImage,l.sourceImage):t.role==="phaseA"?0:1,m=Zn({phaseA:f,phaseB:l,evenColumnPhase:g===0?"phaseA":"phaseB"});if(g===null)throw le("inconclusivePhaseAlignment");return{source:t,prepared:m,url:o,pictureKind:n}}o!==null&&(i=await this.#F(o,r));let c=Nr(i),u;if(["picture","animation","prepared","accepted","relatedPrepared","relatedAccepted"].includes(c))u=i;else if(c==="decoded"||i&&typeof i=="object"&&"rgba"in i)u=tr(i,{kind:n});else if(typeof Blob<"u"&&i instanceof Blob||i instanceof Uint8Array||i instanceof ArrayBuffer)u=await Pr(i,{kind:n,signal:r});else throw le("invalidInput");return{source:t,prepared:u,url:o,pictureKind:n}}async#F(t,r){let n;try{n=await this.ownerDocument.defaultView.fetch(t,{signal:r})}catch(i){throw le("sourceLoadFailed",{url:t},i)}if(!n.ok)throw le("httpError",{url:t,status:n.status});return Qr(await n.blob())}async#E(t){if(!this.#n||!this.#i)return;let r=new AbortController,n=this.#i,i=this.#e;this.#u=r,this.#d=null,this.#l("loading"),this.#b("loading");let o=()=>this.#n&&t===this.#f&&!r.signal.aborted;try{if(!o())return;let a=await this.#X(n,r.signal);if(!o()||(await i.setImage(a.prepared,{signal:r.signal}),!o()))return;this.#w=a,this.#u=null,this.#d=null,this.#l("ready"),this.#m(!0,this.#t),this.#b("ready",{canvas:this.#t,state:ir(i.state)})}catch(a){if(!o())return;let s=a instanceof H?a:le("displayFailed",{},a);r.abort(),this.#u=null,this.#m(!1,s),this.#c(s)}}#C(t){this.#O(),this.#i=t,t?this.#n&&this.#E(this.#f):(this.#w=null,this.#e&&(this.#e.dispose(),this.#e=null),this.#t.width=this.#t.height=0,this.#a=!1,this.#P(),this.#m(!1,le("noSource")),this.#l(this.#n?"idle":"disconnected"),this.#n&&this.#S())}#$(){this.#O(),this.#n&&this.#E(this.#f)}#Q(){let t=this.getAttribute("src-a"),r=this.getAttribute("src-b"),n=this.getAttribute("src"),i=n?.trim()?{kind:"url",value:n}:t?.trim()||r?.trim()?{kind:"urls",value:[t,r],role:this.#x}:null;i&&this.#i?.kind===i.kind&&JSON.stringify(this.#i)===JSON.stringify(i)||this.#C(i)}#h(t,r){this.#y=!0;try{r===null?this.removeAttribute(t):this.setAttribute(t,r)}finally{this.#y=!1}}#V(t,r){let n=this.#r;if(t==="input"&&r!==n.input&&this.#i){this.#r={...n,input:r},this.#$();return}Object.values(ut).includes(t)?this.#r={...n,settings:Mt({...n.settings,[t]:r})}:this.#r={...n,[t]:r};try{this.#e&&t!=="input"&&(Object.values(ut).includes(t)?this.#e.updateSettings(It({[t]:r})):t==="renderer"?this.#e.setRenderer(r):t==="pixelAspect"?this.#e.setPixelAspect(r):t==="output"?this.#e.setOutput(r):t==="mode"?this.#e.setMode(r):t==="aspectCorrection"?this.#e.setAspectCorrection(r):t==="playing"?this.#e[r?"play":"pause"]():this.#e.setPhaseDuration(r))}catch(i){throw this.#r=n,i}this.#d=null,this.#p==="error"&&this.#a&&this.#l("ready")}attributeChangedCallback(t,r,n){if(!(this.#y||r===n)){if(t==="alt"){this.#v();return}if(t==="inspector"){this.#G();return}if(t==="original-view"){this.#s?.update();return}if(["src","src-a","src-b"].includes(t)){if(n?.trim())for(let i of t==="src"?["src-a","src-b"]:["src"])this.#h(i,null);this.#Q();return}if(t==="even-column-phase"){let i=n??"auto";if(!["auto","phaseA","phaseB"].includes(i)){this.#c(le("invalidAttribute",{attribute:t,value:n}));return}this.#x=i,this.#i?.kind==="urls"&&this.#Q();return}try{this.#V(dt[t],or(t,n))}catch(i){this.#c(i)}}}get canvas(){return this.#t}get ready(){return this.#o.promise}get state(){return Object.freeze({status:this.#p,error:this.#d,display:this.#e?ir(this.#e.state):null})}get image(){return this.#i?.kind==="image"?Qr(this.#i.value):null}set image(t){for(let n of["src","src-a","src-b"])this.#h(n,null);let r=null;if(t!=null)try{r={kind:"image",value:Qr(t)}}catch(n){r={kind:"image",error:n}}this.#C(r)}get src(){return this.getAttribute("src")??""}set src(t){for(let r of["src-a","src-b"])this.#h(r,null);t==null?this.hasAttribute("src")?this.removeAttribute("src"):this.#C(null):this.setAttribute("src",String(t))}get srcA(){return this.getAttribute("src-a")??""}set srcA(t){this.#W("src-a",t)}get srcB(){return this.getAttribute("src-b")??""}set srcB(t){this.#W("src-b",t)}#W(t,r){r==null?this.removeAttribute(t):this.setAttribute(t,String(r))}get evenColumnPhase(){return this.#x}set evenColumnPhase(t){if(t!=null&&!["auto","phaseA","phaseB"].includes(t)){let r=le("invalidAttribute",{attribute:"even-column-phase",value:t});throw this.#c(r),r}t==null?this.removeAttribute("even-column-phase"):this.setAttribute("even-column-phase",t)}get alt(){return this.getAttribute("alt")??""}set alt(t){t==null?this.removeAttribute("alt"):this.setAttribute("alt",String(t))}get settings(){return this.#r.settings}set settings(t){let r;try{r=Mt(t)}catch(i){let o=le("invalidSettings",{},i);throw this.#c(o),o}let n=this.#r;this.#r={...n,settings:r};try{this.#e?.replaceSettings(It(r))}catch(i){throw this.#r=n,this.#c(i),i}for(let[i,o]of Object.entries(ut))this.#h(i,String(r[o]));this.#d=null,this.#p==="error"&&this.#a&&this.#l("ready")}get displayPalette(){let t=this.#e?.state.activeRenderer??yt(this.#r.renderer,"c64");return Ur(It(this.#r.settings),t)}get frameSize(){let t=this.#a?this.#e?.frameSize:null;return t?Object.freeze({width:t.width,height:t.height}):null}get sourcePalette(){return this.#a?this.#e?.sourcePalette??null:null}#q(){if(!this.#e)throw le("disconnected");return this.#e}play(){this.playing=!0}pause(){this.playing=!1}showFrame(t){this.#q().setFrameIndex(t)}readback(){return this.#q().readback()}#K(t){return Object.hasOwn(this.#r.settings,t)?this.#r.settings[t]:this.#r[t]}#H(t,r){let n;try{let i=or(t,null),o=t==="pixel-aspect"&&typeof r=="number";if(r!=null&&typeof r!=typeof i&&!o)throw le("invalidAttribute",{attribute:t});n=or(t,r==null?null:String(r)),this.#V(dt[t],n)}catch(i){throw this.#c(i),i}this.#h(t,r==null?null:String(n))}static{for(let[t,r]of Object.entries(dt))Object.defineProperty(this.prototype,r,{configurable:!0,get(){return this.#K(r)},set(n){this.#H(t,n)}})}};function Ra(){if(!globalThis.customElements||!globalThis.HTMLElement)throw le("browserUnavailable");let e=customElements.get(Fr);if(e){if(e[Vr]!==Nt[Vr])throw le("registrationConflict",{name:Fr});return e}return customElements.define(Fr,Nt),Nt}var as=globalThis.customElements&&globalThis.HTMLElement?Ra():null;export{as as CRTMonitorElement,Ra as registerCRTMonitor};

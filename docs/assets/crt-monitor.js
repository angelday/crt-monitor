// <crt-monitor> 1.0.0 (a40dad1)
// CRTDisplayKit 0.3.0 (6e4448d)
// Renderer reproducing VICE 3.10's VIC-II PAL CRT emulation, https://vice-emu.sourceforge.io/
// WebGL 2 adaptation of MAME 0.289's CRT-Geom Deluxe shaders, GPL-2.0-or-later, https://github.com/mamedev/mame
// Copyright (C) 2010-2012 cgwg, Themaister and DOLLS (vertex shader)
// Copyright (C) 2010-2016 cgwg, Themaister and DOLLS (fragment shader)
var je=new WeakMap,se=class extends Error{constructor(e,t,r={}){super(`${e}: ${t}`),this.name="C64ImportError",this.domain=e,this.code=t,this.details=Object.freeze({...r})}};function k(e,t,r){throw new se(e,t,r)}function V({r:e,g:t,b:r}){return e<<16|t<<8|r}function Ge(e){return(!e||![e.r,e.g,e.b].every(t=>Number.isInteger(t)&&t>=0&&t<=255))&&k("mapping","invalidRGBColor"),Object.freeze({r:e.r,g:e.g,b:e.b})}var pt=Object.freeze([0,16777215,11484248,8319958,11157749,6477106,2899436,16777030,12018462,7820032,15629205,6447714,9737364,12058502,7570943,13487565].map(e=>Object.freeze({r:e>>16,g:e>>8&255,b:e&255}))),Yo=Object.freeze(["black","white","red","cyan","purple","green","blue","yellow","orange","brown","light red","dark gray","gray","light green","light blue","light gray"]),_e=Object.freeze({maximumPixelCount:16777216,maximumDimension:16384});function an(e,t){(!Number.isSafeInteger(e)||!Number.isSafeInteger(t)||e<=0||t<=0)&&k("preparation","invalidDimensions",{width:e,height:t});let r=e*t*4;return Number.isSafeInteger(r)||k("preparation","dimensionOverflow",{width:e,height:t}),r}function ze(e,t,r=_e){(r===null||typeof r!="object"||Array.isArray(r))&&k("preparation","invalidLimits");let n={maximumPixelCount:r.maximumPixelCount??_e.maximumPixelCount,maximumDimension:r.maximumDimension??_e.maximumDimension};(!Number.isSafeInteger(n.maximumPixelCount)||!Number.isSafeInteger(n.maximumDimension)||n.maximumPixelCount<=0||n.maximumDimension<=0)&&k("preparation","invalidLimits");let i=an(e,t);return(e>n.maximumDimension||t>n.maximumDimension||i/4>n.maximumPixelCount)&&k("preparation","imageTooLarge",{width:e,height:t,...n}),i}function Ut(e,t="preparation"){return!(e instanceof Uint8Array)&&!(e instanceof Uint8ClampedArray)&&k(t,"invalidByteBuffer"),e}function rr(e,t){Array.isArray(t)||k("mapping","invalidMappings");let r=new Set(e.map(V)),n=new Set,i=new Map;for(let o of t){let a=Ge(o.sourceColor),c=V(a),s=o.targetIndex;r.has(c)||k("mapping","missingSourceColor",{sourceColor:a}),(!Number.isInteger(s)||s<0||s>15)&&k("mapping","invalidTargetIndex",{targetIndex:s}),i.has(c)&&k("mapping","duplicateSourceColor",{sourceColor:a}),n.has(s)&&k("mapping","duplicateTargetIndex",{targetIndex:s}),i.set(c,s),n.add(s)}for(let o of e)i.has(V(o))||k("mapping","missingSourceColor",{sourceColor:o});return i}var ai=16777216,Nr=16384,si=Object.freeze(["2x","3x"]),or="2x";function _t(e){if(!si.includes(e))throw new RangeError(`unsupported output: ${e}`);return e}function sn(e,t){if(!Number.isSafeInteger(e)||!Number.isSafeInteger(t)||e<=0||t<=0)throw new RangeError("image dimensions must be positive safe integers");if(e>Nr||t>Nr||e*t>ai)throw new RangeError("Canvas dimensions exceed 16,384 per side or 16,777,216 pixels")}function ci({width:e,height:t,indices:r}){if(sn(e,t),!(r instanceof Uint8Array))throw new TypeError("indices must be a Uint8Array");if(r.length!==e*t)throw new RangeError(`expected ${e*t} color indices, got ${r.length}`);let n=new Uint8Array(r);for(let i=0;i<n.length;i++)if(n[i]>15)throw new RangeError(`invalid C64 color index ${n[i]} at offset ${i}`);return Object.freeze({width:e,height:t,indices:n})}function li(e,{palette:t,width:r,height:n,transparentPixels:i}){let o=ci(e);if(i!==void 0&&i.length!==o.indices.length)throw new RangeError("pixel transparency mask must match the input raster");let a=r*4,c=new Uint8ClampedArray(a*n);for(let s=0;s<n;s++){let d=Math.floor((s+.5)*o.height/n),h=s*a;for(let u=0;u<r;u++){let g=d*o.width+Math.floor((u+.5)*o.width/r),p=h+u*4;if(i?.[g])continue;let f=t[o.indices[g]];c[p]=f[0],c[p+1]=f[1],c[p+2]=f[2],c[p+3]=255}}return{width:r,height:n,rgba:c}}function ui({width:e,height:t,rgba:r},{width:n,height:i,adjust:o=null}){let a=n*4,c=new Uint8ClampedArray(a*i);for(let s=0;s<i;s++){let d=Math.floor((s+.5)*t/i),h=s*a;for(let u=0;u<n;u++){let g=(d*e+Math.floor((u+.5)*e/n))*4,p=h+u*4;o?o(r[g],r[g+1],r[g+2],c,p):(c[p]=r[g],c[p+1]=r[g+1],c[p+2]=r[g+2]),c[p+3]=r[g+3]}}return{width:n,height:i,rgba:c}}var cn=Object.freeze({brightness:{min:0,max:200,scale:10,offset:0},contrast:{min:0,max:200,scale:10,offset:0},saturation:{min:0,max:200,scale:10,offset:0},tint:{min:-25,max:25,scale:40,offset:1e3},gamma:{min:0,max:4,scale:1e3,offset:0},blur:{min:0,max:100,scale:10,offset:0},scanlineShade:{min:0,max:100,scale:10,offset:0},oddLineOffset:{min:-50,max:50,scale:20,offset:1e3}}),Lt=Object.freeze({brightness:100,contrast:125,saturation:125,tint:0,gamma:1,blur:50,scanlineShade:75,oddLineOffset:-12.5,uOnlyDelayLine:!1}),di=1250,ln=Object.freeze({"vicii-normal":"8565","vicii-first":"6569R1"});function fi(e={}){if(e===null||typeof e!="object"||Array.isArray(e))throw new TypeError("VICE settings must be an object");for(let r of Object.keys(e))if(!Object.hasOwn(Lt,r))throw new TypeError(`unknown VICE setting: ${r}`);let t={...Lt,...e};for(let[r,n]of Object.entries(cn)){let i=t[r];if(typeof i!="number"||!Number.isFinite(i)||i<n.min||i>n.max)throw new RangeError(`VICE ${r} must be a finite number from ${n.min} through ${n.max}`)}if(typeof t.uOnlyDelayLine!="boolean")throw new TypeError("VICE uOnlyDelayLine must be a Boolean");return Object.freeze(t)}var un="vicii-normal";function hi(e){if(!Object.hasOwn(ln,e))throw new RangeError("chipRevision must be vicii-normal or vicii-first");return e}function ar(e,t){let r=ln[t];if(!r)throw new RangeError("chipRevision must be vicii-normal or vicii-first");let n={oddLinePhase:di,uOnlyDelayLine:e.uOnlyDelayLine,model:r};for(let[i,o]of Object.entries(cn))n[i]=Math.round(o.offset+e[i]*o.scale);return n}var dn=Object.freeze({brightness:Object.freeze({min:.1,max:2,step:.01}),contrast:Object.freeze({min:.1,max:2,step:.05}),saturation:Object.freeze({min:0,max:4,step:.01}),maskStrength:Object.freeze({min:0,max:1,step:.05}),maskBrightBoost:Object.freeze({min:0,max:1,step:.05}),spotSize:Object.freeze({min:.1,max:.5,step:.01}),spotGrowth:Object.freeze({min:0,max:.4,step:.01}),rasterBloom:Object.freeze({min:0,max:.1,step:.001}),halation:Object.freeze({min:0,max:.3,step:.01}),blurWidth:Object.freeze({min:.1,max:8,step:.1}),radius:Object.freeze({min:.5,max:10,step:.1}),crtGamma:Object.freeze({min:.7,max:4,step:.05})}),Ye=Object.freeze({curvature:!1,brightness:1,contrast:1,saturation:1,maskStrength:.4,maskBrightBoost:.4,spotSize:.3,spotGrowth:.1,rasterBloom:.01,halation:.1,blurWidth:2,radius:3.5,crtGamma:2.4});function fn(e={}){if(e===null||typeof e!="object"||Array.isArray(e))throw new TypeError("CRT-Geom Deluxe settings must be an object");for(let r of Object.keys(e))if(!Object.hasOwn(Ye,r))throw new TypeError(`unknown CRT-Geom Deluxe setting: ${r}`);let t={...Ye,...e};for(let[r,n]of Object.entries(dn)){let i=t[r];if(typeof i!="number"||!Number.isFinite(i)||i<n.min||i>n.max)throw new RangeError(`CRT-Geom Deluxe ${r} must be a finite number from ${n.min} through ${n.max}`)}if(typeof t.curvature!="boolean")throw new TypeError("CRT-Geom Deluxe curvature must be a Boolean");return Object.freeze(t)}function pi(e){return Object.keys(dn).every(t=>["brightness","contrast","saturation"].includes(t)||e[t]===Ye[t])}var mi="crtGeomDeluxe",hn=e=>mi+e[0].toUpperCase()+e.slice(1),kt=Object.freeze(Object.fromEntries(Object.keys(Ye).map(e=>[hn(e),e]))),sr=Object.freeze({chipRevision:un,...Lt,...Object.fromEntries(Object.entries(kt).map(([e,t])=>[e,Ye[t]]))});function ot(e={}){if(e===null||typeof e!="object"||Array.isArray(e))throw new TypeError("settings must be an object");let t={},r={},n=un;for(let[i,o]of Object.entries(e))i==="chipRevision"?n=hi(o):Object.hasOwn(kt,i)?r[kt[i]]=o:t[i]=o;return Object.freeze({chipRevision:n,...fi(t),...Object.fromEntries(Object.entries(fn(r)).map(([i,o])=>[hn(i),o]))})}function Ur(e){return Object.fromEntries(Object.keys(Lt).map(t=>[t,e[t]]))}function zt(e){return Object.freeze(Object.fromEntries(Object.entries(kt).map(([t,r])=>[r,e[t]])))}var v=Math.fround,Pe=Math.fround(.93650794);function cr(e,t,r,n,i=Pe){let o=Math.trunc(e*r/2),a=Math.trunc(t*r/2);return n==="off"?{width:o,height:a}:{width:Math.ceil(v(o*i)),height:a}}function _r(e,t,r){let n=Math.min(r,Math.max(0,Math.ceil(v(e-.5)))),i=Math.min(r,Math.max(n,Math.ceil(v(t-.5))));return{first:n,count:i-n}}function gi(e,t,r,n,i,o,a){let c=r*o,s=n*o,d=v(r/n),h=v(v(e/t)*a),u=1,g=1;i==="true"&&(h<d?u=v(h/d):g=v(d/h));let p=v(v(c*v(1-u))/2),f=v(v(c*v(1+u))/2),m=v(v(s*v(1-g))/2),b=v(v(s*v(1+g))/2),A=(M,T,E,L,I)=>{let z=v(v(M-T)/v(E-T));return v(v(v(.5+v(z*(L-1)))/L)*I)};return{width:c,height:s,columns:_r(p,f,c),rows:_r(m,b,s),textureX:M=>A(v(M+.5),p,f,r,e),textureY:M=>A(v(M+.5),m,b,n,t)}}var Ke=v(1/3),at=v(1/3),Ht=[v(v(12-v(9*Ke))-v(6*at)),v(v(-18+v(12*Ke))+v(6*at)),v(6-v(2*Ke))],Mt=[v(-Ke-v(6*at)),v(v(6*Ke)+v(30*at)),v(v(-12*Ke)-v(48*at)),v(v(8*Ke)+v(24*at))];function It(e){let t=Math.abs(e);if(t<1)return v(v(v(v(v(v(Ht[0]*t)*t)*t)+v(v(Ht[1]*t)*t))+Ht[2])/6);if(t<2){let r=v(v(v(Mt[0]*t)*t)*t);return v(v(v(v(r+v(v(Mt[1]*t)*t))+v(Mt[2]*t))+Mt[3])/6)}return 0}function Br(e,t){let r=new Int32Array(e.length*4),n=new Float32Array(e.length*4);return e.forEach((i,o)=>{let a=v(i+.5),c=Math.floor(a),s=v(a-c),d=[It(v(s+1)),It(s),It(v(1-s)),It(v(2-s))],h=v(v(v(d[0]+d[1])+d[2])+d[3]);for(let u=0;u<4;u++)r[o*4+u]=Math.min(Math.max(c-2+u,0),t-1),n[o*4+u]=v(d[u]/h)}),{index:r,weight:n}}var jt=Float32Array.from({length:256},(e,t)=>v(t/255));function Yt(e){return Math.round(v(255*Math.min(1,Math.max(0,e))))}function pn(e,t,r){if(!Number.isSafeInteger(r)||r<1)throw new RangeError(`invalid device scale: ${r}`);return e===2&&t==="off"&&r===1}function lr(e,t,r,n=1,i=Pe){let o=cr(e.width,e.height,t,r,i),a=gi(e.width,e.height,o.width,o.height,r,n,i),{columns:c,rows:s}=a,d=c.count===0||s.count===0;return{width:a.width,height:a.height,columns:c,rows:s,columnTaps:d?null:Br(Array.from({length:c.count},(h,u)=>a.textureX(c.first+u)),e.width),rowTaps:d?null:Br(Array.from({length:s.count},(h,u)=>a.textureY(s.first+u)),e.height)}}function lt(e,t,r,n=1,i=Pe){if(pn(t,r,n))return e;let{width:o,height:a,columns:c,rows:s,columnTaps:d,rowTaps:h}=lr(e,t,r,n,i),u=new Uint8ClampedArray(o*a*4);if(c.count===0||s.count===0)return{width:o,height:a,rgba:u};let g=c.count,p=e.rgba,f=new Float32Array(e.height*g*3);for(let m=0;m<e.height;m++){let b=m*e.width*4,A=m*g*3;for(let M=0;M<g;M++,A+=3){let T=0,E=0,L=0;for(let I=M*4;I<M*4+4;I++){let z=d.weight[I],te=b+d.index[I]*4;T=v(T+v(z*jt[p[te]])),E=v(E+v(z*jt[p[te+1]])),L=v(L+v(z*jt[p[te+2]]))}f[A]=T,f[A+1]=E,f[A+2]=L}}for(let m=0;m<s.count;m++){let b=((s.first+m)*o+c.first)*4;for(let A=0;A<g;A++,b+=4){let M=0,T=0,E=0;for(let L=m*4;L<m*4+4;L++){let I=h.weight[L],z=(h.index[L]*g+A)*3;M=v(M+v(I*f[z])),T=v(T+v(I*f[z+1])),E=v(E+v(I*f[z+2]))}u[b]=Yt(M),u[b+1]=Yt(T),u[b+2]=Yt(E),u[b+3]=255}}return{width:o,height:a,rgba:u}}var $e=Math.fround,Zt=Object.freeze({square:1,c64:Pe,"amiga-pal":$e(7.375/7.09379),"amiga-ntsc":$e(6/7),snes:$e(8/7),"mega-drive":$e(32/35),"neo-geo":$e(45/44),vga:$e(5/6)}),ur="square";function At(e){if(typeof e=="string"&&Object.hasOwn(Zt,e))return Zt[e];let t=typeof e=="number"?$e(e):NaN;if(!Number.isFinite(t)||t<.25||t>4)throw new RangeError(`pixel aspect must be ${Object.keys(Zt).join(", ")}, or a number from 0.25 through 4`);return t}function bi(e){return _t(e)==="2x"?2:3}function dr(e,{width:t,height:r},n,i=Pe){let o=bi(e),a=n&&i!==1?"true":"off";return{scale:o,aspectMode:a,pixelAspect:i,...cr(2*t,2*r,o,a,i)}}var R=Math.fround,Ue=e=>Math.fround(Number(e)),q=(e,t,r,n,i,o)=>({luminance:e,evenAngle:t,evenAmplitude:r,oddAngle:n,oddAmplitude:i,sign:o}),Gr=[q("0.000","0","0.000","0","0.000",0),q("1.000","0","0.000","0","0.000",0),q("0.306","89.00","0.202","102.00","0.232",1),q("0.639","89.25","0.191","101.75","0.228",-1),q("0.363","-131.50","0.226","-120.50","0.211",-1),q("0.500","235.45","0.222","247.95","0.205",1),q("0.237","-372.40","0.234","3.60","0.200",1),q("0.763","-11.40","0.231","2.60","0.191",-1),q("0.363","-58.00","0.213","-45.50","0.221",-1),q("0.237","140.00","0.226","153.00","0.202",1),q("0.500","89.00","0.202","102.00","0.232",1),q("0.306","0","0.000","0","0.000",0),q("0.461","0","0.000","0","0.000",0),q("0.763","-124.55","0.222","-112.05","0.205",1),q("0.461","-372.40","0.234","3.60","0.200",1),q("0.639","0","0.000","0","0.000",0)],vi=[q("0.000","0","0.000","0","0.000",0),q("1.000","0","0.000","0","0.000",0),q("0.306","93.50","0.212","111.50","0.215",1),q("0.639","93.00","0.215","110.00","0.217",-1),q("0.363","-137.00","0.214","-121.00","0.213",-1),q("0.500","231.70","0.216","245.70","0.212",1),q("0.237","-384.40","0.215","-5.40","0.213",1),q("0.763","-10.40","0.215","-19.40","0.214",-1),q("0.363","-60.00","0.211","-48.00","0.215",-1),q("0.237","146.50","0.212","145.50","0.213",1),q("0.500","93.50","0.212","111.50","0.215",1),q("0.306","0","0.000","0","0.000",0),q("0.461","0","0.000","0","0.000",0),q("0.763","-128.30","0.216","-114.30","0.212",1),q("0.461","-384.40","0.215","-5.40","0.213",1),q("0.639","0","0.000","0","0.000",0)],wi=["0.000","1.000","0.237","0.763","0.500","0.500","0.237","0.763","0.500","0.237","0.500","0.237","0.500","0.763","0.500","0.763"],mn={"6569R1":Gr.map((e,t)=>({...e,luminance:wi[t]})),6569:Gr,8565:vi},Zo=Object.freeze(Object.keys(mn));function Fr(e,t){let r=R(Number(e.luminance)*256),n=R(Number(t?e.oddAmplitude:e.evenAmplitude)*256),i=R(n/Ue("1.75")),o=R(Ue(t?e.oddAngle:e.evenAngle)+(t?180:0)),a=Math.PI/180,c=R(i*Math.cos(o*a)),s=R(i*Math.sin(o*a)),d=R(c/Ue("0.493111")),h=R(s/Ue("0.877283"));return e.sign===0?(d=0,h=0):e.sign===-1&&(d=-d,h=-h),{y:r,p:d,q:h}}var gn=Object.fromEntries(Object.entries(mn).map(([e,t])=>[e,{even:t.map(r=>Fr(r,!1)),odd:t.map(r=>Fr(r,!0))}]));function yi(e){return gn[e].even}function Re(e){if(Number.isNaN(e))return 0;if(e===1/0)return 2147483647;if(e===-1/0)return-2147483648;let t=Math.trunc(e);return t>=2147483648?2147483647:t<-2147483648?-2147483648:t}function bn(e){let t=R((e.brightness-1e3)*Ue("0.128")),r=R(e.contrast/1e3),n=R(e.gamma/1e3),i=R(e.scanlineShade/1e3),o=Math.pow(255,R(1-n));return{g:c=>{let s=R(R(c+t)*r);return s<=0?0:Math.max(0,R(o*Math.pow(s,n)))},shade:i}}var xi=(()=>{let[r,n,i]=[.299,.587,.114],o=1.25*1.772*1.25,a=1.25*1.402*1.25;return Object.freeze({yR:R(r/1.25),yG:R(n/1.25),yB:R(i/1.25),pR:R(-r/o),pG:R(-n/o),pB:R((1-i)/o),qR:R((1-r)/a),qG:R(-n/a),qB:R(-i/a)})})();function Qr(e,t,r){let n=xi;return{y:R(R(R(n.yR*e)+R(n.yG*t))+R(n.yB*r)),p:R(R(R(n.pR*e)+R(n.pG*t))+R(n.pB*r)),q:R(R(R(n.qR*e)+R(n.qG*t))+R(n.qB*r))}}var Vr=new WeakMap;function nr(e){let t=Vr.get(e);return t||(t=Object.freeze(Oi(e)),Vr.set(e,t)),t}function Oi({width:e,height:t,rgba:r}){let n=new Uint32Array(e*t),i=new Map([[0,0]]),o=[Qr(0,0,0)];for(let a=0,c=0;a<n.length;a++,c+=4){let s=r[c]|r[c+1]<<8|r[c+2]<<16,d=i.get(s);d===void 0&&(d=o.length,i.set(s,d),o.push(Qr(r[c],r[c+1],r[c+2]))),n[a]=d}return{entries:n,colors:o}}function vn(e,t=null){let r=R(R(e.saturation*Ue("0.256"))*Ue("1.75")),n=Re(R(R(e.tint*Ue("0.025"))-25)),i=Math.trunc(64*e.blur/1e3)|0,o=Re(R(R(R(e.oddLineOffset*Ue("0.00075"))+Ue("0.25"))*32)),{even:a,odd:c}=t?{even:t,odd:null}:gn[e.model],s=Int32Array.from(a,f=>Re(R(f.y*256))),d=bn(e),h=new Uint8Array(768);for(let f=-256;f<=511;f++)h[f+256]=Math.min(255,Re(d.g(f)));let u=new Uint8Array(1536);for(let f=-512;f<=1023;f++)u[f+512]=Math.min(255,Re(R(d.g(R(f/2))*d.shade)));let g=Int32Array.from(a,f=>Re(R(f.p*r))),p=Int32Array.from(a,f=>Re(R(R(f.q+n)*r)));return{chromaScale:r,tint:n,sideWeight:i,centerWeight:255-2*i|0,side:s.map(f=>Math.imul(f,i)),center:s.map(f=>Math.imul(f,255-2*i|0)),evenU:g,evenV:p,oddU:c?Int32Array.from(c,f=>0-Re(R(f.p*r))|0):g,oddV:c?Int32Array.from(c,f=>0-Re(R(R(f.q-n)*r))|0):p,oddLineGain:o,picture:h,between:u}}function wn(e,t){return e===384&&t===272?16:e===408&&t===293?8:51}function fr(e,t,r=wn(e.width,e.height)){let{width:n,height:i}=e,o=e.rgba?nr(e):null,a=vn(t,o?.colors),c=N=>(r+N&1)!==0,s=2*n+2,d=new(o?Uint32Array:Uint8Array)(n*i+2*s);if(o)d.set(o.entries,s);else for(let N=0;N<e.indices.length;N++)d[s+N]=Math.min(e.indices[N],15);let h=N=>(N+2)*n+2,u=2*n,g=new Uint8ClampedArray(u*2*i*4),p=new Int32Array(n+1),f=new Int32Array(n+1),m=new Int32Array(n+1);function b(N,j,H,X){let U=j?a.oddU:a.evenU,Y=j?a.oddV:a.evenV,ee=h(N);for(let re=0;re<=n;re++){let Z=0,D=0;for(let G=ee+re-2;G<=ee+re+1;G++)Z=Z+U[d[G]]|0,D=D+Y[d[G]]|0;H[re]=Z,X[re]=D}}function A(N,j,H,X,U,Y,ee){let re=h(N),Z=Y?a.oddLineGain:32;for(let D=0;D<=n;D++)p[D]=(a.side[d[re+D-1]]+a.center[d[re+D]]|0)+a.side[d[re+D+1]]|0,f[D]=Math.imul(j[D]+X[D]|0,Z),m[D]=t.uOnlyDelayLine?Math.imul(H[D]+H[D]|0,Z):Math.imul(H[D]+U[D]|0,Z);for(let D=0;D<u;D++){let G=D>>1,ae,ye,ge;(D&1)===0?(ae=p[G],ye=f[G],ge=m[G]):(ae=(p[G]+p[G+1]|0)>>1,ye=(f[G]+f[G+1]|0)>>1,ge=(m[G]+m[G+1]|0)>>1),ee.r[D]=Jt((ae+ge|0)>>16),ee.b[D]=Jt((ae+ye|0)>>16),ee.g[D]=Jt((ae-((Math.imul(50,ye)+Math.imul(130,ge)|0)>>8)|0)>>16)}}function M(N,j,H){let X=2*N*u*4;for(let U=0;U<u;U++,X+=4)g[X]=a.picture[nt(j.r[U],-256,511)+256],g[X+1]=a.picture[nt(j.g[U],-256,511)+256],g[X+2]=a.picture[nt(j.b[U],-256,511)+256],g[X+3]=255;for(let U=0;U<u;U++,X+=4)g[X]=a.between[nt(j.r[U]+H.r[U]|0,-512,1023)+512],g[X+1]=a.between[nt(j.g[U]+H.g[U]|0,-512,1023)+512],g[X+2]=a.between[nt(j.b[U]+H.b[U]|0,-512,1023)+512],g[X+3]=255}let T=()=>new Int32Array(n+1),E=()=>({r:new Int32Array(u),g:new Int32Array(u),b:new Int32Array(u)}),L=T(),I=T(),z=T(),te=T();b(r>0?-1:0,c(-1),L,I);let W=E(),ce=E();for(let N=0;N<=i;N++){let j=c(N);N<i?(b(N,j,z,te),A(N,z,te,L,I,j,ce),[L,z]=[z,L],[I,te]=[te,I]):(b(N-1,j,z,te),A(N-1,z,te,L,I,j,ce)),N>0&&M(N-1,W,ce),[W,ce]=[ce,W]}return{width:u,height:2*i,rgba:g}}function Jt(e){return e<<16>>16}function nt(e,t,r){return e<t?t:e>r?r:e}var Ai=`#version 300 es
// One triangle that covers the viewport.
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`,ut=class extends Error{};function Ei(e){let t=e.createElement("canvas");t.width=t.height=1;let r=t.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,preserveDrawingBuffer:!1,powerPreference:"default"});if(!r)return null;let n=!1,i=0,o=-1;t.addEventListener("webglcontextlost",d=>{d.preventDefault(),n=!0,i+=1}),t.addEventListener("webglcontextrestored",()=>{n=!1});function a(d,h){let u=r.createShader(d);if(r.shaderSource(u,h),r.compileShader(u),!r.getShaderParameter(u,r.COMPILE_STATUS))throw new ut(r.getShaderInfoLog(u)??"shader compilation failed");return u}function c(d){let h=r.createTexture();return r.activeTexture(r.TEXTURE0+d),r.bindTexture(r.TEXTURE_2D,h),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),h}function s(d,h,u,g,p,f,m,b){r.activeTexture(r.TEXTURE0+d),r.bindTexture(r.TEXTURE_2D,h),r.texImage2D(r.TEXTURE_2D,0,u,g,p,0,f,m,b)}return{canvas:t,gl:r,get usable(){return!n&&!r.isContextLost()},get generation(){return i},get limit(){return Math.min(r.getParameter(r.MAX_TEXTURE_SIZE),...r.getParameter(r.MAX_VIEWPORT_DIMS))},prepare(){o!==i&&(r.pixelStorei(r.UNPACK_ALIGNMENT,1),r.pixelStorei(r.PACK_ALIGNMENT,1),r.disable(r.BLEND),r.disable(r.DITHER),r.bindVertexArray(r.createVertexArray()),o=i)},program(d,h){let u=r.createProgram();if(r.attachShader(u,a(r.VERTEX_SHADER,Ai)),r.attachShader(u,a(r.FRAGMENT_SHADER,d)),r.linkProgram(u),!r.getProgramParameter(u,r.LINK_STATUS))throw new ut(r.getProgramInfoLog(u)??"program link failed");let g=new Proxy({},{get:(p,f)=>p[f]??=r.getUniformLocation(u,f)});r.useProgram(u);for(let[p,f]of Object.entries(h))r.uniform1i(g[p],f);return{program:u,uniforms:g}},texture:c,upload:s,target(d,h,u,g){let p=c(d),f=r.createFramebuffer(),m="";return{handle:p,framebuffer:f,resize(b,A){if(m!==`${b}x${A}`){if(s(d,p,h,b,A,u,g,null),r.bindFramebuffer(r.FRAMEBUFFER,f),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,p,0),r.checkFramebufferStatus(r.FRAMEBUFFER)!==r.FRAMEBUFFER_COMPLETE)throw new ut("incomplete framebuffer");m=`${b}x${A}`}}}},fit(d,h){return(t.width<d||t.height<h)&&(t.width=Math.max(t.width,d),t.height=Math.max(t.height,h)),r.drawingBufferWidth>=t.width&&r.drawingBufferHeight>=t.height},copy(d,h,u){d.drawImage(t,0,t.height-u,h,u,0,0,h,u)},read(d,h){let u=new Uint8Array(d*h*4);r.readPixels(0,0,d,h,r.RGBA,r.UNSIGNED_BYTE,u);let g=new Uint8ClampedArray(u.length),p=d*4;for(let f=0;f<h;f++)g.set(u.subarray((h-1-f)*p,(h-f)*p),f*p);return g}}}var bt;function yn(){if(bt===void 0){bt=null;try{bt=typeof document>"u"?null:Ei(document)}catch{bt=null}}return bt}var xn=`
int add(int a, int b) { return int(uint(a) + uint(b)); }
int subtract(int a, int b) { return int(uint(a) - uint(b)); }
int multiply(int a, int b) { return int(uint(a) * uint(b)); }
int shiftRight(int value, int bits) { return value >= 0 ? value >> bits : ~((~value) >> bits); }
int wrap16(int value) {
  int low = int(uint(value) & 0xffffu);
  return low >= 0x8000 ? low - 0x10000 : low;
}`,Ti=`#version 300 es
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
${xn}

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
}`,Ci=`#version 300 es
precision highp float;
precision highp int;
precision highp isampler2D;
precision highp usampler2D;

uniform isampler2D channels;
uniform usampler2D pictureCurve;
uniform usampler2D betweenCurve;
out uvec4 frame;
${xn}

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
}`,Mi=`#version 300 es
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
}`,Q=Object.freeze({indices:0,channels:1,pictureCurve:2,betweenCurve:3,frame:4,columnIndices:5,columnWeights:6,rowIndices:7,rowWeights:8,unitValues:9,entryTable:10}),Ii=8,er=1024;function Ri(e){let{gl:t}=e,r=null,n=!1,i=p=>Object.fromEntries(p.map(f=>[f,Q[f]]));function o(){e.prepare();let p=e.program(Ti,i(["indices","entryTable"])),f=e.program(Ci,i(["channels","pictureCurve","betweenCurve"])),m=e.program(Mi,i(["frame","columnIndices","columnWeights","rowIndices","rowWeights","unitValues"]));t.uniform1ui(m.uniforms.zero,0);let b={picture:e.texture(Q.pictureCurve),between:e.texture(Q.betweenCurve)},A={columnIndices:e.texture(Q.columnIndices),columnWeights:e.texture(Q.columnWeights),rowIndices:e.texture(Q.rowIndices),rowWeights:e.texture(Q.rowWeights)},M=e.texture(Q.unitValues);return e.upload(Q.unitValues,M,t.R32F,256,1,t.RED,t.FLOAT,jt),{generation:e.generation,unitValues:M,limit:e.limit,channels:p,frame:f,present:m,curves:b,taps:A,entryTable:e.texture(Q.entryTable),channelRows:e.target(Q.channels,t.RGBA16I,t.RGBA_INTEGER,t.SHORT),frameTexture:e.target(Q.frame,t.RGBA8UI,t.RGBA_INTEGER,t.UNSIGNED_BYTE),images:new Map,boundImage:null,tablesKey:null,tablesPicture:null,tapsKey:null}}function a(p,f){let m=p.images.get(f);if(m)p.images.delete(f);else{if(m=e.texture(Q.indices),f.rgba){let{entries:b}=nr(f);e.upload(Q.indices,m,t.R32UI,f.width,f.height,t.RED_INTEGER,t.UNSIGNED_INT,b)}else e.upload(Q.indices,m,t.R8UI,f.width,f.height,t.RED_INTEGER,t.UNSIGNED_BYTE,f.indices);if(p.images.size>=Ii){let[b,A]=p.images.entries().next().value;p.images.delete(b),t.deleteTexture(A)}p.boundImage=null}p.images.set(f,m),p.boundImage!==f&&(t.activeTexture(t.TEXTURE0+Q.indices),t.bindTexture(t.TEXTURE_2D,m),p.boundImage=f)}function c(p,f,m){let b=JSON.stringify(f),A=m.rgba?m:null;if(p.tablesKey===b&&p.tablesPicture===A)return;let M=A?nr(A).colors:null,T=vn(f,M),{uniforms:E}=p.channels;if(t.useProgram(p.channels.program),t.uniform1i(E.fullColor,A?1:0),A){let L=Math.ceil(M.length/er),I=new Int32Array(er*L*4);for(let z=0;z<M.length;z++)I.set([T.side[z],T.center[z],T.evenU[z],T.evenV[z]],z*4);if(L>p.limit)throw new ut("too many colors for the entry table");e.upload(Q.entryTable,p.entryTable,t.RGBA32I,er,L,t.RGBA_INTEGER,t.INT,I)}else for(let L of["side","center","evenU","evenV","oddU","oddV"])t.uniform1iv(E[L],T[L]);t.uniform1i(E.oddLineGain,T.oddLineGain),t.uniform1i(E.uOnlyDelayLine,f.uOnlyDelayLine?1:0),e.upload(Q.pictureCurve,p.curves.picture,t.R8UI,768,1,t.RED_INTEGER,t.UNSIGNED_BYTE,T.picture),e.upload(Q.betweenCurve,p.curves.between,t.R8UI,1536,1,t.RED_INTEGER,t.UNSIGNED_BYTE,T.between),p.tablesKey=b,p.tablesPicture=A}function s(p,f,m){if(p.tapsKey===m)return;let{columns:b,rows:A,columnTaps:M,rowTaps:T}=f;if(M){let{taps:E}=p;e.upload(Q.columnIndices,E.columnIndices,t.RGBA32I,b.count,1,t.RGBA_INTEGER,t.INT,M.index),e.upload(Q.columnWeights,E.columnWeights,t.RGBA32F,b.count,1,t.RGBA,t.FLOAT,M.weight),e.upload(Q.rowIndices,E.rowIndices,t.RGBA32I,A.count,1,t.RGBA_INTEGER,t.INT,T.index),e.upload(Q.rowWeights,E.rowWeights,t.RGBA32F,A.count,1,t.RGBA,t.FLOAT,T.weight)}p.tapsKey=m}function d(p){let f=[[Q.channels,p.channelRows.handle],[Q.pictureCurve,p.curves.picture],[Q.betweenCurve,p.curves.between],[Q.frame,p.frameTexture.handle],[Q.columnIndices,p.taps.columnIndices],[Q.columnWeights,p.taps.columnWeights],[Q.rowIndices,p.taps.rowIndices],[Q.rowWeights,p.taps.rowWeights],[Q.unitValues,p.unitValues],[Q.entryTable,p.entryTable]];for(let[m,b]of f)t.activeTexture(t.TEXTURE0+m),t.bindTexture(t.TEXTURE_2D,b);p.boundImage=null}function h(p,f,m,b,A){t.bindFramebuffer(t.FRAMEBUFFER,m),t.viewport(0,0,b,A),t.useProgram(p[f].program),t.drawArrays(t.TRIANGLES,0,3)}function u(p,f,m,b,A,M,T){r?.generation!==e.generation&&(r=o());let E=r,{width:L,height:I}=p,z=2*L;if([L,I,z,2*I,m.width,m.height].some(N=>N>E.limit)||Math.max(m.columns.count,m.rows.count)>E.limit||!e.fit(m.width,m.height))return!1;d(E),a(E,p),c(E,f,p),s(E,m,JSON.stringify([L,I,b,A,M,T])),E.channelRows.resize(z,I+1),t.useProgram(E.channels.program);let{uniforms:W}=E.channels;t.uniform1i(W.width,L),t.uniform1i(W.height,I),t.uniform1i(W.firstRasterLine,wn(L,I)),h(E,"channels",E.channelRows.framebuffer,z,I+1),E.frameTexture.resize(z,2*I),h(E,"frame",E.frameTexture.framebuffer,z,2*I),t.useProgram(E.present.program);let ce=E.present.uniforms;return t.uniform1i(ce.outputHeight,m.height),t.uniform1i(ce.unfiltered,pn(b,A,M)?1:0),t.uniform2i(ce.firstPixel,m.columns.first,m.rows.first),t.uniform2i(ce.pixelCount,m.columnTaps?m.columns.count:0,m.rowTaps?m.rows.count:0),h(E,"present",null,m.width,m.height),!t.isContextLost()}function g(p){if(n||!e.usable)return null;try{return p()}catch(f){if(f instanceof ut)return r=null,n=!0,null;throw f}}return{get usable(){return!n&&e.usable},draw(p,f,m,b,A,M,T,E){return g(()=>u(f,m,b,A,M,T,E)?(e.copy(p,b.width,b.height),!0):!1)??!1},read(p,f,m,b,A,M,T){return g(()=>u(p,f,m,b,A,M,T)?e.read(m.width,m.height):null)}}}function Si(){let r=new Uint8Array(1248),n=new Uint8Array(1248*4);for(let i=0;i<r.length;i++)r[i]=i*7+Math.floor(i/48)*5&15,n.set([i*37&255,i*11+64&255,i*5+Math.floor(i/48)*29&255,255],i*4);return[{width:48,height:26,indices:r},{width:48,height:26,rgba:n}]}function zi(e){return ji(e).every(t=>t.differences===0)}function ji(e){let t={brightness:1100,contrast:1300,saturation:1400,tint:1080,gamma:1100,blur:600,scanlineShade:700,oddLineOffset:900,oddLinePhase:1250,uOnlyDelayLine:!1,model:"6569R1"},r=[];for(let n of Si()){let i=fr(n,t);for(let[o,a,c,s]of[[3,"true",1,Pe],[2,"true",2,Pe],[2,"off",1,1],[3,"true",1,Math.fround(8/7)]]){let d=lt(i,o,a,c,s),h=lr(i,o,a,c,s),u=e.read(n,t,h,o,a,c,s),g=u?.length===d.rgba.length?0:1/0,p=0,f=null;for(let b=0;u&&g!==1/0&&b<u.length;b++){let A=Math.abs(u[b]-d.rgba[b]);A&&(g+=1,p=Math.max(p,A),f??={index:b,actual:u[b],expected:d.rgba[b]})}let m=n.rgba?"rgb":"c64";r.push({picture:m,scale:o,aspectMode:a,deviceScale:c,pixelAspect:s,differences:g,largest:p,first:f})}}return r}var yt,vt;function Pi(){if(yt===void 0){let e=yn();yt=e?Ri(e):null}return yt}function Li(){if(vt===void 0){vt=!1;try{let e=Pi();vt=!!(e&&zi(e))}catch{vt=!1}}return vt&&yt?.usable?yt:null}function ki(e,{settings:t,scale:r,aspectMode:n,deviceScale:i,pixelAspect:o=Pe}){let a=Li();if(!a)return null;let c={width:2*e.width,height:2*e.height},s=lr(c,r,n,i,o),d=cr(c.width,c.height,r,n,o),h=null,u=null,g=null,p=()=>h??=fr(e,t);return{width:d.width,height:d.height,get rgba(){return u??=lt(p(),r,n,1,o),u.rgba},device:{width:s.width,height:s.height,draw(f){if(a.draw(f,e,t,s,r,n,i,o))return!0;g??=lt(p(),r,n,i,o);let m=f.createImageData(s.width,s.height);return m.data.set(g.rgba),f.putImageData(m,0,0),!1}}}}function Di(e,{settings:t,chipRevision:r,output:n,aspectCorrection:i,deviceScale:o,pixelAspect:a=Pe}){let{scale:c,aspectMode:s}=dr(n,e,i,a);return ki(e,{settings:ar(t,r),scale:c,aspectMode:s,deviceScale:o,pixelAspect:a})}function Ni(e,{settings:t,chipRevision:r,output:n,aspectCorrection:i,deviceScale:o,pixelAspect:a=Pe}){let c=dr(n,e,i,a),{scale:s,aspectMode:d}=c,h=fr(e,ar(t,r));if(o===1)return lt(h,s,d,1,a);let u=lt(h,s,d,o,a),g=null;return{width:c.width,height:c.height,device:u,get rgba(){return g??=lt(h,s,d,1,a),g.rgba}}}var de=Math.fround,Rt=e=>Math.fround(Number(e));function Ui(e){let t=de(e.saturation/1e3),r=de(de(e.tint/de(2e3/50))-25),n=bn(e),i=o=>{let a=Math.min(Math.max(Re(de(o+.5)),0),255);return Math.min(Re(de(n.g(a)+.5)),255)};return yi(e.model).map(o=>{let a=de(o.p*t),c=de(de(o.q+r)*t),s=de(o.y+de(Rt("1.402")*c)),d=de(de(o.y-de(Rt("0.344136")*a))-de(Rt("0.714136")*c)),h=de(o.y+de(Rt("1.772")*a));return Uint8ClampedArray.of(i(s),i(d),i(h))})}var hr=Object.freeze([Object.freeze({id:"vice-default",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([16777215,1]),Object.freeze([11484248,2]),Object.freeze([8319958,3]),Object.freeze([11157749,4]),Object.freeze([6477106,5]),Object.freeze([2899436,6]),Object.freeze([16777030,7]),Object.freeze([12018462,8]),Object.freeze([7820032,9]),Object.freeze([15629205,10]),Object.freeze([6447714,11]),Object.freeze([9737364,12]),Object.freeze([12058502,13]),Object.freeze([7570943,14]),Object.freeze([13487565,15])])}),Object.freeze({id:"hawkeye",entries:Object.freeze([Object.freeze([13013554,8]),Object.freeze([16777083,7]),Object.freeze([16777215,1]),Object.freeze([12282449,2]),Object.freeze([0,0]),Object.freeze([8487297,11]),Object.freeze([14417822,13]),Object.freeze([11974326,12]),Object.freeze([14737632,15]),Object.freeze([11640575,14]),Object.freeze([11138047,3]),Object.freeze([9271552,9]),Object.freeze([16100246,10]),Object.freeze([6902773,6]),Object.freeze([10020177,5]),Object.freeze([12545787,4])])}),Object.freeze({id:"iron-lord",entries:Object.freeze([Object.freeze([12057535,13]),Object.freeze([16513931,7]),Object.freeze([15722983,15]),Object.freeze([15696799,10]),Object.freeze([14195803,8]),Object.freeze([16579068,1]),Object.freeze([8344327,9]),Object.freeze([5723987,11]),Object.freeze([1645849,0]),Object.freeze([10725287,12]),Object.freeze([9648716,2]),Object.freeze([5194968,6]),Object.freeze([13794797,4]),Object.freeze([10721279,14]),Object.freeze([11991802,3]),Object.freeze([6999919,5])])}),Object.freeze({id:"armalyte",entries:Object.freeze([Object.freeze([1645849,0]),Object.freeze([10725287,12]),Object.freeze([15727079,15]),Object.freeze([5723987,11]),Object.freeze([5194968,6]),Object.freeze([8344327,9]),Object.freeze([10721279,14]),Object.freeze([15696799,10]),Object.freeze([11991802,3]),Object.freeze([16579068,1]),Object.freeze([14195803,8]),Object.freeze([16513931,7]),Object.freeze([9648716,2]),Object.freeze([6999919,5]),Object.freeze([12057535,13])])}),Object.freeze({id:"c64gfx",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([3421059,6]),Object.freeze([5131854,11]),Object.freeze([5389824,9]),Object.freeze([6068316,5]),Object.freeze([7171260,14]),Object.freeze([7683389,2]),Object.freeze([7763574,12]),Object.freeze([8107188,3]),Object.freeze([8148271,8]),Object.freeze([8209544,4]),Object.freeze([10476447,13]),Object.freeze([10724259,15]),Object.freeze([10973039,10]),Object.freeze([13356156,7]),Object.freeze([16777215,1])])}),Object.freeze({id:"pepto-default",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([16777215,1]),Object.freeze([8467256,2]),Object.freeze([7720648,3]),Object.freeze([9321623,4]),Object.freeze([5680205,5]),Object.freeze([3026075,6]),Object.freeze([15593841,7]),Object.freeze([9326633,8]),Object.freeze([5584896,9]),Object.freeze([12872817,10]),Object.freeze([4868682,11]),Object.freeze([8092539,12]),Object.freeze([11141023,13]),Object.freeze([7368171,14]),Object.freeze([11711154,15])])}),Object.freeze({id:"source-56f2",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([16777215,1]),Object.freeze([12282449,2]),Object.freeze([11138047,3]),Object.freeze([13463508,4]),Object.freeze([9037185,5]),Object.freeze([6902773,6]),Object.freeze([16777083,7]),Object.freeze([13013554,8]),Object.freeze([9271552,9]),Object.freeze([16100246,10]),Object.freeze([8487297,11]),Object.freeze([11974326,12]),Object.freeze([13500358,13]),Object.freeze([11640575,14]),Object.freeze([14737632,15])])}),Object.freeze({id:"source-249805",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([9689580,3]),Object.freeze([10771396,4]),Object.freeze([5783995,6]),Object.freeze([15400328,7]),Object.freeze([10442049,8]),Object.freeze([10132122,12])])}),Object.freeze({id:"aseprite",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([16777215,1]),Object.freeze([8535605,2]),Object.freeze([7582908,3]),Object.freeze([8669074,4]),Object.freeze([6528339,5]),Object.freeze([3946120,6]),Object.freeze([12766333,7]),Object.freeze([8803889,8]),Object.freeze([5587472,9]),Object.freeze([11627876,10]),Object.freeze([5263440,11]),Object.freeze([7895160,12]),Object.freeze([10607762,13]),Object.freeze([7630271,14]),Object.freeze([10461087,15])])})]);function Dt({r:e,g:t,b:r}){let n=f=>{let m=f/255;return m<=.04045?m/12.92:Math.pow((m+.055)/1.055,2.4)},i=n(e),o=n(t),a=n(r),c=i*.4124564+o*.3575761+a*.1804375,s=i*.2126729+o*.7151522+a*.072175,d=i*.0193339+o*.119192+a*.9503041,h=f=>f>.008856?Math.pow(f,1/3):7.787*f+16/116,u=h(c/.95047),g=h(s),p=h(d/1.08883);return{L:116*g-16,a:500*(u-g),b:200*(g-p)}}function On(e,t){let r=Math.sqrt(e.a*e.a+e.b*e.b),n=Math.sqrt(t.a*t.a+t.b*t.b),i=(r+n)/2,o=.5*(1-Math.sqrt(Math.pow(i,7)/(Math.pow(i,7)+Math.pow(25,7)))),a=e.a*(1+o),c=t.a*(1+o),s=Math.sqrt(a*a+e.b*e.b),d=Math.sqrt(c*c+t.b*t.b),h=(U,Y)=>{if(U===0&&Y===0)return 0;let ee=Math.atan2(Y,U)*180/Math.PI;return ee<0&&(ee+=360),ee},u=h(a,e.b),g=h(c,t.b),p=t.L-e.L,f=d-s,m;s*d===0?m=0:Math.abs(g-u)<=180?m=g-u:g-u>180?m=g-u-360:m=g-u+360;let b=2*Math.sqrt(s*d)*Math.sin(m*Math.PI/360),A=(e.L+t.L)/2,M=(s+d)/2,T;s*d===0?T=u+g:Math.abs(u-g)<=180?T=(u+g)/2:u+g<360?T=(u+g+360)/2:T=(u+g-360)/2;let E=1-.17*Math.cos((T-30)*Math.PI/180)+.24*Math.cos(2*T*Math.PI/180)+.32*Math.cos((3*T+6)*Math.PI/180)-.2*Math.cos((4*T-63)*Math.PI/180),L=30*Math.exp(-Math.pow((T-275)/25,2)),I=2*Math.sqrt(Math.pow(M,7)/(Math.pow(M,7)+Math.pow(25,7))),z=(A-50)*(A-50),te=1+.015*z/Math.sqrt(20+z),W=1+.045*M,ce=1+.015*M*E,N=-Math.sin(2*L*Math.PI/180)*I,j=p/te,H=f/W,X=b/ce;return Math.sqrt(j*j+H*H+X*X+N*H*X)}function _i(e){let t=e.length;if(t===0)return[];let r=e[0].length;if(r<t)throw new RangeError("assignment requires at least as many columns as rows");let n=new Float64Array(t+1),i=new Float64Array(r+1),o=new Int32Array(r+1),a=new Int32Array(r+1);for(let s=1;s<=t;s++){o[0]=s;let d=0,h=new Float64Array(r+1).fill(Number.MAX_VALUE),u=new Uint8Array(r+1);do{u[d]=1;let g=o[d],p=Number.MAX_VALUE,f=0;for(let m=1;m<=r;m++){if(u[m])continue;let b=e[g-1][m-1]-n[g]-i[m];b<h[m]&&(h[m]=b,a[m]=d),h[m]<p&&(p=h[m],f=m)}for(let m=0;m<=r;m++)u[m]?(n[o[m]]+=p,i[m]-=p):h[m]-=p;d=f}while(o[d]!==0);do{let g=a[d];o[d]=o[g],d=g}while(d!==0)}let c=new Array(t).fill(0);for(let s=1;s<=r;s++)o[s]>0&&o[s]<=t&&(c[o[s]-1]=s-1);return c}function Bi(e,t,r=hr){return pr(e,t,r)?.targets??null}function pr(e,t,r=hr){if(e.length===0)return null;let n=[],i=null;for(let a of r){let c=new Map(a.entries),s=new Set(a.ambiguousColors??[]);if(!e.every(h=>c.has(V(h))||s.has(V(h))))continue;if(e.some(h=>s.has(V(h))))return null;let d=e.map(h=>c.get(V(h)));if(!d.some(h=>h===void 0)){if(new Set(d).size!==d.length||i&&d.some((h,u)=>h!==i[u]))return null;i=d,n.push(a.id),n.push(...a.aliases??[])}}if(!i)return null;let o=new Set(t);return i.every(a=>o.has(a))?{targets:i,paletteIDs:n.sort()}:null}function Gi(e,t){let r=[...new Map(t.map(o=>[V(o),o])).values()],n=[],i=new Set;for(let o of e){let a=null,c=1/0,s=!1;for(let d of r){let h=(o.r-d.r)**2+(o.g-d.g)**2+(o.b-d.b)**2;h<c?(a=d,c=h,s=!1):h===c&&(s=!0)}if(!a||c>48||s||i.has(V(a)))return null;n.push(a),i.add(V(a))}return n}function Fi(e,t){if(!t?.isIndexed||!t.palette)return null;let r=Gi(e,t.palette);return r?pr(r,Array.from({length:16},(n,i)=>i)):null}var An=new WeakSet;function Qi(e){return An.has(e)}function Vi(e){let t=Ut(e,"pngMetadata"),r=[137,80,78,71,13,10,26,10];(t.length<8||!r.every((o,a)=>t[a]===o))&&k("pngMetadata","invalidSignature"),t.length<33&&k("pngMetadata","truncatedChunk");let n=o=>t[o]*16777216+(t[o+1]<<16)+(t[o+2]<<8)+t[o+3];String.fromCharCode(...t.subarray(12,16))!=="IHDR"&&k("pngMetadata","invalidChunkOrder",{chunk:String.fromCharCode(...t.subarray(12,16))}),n(8)!==13&&k("pngMetadata","invalidHeader");let i=4294967295;for(let o=12;o<29;o++){i^=t[o];for(let a=0;a<8;a++)i=i&1?3988292384^i>>>1:i>>>1}return(i^4294967295)>>>0!==n(29)&&k("pngMetadata","invalidChunkChecksum",{chunk:"IHDR"}),En(t,16)}function En(e,t){let r=s=>e[s]*16777216+(e[s+1]<<16)+(e[s+2]<<8)+e[s+3],n=r(t),i=r(t+4),o=e[t+8],a=e[t+9],c={0:[1,2,4,8,16],2:[8,16],3:[1,2,4,8],4:[8,16],6:[8,16]};return(!n||!i||n>2147483647||i>2147483647||!c[a]?.includes(o)||e[t+10]!==0||e[t+11]!==0||e[t+12]>1)&&k("pngMetadata","invalidHeader"),{width:n,height:i,bitDepth:o,colorType:a,interlaceMethod:e[t+12]}}function Wi(e){let t=Ut(e,"pngMetadata"),r=[137,80,78,71,13,10,26,10],n=(u,g)=>k("pngMetadata",u,g===void 0?{}:{chunk:g});(t.length<8||!r.every((u,g)=>t[g]===u))&&n("invalidSignature");let i=u=>t[u]*16777216+(t[u+1]<<16)+(t[u+2]<<8)+t[u+3],o=(u,g)=>{let p=4294967295;for(let f=u;f<g;f++){p^=t[f];for(let m=0;m<8;m++)p=p&1?3988292384^p>>>1:p>>>1}return(p^4294967295)>>>0},a=8,c=null,s=null,d=null,h=!1;for(;a<t.length;){t.length-a<12&&n("truncatedChunk");let u=i(a),g=a+8,p=g+u;(u>2147483647||u>t.length-a-12)&&n("truncatedChunk");let f=Array.from(t.subarray(a+4,g));(!f.every(b=>b>=65&&b<=90||b>=97&&b<=122)||f[2]&32)&&n("invalidChunkType");let m=String.fromCharCode(...f);if(!c&&m!=="IHDR"&&n("invalidChunkOrder",m),m==="IHDR"&&u!==13&&n("invalidHeader"),m==="PLTE"&&(u===0||u>768||u%3)&&n("invalidPalette"),m==="tRNS"&&(u===0||u>256)&&n("invalidTransparency"),m==="IEND"&&u!==0&&n("invalidChunkOrder",m),["IHDR","PLTE","tRNS","IEND"].includes(m)&&o(a+4,p)!==i(p)&&n("invalidChunkChecksum",m),m==="IHDR")(c||a!==8)&&n("invalidChunkOrder",m),c=En(t,g);else if(m==="PLTE"){(h||s||d)&&n("invalidChunkOrder",m),([0,4].includes(c.colorType)||c.colorType===3&&u/3>2**c.bitDepth)&&n("invalidPalette"),s=[];for(let b=g;b<p;b+=3)s.push(Object.freeze({r:t[b],g:t[b+1],b:t[b+2]}))}else if(m==="tRNS")(h||d)&&n("invalidChunkOrder",m),c.colorType===3?(!s||u>s.length)&&n("invalidTransparency"):c.colorType===0?u!==2&&n("invalidTransparency"):c.colorType===2?u!==6&&n("invalidTransparency"):n("invalidTransparency"),d=Array.from(t.subarray(g,p));else if(m==="IDAT")c.colorType===3&&!s&&n("invalidPalette"),h=!0;else if(m==="IEND"){h||n("missingImageData");let b=c.colorType===3,A=b?[...d??[],...new Array(s.length-(d?.length??0)).fill(255)]:null,M=null;b&&[16,17].includes(s.length)&&pt.every((E,L)=>V(E)===V(s[L]))&&(s.length===16?M="sixteenColors":d?.length===17&&d.slice(0,16).every(E=>E===255)&&d[16]===0&&(M="sixteenColorsAndTransparency"));let T=Object.freeze({...c,palette:s&&Object.freeze(s),transparencyBytes:d&&Object.freeze(d),isIndexed:b,paletteEntryCount:s?.length??null,indexedPaletteAlpha:A&&Object.freeze(A),hasPartialPaletteTransparency:A?.some(E=>E!==0&&E!==255)??!1,canonicalPaletteLayout:M,declaresCanonicalC64Palette:M!==null});return An.add(T),T}else f[0]&32||n("unsupportedCriticalChunk",m);a=p+4}n("missingEnd")}var Te=new WeakMap,Ee=new WeakMap,Ae=new WeakMap,we=new WeakMap,Xe=new WeakMap,mr=e=>Object.freeze(e.map(Ge)),Ze=e=>Object.freeze(e.map(t=>Object.freeze({sourceColor:Ge(t.sourceColor),targetIndex:t.targetIndex}))),Wr=new Map(pt.map((e,t)=>[V(e),t])),qi=hr.find(e=>e.id==="pepto-default").entries,Tn=[[...qi].sort((e,t)=>e[1]-t[1]).map(([e])=>Dt({r:e>>16,g:e>>8&255,b:e&255})),pt.map(e=>Dt(e))],Bt=Array.from({length:16},(e,t)=>t),Xi=class{constructor(e){Te.set(this,e),je.set(this,"decoded"),Object.freeze(this)}get width(){return Te.get(this).width}get height(){return Te.get(this).height}get rowBytes(){return this.width*4}get colorSpace(){return Te.get(this).colorSpace}get alphaMode(){return Te.get(this).alphaMode}get rgba(){return new Uint8Array(Te.get(this).rgba)}};function Je({width:e,height:t,rgba:r,colorSpace:n="sRGB",alphaMode:i="straight"}){let o=an(e,t),a=Ut(r);o!==a.length&&k("preparation","invalidRGBACount",{expected:o,actual:a.length});let c=new Uint8Array(a);if(o!==c.length&&k("preparation","invalidRGBACount",{expected:o,actual:c.length}),["sRGB","deviceRGB"].includes(n)||k("preparation","invalidColorSpace"),["straight","premultiplied"].includes(i)||k("preparation","invalidAlphaMode"),i==="premultiplied")for(let s=0;s<o;s+=4)[0,1,2].some(d=>c[s+d]>c[s+3])&&k("preparation","invalidPremultipliedPixel",{offset:s});return new Xi({width:e,height:t,rgba:c,colorSpace:n,alphaMode:i})}function ft(e){return Te.has(e)?e:Je(e)}function $i(e,{stoppingAfter:t=Number.MAX_SAFE_INTEGER}={}){let r=Ut(e,"mapping");r.length%4&&k("mapping","invalidRGBACount",{expected:Math.floor(r.length/4)*4,actual:r.length}),(!Number.isSafeInteger(t)||t<0)&&k("mapping","invalidScanLimit");let n=new Set,i=[];for(let o=0;o<r.length;o+=4){let a=r[o+3];if(a===0)continue;a!==255&&k("mapping","partiallyTransparentPixel",{alpha:a});let c={r:r[o],g:r[o+1],b:r[o+2]},s=V(c);if(!n.has(s)&&(n.add(s),i.push(Ge(c)),i.length>t))return Object.freeze({colors:Object.freeze(i),exceededLimit:!0})}return i.length||k("mapping","noPixels"),Object.freeze({colors:Object.freeze(i),exceededLimit:!1})}function Ki(e,t=null){let r=mr(e).slice(),n=[];if(!t?.isIndexed||!t.palette)return Object.freeze(r);let i=(o,a)=>(o.r-a.r)**2+(o.g-a.g)**2+(o.b-a.b)**2;for(let o of t.palette){let a=-1,c=Number.MAX_VALUE;for(let s=0;s<r.length;s++){let d=i(r[s],o);d<c&&(c=d,a=s)}a>=0&&c<=48&&n.push(r.splice(a,1)[0])}return Object.freeze([...n,...r])}function Cn(e,t=Bt){if(!e.length)return Object.freeze([]);let r=Bi(e,t);if(r)return Ze(e.map((o,a)=>({sourceColor:o,targetIndex:r[a]})));let n=e.map(o=>Dt(o)),i=null;for(let o of Tn){let a=n.map(d=>t.map(h=>On(d,o[h]))),c=_i(a),s=0;for(let d=0;d<a.length;d+=1)s+=a[d][c[d]];(i===null||s<i.cost)&&(i={cost:s,assignment:c})}return Ze(e.map((o,a)=>({sourceColor:o,targetIndex:t[i.assignment[a]]})))}var Hi=22;function Yi(e){let t=0;for(let{sourceColor:r,targetIndex:n}of e){let i=Dt(r);t=Math.max(t,Math.min(...Tn.map(o=>On(i,o[n]))))}return t}function Zi(e){return e.sourcePaletteRecognition.isRecognized||Yi(e.proposedMappings)<=Hi}var Mn=class{constructor(e,t){e.length||k("mapping","noPixels"),e.length>16&&k("mapping","tooManyColors",{count:e.length,maximum:16});let r=new Set;for(let a of e){let c=V(a);r.has(c)&&k("mapping","duplicateSourceColor",{sourceColor:a}),r.add(c)}let n=rr(e,t),i=e.map(a=>n.get(V(a))),o=Bt.filter(a=>!i.includes(a));we.set(this,{colors:e,targets:i,unused:o,initialTargets:[...i],initialUnused:[...o]}),je.set(this,"mapping"),Object.freeze(this)}get sourceColors(){return we.get(this).colors}get mappings(){let e=we.get(this);return Ze(e.colors.map((t,r)=>({sourceColor:t,targetIndex:e.targets[r]})))}get usedTargetIndices(){return Uint8Array.from(we.get(this).targets).sort()}get unusedTargetIndices(){return Uint8Array.from(we.get(this).unused)}get targetPaletteIndices(){let e=we.get(this);return Uint8Array.from([...e.targets,...e.unused])}get targetPalette(){return Object.freeze(Array.from(this.targetPaletteIndices,e=>pt[e]))}targetIndexFor(e){let t=we.get(this),r=t.colors.findIndex(n=>V(n)===V(Ge(e)));return r<0?null:t.targets[r]}sourceColorAssignedTo(e){let t=we.get(this),r=t.targets.indexOf(e);return r<0?null:t.colors[r]}assign(e,t){(!Number.isInteger(t)||t<0||t>15)&&k("mapping","invalidTargetIndex",{targetIndex:t});let r=we.get(this),n=Ge(e),i=r.colors.findIndex(a=>V(a)===V(n));if(i<0&&k("mapping","missingSourceColor",{sourceColor:n}),r.targets[i]===t)return;let o=r.targets.indexOf(t);if(o>=0)[r.targets[i],r.targets[o]]=[r.targets[o],r.targets[i]];else{let a=r.unused.indexOf(t),c=r.targets[i];r.targets[i]=t,r.unused[a]=c}}swap(e,t){let r=we.get(this),n=a=>{let c=Ge(a),s=r.colors.findIndex(d=>V(d)===V(c));return s<0&&k("mapping","missingSourceColor",{sourceColor:c}),s},i=n(e),o=n(t);[r.targets[i],r.targets[o]]=[r.targets[o],r.targets[i]]}replaceMappings(e){let t=we.get(this),r=rr(t.colors,e),n=t.colors.map(a=>r.get(V(a))),i=new Set(n),o=[...t.unused.filter(a=>!i.has(a)),...t.targets.filter(a=>!i.has(a))];t.targets=n,t.unused=o}resetToInitialMappings(){let e=we.get(this);e.targets=[...e.initialTargets],e.unused=[...e.initialUnused]}};function Ji({sourceColors:e,mappings:t}){return new Mn(mr(e),t)}var eo=class{constructor(e){Ee.set(this,e),je.set(this,"prepared"),Object.freeze(this)}get sourceImage(){return Ee.get(this).sourceImage}get pngMetadata(){return Ee.get(this).metadata}get sourceColors(){return Ee.get(this).colors}get sourceColorCount(){return this.sourceColors.length}get status(){return Ee.get(this).status}get sourcePaletteRecognition(){return Ee.get(this).recognition}get proposedMappings(){return Ee.get(this).mappings}get transparentPixelMask(){return new Uint8Array(Ee.get(this).mask)}get hasTransparency(){return Ee.get(this).mask.includes(1)}get proposedTargetPalette(){return this.makeMappingState().targetPalette}get canonicalImage(){return this.status==="alreadyCanonical"?this.accept().indexedImage:null}makeMappingState(){return new Mn(this.sourceColors,this.proposedMappings)}accept(e=this.proposedMappings){let t=we.has(e)?e.mappings:e,r=Ee.get(this),n=rr(r.colors,t),i=Te.get(r.sourceImage),o=new Uint8Array(i.width*i.height);for(let c=0;c<o.length;c++){if(r.mask[c])continue;let s=c*4,d=i.rgba[s]<<16|i.rgba[s+1]<<8|i.rgba[s+2],h=n.get(d);h===void 0&&k("mapping","missingSourceColor",{sourceColor:Ge({r:i.rgba[s],g:i.rgba[s+1],b:i.rgba[s+2]})}),o[c]=h}let a=Ze(r.colors.map(c=>({sourceColor:c,targetIndex:n.get(V(c))})));return new to({...r,prepared:this,mappings:a,indices:o,usesProposedMapping:a.every((c,s)=>c.targetIndex===r.mappings[s].targetIndex)})}},to=class{constructor(e){Ae.set(this,e),je.set(this,"accepted"),Object.freeze(this)}get sourceImage(){return Ae.get(this).sourceImage}get pngMetadata(){return Ae.get(this).metadata}get sourceColors(){return Ae.get(this).colors}get preparedImport(){return Ae.get(this).prepared}get acceptedMappings(){return Ae.get(this).mappings}get sourcePaletteRecognition(){return Ae.get(this).recognition}get usesProposedMapping(){return Ae.get(this).usesProposedMapping}get indexedImage(){let e=Ae.get(this);return Object.freeze({width:e.sourceImage.width,height:e.sourceImage.height,indices:new Uint8Array(e.indices)})}get transparentPixelMask(){return new Uint8Array(Ae.get(this).mask)}get hasTransparency(){return Ae.get(this).mask.includes(1)}get usedCanonicalIndices(){return Uint8Array.from(this.acceptedMappings.map(e=>e.targetIndex)).sort()}get unusedCanonicalIndices(){let e=new Set(this.usedCanonicalIndices);return Uint8Array.from(Bt.filter(t=>!e.has(t)))}canonicalPreview(){let e=Ae.get(this),t=new Uint8Array(e.indices.length*4);for(let r=0;r<e.indices.length;r++){if(e.mask[r])continue;let n=pt[e.indices[r]],i=r*4;t[i]=n.r,t[i+1]=n.g,t[i+2]=n.b,t[i+3]=255}return Je({width:e.sourceImage.width,height:e.sourceImage.height,rgba:t,colorSpace:"deviceRGB",alphaMode:"premultiplied"})}};function gr(e,{metadata:t=null,diagnosticColorLimit:r=256,limits:n=_e}={}){ze(e.width,e.height,n),(!Number.isSafeInteger(r)||r<16)&&k("preparation","invalidDiagnosticColorLimit",{limit:r});let i=ft(e),o=Te.get(i),a;try{a=$i(o.rgba,{stoppingAfter:r})}catch(f){throw f.code==="noPixels"&&k("preparation","noVisiblePixels"),f.code==="partiallyTransparentPixel"&&k("preparation",f.code,f.details),f}a.exceededLimit&&k("preparation","tooManyColors",{count:Object.freeze({kind:"exceeds",value:r}),maximum:16}),a.colors.length>16&&k("preparation","tooManyColors",{count:Object.freeze({kind:"exact",value:a.colors.length}),maximum:16}),t!==null&&!Qi(t)&&k("preparation","invalidPNGMetadata");let c=t,s=Ki(a.colors,c),d=s.every(f=>Wr.has(V(f))),h=d?null:Fi(s,c)??pr(s,Bt),u=Object.freeze({kind:d?"canonical":h?"known":"inferred",isRecognized:d||h!==null,paletteIDs:Object.freeze(h?[...h.paletteIDs]:[])}),g=d?Ze(s.map(f=>({sourceColor:f,targetIndex:Wr.get(V(f))}))):h?Ze(s.map((f,m)=>({sourceColor:f,targetIndex:h.targets[m]}))):Cn(s),p=new Uint8Array(o.width*o.height);for(let f=0;f<p.length;f++)p[f]=o.rgba[f*4+3]===0?1:0;return new eo({sourceImage:i,metadata:c,colors:s,mappings:g,mask:p,status:d?"alreadyCanonical":"needsMapping",recognition:u})}function qr(e){let t=Te.get(ft(e));if(t.width<3)return null;let r=0,n=0,i=0,o=0;for(let a=0;a<t.height;a++)for(let c=0;c<t.width-1;c++){let s=(a*t.width+c)*4,d=s+4,h=[0,1,2,3].every(u=>t.rgba[s+u]===t.rgba[d+u]);c%2===0?(n++,h&&r++):(o++,h&&i++)}return r/n-i/o}function In(e,t){let r=ft(e),n=ft(t);if(r.width!==n.width||r.height!==n.height||r.colorSpace!==n.colorSpace||r.alphaMode!==n.alphaMode)return null;let i=qr(r),o=qr(n);return i===null||o===null||Math.abs(i-o)<.02?null:i>o?0:1}function ro({evenColumns:e,oddColumns:t,limits:r=_e}){let n=Te.get(ft(e)),i=Te.get(ft(t));(n.width!==i.width||n.height!==i.height)&&k("relatedPhase","mismatchedDimensions"),(n.colorSpace!==i.colorSpace||n.alphaMode!==i.alphaMode)&&k("relatedPhase","incompatiblePixelFormat"),ze(n.width,n.height,r);let o=new Uint8Array(n.rgba);for(let a=0;a<n.height;a++)for(let c=1;c<n.width;c+=2){let s=(a*n.width+c)*4;o.set(i.rgba.subarray(s,s+4),s)}return Je({width:n.width,height:n.height,rgba:o,colorSpace:n.colorSpace,alphaMode:n.alphaMode})}var no=class{constructor(e){Xe.set(this,e),je.set(this,"relatedPrepared"),Object.freeze(this)}get phaseA(){return Xe.get(this).phaseA}get phaseB(){return Xe.get(this).phaseB}get intent(){return Xe.get(this).intent}get evenColumnPhase(){return Xe.get(this).evenColumnPhase}get phaseOnlyColors(){return Xe.get(this).phaseOnlyColors}accept(e=this.intent.makeMappingState()){we.has(e)||k("mapping","invalidMappingState");let t=this.intent.accept(e),r=Array.from(t.unusedCanonicalIndices),n=new Set(this.phaseOnlyColors.map(V)),i=Xe.get(this).matchingPaletteMappings?.filter(h=>n.has(V(h.sourceColor))),o=i?.every(h=>r.includes(h.targetIndex))?i:Cn(this.phaseOnlyColors,r),a=Ze([...t.acceptedMappings,...o]),c=new Map(a.map(h=>[V(h.sourceColor),h.targetIndex])),s=h=>h.accept(h.sourceColors.map(u=>({sourceColor:u,targetIndex:c.get(V(u))}))),d=Object.freeze({intent:t,phaseA:s(this.phaseA),phaseB:s(this.phaseB),evenColumnPhase:this.evenColumnPhase,sharedMappings:a,phaseOnlyMappings:o});return je.set(d,"relatedAccepted"),d}};function Rn({phaseA:e,phaseB:t,evenColumnPhase:r="phaseB",limits:n=_e}){(!Ee.has(e)||!Ee.has(t))&&k("relatedPhase","invalidPreparedImport"),["phaseA","phaseB"].includes(r)||k("relatedPhase","invalidPhaseRole");let i=r==="phaseA"?e:t,o=r==="phaseA"?t:e,a=ro({evenColumns:i.sourceImage,oddColumns:o.sourceImage,limits:n}),c=new Map([...e.sourceColors,...t.sourceColors].map(u=>[V(u),u]));c.size>16&&k("relatedPhase","tooManySourceColors",{count:c.size,maximum:16});let s=gr(a,{limits:n}),d=new Set(s.sourceColors.map(V)),h=mr([...c.values()].filter(u=>!d.has(V(u))).sort((u,g)=>u.r-g.r||u.g-g.g||u.b-g.b));return new no({phaseA:e,phaseB:t,intent:s,evenColumnPhase:r,phaseOnlyColors:h})}var y=Math.fround,br=3.141592502593994,me=Float32Array.from({length:256},(e,t)=>y(t/255));function Sn(e){let t=Math.round(e);return t-e===.5&&t%2!==0?t-1:t}function He(e){return e>0?e<1?Sn(y(e*255)):255:0}function io(e){return{radius:y(e.radius),tubeGamma:y(e.crtGamma),spotSize:y(e.spotSize),spotGrowth:y(e.spotGrowth),maskStrength:y(e.maskStrength),maskBrightBoost:y(e.maskBrightBoost),halation:y(e.halation),blurWidth:y(e.blurWidth),rasterBloom:y(e.rasterBloom),overscan:1}}function zn(e){let t=y(y(Math.round(e.brightness*1e3))*y(.001)),r=y(y(Math.round(e.contrast*1e3))*y(.001)),n=null;if(t!==1||r!==1){let s=y(.00392156862745098);n=Uint8Array.from({length:256},(d,h)=>{let u=y(h*s),g=Math.min(Math.max(y(y(y(u*r)+t)-1),0),1);return Math.trunc(y(g*255))})}let i=e.saturation===1?null:y(e.saturation);if(!n&&i===null)return null;let[o,a,c]=[y(.299),y(.587),y(.114)];return(s,d,h,u,g)=>{if(n&&([s,d,h]=[n[s],n[d],n[h]]),i===null){u[g]=s,u[g+1]=d,u[g+2]=h;return}let[p,f,m]=[me[s],me[d],me[h]],b=y(y(y(p*o)+y(f*a))+y(m*c));u[g]=He(y(b+y(y(p-b)*i))),u[g+1]=He(y(b+y(y(f-b)*i))),u[g+2]=He(y(b+y(y(m-b)*i)))}}function oo(e){if(e<960)return null;let t=y(500/e),r=y(40/e),n=y(t-y(.5*r)),i=y(t+y(.5*r)),o=Math.max(0,y(i-.5)),a=[y(y(i+n)-y(y(o*o)/y(i-n)))],c=y(2*br);for(let s=1;s<=7;s++){let d=y(c*s),h=y(y(Math.cos(y(d*n)))-y(Math.cos(y(d*Math.min(i,.5)))));a.push(y(y(2*h)/y(y(d*d)*y(i-n))))}return Float32Array.from(a)}function ao(e,t,r){return[y(e),y(y(t)/y(.75))].map(n=>{let i=y(y(r*n)/320),o=Array.from({length:9},(c,s)=>y(Math.exp(y(y(-(s*s)/i)/i)))),a=0;for(let c=1;c<=8;c++)a=y(a+o[c]);return o.push(y(1/y(1+y(2*a)))),Float32Array.from(o)})}function so(e,t){let r=[],n=e,i=t,o=y(1/(e*t));do{n=Math.trunc((n+7)/8),i=Math.trunc((i+7)/8),o=y(o*64);let a=n===1&&i===1;r.push({width:n,height:i,gain:a?o:1})}while(n>1||i>1);return r}function co(e){let t=y(1/e),r=y(.04),n=(i,o)=>He(y(Math.pow(y(y(Math.pow(i,e))+y(r*y(Math.pow(o,e)))),t)));return{redGreen:Uint8Array.from({length:256},(i,o)=>n(me[o],me[o])),blue:Uint8Array.from({length:256},(i,o)=>n(me[o],me[o&252]))}}function lo(e){return Float32Array.from(me,t=>y(Math.pow(t,e)))}var l=Math.fround,Xr=l(1-2**-24),Et=(e,t)=>Number.isNaN(e)?t:Number.isNaN(t)?e:Math.max(e,t),Nt=(e,t)=>Number.isNaN(e)?t:Number.isNaN(t)?e:Math.min(e,t),jn=e=>Nt(Et(e,0),1),st=(e,t)=>t<e?t:e;function Pn(e,t){let{width:r,height:n}=e,i=zn(t),o=new Uint8Array(r*n*3);if(e.rgba){let{rgba:a}=e;for(let c=0,s=0;s<o.length;c+=4,s+=3)i?i(a[c],a[c+1],a[c+2],o,s):[o[s],o[s+1],o[s+2]]=[a[c],a[c+1],a[c+2]]}else{let a=new Uint8Array(48);pt.forEach(({r:c,g:s,b:d},h)=>{i?i(c,s,d,a,h*3):a.set([c,s,d],h*3)});for(let c=0,s=0;c<e.indices.length;c++,s+=3){let d=e.indices[c]*3;o[s]=a[d],o[s+1]=a[d+1],o[s+2]=a[d+2]}}return{width:r,height:n,rgb:o}}function uo(e){let t=Pn({width:16,height:1,indices:Uint8Array.from({length:16},(r,n)=>n)},e);return Array.from({length:16},(r,n)=>({r:t.rgb[n*3],g:t.rgb[n*3+1],b:t.rgb[n*3+2]}))}function fo({width:e,height:t,rgb:r},n){let i=new Uint8Array(r.length);for(let o=0;o<t;o++){let a=o*e;for(let c=0;c<e;c++)for(let s=0;s<3;s++){let d=u=>u<0||u>=e?0:me[r[(a+u)*3+s]],h=l(d(c)*n[0]);for(let u=1;u<=7;u++)h=l(h+l(d(c-u)*n[u])),h=l(h+l(d(c+u)*n[u]));i[(a+c)*3+s]=He(h)}}return{width:e,height:t,rgb:i}}function ho(e){let t=e;for(let r of so(e.width,e.height)){let n=t,i=l(r.gain/64),o=new Uint8Array(r.width*r.height*3);for(let a=0;a<r.height;a++)for(let c=0;c<r.width;c++)for(let s=0;s<3;s++){let d=0;for(let u=a*8;u<Math.min(a*8+8,n.height);u++)for(let g=c*8;g<Math.min(c*8+8,n.width);g++)d+=n.rgb[(u*n.width+g)*3+s];let h=Sn(l(d*i));o[(a*r.width+c)*3+s]=Math.min(h,255)}t={width:r.width,height:r.height,rgb:o}}return l(l(l(me[t.rgb[0]]+me[t.rgb[1]])+me[t.rgb[2]])/3)}function po({width:e,height:t,rgb:r},n){let{redGreen:i,blue:o}=co(n),a=new Uint8Array(r.length);for(let c=0;c<r.length;c+=3)a[c]=i[r[c]],a[c+1]=i[r[c+1]],a[c+2]=o[r[c+2]];return{width:e,height:t,rgb:a}}function $r({width:e,height:t,rgb:r},n,i,o){let a=lo(o),c=l(1/o),s=new Uint8Array(r.length);for(let d=0;d<t;d++)for(let h=0;h<e;h++)for(let u=0;u<3;u++){let g=0;for(let p=-8;p<=8;p++){let f=n?h:Math.min(Math.max(h+p,0),e-1),m=n?Math.min(Math.max(d+p,0),t-1):d;g=l(g+l(a[r[(m*e+f)*3+u]]*i[Math.abs(p)]))}s[(d*e+h)*3+u]=He(l(Math.pow(l(g*i[9]),c)))}return{width:e,height:t,rgb:s}}var Kr=new WeakMap;function vr(e,t){let r=io(t),n=JSON.stringify([t.brightness,t.contrast,t.saturation,t.crtGamma,t.blurWidth]),i=Kr.get(e);if(i?.key!==n){let o=r.tubeGamma,a=Pn(e,t),c=oo(a.width),s=c?fo(a,c):a,[d,h]=ao(a.width,a.height,r.blurWidth),u=po(s,o),g=$r($r(u,!1,d,o),!0,h,o);i={key:n,image:u,blur:g,meanBrightness:ho(s)},Kr.set(e,i)}return{parameters:r,image:i.image,blur:i.blur,meanBrightness:i.meanBrightness}}var Pt=2,ht=l(.75);function Hr(e,t,r){let n=Et(l(Math.sqrt(l(l(e*e)+l(t*t)))),l(1e-5)),i=l(l(Math.sin(l(n/r)))/n),o=l(1-l(Math.cos(l(n/r)))),a=l(l(Pt/r)+o);return[l(l(Pt*l(e*i))/a),l(l(Pt*l(t*i))/a)]}function Ln(e,t){let r=l(1-l(e.rasterBloom*l(t-.5))),n=Hr(.5,0,e.radius)[0],i=Hr(0,l(.5*ht),e.radius)[1],o=l(l(2*n)/1),a=l(l(2*i)/ht),c=a>=o?a:o,s=l(e.spotSize+e.spotGrowth),d=l(s/l(1+l(Math.exp(l(-1/l(s*s))))));return{rasterBloom:r,stretch:c,beamNorm:d}}function mo(e,t,r,n,i,o,a,c){let s=l(l(e+.5)/r),d=l(l(t+.5)/n);if(!i){c[0]=l(l(l(s-.5)/o.overscan)+.5),c[1]=l(l(l(d-.5)/o.overscan)+.5);return}let h=o.radius,u=Pt,g=l(l(l(s-.5)*1)*a),p=l(l(l(d-.5)*ht)*a),f=l(l(l(g*g)+l(p*p))+l(u*u)),m=l(-2*l(l(h*u)+l(u*u))),b=l(l(u*u)+l(l(2*h)*u)),A=l(l(l(-m)-l(Math.sqrt(l(l(m*m)-l(l(4*f)*b)))))/l(2*f)),M=l(l(A*g)/h),T=l(l(A*p)/h),E=Et(Math.abs(l(h*l(Math.acos(l(Math.sqrt(l(1-l(l(M*M)+l(T*T))))))))),l(1e-5)),L=l(Math.sin(l(E/h)));c[0]=l(l(l(l(M*E)/L)/1)+.5),c[1]=l(l(l(l(T*E)/L)/ht)+.5)}function go(e,t){let r=l(.01),n=l(st(e,l(1-e))*1),i=l(st(t,l(1-t))*ht),o=l(r-st(n,r)),a=l(r-st(i,r));return jn(l(l(r-l(Math.sqrt(l(l(o*o)+l(a*a)))))*1e3))}function St(e){let t=Et(Math.abs(l(e*br)),l(1e-5));return l(l(l(2*l(Math.sin(t)))*l(Math.sin(l(t*.5))))/l(t*t))}var Yr=e=>Math.trunc(Nt(Et(e,-1e6),1e6));function dt({parameters:e,image:t,blur:r,meanBrightness:n},i,o,a){let{rasterBloom:c,stretch:s,beamNorm:d}=Ln(e,n),h=e.tubeGamma,{spotSize:u,spotGrowth:g,halation:p,maskStrength:f,maskBrightBoost:m}=e,b=l(e.blurWidth/320),A=l(1-l(f*l(1-m))),M=l(A+l(l(1-A)*.5)),T=l(M/.5),E=l(1-f),L=l(f*m),I=l(.0031308),z=l(12.92),te=l(1.055),W=l(.055),ce=l(1/l(2.4)),N=l(.1749),j=t.width,H=t.height,X=l(H),U=new Uint8Array(o*a*4).fill(255),Y=o+o%2,ee=new Float32Array(Y*2),re=new Float32Array(Y*2),Z=new Float32Array(Y*2),D=[0,0],G=[0,0,0,0],ae=[[0,0,0],[0,0,0],[0,0,0]],ye=[0,0,0],ge=[0,0,0],Ce=(B,F,x)=>{for(let S=0;S<3;S++){let ne=0;for(let ue=0;ue<4;ue++){let ve=B-1+ue,le=ve>=0&&F>=0&&ve<j&&F<H?me[t.rgb[(F*j+ve)*3+S]]:0;ne=l(ue===0?le*G[0]:ne+l(le*G[ue]))}x[S]=l(Math.pow(jn(ne),h))}},Qe=(B,F)=>{let x=l(B/F);return l(l(d*l(Math.exp(l(-x*x))))/F)},Le=(B,F,x)=>{let S=l(u+l(g*l(Math.pow(x,3)))),ne=l(l(l(Qe(B,S)+Qe(l(B+F),S))/3)+l(Qe(l(B-F),S)/3));return l(x*ne)},Ve=(B,F,x)=>me[r.rgb[(F*r.width+B)*3+x]],he=(B,F)=>B<=0?0:B>=F-1?F-1:Math.trunc(B),We=B=>{let F=l(Math.exp(l(-B*B)));return l(l(l((B<0?-.5:.5)*l(Math.sqrt(l(1-F))))*l(1+l(N*F)))+.5)},be=B=>B<I?l(z*B):l(l(te*l(Math.pow(B,ce)))-W);for(let B=0;B<a;B+=2){for(let F=0;F<2;F++)for(let x=0;x<Y;x++){let S=F*Y+x;mo(x,B+F,o,a,i,e,s,D),ee[S]=D[0],re[S]=D[1],Z[S]=l(l(l(l(D[1]-.5)*c)+.5)*X)}for(let F=0;F<2&&B+F<a;F++)for(let x=0;x<o;x++){let S=F*Y+x,ne=F*Y+(x&-2),ue=l(Z[ne+1]-Z[ne]),ve=l(Z[Y+x]-Z[x]),le=((B+F)*o+x)*4,xe=ee[S],fe=re[S];if(!Number.isFinite(xe)||!Number.isFinite(fe)){U[le]=0,U[le+1]=0,U[le+2]=0;continue}let Me=l(l(Math.abs(ue)+Math.abs(ve))/3),pe=go(xe,fe),Oe=l(l(l(xe-.5)*c)+.5),Ie=l(l(l(fe-.5)*c)+.5),qe=l(l(Oe*j)-.5),w=l(l(Ie*H)-0),O=Math.floor(qe),C=Math.floor(w),P=Nt(l(qe-O),Xr),_=Nt(l(w-C),Xr),K=Yr(O),J=Yr(C);G[0]=St(l(1+P)),G[1]=St(P),G[2]=St(l(1-P)),G[3]=St(l(2-P));let ke=l(l(l(G[0]+G[1])+G[2])+G[3]);for(let ie=0;ie<4;ie++)G[ie]=l(G[ie]/ke);let qt=l(_-.5);Ce(K,J,ae[0]),Ce(K,J-1,ae[1]),Ce(K,J+1,ae[2]);let Rr=l(l(Oe*r.width)-.5),Sr=l(l(Ie*r.height)-.5),Xt=Math.floor(Rr),$t=Math.floor(Sr),zr=l(Rr-Xt),Zn=l(Sr-$t),jr=he(Xt,r.width),Pr=he(l(Xt+1),r.width),Lr=he($t,r.height),kr=he(l($t+1),r.height),Jn=l(l(st(Oe,l(1-Oe))*1)/b),ei=l(l(st(Ie,l(1-Ie))*ht)/b),ti=l(We(Jn)*We(ei)),ri=l(pe*c);for(let ie=0;ie<3;ie++){let Be=l(l(Le(qt,Me,ae[0][ie])+Le(l(qt+1),Me,ae[1][ie]))+Le(l(qt-1),Me,ae[2][ie])),rt=Ve(jr,Lr,ie),Kt=Ve(Pr,Lr,ie),Ct=Ve(jr,kr,ie),ii=Ve(Pr,kr,ie),Dr=l(rt+l(l(Kt-rt)*zr)),oi=l(Ct+l(l(ii-Ct)*zr));ge[ie]=l(Math.pow(l(Dr+l(l(oi-Dr)*Zn)),h)),Be=l(Be+l(l(l(ge[ie]*ti)-Be)*p)),ye[ie]=l(Be*ri)}let ni=(x&1)===0;for(let ie=0;ie<3;ie++){let Be=ye[ie],rt=l(l(E*Be)+l(l(L*Be)*Be)),Kt=l(l(T*Be)-l(l(l(1/.5)-1)*rt)),Ct=ie===1===ni?0:1;U[le+ie]=He(be(l(rt+l(l(Kt-rt)*Ct))))}}}return{width:o,height:a,rgba:U}}function bo(e,{settings:t,width:r,height:n,deviceScale:i}){let o=vr(e,t);if(i===1)return dt(o,t.curvature,r,n);let a=dt(o,t.curvature,r*i,n*i),c=null;return{width:r,height:n,device:a,get rgba(){return c??=dt(o,t.curvature,r,n),c.rgba}}}var tr=Object.freeze({presetMaximum:1,shareOverOne:.001,mean:.03});function vo(e,t){if(e.length!==t.length)return{maximum:1/0,shareOverOne:1,mean:1/0};let r=0,n=0,i=0;for(let a=0;a<e.length;a+=4){let c=0;for(let s=0;s<3;s++){let d=Math.abs(e[a+s]-t[a+s]);c=Math.max(c,d),i+=d}r=Math.max(r,c),c>1&&(n+=1)}let o=e.length/4;return{maximum:r,shareOverOne:n/o,mean:i/(o*3)}}function wo(e,t){return pi(t)?e.maximum<=tr.presetMaximum:e.shareOverOne<=tr.shareOverOne&&e.mean<=tr.mean}var De=Math.fround,yo=`#version 300 es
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

const float PI = ${br};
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
}`,Ne=Object.freeze({image:11,blur:12,unitValues:13});function xo(e){let{gl:t}=e,r=null,n=!1;function i(){e.prepare();let s=e.program(yo,Ne);t.uniform1ui(s.uniforms.zero,0);let d=e.texture(Ne.unitValues);return e.upload(Ne.unitValues,d,t.R32F,256,1,t.RED,t.FLOAT,me),{generation:e.generation,limit:e.limit,final:s,unitValues:d,image:e.texture(Ne.image),blur:e.texture(Ne.blur),planes:null}}function o(s,d){if(s.planes?.image===d.image&&s.planes?.blur===d.blur)return;let{width:h,height:u}=d.image;e.upload(Ne.image,s.image,t.RGB8UI,h,u,t.RGB_INTEGER,t.UNSIGNED_BYTE,d.image.rgb),e.upload(Ne.blur,s.blur,t.RGB8UI,h,u,t.RGB_INTEGER,t.UNSIGNED_BYTE,d.blur.rgb),s.planes={image:d.image,blur:d.blur}}function a(s,d,h,u){r?.generation!==e.generation&&(r=i());let g=r,{image:p}=s;if([p.width,p.height,h,u].some(z=>z>g.limit)||!e.fit(h,u))return!1;for(let[z,te]of[[Ne.image,g.image],[Ne.blur,g.blur],[Ne.unitValues,g.unitValues]])t.activeTexture(t.TEXTURE0+z),t.bindTexture(t.TEXTURE_2D,te);o(g,s);let{parameters:f}=s,{rasterBloom:m,stretch:b,beamNorm:A}=Ln(f,s.meanBrightness),{maskStrength:M,maskBrightBoost:T}=f,E=De(1-De(M*De(1-T))),L=De(E+De(De(1-E)*.5)),I=g.final.uniforms;t.useProgram(g.final.program),t.uniform2i(I.imageSize,p.width,p.height),t.uniform2i(I.outputSize,h,u),t.uniform1i(I.curvature,d?1:0);for(let z of["radius","tubeGamma","spotSize","spotGrowth","halation","overscan"])t.uniform1f(I[z],f[z]);return t.uniform1f(I.rasterBloom,m),t.uniform1f(I.stretch,b),t.uniform1f(I.beamNorm,A),t.uniform1f(I.blurScale,De(f.blurWidth/320)),t.uniform1f(I.darkGain,De(1-M)),t.uniform1f(I.boost,De(M*T)),t.uniform1f(I.brightGain,De(L/.5)),t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,h,u),t.drawArrays(t.TRIANGLES,0,3),!t.isContextLost()}function c(s){if(n||!e.usable)return null;try{return s()}catch(d){if(d instanceof ut)return r=null,n=!0,null;throw d}}return{get usable(){return!n&&e.usable},draw(s,d,h,u,g){return c(()=>a(d,h,u,g)?(e.copy(s,u,g),!0):!1)??!1},read(s,d,h,u){return c(()=>a(s,d,h,u)?e.read(h,u):null)}}}function Oo(){let r=new Uint8Array(4e3);for(let o=0;o<1e3;o++){let a=o%40,c=Math.floor(o/40);r.set([a*6&255,c*10&255,(a+c)*13&255,255],o*4)}let n={width:40,height:25,rgba:r};return[[n,{curvature:!0},75,51],[n,{curvature:!1,saturation:1.6},80,50],[n,{curvature:!0,maskStrength:.6,maskBrightBoost:.25,spotSize:.38,spotGrowth:.2,rasterBloom:.04,halation:.2,blurWidth:3.5,radius:2.2,crtGamma:2.8,brightness:.9,contrast:1.15,saturation:.7},113,75]].map(([o,a,c,s])=>({picture:o,settings:fn(a),width:c,height:s}))}function Ao(e){return Oo().map(({picture:t,settings:r,width:n,height:i})=>{let o=vr(t,r),a=dt(o,r.curvature,n,i).rgba,c=e.read(o,r.curvature,n,i),s=c?vo(a,c):null;return{width:n,height:i,curvature:r.curvature,difference:s,passes:s!==null&&wo(s,r)}})}var xt,wt;function Eo(){if(xt===void 0){let e=yn();xt=e?xo(e):null}return xt}function To(){if(wt===void 0){wt=!1;try{let e=Eo();wt=!!(e&&Ao(e).every(t=>t.passes))}catch{wt=!1}}return wt&&xt?.usable?xt:null}function Co(e,{settings:t,width:r,height:n,deviceScale:i}){let o=To();if(!o)return null;let a=vr(e,t),c={width:r*i,height:n*i},s=null,d=null;return{width:r,height:n,get rgba(){return s??=dt(a,t.curvature,r,n),s.rgba},device:{...c,draw(h){if(o.draw(h,a,t.curvature,c.width,c.height))return!0;d??=dt(a,t.curvature,c.width,c.height);let u=h.createImageData(c.width,c.height);return u.data.set(d.rgba),h.putImageData(u,0,0),!1}}}}var Ot=new WeakMap;function Fe(e){if(e?.aborted)throw new se("pngAdapter","aborted")}function ir(e,t,r=()=>{}){if(!t)return e;let n,i=new Promise((o,a)=>{n=()=>{r(),a(new se("pngAdapter","aborted"))},t.addEventListener("abort",n,{once:!0}),t.aborted&&n()});return Promise.race([e,i]).finally(()=>t.removeEventListener("abort",n))}var Mo=class{constructor(e,t){Ot.set(this,{bytes:e,metadata:t}),Object.freeze(this)}get metadata(){return Ot.get(this).metadata}get bytes(){return new Uint8Array(Ot.get(this).bytes)}};async function Io(e,{signal:t,limits:r=_e}={}){if(Fe(t),Ot.has(e))return ze(e.metadata.width,e.metadata.height,r),e;let n;if(typeof Blob<"u"&&e instanceof Blob){let o=new Uint8Array(await ir(e.slice(0,33).arrayBuffer(),t));Fe(t);let a=Vi(o);ze(a.width,a.height,r),n=new Uint8Array(await ir(e.arrayBuffer(),t))}else if(e instanceof ArrayBuffer)n=new Uint8Array(e.slice(0));else if(e instanceof Uint8Array)n=new Uint8Array(e);else throw new se("pngAdapter","invalidPNGInput");Fe(t);let i=Wi(n);return ze(i.width,i.height,r),new Mo(n,i)}async function kn(e,{signal:t,limits:r=_e}={}){let n=await Io(e,{signal:t,limits:r});if(Fe(t),typeof document>"u"||typeof Image>"u")throw new se("pngAdapter","browserUnavailable");let i=new Image,o=URL.createObjectURL(new Blob([Ot.get(n).bytes],{type:"image/png"})),a;try{i.src=o;try{await ir(i.decode(),t,()=>{i.src=""})}catch(u){throw u instanceof se?u:new se("pngAdapter","unreadableImage")}Fe(t);let c=i.naturalWidth,s=i.naturalHeight;ze(c,s,r),a=document.createElement("canvas"),a.width=c,a.height=s;let d=a.getContext("2d",{willReadFrequently:!0,colorSpace:"srgb"});if(!d)throw new se("pngAdapter","imageConversionFailed");d.imageSmoothingEnabled=!1,d.drawImage(i,0,0);let h=Je({width:c,height:s,rgba:d.getImageData(0,0,c,s).data,colorSpace:"sRGB",alphaMode:"straight"});return Fe(t),Object.freeze({image:h,metadata:n.metadata})}finally{i.src="",URL.revokeObjectURL(o),a&&(a.width=0,a.height=0)}}async function Dn(e,{signal:t,limits:r=_e,diagnosticColorLimit:n=256}={}){if(Fe(t),!Number.isSafeInteger(n)||n<16)throw new se("preparation","invalidDiagnosticColorLimit",{limit:n});let i=await kn(e,{signal:t,limits:r});Fe(t);let o=gr(i.image,{metadata:i.metadata,limits:r,diagnosticColorLimit:n});return Fe(t),o}var it=new WeakMap,Nn=class{constructor(e){it.set(this,e),je.set(this,"picture"),Object.freeze(this)}get kind(){return it.get(this).kind}get width(){return it.get(this).width}get height(){return it.get(this).height}get preparedImport(){return it.get(this).prepared??null}};function Ro(e){return it.get(e)}function So(e){let{width:t,height:r,alphaMode:n}=e,i=e.rgba,o=new Uint8Array(i.length),a=new Uint8Array(i.length);for(let c=0;c<i.length;c+=4){let s=i[c+3];o[c+3]=a[c+3]=s;for(let d=c;d<c+3;d++)n==="premultiplied"?(a[d]=i[d],o[d]=s?Math.round(i[d]*255/s):0):(o[d]=i[d],a[d]=Math.round(i[d]*s/255))}return new Nn({kind:"rgb",width:t,height:r,straight:o,premultiplied:a})}function Gt(e,{metadata:t=null,limits:r,diagnosticColorLimit:n=256}={}){let i=je.get(e)==="decoded"?e:Je(e);try{let o=gr(i,{metadata:t,limits:r,diagnosticColorLimit:n});if(Zi(o))return new Nn({kind:"c64",width:i.width,height:i.height,prepared:o})}catch(o){if(!(o instanceof se)||!["tooManyColors","partiallyTransparentPixel"].includes(o.code))throw o}return So(i)}async function wr(e,{signal:t,limits:r,diagnosticColorLimit:n=256}={}){let i=await kn(e,{signal:t,limits:r});if(t?.aborted)throw new se("pngAdapter","aborted");return Gt(i.image,{metadata:i.metadata,limits:r,diagnosticColorLimit:n})}function $(e,t={},r){let n=new se("controller",e,t);return r!==void 0&&(n.cause=r),n}function Se(e,t){try{return t()}catch(r){throw r instanceof se?r:$(e,{},r)}}function Un(e,t){if(!e||typeof e!="object"||Array.isArray(e))throw $("invalidOptions");for(let r of Object.keys(e))if(!t.includes(r))throw $("invalidOptions",{key:r})}function Zr(e){return Se("invalidOutput",()=>_t(e))}var yr=Object.freeze(["auto","vice","crt-geom-deluxe"]),xr="auto";function ct(e,t){return e!=="auto"?e:t==="rgb"?"crt-geom-deluxe":"vice"}function Or(e,t="vice"){return t==="crt-geom-deluxe"?uo(zt(e)).map(({r,g:n,b:i})=>Uint8ClampedArray.of(r,n,i)):Ui(ar(e,e.chipRevision))}function Jr(e){if(!["pixels","display"].includes(e))throw $("invalidMode");return e}function en(e){if(!yr.includes(e))throw $("invalidRenderer");return e}function tn(e){return Se("invalidPixelAspect",()=>At(e)),e}function rn(e){if(typeof e!="boolean")throw $("invalidAspectCorrection");return e}function nn(e){if(!Number.isSafeInteger(e)||e<1)throw $("invalidDeviceScale");return e}function on(e){if(typeof e!="number"||!Number.isFinite(e)||e<1)throw $("invalidPhaseDuration");return e}function zo(e){if(e!==void 0){if(je.get(e)==="mapping"&&(e=e.mappings),!Array.isArray(e))throw $("invalidMapping");return Se("invalidMapping",()=>e.map(t=>({sourceColor:Ge(t.sourceColor),targetIndex:t.targetIndex})))}}function jo(e){Un(e,["mapping","signal","limits","diagnosticColorLimit"]);let{signal:t,diagnosticColorLimit:r=256}=e;if(t!==void 0&&(!t||typeof t.aborted!="boolean"||typeof t.addEventListener!="function"||typeof t.removeEventListener!="function"))throw $("invalidSignal");if(t?.aborted)throw $("aborted");if(ze(1,1,e.limits),!Number.isSafeInteger(r)||r<16)throw $("invalidOptions",{key:"diagnosticColorLimit"});return{signal:t,mapping:zo(e.mapping),limits:e.limits===void 0?void 0:{...e.limits},diagnosticColorLimit:r}}function Po(e,{mapping:t,limits:r}){if(t!==void 0)throw $("invalidMapping",{reason:"notC64Art"});let{width:n,height:i,straight:o,premultiplied:a}=Ro(e);return ze(n,i,r),{kind:"still",pictureKind:"rgb",values:{},images:{intent:Object.freeze({width:n,height:i,rgba:a})},straight:Object.freeze({width:n,height:i,rgba:o}),frameKey:null,displayFrames:{}}}async function Lo(e,{mapping:t,limits:r,diagnosticColorLimit:n},i){let o=je.get(e),a,c=!1;if(o!=="picture"&&o!=="prepared"&&o!=="accepted"&&o!=="relatedAccepted"&&o!=="relatedPrepared"){if(o==="decoded"||e&&typeof e=="object"&&"rgba"in e)e=Se("invalidInput",()=>Gt(e,{limits:r,diagnosticColorLimit:n}));else if(typeof Blob<"u"&&e instanceof Blob||e instanceof Uint8Array||e instanceof ArrayBuffer)e=await wr(e,{signal:i,limits:r,diagnosticColorLimit:n});else throw $("invalidInput");o="picture"}if(o==="picture"){if(e.kind==="rgb")return Po(e,{mapping:t,limits:r});e=e.preparedImport,o="prepared"}if(o==="accepted"||o==="relatedAccepted"){if(t!==void 0)throw $("invalidMapping",{reason:"acceptedInputAlreadyMapped"});a=e,c=o==="relatedAccepted"}else if(o==="relatedPrepared"){let h=t===void 0?void 0:Ji({sourceColors:e.intent.sourceColors,mappings:t});a=e.accept(h),c=!0}else a=e.accept(t);let s=c?{intent:a.intent,phaseA:a.phaseA,phaseB:a.phaseB}:{intent:a},d={};for(let[h,u]of Object.entries(s)){let g=u.indexedImage;ze(g.width,g.height,r),d[h]=g}return{kind:c?"related":"still",pictureKind:"c64",values:s,images:d,frameKey:null,displayFrames:{}}}function _n(e={}){Un(e,["canvas","settings","output","mode","aspectCorrection","playing","phaseDurationMilliseconds","deviceScale","webgl","renderer","pixelAspect"]);let t=Se("invalidSettings",()=>ot(e.settings)),r=en(e.renderer===void 0?xr:e.renderer),n=tn(e.pixelAspect===void 0?ur:e.pixelAspect),i=Zr(e.output===void 0?or:e.output),o=Jr(e.mode===void 0?"display":e.mode),a=rn(e.aspectCorrection===void 0?!0:e.aspectCorrection),c=e.playing===void 0?!0:e.playing;if(typeof c!="boolean")throw $("invalidPlaying");let s=on(e.phaseDurationMilliseconds===void 0?20:e.phaseDurationMilliseconds),d=nn(e.deviceScale===void 0?1:e.deviceScale),h=e.webgl===void 0?!0:e.webgl;if(typeof h!="boolean")throw $("invalidOptions",{key:"webgl"});if(typeof document>"u"||!document.createElement)throw $("browserUnavailable");let u=e.canvas===void 0?document.createElement("canvas"):e.canvas,g=u?.ownerDocument?.defaultView?.HTMLCanvasElement;if(!g||!(u instanceof g))throw $("invalidCanvas");let p=Se("contextUnavailable",()=>u.getContext("2d",{willReadFrequently:!1}));if(!p)throw $("contextUnavailable");let f=u.ownerDocument.defaultView;if(!f?.requestAnimationFrame||!f.cancelAnimationFrame)throw $("browserUnavailable");let m=new EventTarget,b=null,A=null,M=!1,T="phaseA",E=!1,L=0,I=null,z=null,te=0,W=()=>{if(E)throw $("disposed")},ce=()=>!E&&b?.kind==="related"&&o==="display"&&c,N=()=>Object.freeze({hasImage:b!==null,sourceKind:b?.kind??null,pictureKind:b?.pictureKind??null,renderer:r,activeRenderer:b?ct(r,b.pictureKind):null,pixelAspect:n,settings:t,output:i,mode:o,aspectCorrection:a,playing:c,phase:b?.kind==="related"&&o==="display"?T:null,phaseDurationMilliseconds:s,loading:I!==null,animating:z!==null,accelerated:M,disposed:E});function j(w,O={}){m.dispatchEvent(new CustomEvent(w,{detail:Object.freeze({...O,state:N()})}))}function H(){z!==null&&f.cancelAnimationFrame(z),z=null}function X(){ce()&&z===null&&(z=f.requestAnimationFrame(Qe))}function U(){H(),te=f.performance.now(),X()}let Y=()=>({settings:t,output:i,mode:o,aspectCorrection:a,deviceScale:d,renderer:r,pixelAspect:n}),ee=(w,O)=>w.pictureKind==="rgb"?At(O.pixelAspect):Pe;function re({width:w,height:O},C){if(C.deviceScale===1)return 1;let P=_e,_=w*C.deviceScale,K=O*C.deviceScale;return _<=P.maximumDimension&&K<=P.maximumDimension&&_*K<=P.maximumPixelCount?C.deviceScale:1}function Z(w,O,C){let P=dr(C.output,O,C.aspectCorrection,ee(w,C));return sn(P.width,P.height),P}function D(w,O){let C=w.images.intent,{width:P,height:_}=Z(w,C,O),K=ct(O.renderer,w.pictureKind);if(w.pictureKind==="rgb"){let J=K==="crt-geom-deluxe"?zn(zt(O.settings)):null;return ui(w.straight,{width:P,height:_,adjust:J})}return li(C,{palette:Or(O.settings,K),width:P,height:_,transparentPixels:w.values.intent.transparentPixelMask})}function G(w,O,C){let P=ee(w,C),_=Z(w,O,C),K=re(_,C);if(ct(C.renderer,w.pictureKind)==="crt-geom-deluxe"){let ke={settings:zt(C.settings),width:_.width,height:_.height,deviceScale:K};return h&&Co(O,ke)||bo(O,ke)}let J={settings:Ur(C.settings),chipRevision:C.settings.chipRevision,output:C.output,aspectCorrection:C.aspectCorrection,deviceScale:K,pixelAspect:P};return h&&Di(O,J)||Ni(O,J)}function ae(w,O){let C=ct(O.renderer,w?.pictureKind),P=C==="vice"?{chipRevision:O.settings.chipRevision,...Ur(O.settings)}:zt(O.settings);return JSON.stringify([O.mode,O.output,O.aspectCorrection,C,P,w?.pictureKind==="rgb"?At(O.pixelAspect):null,O.mode==="display"?O.deviceScale:null])}function ye(w,O){return ae(w,{...O,mode:"display"})}function ge(w,O,C){let P=w.kind==="related"&&O.mode==="display"?C:"intent";if(O.mode==="pixels")return Se("renderFailed",()=>D(w,O));let _=ye(w,O);if(w.frameKey===_&&w.displayFrames[P])return w.displayFrames[P];let K=Se("renderFailed",()=>G(w,w.images[P],O));return w.frameKey!==_&&(w.frameKey=_,w.displayFrames={}),w.displayFrames[P]=K,K}function Ce(w){let O=w.device??w,C=null;O.draw||(C=p.createImageData(O.width,O.height),C.data.set(O.rgba)),u.width=O.width,u.height=O.height,C?(p.putImageData(C,0,0),M=!1):M=O.draw(p),A=w}function Qe(w){if(z=null,!!ce())try{let O=Math.max(0,w-te),C=Math.floor(O/s);if(C>0&&(te+=C*s),C%2===1){let P=T==="phaseA"?"phaseB":"phaseA",_=ge(b,Y(),P);Ce(_),T=P,X(),j("render",{reason:"phase"})}else X()}catch(O){c=!1,H(),j("statechange"),j("error",{error:O instanceof se?O:$("renderFailed",{},O)})}}function Le(w){if(W(),w.id!==L)throw $("superseded");if(w.abort.signal.aborted)throw $("aborted")}async function Ve(w,O={}){W();let C=jo(O),P=I,_={id:++L,abort:new AbortController};I=_,P?.abort.abort();let K=()=>_.abort.abort();C.signal?.addEventListener("abort",K,{once:!0}),j("statechange");try{Le(_);let J=await Lo(w,C,_.abort.signal);Le(_);let ke=ge(J,Y(),"phaseA");return Le(_),Ce(ke),b=J,T="phaseA",I=null,U(),j("render",{reason:"source"}),j("statechange"),u}catch(J){throw E?$("disposed"):_.id!==L?$("superseded"):_.abort.signal.aborted?$("aborted"):J instanceof se?J:$("renderFailed",{},J)}finally{C.signal?.removeEventListener("abort",K),I===_&&(I=null,j("statechange"))}}let he=(w,O)=>Object.keys(w).every(C=>w[C]===O[C]);function We(w){return ae(b,w)!==ae(b,Y())}function be(w,O){W();let C=Y(),P={...C,...w};if(Object.keys(P).every(J=>J==="settings"?he(t,P.settings):P[J]===C[J]))return u;let _=b&&We(P)?ge(b,P,T):null;_&&Se("renderFailed",()=>Ce(_));let K=o!==P.mode;return{settings:t,output:i,mode:o,aspectCorrection:a,deviceScale:d,renderer:r,pixelAspect:n}=P,K&&U(),_&&j("render",{reason:O}),j("statechange"),u}function B(w){if(!w||typeof w!="object"||Array.isArray(w))throw $("invalidSettings");return w}function F(w){W(),B(w);let O=Se("invalidSettings",()=>ot({...t,...w}));return be({settings:O},"settings")}function x(w={}){W(),B(w);let O=Se("invalidSettings",()=>ot(w));return be({settings:O},"settings")}function S(){return W(),be({settings:ot()},"settings")}function ne(w){return W(),be({output:Zr(w)},"output")}function ue(w){return W(),be({mode:Jr(w)},"mode")}function ve(w){return W(),be({deviceScale:nn(w)},"devicePixelRatio")}function le(w){return W(),be({renderer:en(w)},"renderer")}function xe(w){return W(),be({pixelAspect:tn(w)},"pixelAspect")}function fe(w){return W(),be({aspectCorrection:rn(w)},"aspectCorrection")}function Me(){W(),c||(c=!0,U(),j("statechange"))}function pe(){W(),c&&(c=!1,H(),j("statechange"))}function Oe(w){W(),s=on(w),U(),j("statechange")}function Ie(){if(W(),!A)throw $("noImage");return{width:A.width,height:A.height,rgba:new Uint8ClampedArray(A.rgba)}}function qe(){E||(E=!0,c=!1,L++,I?.abort.abort(),I=null,H(),b=null,A=null,j("statechange"))}return Object.freeze({get canvas(){return u},get state(){return N()},get frameSize(){return A?{width:A.width,height:A.height}:null},get sourceSize(){let w=b?.images.intent;return w?{width:w.width,height:w.height}:null},get sourcePalette(){if(!b||b.pictureKind!=="c64")return null;let w=Array(16).fill(null);for(let O of Object.values(b.values))for(let{sourceColor:C,targetIndex:P}of O.acceptedMappings)w[P]??=Uint8ClampedArray.of(C.r,C.g,C.b);return w},setImage:Ve,updateSettings:F,replaceSettings:x,resetSettings:S,setOutput:ne,setMode:ue,setAspectCorrection:fe,setDeviceScale:ve,setRenderer:le,setPixelAspect:xe,play:Me,pause:pe,setPhaseDuration:Oe,readback:Ie,dispose:qe,addEventListener:m.addEventListener.bind(m),removeEventListener:m.removeEventListener.bind(m)})}var Bn="0.3.0";function Ar(e){return je.get(e)}var Gn={brightness:'<svg viewBox="-177.003 -1377.001 1554.003 1554.001" aria-hidden="true"><path transform="scale(1 -1)" d=" M 1347 550 L 1174.857 550 Q 1159.2843 368.575 1041.824 228.884 L 1163.562 107.147 Q 1169.29946 101.41003 1171.34067 93.672 Q 1173.38188 85.93397 1171.34067 78.1957 Q 1169.29946 70.45743 1163.562 64.72 L 1135.279 36.437 Q 1126.528 27.68675 1114.0652 27.68675 Q 1101.6025 27.68675 1092.853 36.437 L 971.113 158.174 Q 831.422 40.718 649.998 25.145 L 649.998 -147 Q 649.998 -159.375 641.1855 -168.1875 Q 632.373 -177 619.998 -177 L 579.998 -177 Q 567.623 -177 558.8105 -168.1875 Q 549.998 -159.375 549.998 -147 L 549.998 25.145 Q 368.575 40.7177 228.884 158.176 L 107.144 36.436 Q 98.39375 27.68575 85.9309 27.68575 Q 73.468 27.68575 64.717 36.436 L 36.434 64.719 Q 27.68375 73.46925 27.68375 85.9321 Q 27.68375 98.395 36.434 107.146 L 158.174 228.887 Q 40.718 368.577 25.144 550 L -147.003 550 Q -159.378 550 -168.1905 558.8125 Q -177.003 567.625 -177.003 580 L -177.003 620 Q -177.003 632.375 -168.1905 641.1875 Q -159.378 650 -147.003 650 L 25.144 650 Q 40.717 831.425 158.174 971.115 L 36.432 1092.855 Q 27.68175 1101.606 27.68175 1114.0687 Q 27.68175 1126.5315 36.432 1135.281 L 64.716 1163.566 Q 68.15706 1167.00736 72.46622 1169.16664 Q 76.77538 1171.32592 81.35224 1171.96696 Q 85.9291 1172.608 90.50602 1171.96696 Q 95.08294 1171.325921 99.39228 1169.16664 Q 103.70162 1167.007359 107.14298 1163.566 L 228.88398 1041.824 Q 368.57298 1159.282 549.99798 1174.855 L 549.99798 1347.001 Q 549.99798 1359.376 558.81048 1368.1885 Q 567.62298 1377.001 579.99798 1377.001 L 619.99798 1377.001 Q 632.37298 1377.001 641.18548 1368.1885 Q 649.99798 1359.376 649.99798 1347.001 L 649.99798 1174.855 Q 831.42098 1159.2824 971.11498 1041.826 L 1092.85298 1163.566 Q 1097.1492 1167.86296 1102.76283 1170.10307 Q 1108.37645 1172.34318 1114.06523 1172.34318 Q 1119.75401 1172.34318 1125.36803 1170.10307 Q 1130.98204 1167.86296 1135.279 1163.566 L 1163.564 1135.281 Q 1167.86022 1130.98478 1170.09995 1125.37115 Q 1172.33968 1119.75753 1172.33968 1114.06875 Q 1172.33968 1108.37997 1170.09995 1102.76595 Q 1167.86022 1097.15194 1163.564 1092.85498 L 1041.824 971.11698 Q 1159.284 831.42698 1174.857 649.99998 L 1347 649.99998 Q 1359 649.99998 1368 640.99998 Q 1377 631.99998 1377 619.99998 L 1377 579.99998 Q 1377 567.99998 1368 558.99998 Q 1359 549.99998 1347 549.99998 Z M 600 1027 Q 513.1279 1027 434.053 993.1839 Q 354.9783 959.3678 297.804 902.1948 Q 240.6301 845.0218 206.8132 765.9468 Q 172.9963 686.8718 172.9963 599.9978 Q 172.9963 484.0058 230.1376 385.6428 Q 287.2789 287.2801 385.6426 230.1398 Q 484.0063 172.9995 599.9996 172.9996 Q 715.9926 172.9996 814.3556 230.1399 Q 912.7187 287.2802 969.8586 385.6429 Q 1026.9989 484.0055 1026.9989 599.9979 Q 1026.9989 715.9929 969.8585 814.3569 Q 912.7181 912.7209 814.3555 969.8599 Q 715.9927 1026.9998 599.9995 1026.9998 Z "/></svg>',contrast:'<svg viewBox="23 -1177 1154 1154" aria-hidden="true"><path transform="scale(1 -1)" d=" M 600 1177 Q 717 1177 824 1131.5 Q 931 1086 1008.5 1008.5 Q 1086 931 1131.5 824 Q 1177 717 1177 600 Q 1177 483 1131.5 376 Q 1086 269 1008.5 191.5 Q 931 114 824 68.5 Q 717 23 600 23 Q 483 23 376 68.5 Q 269 114 191.5 191.5 Q 114 269 68.5 376 Q 23 483 23 600 Q 23 717 68.5 824 Q 114 931 191.5 1008.5 Q 269 1086 376 1131.5 Q 483 1177 600 1177 Z M 600 173 L 600 1027 Q 484 1027 385.5 970 Q 287 913 230 814.5 Q 173 716 173 600 Q 173 484 230 385.5 Q 287 287 385.5 230 Q 484 173 600 173 Z "/></svg>',saturation:'<svg viewBox="22.999 -1177.001 1154.0018 1154.0006" aria-hidden="true"><path transform="scale(1 -1)" d=" M 1177 600 Q 1177 521.5411 1156.2682 446.732 Q 1135.5364 371.9227 1098.3432 308.657 Q 1061.15 245.3913 1007.8792 192.121 Q 954.6084 138.8507 891.3422 101.6573 Q 828.076 64.4639 753.2662 43.7323 Q 678.456 23.0004 599.9962 23.0004 Q 482.6072 23.0004 375.7552 68.6957 Q 268.9032 114.391 191.6462 191.6477 Q 114.3891 268.9049 68.6942 375.7577 Q 22.9993 482.6105 22.999 600.0007 Q 22.999 717.3907 68.6943 824.2437 Q 114.3896 931.0967 191.6463 1008.3537 Q 268.9034 1085.6109 375.7553 1131.3057 Q 482.6073 1177.001 599.9973 1177.001 Q 717.3883 1177.001 824.2413 1131.3056 Q 931.0943 1085.6102 1008.3523 1008.3526 Q 1085.6098 931.0952 1131.3053 824.2426 Q 1177.0008 717.39 1177.0006 600.0006 Z M 600 702 Q 646.5994 702 679.5497 734.9507 Q 712.5 767.9014 712.5 814.5 Q 712.5 861.099 679.5499 894.0491 Q 646.5998 926.9992 600 927 L 600 1027 Q 484.007 1027 385.643 969.8598 Q 287.2792 912.7196 230.138 814.3568 Q 172.9968 715.994 172.9967 600.0018 Q 172.9967 484.0068 230.1381 385.6428 Q 287.2795 287.2792 385.6431 230.1388 Q 484.0066 172.9989 600.0001 172.9989 L 600.0001 701.9989 Z M 839.232 562.134 Q 801.855 589.9627 755.748 583.2114 Q 709.641 576.4601 681.81 539.083 Q 663.5598 514.5713 660.1583 484.7951 Q 656.7568 455.0189 668.55266 427.4672 Q 680.34846 399.9155 704.86096 381.664 Q 742.23806 353.8354 788.34466 360.5864 Q 834.45126 367.3374 862.28086 404.713 Q 890.11046 442.0892 883.35966 488.1973 Q 876.60886 534.3054 839.23196 562.1341 Z M 599.998 927 Q 553.3998 927 520.4499 894.0495 Q 487.5 861.099 487.5 814.5 Q 487.5 767.901 520.4499 734.9505 Q 553.3998 702 599.998 702 L 600 702 L 600 927 L 599.998 927 Z M 518.186 539.085 Q 490.3578 576.4608 444.251 583.2114 Q 398.1442 589.962 360.767 562.132 Q 323.3907 534.3032 316.6395 488.1965 Q 309.8883 442.0898 337.717 404.715 Q 365.5454 367.337 411.6538 360.5859 Q 457.7622 353.8348 495.138 381.664 Q 532.5151 409.4935 539.2656 455.6004 Q 546.0161 501.7073 518.186 539.085 Z "/></svg>'};var Fn=`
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

.inspector[data-view="original"] :is(.inspector-controls, .inspector-buttons) {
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

    .inspector :is(.inspector-buttons button, label) {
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

`;var Ft=new WeakMap,ko="(min-width: 48rem) and (min-height: 32rem)",Do="(prefers-reduced-motion: reduce)",No=16,Qn=8,Er=.5,Vn=["Black","White","Red","Cyan","Purple","Green","Blue","Yellow","Orange","Brown","Light red","Dark gray","Gray","Light green","Light blue","Light gray"],Xn=[["brightness","Brightness"],["contrast","Contrast"],["saturation","Saturation"]],Uo=Object.freeze({vice:{prefix:"vice",brightness:{min:0,max:200,step:1},contrast:{min:0,max:200,step:1},saturation:{min:0,max:200,step:1},text:e=>`${e}%`},"crt-geom-deluxe":{prefix:"crtGeomDeluxe",brightness:{min:.1,max:2,step:.01},contrast:{min:.1,max:2,step:.05},saturation:{min:0,max:4,step:.01},text:e=>e.toFixed(2)}}),_o=Object.freeze({c64:"PAL C64","amiga-pal":"PAL Amiga","amiga-ntsc":"NTSC Amiga",snes:"SNES","mega-drive":"Mega Drive","neo-geo":"Neo Geo",vga:"VGA"}),Bo=([e,t])=>`
  <div class="inspector-control">
    <label for="${e}">${Gn[e]} ${t}</label>
    <output for="${e}" aria-hidden="true"></output>
    <input type="range" id="${e}" name="vice${t}" min="0" max="200" step="1">
  </div>`,Go=`
  <div class="inspector-bar">
    <h2 class="inspector-filename" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Home"></h2>
    <button type="button" class="inspector-close" aria-label="Close inspector" title="Close">
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      </svg>
    </button>
  </div>
  <dl class="facts">
    <div><dt>Aspect</dt><dd id="inspector-aspect"></dd></div>
    <div id="inspector-original-row"><dt>Original</dt><dd id="inspector-original"></dd></div>
    <div><dt>Rendered</dt><dd id="inspector-rendered"></dd></div>
  </dl>
  <section class="palette" aria-labelledby="inspector-palette-heading">
    <h2 id="inspector-palette-heading"><span>Palette</span><span id="inspector-palette-kind"></span></h2>
    <ul class="palette-colors" role="list"></ul>
  </section>
  <div class="inspector-controls">${Xn.map(Bo).join("")}</div>
  <div class="inspector-buttons">
    <button type="button" id="inspector-crt">Turn off CRT</button>
    <button type="button" id="inspector-reset">Reset</button>
  </div>`,Wn=e=>e?`${e.width}\xD7${e.height}`:"",Fo=([e,t,r])=>`#${(e<<16|t<<8|r).toString(16).padStart(6,"0").toUpperCase()}`;function qn(e,t,r){return Math.round(Math.max(Qn,Math.min(e,r-t-Qn)))}function Qo(e,t){if(!e)return"";let r;try{r=new URL(e,t)}catch{return""}if(["blob:","data:"].includes(r.protocol))return"";let n=r.pathname.split("/").at(-1);try{return decodeURIComponent(n)}catch{return n}}function $n(e,t,{sourceSize:r,defaultLabel:n,localFileName:i}){let o=e.ownerDocument,a=o.defaultView,c=e.shadowRoot,s=a.matchMedia(ko),d=a.matchMedia(Do),h=o.createElement("style");h.textContent=Fn;let u=o.createElement("button");u.className="artwork",u.type="button",u.setAttribute("part","artwork"),u.setAttribute("aria-controls","display-inspector"),u.setAttribute("aria-expanded","false");let g=o.createElement("slot");g.name="original";let p=o.createElement("slot");p.name="caption";let f=o.createElement("aside");f.className="inspector",f.id="display-inspector",f.hidden=!0,f.setAttribute("part","inspector"),f.setAttribute("aria-label","Artwork inspector"),f.innerHTML=Go,t.before(u),u.append(t,g),c.append(h,p,f);let m=x=>f.querySelector(`#${x}`),b=f.querySelector(".inspector-filename"),A=f.querySelector(".inspector-close"),M=m("inspector-crt"),T=m("inspector-aspect"),E=m("inspector-original-row"),L=m("inspector-original"),I=m("inspector-rendered"),z=m("inspector-palette-kind"),te=f.querySelector(".palette"),W=[...f.querySelectorAll(".inspector-control")].map((x,S)=>({key:Xn[S][0],input:x.querySelector("input"),output:x.querySelector("output")})),ce=e.settings,N=Vn.map(()=>{let x=o.createElement("li"),S=o.createElement("span");return S.setAttribute("role","img"),x.append(S),S});f.querySelector(".palette-colors").append(...N.map(x=>x.parentElement));let j=!1,H=!1,X=null,U=null,Y=null,ee={x:0,y:0},re=null;function Z(){let x=g.assignedElements().find(C=>C.localName==="img"),S=!!(x&&e.hasAttribute("original-view")),ne=S&&x.alt||e.alt||n();if(u.title=S?"Click for image details":"Click to adjust display",u.setAttribute("aria-label",`Inspect ${ne}`),u.toggleAttribute("data-original",S),g.hidden=!S,u.disabled=e.state.status!=="ready",u.disabled&&j&&he(!0),!j)return;let ue=S?x.currentSrc||x.src:e.src||e.srcA,ve=Qo(ue,o.baseURI)||i()||ne;b.textContent!==ve&&(b.textContent=ve,b.title=ve);let le=e.state.display,xe=le?.pictureKind==="rgb",fe=xe?le.pixelAspect:"c64",Me=S||!e.aspectCorrection||fe==="square"||fe===1;f.dataset.view=S?"original":"display",T.textContent=Me?"1:1":"True",T.title=Me?"Square pixels":`True Aspect (${_o[fe]??fe} pixels)`;let pe=x?.naturalWidth?{width:x.naturalWidth,height:x.naturalHeight}:r();E.hidden=!pe,L.textContent=Wn(pe);let Oe=Number.parseInt(e.output,10);I.textContent=Wn(S&&pe?{width:pe.width*Oe,height:pe.height*Oe}:e.frameSize),te.hidden=xe;let Ie=e.sourcePalette,qe=S&&Ie,w=qe?Ie:e.displayPalette;z.textContent=qe?"Source":"Normalized";for(let[C,P]of N.entries()){let _=w[C],K=_&&(!Ie||Ie[C]!==null),J=K?Fo(_):"#000000",ke=`${Vn[C]}, ${K?J:"not used"}`;P.className=K?"palette-swatch":"palette-swatch palette-unused",P.style.backgroundColor=J,P.title!==ke&&(P.title=ke,P.setAttribute("aria-label",ke))}M.disabled=d.matches&&e.state.display?.sourceKind==="related",M.textContent=e.mode==="pixels"?"Turn on CRT":"Turn off CRT";let O=Uo[le?.activeRenderer??"vice"];for(let{key:C,input:P,output:_}of W){let K=`${O.prefix}${C[0].toUpperCase()}${C.slice(1)}`;P.name!==K&&Object.assign(P,{name:K,min:O[C].min,max:O[C].max,step:O[C].step});let J=e.settings[K];P.valueAsNumber=J,P.setAttribute("aria-valuetext",O.text(J)),_.textContent=O.text(J)}D()}function D(){if(!j||f.hidden||f.inert||!s.matches)return;let x=u.getBoundingClientRect(),S=Y??{x:x.right+No,y:x.top};ee={x:qn(S.x,f.offsetWidth,o.documentElement.clientWidth),y:qn(S.y,f.offsetHeight,a.innerHeight)},f.style.left=`${ee.x}px`,f.style.top=`${ee.y}px`}function G(){f.hidden=!0,f.inert=!1,f.removeAttribute("popover"),re=null,delete f.dataset.dragging}function ae(){if(j){if(b.tabIndex=s.matches?0:-1,s.matches&&!H){if(f.hidden||f.inert)return;let x=Ce({opacity:a.getComputedStyle(f).opacity},{opacity:0});x?(f.inert=!0,x.onfinish=G):G();return}f.inert&&(X?.cancel(),f.inert=!1),f.hidden=!1,s.matches&&typeof f.showPopover=="function"?f.hasAttribute("popover")||(f.setAttribute("popover","manual"),f.showPopover()):f.removeAttribute("popover"),D()}}function ye(x){Y=x,D(),Y=ee}function ge(){Y=null,D()}function Ce(x,S){return X?.cancel(),X=d.matches||typeof f.animate!="function"?null:f.animate([x,S],{duration:180,easing:"cubic-bezier(0.2, 0.8, 0.2, 1)"}),X}let Qe={opacity:0,transform:"translateY(0.5rem) scale(0.98)"},Le={opacity:1,transform:"none"};function Ve(){if(j||u.disabled)return;let x=Ft.get(o);x&&x!==he&&x(!0,!1),Ft.set(o,he),j=!0,Y=null;let S=u.getBoundingClientRect(),ne=Math.min(S.right,o.documentElement.clientWidth)-Math.max(S.left,0),ue=Math.min(S.bottom,a.innerHeight)-Math.max(S.top,0);H=ne>0&&ue>0&&ne*ue>=S.width*S.height*Er,u.setAttribute("aria-expanded","true"),ae(),Z(),!f.hidden&&!f.inert&&Ce(Qe,Le);let ve=new a.AbortController,{signal:le}=ve;o.addEventListener("keydown",pe=>{pe.key==="Escape"&&!pe.defaultPrevented&&(pe.preventDefault(),he())},{signal:le}),s.addEventListener("change",ae,{signal:le});let xe=new a.ResizeObserver(D);xe.observe(u),xe.observe(f);let fe=new a.IntersectionObserver(pe=>{if(le.aborted)return;let Oe=pe.at(-1).intersectionRatio>=Er;Oe!==H&&(H=Oe,ae())},{threshold:Er});fe.observe(u);let Me=()=>{s.matches&&(fe.takeRecords(),fe.unobserve(u),fe.observe(u),D())};a.addEventListener("resize",Me,{signal:le}),a.addEventListener("scroll",Me,{capture:!0,passive:!0,signal:le}),U=()=>{ve.abort(),xe.disconnect(),fe.disconnect()}}function he(x=!1,S=!0){if(!j&&f.hidden)return;j=!1,U?.(),U=null,u.setAttribute("aria-expanded","false"),S&&f.contains(c.activeElement)&&u.focus({preventScroll:!0});let ne=()=>{G(),Ft.get(o)===he&&Ft.delete(o)};if(x||f.hidden||f.inert)X?.cancel(),ne();else{let ue=Ce(Le,Qe);ue?ue.onfinish=ne:ne()}}let We=new a.AbortController,{signal:be}=We;u.addEventListener("click",()=>j?he():Ve()),A.addEventListener("click",()=>he()),g.addEventListener("slotchange",Z),e.addEventListener("load",Z,{capture:!0,signal:be}),d.addEventListener("change",Z,{signal:be});for(let{input:x}of W)x.addEventListener("input",()=>{e[x.name]=x.valueAsNumber,Z()});m("inspector-reset").addEventListener("click",()=>{let x={...e.settings};for(let{input:S}of W)x[S.name]=ce[S.name];e.settings=x,Z()}),M.addEventListener("click",()=>{e.mode=e.mode==="pixels"?"display":"pixels",Z()}),f.addEventListener("pointerdown",x=>{!j||!s.matches||x.button!==0||x.target.closest("input, button, a, label")||(X?.cancel(),re={pointer:x.pointerId,x:x.clientX-ee.x,y:x.clientY-ee.y},f.setPointerCapture(x.pointerId),f.dataset.dragging="",x.preventDefault())}),f.addEventListener("pointermove",x=>{!j||re?.pointer!==x.pointerId||ye({x:x.clientX-re.x,y:x.clientY-re.y})});let B=x=>{re?.pointer===x.pointerId&&(re=null,delete f.dataset.dragging)};f.addEventListener("pointerup",B),f.addEventListener("pointercancel",B),f.addEventListener("lostpointercapture",B);let F={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};return b.addEventListener("keydown",x=>{let S=F[x.key];if(!j||!s.matches||!S&&x.key!=="Home")return;if(x.preventDefault(),!S){ge();return}let ne=x.shiftKey?40:8;ye({x:ee.x+S[0]*ne,y:ee.y+S[1]*ne})}),b.addEventListener("dblclick",ge),Z(),{update:Z,disconnect(){he(!0,!1),We.abort(),u.before(t),u.remove(),h.remove(),p.remove(),f.remove()}}}var Vo=e=>e[0].toUpperCase()+e.slice(1),Qt=Object.freeze(Object.fromEntries(Object.keys(sr).map(e=>[e==="chipRevision"||e.startsWith("crtGeomDeluxe")?e:`vice${Vo(e)}`,e]))),Kn=Object.freeze(Object.fromEntries(Object.entries(Qt).map(([e,t])=>[e,sr[t]])));function mt(e){return Object.fromEntries(Object.entries(e).map(([t,r])=>[Qt[t],r]))}function gt(e={}){if(e===null||typeof e!="object"||Array.isArray(e))throw new TypeError("settings must be an object");for(let t of Object.keys(e))if(!Object.hasOwn(Qt,t))throw new TypeError(`unknown setting: ${t}`);return Hn(ot(mt(e)))}function Hn(e){return Object.freeze(Object.fromEntries(Object.entries(Qt).map(([t,r])=>[t,e[r]])))}function Vt(e){return Object.freeze({...e,settings:Hn(e.settings)})}var Wo=e=>e.replace(/[A-Z]/g,t=>`-${t.toLowerCase()}`),qo=e=>e[0].toUpperCase()+e.slice(1),et=Object.freeze({"chip-revision":"chipRevision","vice-brightness":"viceBrightness","vice-contrast":"viceContrast","vice-saturation":"viceSaturation","vice-tint":"viceTint","vice-gamma":"viceGamma","vice-blur":"viceBlur","vice-scanline-shade":"viceScanlineShade","vice-odd-line-offset":"viceOddLineOffset","vice-u-only-delay-line":"viceUOnlyDelayLine",...Object.fromEntries(Object.keys(Ye).map(e=>[`crt-geom-deluxe-${Wo(e)}`,`crtGeomDeluxe${qo(e)}`]))}),Xo=Object.freeze({renderer:"renderer","pixel-aspect":"pixelAspect",output:"output",mode:"mode","aspect-correction":"aspectCorrection",playing:"playing","phase-duration":"phaseDurationMilliseconds"}),Tr=Object.freeze({renderer:xr,pixelAspect:ur,output:or,mode:"display",aspectCorrection:!0,playing:!0,phaseDurationMilliseconds:20}),tt=Object.freeze({...et,...Xo});function oe(e,t={},r){let n=new se("component",e,t);return r!==void 0&&(n.cause=r),n}function $o(e){let t=e.trim().toLowerCase();if(t===""||t==="true")return!0;if(t==="false")return!1;throw oe("invalidAttribute")}function Wt(e,t){let r=tt[e];if(!r)throw oe("invalidAttribute",{attribute:e});let n=et[e]?Kn[r]:Tr[r];if(t===null)return n;try{let i=t;if(typeof n=="boolean"&&(i=$o(t)),typeof n=="number"){if(!t.trim())throw Error("empty numeric value");i=Number(t)}if(et[e])gt({[r]:i});else{if(r==="renderer"&&!yr.includes(i))throw Error("invalid renderer");if(r==="pixelAspect")i=i.trim(),/^[a-z]/.test(i)||(i=i?Number(i):NaN),At(i);else if(r==="output")_t(i);else{if(r==="mode"&&!["pixels","display"].includes(i))throw Error("invalid mode");if(r==="phaseDurationMilliseconds"&&(!Number.isFinite(i)||i<1))throw Error("invalid phase duration")}}return i}catch(i){throw oe("invalidAttribute",{attribute:e,value:t},i)}}var Cr="crt-monitor",Ir=Symbol.for("CRTMonitor.crt-monitor.contract"),Ko="1.0.0";function Yn(){let e,t,r=new Promise((n,i)=>{e=n,t=i});return r.catch(()=>{}),{promise:r,resolve:e,reject:t,started:!1,settled:!1}}function Mr(e){if(typeof Blob<"u"){let t=!1;try{Object.getOwnPropertyDescriptor(Blob.prototype,"size").get.call(e),t=!0}catch{}if(t)return e instanceof Blob?e:new Blob([e],{type:e.type})}return e instanceof Uint8Array?new Uint8Array(e):e instanceof ArrayBuffer?e.slice(0):Ar(e)!==void 0?e:e&&typeof e=="object"&&"rgba"in e?(ze(e.width,e.height),Je(e)):e}var Tt=class extends(globalThis.HTMLElement??class{}){static[Ir]=1;static version=Ko;static crtDisplayKitVersion=Bn;static observedAttributes=["src","src-a","src-b","even-column-phase","alt","inspector","original-view",...Object.keys(tt)];#t;#E;#T;#e=null;#n=!1;#C=!1;#r={...Tr,settings:gt()};#i=null;#h=null;#u=null;#p=0;#o=Yn();#m="idle";#d=null;#a=!1;#y=!1;#x="auto";#O;#b=null;#s=null;constructor(){super();let t=this.attachShadow({mode:"open"});t.innerHTML=`<style>
      :host { display:inline-block; max-width:100%; vertical-align:top; }
      :host([hidden]) { display:none; }
      canvas { display:block; width:100%; height:auto; background:var(--crt-monitor-background,transparent); image-rendering:var(--crt-monitor-image-rendering,auto); }
      :host([mode="pixels"]) canvas { image-rendering:var(--crt-monitor-image-rendering,pixelated); }
      [hidden] { display:none; }
      .status { color:var(--crt-monitor-status-color,inherit); font:inherit; padding:0.5em 0; }
    </style><style></style><canvas part="canvas" hidden role="img"></canvas>
    <div class="status" part="status" role="status" aria-live="polite"><slot name="fallback"><span></span></slot></div>`,this.#t=t.querySelector("canvas"),this.#O=t.querySelectorAll("style")[1],this.#E=t.querySelector(".status"),this.#T=t.querySelector("span")}connectedCallback(){if(!this.#n){if(!this.#C){this.#C=!0;for(let t of["settings",...Object.values(tt),"alt","src","srcA","srcB","evenColumnPhase","image"])if(Object.hasOwn(this,t)){let r=this[t];delete this[t],this[t]=r}}this.#n=!0,this.#R(),this.#M(),this.#w(),this.#N(),this.#i?(this.#o.settled&&this.#U(),this.#B(this.#p)):this.#l("idle")}}disconnectedCallback(){this.#P()}adoptedCallback(){this.#P();let t=this.ownerDocument.createElement("canvas");if(t.setAttribute("part","canvas"),t.setAttribute("role","img"),this.#a)try{let r=this.#t.getContext("2d").getImageData(0,0,this.#t.width,this.#t.height);t.width=r.width,t.height=r.height,t.getContext("2d").putImageData(r,0,0)}catch{this.#a=!1}t.hidden=!this.#a,this.#t.replaceWith(t),this.#t=t,this.#w(),this.isConnected&&this.connectedCallback()}#M(){if(this.#e)return;let{settings:t,...r}=this.#r;this.#e=_n({canvas:this.#t,...r,settings:mt(t),deviceScale:this.#I()}),this.#e.addEventListener("render",this.#L),this.#e.addEventListener("error",this.#k)}#I(){let t=this.ownerDocument.defaultView?.devicePixelRatio;return Number.isFinite(t)&&t>1?Math.round(t):1}#R(){this.#S();let t=this.ownerDocument.defaultView;typeof t?.matchMedia=="function"&&Number.isFinite(t.devicePixelRatio)&&(this.#b=t.matchMedia(`(resolution: ${t.devicePixelRatio}dppx)`),this.#b.addEventListener("change",this.#z))}#S(){this.#b?.removeEventListener("change",this.#z),this.#b=null}#z=()=>{if(this.#n){this.#R();try{this.#e?.setDeviceScale(this.#I())}catch(t){this.#c(t)}}};#j(){let t=this.#a?this.#e?.frameSize:null,r=t&&this.#t.width!==t.width?`:host { contain: inline-size; contain-intrinsic-inline-size: ${t.width}px; }`:"";this.#O.textContent!==r&&(this.#O.textContent=r)}#P(){this.#n=!1,this.#s?.disconnect(),this.#s=null,this.#S(),this.#p++,this.#u?.abort(),this.#u=null,this.#e&&(this.#e.removeEventListener("render",this.#L),this.#e.removeEventListener("error",this.#k),this.#e.dispose(),this.#e=null),this.#o.started&&!this.#o.settled&&this.#g(!1,oe("disconnected")),this.#l("disconnected")}#L=t=>{this.#n&&(this.#a=!0,this.#t.hidden=!1,this.#j(),t.detail.reason==="source"&&this.#w(),t.detail.reason!=="phase"&&this.#s?.update(),this.#v("render",{reason:t.detail.reason,canvas:this.#t,state:Vt(t.detail.state)}))};#k=t=>{this.#r={...this.#r,playing:!1},this.#f("playing","false"),this.#c(t.detail.error)};#v(t,r={}){this.dispatchEvent(new CustomEvent(t,{bubbles:!0,composed:!0,detail:Object.freeze({...r,status:this.#m})}))}#w(){let t=this.getAttribute("alt");t===""?(this.#t.setAttribute("aria-hidden","true"),this.#t.removeAttribute("aria-label")):(this.#t.removeAttribute("aria-hidden"),this.#t.setAttribute("aria-label",t??this.#D())),this.#s?.update()}#D(){return this.#e?.state.pictureKind==="rgb"?"Artwork":"C64 artwork"}#N(){!this.#n||!this.ownerDocument.defaultView||(this.hasAttribute("inspector")?this.#s??=$n(this,this.#t,{sourceSize:()=>this.#e?.sourceSize,defaultLabel:()=>this.#D(),localFileName:()=>this.#i?.kind==="image"?this.#i.value?.name:""}):(this.#s?.disconnect(),this.#s=null))}#l(t){this.#m=t,this.setAttribute("aria-busy",t==="loading"?"true":"false");let r={idle:"Choose an image to display.",loading:"Loading image...",error:"Unable to display this image.",disconnected:""};this.#T.textContent=r[t]??"",this.#E.hidden=t==="ready"||t==="disconnected",this.#t.hidden=!this.#a,this.#s?.update()}#c(t){this.#d=t instanceof se?t:oe("displayFailed",{},t),this.#l("error"),this.#v("error",{error:this.#d})}#U(){this.#p++,this.#u?.abort(),this.#u=null,this.#o.started&&!this.#o.settled&&this.#g(!1,oe("superseded")),(this.#o.started||this.#o.settled)&&(this.#o=Yn()),this.#o.started=!0}#g(t,r){let n=this.#o;n.settled||(n.settled=!0,(t?n.resolve:n.reject)(r))}async#V(t,r){if(t.error)throw t.error;let n=t.value,i=null,o;if(t.kind==="urls"&&t.value.some(s=>!s?.trim()))throw oe("incompletePhasePair");if(t.kind==="url"||t.kind==="urls")try{t.kind==="urls"?(o=t.value.map(s=>new URL(s,this.ownerDocument.baseURI).href),i=JSON.stringify(o)):i=new URL(t.value,this.ownerDocument.baseURI).href}catch(s){throw oe("invalidSourceURL",{},s)}if(this.#h?.source===t&&this.#h.url===i)return{prepared:this.#h.prepared,url:i};if(o){let[s,d]=await Promise.all(o.map(async g=>Dn(await this.#_(g,r),{signal:r}))),h=t.role==="auto"?In(s.sourceImage,d.sourceImage):t.role==="phaseA"?0:1,u=Rn({phaseA:s,phaseB:d,evenColumnPhase:h===0?"phaseA":"phaseB"});if(h===null)throw oe("inconclusivePhaseAlignment");return{prepared:u,url:i}}i!==null&&(n=await this.#_(i,r));let a=Ar(n),c;if(["picture","prepared","accepted","relatedPrepared","relatedAccepted"].includes(a))c=n;else if(a==="decoded"||n&&typeof n=="object"&&"rgba"in n)c=Gt(n);else if(typeof Blob<"u"&&n instanceof Blob||n instanceof Uint8Array||n instanceof ArrayBuffer)c=await wr(n,{signal:r});else throw oe("invalidInput");return{prepared:c,url:i}}async#_(t,r){let n;try{n=await this.ownerDocument.defaultView.fetch(t,{signal:r})}catch(i){throw oe("sourceLoadFailed",{url:t},i)}if(!n.ok)throw oe("httpError",{url:t,status:n.status});return Mr(await n.blob())}async#B(t){if(!this.#n||!this.#i)return;let r=new AbortController,n=this.#i,i=this.#e;this.#u=r,this.#d=null,this.#l("loading"),this.#v("loading");let o=()=>this.#n&&t===this.#p&&!r.signal.aborted;try{if(!o())return;let a=await this.#V(n,r.signal);if(!o())return;let c=a.prepared;if(await i.setImage(c,{signal:r.signal}),!o())return;this.#h={source:n,url:a.url,prepared:c},this.#u=null,this.#d=null,this.#l("ready"),this.#g(!0,this.#t),this.#v("ready",{canvas:this.#t,state:Vt(i.state)})}catch(a){if(!o())return;let c=a instanceof se?a:oe("displayFailed",{},a);r.abort(),this.#u=null,this.#g(!1,c),this.#c(c)}}#A(t){this.#U(),this.#i=t,t?this.#n&&this.#B(this.#p):(this.#h=null,this.#e&&(this.#e.dispose(),this.#e=null),this.#t.width=this.#t.height=0,this.#a=!1,this.#j(),this.#g(!1,oe("noSource")),this.#l(this.#n?"idle":"disconnected"),this.#n&&this.#M())}#G(){let t=this.getAttribute("src-a"),r=this.getAttribute("src-b"),n=this.getAttribute("src"),i=n?.trim()?{kind:"url",value:n}:t?.trim()||r?.trim()?{kind:"urls",value:[t,r],role:this.#x}:null;i&&this.#i?.kind===i.kind&&JSON.stringify(this.#i)===JSON.stringify(i)||this.#A(i)}#f(t,r){this.#y=!0;try{r===null?this.removeAttribute(t):this.setAttribute(t,r)}finally{this.#y=!1}}#F(t,r){let n=this.#r;Object.values(et).includes(t)?this.#r={...n,settings:gt({...n.settings,[t]:r})}:this.#r={...n,[t]:r};try{this.#e&&(Object.values(et).includes(t)?this.#e.updateSettings(mt({[t]:r})):t==="renderer"?this.#e.setRenderer(r):t==="pixelAspect"?this.#e.setPixelAspect(r):t==="output"?this.#e.setOutput(r):t==="mode"?this.#e.setMode(r):t==="aspectCorrection"?this.#e.setAspectCorrection(r):t==="playing"?this.#e[r?"play":"pause"]():this.#e.setPhaseDuration(r))}catch(i){throw this.#r=n,i}this.#d=null,this.#m==="error"&&this.#a&&this.#l("ready")}attributeChangedCallback(t,r,n){if(!(this.#y||r===n)){if(t==="alt"){this.#w();return}if(t==="inspector"){this.#N();return}if(t==="original-view"){this.#s?.update();return}if(["src","src-a","src-b"].includes(t)){if(n?.trim())for(let i of t==="src"?["src-a","src-b"]:["src"])this.#f(i,null);this.#G();return}if(t==="even-column-phase"){let i=n??"auto";if(!["auto","phaseA","phaseB"].includes(i)){this.#c(oe("invalidAttribute",{attribute:t,value:n}));return}this.#x=i,this.#i?.kind==="urls"&&this.#G();return}try{this.#F(tt[t],Wt(t,n))}catch(i){this.#c(i)}}}get canvas(){return this.#t}get ready(){return this.#o.promise}get state(){return Object.freeze({status:this.#m,error:this.#d,display:this.#e?Vt(this.#e.state):null})}get image(){return this.#i?.kind==="image"?Mr(this.#i.value):null}set image(t){for(let n of["src","src-a","src-b"])this.#f(n,null);let r=null;if(t!=null)try{r={kind:"image",value:Mr(t)}}catch(n){r={kind:"image",error:n}}this.#A(r)}get src(){return this.getAttribute("src")??""}set src(t){for(let r of["src-a","src-b"])this.#f(r,null);t==null?this.hasAttribute("src")?this.removeAttribute("src"):this.#A(null):this.setAttribute("src",String(t))}get srcA(){return this.getAttribute("src-a")??""}set srcA(t){this.#Q("src-a",t)}get srcB(){return this.getAttribute("src-b")??""}set srcB(t){this.#Q("src-b",t)}#Q(t,r){r==null?this.removeAttribute(t):this.setAttribute(t,String(r))}get evenColumnPhase(){return this.#x}set evenColumnPhase(t){if(t!=null&&!["auto","phaseA","phaseB"].includes(t)){let r=oe("invalidAttribute",{attribute:"even-column-phase",value:t});throw this.#c(r),r}t==null?this.removeAttribute("even-column-phase"):this.setAttribute("even-column-phase",t)}get alt(){return this.getAttribute("alt")??""}set alt(t){t==null?this.removeAttribute("alt"):this.setAttribute("alt",String(t))}get settings(){return this.#r.settings}set settings(t){let r;try{r=gt(t)}catch(i){let o=oe("invalidSettings",{},i);throw this.#c(o),o}let n=this.#r;this.#r={...n,settings:r};try{this.#e?.replaceSettings(mt(r))}catch(i){throw this.#r=n,this.#c(i),i}for(let[i,o]of Object.entries(et))this.#f(i,String(r[o]));this.#d=null,this.#m==="error"&&this.#a&&this.#l("ready")}get displayPalette(){let t=this.#e?.state.activeRenderer??ct(this.#r.renderer,"c64");return Or(mt(this.#r.settings),t)}get frameSize(){let t=this.#a?this.#e?.frameSize:null;return t?Object.freeze({width:t.width,height:t.height}):null}get sourcePalette(){return this.#a?this.#e?.sourcePalette??null:null}#W(){if(!this.#e)throw oe("disconnected");return this.#e}play(){this.playing=!0}pause(){this.playing=!1}readback(){return this.#W().readback()}#q(t){return Object.hasOwn(this.#r.settings,t)?this.#r.settings[t]:this.#r[t]}#X(t,r){let n;try{let i=Wt(t,null),o=t==="pixel-aspect"&&typeof r=="number";if(r!=null&&typeof r!=typeof i&&!o)throw oe("invalidAttribute",{attribute:t});n=Wt(t,r==null?null:String(r)),this.#F(tt[t],n)}catch(i){throw this.#c(i),i}this.#f(t,r==null?null:String(n))}static{for(let[t,r]of Object.entries(tt))Object.defineProperty(this.prototype,r,{configurable:!0,get(){return this.#q(r)},set(n){this.#X(t,n)}})}};function Ho(){if(!globalThis.customElements||!globalThis.HTMLElement)throw oe("browserUnavailable");let e=customElements.get(Cr);if(e){if(e[Ir]!==Tt[Ir])throw oe("registrationConflict",{name:Cr});return e}return customElements.define(Cr,Tt),Tt}var Aa=globalThis.customElements&&globalThis.HTMLElement?Ho():null;export{Aa as CRTMonitorElement,Ho as registerCRTMonitor};

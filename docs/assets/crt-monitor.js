// <crt-monitor> 1.0.0 (6dea03a)
// CRTDisplayKit 0.3.0 (169e887)
// Renderer reproducing VICE 3.10's VIC-II PAL CRT emulation, https://vice-emu.sourceforge.io/
// WebGL 2 adaptation of MAME 0.289's CRT-Geom Deluxe shaders, GPL-2.0-or-later, https://github.com/mamedev/mame
// Copyright (C) 2010-2012 cgwg, Themaister and DOLLS (vertex shader)
// Copyright (C) 2010-2016 cgwg, Themaister and DOLLS (fragment shader)
var ze=new WeakMap,se=class extends Error{constructor(e,t,r={}){super(`${e}: ${t}`),this.name="C64ImportError",this.domain=e,this.code=t,this.details=Object.freeze({...r})}};function L(e,t,r){throw new se(e,t,r)}function W({r:e,g:t,b:r}){return e<<16|t<<8|r}function Ve(e){return(!e||![e.r,e.g,e.b].every(t=>Number.isInteger(t)&&t>=0&&t<=255))&&L("mapping","invalidRGBColor"),Object.freeze({r:e.r,g:e.g,b:e.b})}var mt=Object.freeze([0,16777215,11484248,8319958,11157749,6477106,2899436,16777030,12018462,7820032,15629205,6447714,9737364,12058502,7570943,13487565].map(e=>Object.freeze({r:e>>16,g:e>>8&255,b:e&255}))),ea=Object.freeze(["black","white","red","cyan","purple","green","blue","yellow","orange","brown","light red","dark gray","gray","light green","light blue","light gray"]),Ne=Object.freeze({maximumPixelCount:16777216,maximumDimension:16384});function cn(e,t){(!Number.isSafeInteger(e)||!Number.isSafeInteger(t)||e<=0||t<=0)&&L("preparation","invalidDimensions",{width:e,height:t});let r=e*t*4;return Number.isSafeInteger(r)||L("preparation","dimensionOverflow",{width:e,height:t}),r}function Me(e,t,r=Ne){(r===null||typeof r!="object"||Array.isArray(r))&&L("preparation","invalidLimits");let n={maximumPixelCount:r.maximumPixelCount??Ne.maximumPixelCount,maximumDimension:r.maximumDimension??Ne.maximumDimension};(!Number.isSafeInteger(n.maximumPixelCount)||!Number.isSafeInteger(n.maximumDimension)||n.maximumPixelCount<=0||n.maximumDimension<=0)&&L("preparation","invalidLimits");let i=cn(e,t);return(e>n.maximumDimension||t>n.maximumDimension||i/4>n.maximumPixelCount)&&L("preparation","imageTooLarge",{width:e,height:t,...n}),i}function Ut(e,t="preparation"){return!(e instanceof Uint8Array)&&!(e instanceof Uint8ClampedArray)&&L(t,"invalidByteBuffer"),e}function rr(e,t){Array.isArray(t)||L("mapping","invalidMappings");let r=new Set(e.map(W)),n=new Set,i=new Map;for(let o of t){let a=Ve(o.sourceColor),c=W(a),s=o.targetIndex;r.has(c)||L("mapping","missingSourceColor",{sourceColor:a}),(!Number.isInteger(s)||s<0||s>15)&&L("mapping","invalidTargetIndex",{targetIndex:s}),i.has(c)&&L("mapping","duplicateSourceColor",{sourceColor:a}),n.has(s)&&L("mapping","duplicateTargetIndex",{targetIndex:s}),i.set(c,s),n.add(s)}for(let o of e)i.has(W(o))||L("mapping","missingSourceColor",{sourceColor:o});return i}var li=16777216,Ur=16384,ui=Object.freeze(["2x","3x"]),or="2x";function _t(e){if(!ui.includes(e))throw new RangeError(`unsupported output: ${e}`);return e}function ln(e,t){if(!Number.isSafeInteger(e)||!Number.isSafeInteger(t)||e<=0||t<=0)throw new RangeError("image dimensions must be positive safe integers");if(e>Ur||t>Ur||e*t>li)throw new RangeError("Canvas dimensions exceed 16,384 per side or 16,777,216 pixels")}function di({width:e,height:t,indices:r}){if(ln(e,t),!(r instanceof Uint8Array))throw new TypeError("indices must be a Uint8Array");if(r.length!==e*t)throw new RangeError(`expected ${e*t} color indices, got ${r.length}`);let n=new Uint8Array(r);for(let i=0;i<n.length;i++)if(n[i]>15)throw new RangeError(`invalid C64 color index ${n[i]} at offset ${i}`);return Object.freeze({width:e,height:t,indices:n})}function fi(e,{palette:t,width:r,height:n,transparentPixels:i}){let o=di(e);if(i!==void 0&&i.length!==o.indices.length)throw new RangeError("pixel transparency mask must match the input raster");let a=r*4,c=new Uint8ClampedArray(a*n);for(let s=0;s<n;s++){let d=Math.floor((s+.5)*o.height/n),h=s*a;for(let u=0;u<r;u++){let g=d*o.width+Math.floor((u+.5)*o.width/r),p=h+u*4;if(i?.[g])continue;let f=t[o.indices[g]];c[p]=f[0],c[p+1]=f[1],c[p+2]=f[2],c[p+3]=255}}return{width:r,height:n,rgba:c}}function hi({width:e,height:t,rgba:r},{width:n,height:i,adjust:o=null}){let a=n*4,c=new Uint8ClampedArray(a*i);for(let s=0;s<i;s++){let d=Math.floor((s+.5)*t/i),h=s*a;for(let u=0;u<n;u++){let g=(d*e+Math.floor((u+.5)*e/n))*4,p=h+u*4;o?o(r[g],r[g+1],r[g+2],c,p):(c[p]=r[g],c[p+1]=r[g+1],c[p+2]=r[g+2]),c[p+3]=r[g+3]}}return{width:n,height:i,rgba:c}}var un=Object.freeze({brightness:{min:0,max:200,scale:10,offset:0},contrast:{min:0,max:200,scale:10,offset:0},saturation:{min:0,max:200,scale:10,offset:0},tint:{min:-25,max:25,scale:40,offset:1e3},gamma:{min:0,max:4,scale:1e3,offset:0},blur:{min:0,max:100,scale:10,offset:0},scanlineShade:{min:0,max:100,scale:10,offset:0},oddLineOffset:{min:-50,max:50,scale:20,offset:1e3}}),Lt=Object.freeze({brightness:100,contrast:125,saturation:125,tint:0,gamma:1,blur:50,scanlineShade:75,oddLineOffset:-12.5,uOnlyDelayLine:!1}),pi=1250,dn=Object.freeze({"vicii-normal":"8565","vicii-first":"6569R1"});function mi(e={}){if(e===null||typeof e!="object"||Array.isArray(e))throw new TypeError("VICE settings must be an object");for(let r of Object.keys(e))if(!Object.hasOwn(Lt,r))throw new TypeError(`unknown VICE setting: ${r}`);let t={...Lt,...e};for(let[r,n]of Object.entries(un)){let i=t[r];if(typeof i!="number"||!Number.isFinite(i)||i<n.min||i>n.max)throw new RangeError(`VICE ${r} must be a finite number from ${n.min} through ${n.max}`)}if(typeof t.uOnlyDelayLine!="boolean")throw new TypeError("VICE uOnlyDelayLine must be a Boolean");return Object.freeze(t)}var fn="vicii-normal";function gi(e){if(!Object.hasOwn(dn,e))throw new RangeError("chipRevision must be vicii-normal or vicii-first");return e}function ar(e,t){let r=dn[t];if(!r)throw new RangeError("chipRevision must be vicii-normal or vicii-first");let n={oddLinePhase:pi,uOnlyDelayLine:e.uOnlyDelayLine,model:r};for(let[i,o]of Object.entries(un))n[i]=Math.round(o.offset+e[i]*o.scale);return n}var hn=Object.freeze({brightness:Object.freeze({min:.1,max:2,step:.01}),contrast:Object.freeze({min:.1,max:2,step:.05}),saturation:Object.freeze({min:0,max:4,step:.01}),maskStrength:Object.freeze({min:0,max:1,step:.05}),maskBrightBoost:Object.freeze({min:0,max:1,step:.05}),spotSize:Object.freeze({min:.1,max:.5,step:.01}),spotGrowth:Object.freeze({min:0,max:.4,step:.01}),rasterBloom:Object.freeze({min:0,max:.1,step:.001}),halation:Object.freeze({min:0,max:.3,step:.01}),blurWidth:Object.freeze({min:.1,max:8,step:.1}),radius:Object.freeze({min:.5,max:10,step:.1}),crtGamma:Object.freeze({min:.7,max:4,step:.05})}),Ze=Object.freeze({curvature:!1,brightness:1,contrast:1,saturation:1,maskStrength:.4,maskBrightBoost:.4,spotSize:.3,spotGrowth:.1,rasterBloom:.01,halation:.1,blurWidth:2,radius:3.5,crtGamma:2.4});function pn(e={}){if(e===null||typeof e!="object"||Array.isArray(e))throw new TypeError("CRT-Geom Deluxe settings must be an object");for(let r of Object.keys(e))if(!Object.hasOwn(Ze,r))throw new TypeError(`unknown CRT-Geom Deluxe setting: ${r}`);let t={...Ze,...e};for(let[r,n]of Object.entries(hn)){let i=t[r];if(typeof i!="number"||!Number.isFinite(i)||i<n.min||i>n.max)throw new RangeError(`CRT-Geom Deluxe ${r} must be a finite number from ${n.min} through ${n.max}`)}if(typeof t.curvature!="boolean")throw new TypeError("CRT-Geom Deluxe curvature must be a Boolean");return Object.freeze(t)}function bi(e){return Object.keys(hn).every(t=>["brightness","contrast","saturation"].includes(t)||e[t]===Ze[t])}var vi="crtGeomDeluxe",mn=e=>vi+e[0].toUpperCase()+e.slice(1),kt=Object.freeze(Object.fromEntries(Object.keys(Ze).map(e=>[mn(e),e]))),sr=Object.freeze({chipRevision:fn,...Lt,...Object.fromEntries(Object.entries(kt).map(([e,t])=>[e,Ze[t]]))});function at(e={}){if(e===null||typeof e!="object"||Array.isArray(e))throw new TypeError("settings must be an object");let t={},r={},n=fn;for(let[i,o]of Object.entries(e))i==="chipRevision"?n=gi(o):Object.hasOwn(kt,i)?r[kt[i]]=o:t[i]=o;return Object.freeze({chipRevision:n,...mi(t),...Object.fromEntries(Object.entries(pn(r)).map(([i,o])=>[mn(i),o]))})}function _r(e){return Object.fromEntries(Object.keys(Lt).map(t=>[t,e[t]]))}function zt(e){return Object.freeze(Object.fromEntries(Object.entries(kt).map(([t,r])=>[r,e[t]])))}var v=Math.fround,Ue=Math.fround(.93650794);function cr(e,t,r,n,i=Ue){let o=Math.trunc(e*r/2),a=Math.trunc(t*r/2);return n==="off"?{width:o,height:a}:{width:Math.ceil(v(o*i)),height:a}}function Br(e,t,r){let n=Math.min(r,Math.max(0,Math.ceil(v(e-.5)))),i=Math.min(r,Math.max(n,Math.ceil(v(t-.5))));return{first:n,count:i-n}}function wi(e,t,r,n,i,o,a){let c=r*o,s=n*o,d=v(r/n),h=v(v(e/t)*a),u=1,g=1;i==="true"&&(h<d?u=v(h/d):g=v(d/h));let p=v(v(c*v(1-u))/2),f=v(v(c*v(1+u))/2),m=v(v(s*v(1-g))/2),b=v(v(s*v(1+g))/2),O=(T,C,A,j,M)=>{let S=v(v(T-C)/v(A-C));return v(v(v(.5+v(S*(j-1)))/j)*M)};return{width:c,height:s,columns:Br(p,f,c),rows:Br(m,b,s),textureX:T=>O(v(T+.5),p,f,r,e),textureY:T=>O(v(T+.5),m,b,n,t)}}var He=v(1/3),st=v(1/3),Ht=[v(v(12-v(9*He))-v(6*st)),v(v(-18+v(12*He))+v(6*st)),v(6-v(2*He))],It=[v(-He-v(6*st)),v(v(6*He)+v(30*st)),v(v(-12*He)-v(48*st)),v(v(8*He)+v(24*st))];function Mt(e){let t=Math.abs(e);if(t<1)return v(v(v(v(v(v(Ht[0]*t)*t)*t)+v(v(Ht[1]*t)*t))+Ht[2])/6);if(t<2){let r=v(v(v(It[0]*t)*t)*t);return v(v(v(v(r+v(v(It[1]*t)*t))+v(It[2]*t))+It[3])/6)}return 0}function Gr(e,t){let r=new Int32Array(e.length*4),n=new Float32Array(e.length*4);return e.forEach((i,o)=>{let a=v(i+.5),c=Math.floor(a),s=v(a-c),d=[Mt(v(s+1)),Mt(s),Mt(v(1-s)),Mt(v(2-s))],h=v(v(v(d[0]+d[1])+d[2])+d[3]);for(let u=0;u<4;u++)r[o*4+u]=Math.min(Math.max(c-2+u,0),t-1),n[o*4+u]=v(d[u]/h)}),{index:r,weight:n}}var jt=Float32Array.from({length:256},(e,t)=>v(t/255));function Yt(e){return Math.round(v(255*Math.min(1,Math.max(0,e))))}function gn(e,t,r){if(!Number.isSafeInteger(r)||r<1)throw new RangeError(`invalid device scale: ${r}`);return e===2&&t==="off"&&r===1}function lr(e,t,r,n=1,i=Ue){let o=cr(e.width,e.height,t,r,i),a=wi(e.width,e.height,o.width,o.height,r,n,i),{columns:c,rows:s}=a,d=c.count===0||s.count===0;return{width:a.width,height:a.height,columns:c,rows:s,columnTaps:d?null:Gr(Array.from({length:c.count},(h,u)=>a.textureX(c.first+u)),e.width),rowTaps:d?null:Gr(Array.from({length:s.count},(h,u)=>a.textureY(s.first+u)),e.height)}}function ut(e,t,r,n=1,i=Ue){if(gn(t,r,n))return e;let{width:o,height:a,columns:c,rows:s,columnTaps:d,rowTaps:h}=lr(e,t,r,n,i),u=new Uint8ClampedArray(o*a*4);if(c.count===0||s.count===0)return{width:o,height:a,rgba:u};let g=c.count,p=e.rgba,f=new Float32Array(e.height*g*3);for(let m=0;m<e.height;m++){let b=m*e.width*4,O=m*g*3;for(let T=0;T<g;T++,O+=3){let C=0,A=0,j=0;for(let M=T*4;M<T*4+4;M++){let S=d.weight[M],re=b+d.index[M]*4;C=v(C+v(S*jt[p[re]])),A=v(A+v(S*jt[p[re+1]])),j=v(j+v(S*jt[p[re+2]]))}f[O]=C,f[O+1]=A,f[O+2]=j}}for(let m=0;m<s.count;m++){let b=((s.first+m)*o+c.first)*4;for(let O=0;O<g;O++,b+=4){let T=0,C=0,A=0;for(let j=m*4;j<m*4+4;j++){let M=h.weight[j],S=(h.index[j]*g+O)*3;T=v(T+v(M*f[S])),C=v(C+v(M*f[S+1])),A=v(A+v(M*f[S+2]))}u[b]=Yt(T),u[b+1]=Yt(C),u[b+2]=Yt(A),u[b+3]=255}}return{width:o,height:a,rgba:u}}var $e=Math.fround,Zt=Object.freeze({square:1,c64:Ue,"amiga-pal":$e(7.375/7.09379),"amiga-ntsc":$e(6/7),snes:$e(8/7),"mega-drive":$e(32/35),"neo-geo":$e(45/44),vga:$e(5/6)}),ur="auto";function bn(e,t){return e!=="auto"?e:t==="c64"?"c64":"square"}function Bt(e,t){let r=bn(e,t);if(typeof r=="string"&&Object.hasOwn(Zt,r))return Zt[r];let n=typeof r=="number"?$e(r):NaN;if(!Number.isFinite(n)||n<.25||n>4)throw new RangeError(`pixel aspect must be auto, ${Object.keys(Zt).join(", ")}, or a number from 0.25 through 4`);return n}function yi(e){return _t(e)==="2x"?2:3}function dr(e,{width:t,height:r},n,i=Ue){let o=yi(e),a=n&&i!==1?"true":"off";return{scale:o,aspectMode:a,pixelAspect:i,...cr(2*t,2*r,o,a,i)}}var R=Math.fround,De=e=>Math.fround(Number(e)),q=(e,t,r,n,i,o)=>({luminance:e,evenAngle:t,evenAmplitude:r,oddAngle:n,oddAmplitude:i,sign:o}),Fr=[q("0.000","0","0.000","0","0.000",0),q("1.000","0","0.000","0","0.000",0),q("0.306","89.00","0.202","102.00","0.232",1),q("0.639","89.25","0.191","101.75","0.228",-1),q("0.363","-131.50","0.226","-120.50","0.211",-1),q("0.500","235.45","0.222","247.95","0.205",1),q("0.237","-372.40","0.234","3.60","0.200",1),q("0.763","-11.40","0.231","2.60","0.191",-1),q("0.363","-58.00","0.213","-45.50","0.221",-1),q("0.237","140.00","0.226","153.00","0.202",1),q("0.500","89.00","0.202","102.00","0.232",1),q("0.306","0","0.000","0","0.000",0),q("0.461","0","0.000","0","0.000",0),q("0.763","-124.55","0.222","-112.05","0.205",1),q("0.461","-372.40","0.234","3.60","0.200",1),q("0.639","0","0.000","0","0.000",0)],xi=[q("0.000","0","0.000","0","0.000",0),q("1.000","0","0.000","0","0.000",0),q("0.306","93.50","0.212","111.50","0.215",1),q("0.639","93.00","0.215","110.00","0.217",-1),q("0.363","-137.00","0.214","-121.00","0.213",-1),q("0.500","231.70","0.216","245.70","0.212",1),q("0.237","-384.40","0.215","-5.40","0.213",1),q("0.763","-10.40","0.215","-19.40","0.214",-1),q("0.363","-60.00","0.211","-48.00","0.215",-1),q("0.237","146.50","0.212","145.50","0.213",1),q("0.500","93.50","0.212","111.50","0.215",1),q("0.306","0","0.000","0","0.000",0),q("0.461","0","0.000","0","0.000",0),q("0.763","-128.30","0.216","-114.30","0.212",1),q("0.461","-384.40","0.215","-5.40","0.213",1),q("0.639","0","0.000","0","0.000",0)],Oi=["0.000","1.000","0.237","0.763","0.500","0.500","0.237","0.763","0.500","0.237","0.500","0.237","0.500","0.763","0.500","0.763"],vn={"6569R1":Fr.map((e,t)=>({...e,luminance:Oi[t]})),6569:Fr,8565:xi},ta=Object.freeze(Object.keys(vn));function Qr(e,t){let r=R(Number(e.luminance)*256),n=R(Number(t?e.oddAmplitude:e.evenAmplitude)*256),i=R(n/De("1.75")),o=R(De(t?e.oddAngle:e.evenAngle)+(t?180:0)),a=Math.PI/180,c=R(i*Math.cos(o*a)),s=R(i*Math.sin(o*a)),d=R(c/De("0.493111")),h=R(s/De("0.877283"));return e.sign===0?(d=0,h=0):e.sign===-1&&(d=-d,h=-h),{y:r,p:d,q:h}}var wn=Object.fromEntries(Object.entries(vn).map(([e,t])=>[e,{even:t.map(r=>Qr(r,!1)),odd:t.map(r=>Qr(r,!0))}]));function Ai(e){return wn[e].even}function Re(e){if(Number.isNaN(e))return 0;if(e===1/0)return 2147483647;if(e===-1/0)return-2147483648;let t=Math.trunc(e);return t>=2147483648?2147483647:t<-2147483648?-2147483648:t}function yn(e){let t=R((e.brightness-1e3)*De("0.128")),r=R(e.contrast/1e3),n=R(e.gamma/1e3),i=R(e.scanlineShade/1e3),o=Math.pow(255,R(1-n));return{g:c=>{let s=R(R(c+t)*r);return s<=0?0:Math.max(0,R(o*Math.pow(s,n)))},shade:i}}var Ei=(()=>{let[r,n,i]=[.299,.587,.114],o=1.25*1.772*1.25,a=1.25*1.402*1.25;return Object.freeze({yR:R(r/1.25),yG:R(n/1.25),yB:R(i/1.25),pR:R(-r/o),pG:R(-n/o),pB:R((1-i)/o),qR:R((1-r)/a),qG:R(-n/a),qB:R(-i/a)})})();function Vr(e,t,r){let n=Ei;return{y:R(R(R(n.yR*e)+R(n.yG*t))+R(n.yB*r)),p:R(R(R(n.pR*e)+R(n.pG*t))+R(n.pB*r)),q:R(R(R(n.qR*e)+R(n.qG*t))+R(n.qB*r))}}var Wr=new WeakMap;function nr(e){let t=Wr.get(e);return t||(t=Object.freeze(Ci(e)),Wr.set(e,t)),t}function Ci({width:e,height:t,rgba:r}){let n=new Uint32Array(e*t),i=new Map([[0,0]]),o=[Vr(0,0,0)];for(let a=0,c=0;a<n.length;a++,c+=4){let s=r[c]|r[c+1]<<8|r[c+2]<<16,d=i.get(s);d===void 0&&(d=o.length,i.set(s,d),o.push(Vr(r[c],r[c+1],r[c+2]))),n[a]=d}return{entries:n,colors:o}}function xn(e,t=null){let r=R(R(e.saturation*De("0.256"))*De("1.75")),n=Re(R(R(e.tint*De("0.025"))-25)),i=Math.trunc(64*e.blur/1e3)|0,o=Re(R(R(R(e.oddLineOffset*De("0.00075"))+De("0.25"))*32)),{even:a,odd:c}=t?{even:t,odd:null}:wn[e.model],s=Int32Array.from(a,f=>Re(R(f.y*256))),d=yn(e),h=new Uint8Array(768);for(let f=-256;f<=511;f++)h[f+256]=Math.min(255,Re(d.g(f)));let u=new Uint8Array(1536);for(let f=-512;f<=1023;f++)u[f+512]=Math.min(255,Re(R(d.g(R(f/2))*d.shade)));let g=Int32Array.from(a,f=>Re(R(f.p*r))),p=Int32Array.from(a,f=>Re(R(R(f.q+n)*r)));return{chromaScale:r,tint:n,sideWeight:i,centerWeight:255-2*i|0,side:s.map(f=>Math.imul(f,i)),center:s.map(f=>Math.imul(f,255-2*i|0)),evenU:g,evenV:p,oddU:c?Int32Array.from(c,f=>0-Re(R(f.p*r))|0):g,oddV:c?Int32Array.from(c,f=>0-Re(R(R(f.q-n)*r))|0):p,oddLineGain:o,picture:h,between:u}}function On(e,t){return e===384&&t===272?16:e===408&&t===293?8:51}function fr(e,t,r=On(e.width,e.height)){let{width:n,height:i}=e,o=e.rgba?nr(e):null,a=xn(t,o?.colors),c=_=>(r+_&1)!==0,s=2*n+2,d=new(o?Uint32Array:Uint8Array)(n*i+2*s);if(o)d.set(o.entries,s);else for(let _=0;_<e.indices.length;_++)d[s+_]=Math.min(e.indices[_],15);let h=_=>(_+2)*n+2,u=2*n,g=new Uint8ClampedArray(u*2*i*4),p=new Int32Array(n+1),f=new Int32Array(n+1),m=new Int32Array(n+1);function b(_,N,G,$){let U=N?a.oddU:a.evenU,J=N?a.oddV:a.evenV,ne=h(_);for(let ee=0;ee<=n;ee++){let te=0,k=0;for(let B=ne+ee-2;B<=ne+ee+1;B++)te=te+U[d[B]]|0,k=k+J[d[B]]|0;G[ee]=te,$[ee]=k}}function O(_,N,G,$,U,J,ne){let ee=h(_),te=J?a.oddLineGain:32;for(let k=0;k<=n;k++)p[k]=(a.side[d[ee+k-1]]+a.center[d[ee+k]]|0)+a.side[d[ee+k+1]]|0,f[k]=Math.imul(N[k]+$[k]|0,te),m[k]=t.uOnlyDelayLine?Math.imul(G[k]+G[k]|0,te):Math.imul(G[k]+U[k]|0,te);for(let k=0;k<u;k++){let B=k>>1,le,ye,be;(k&1)===0?(le=p[B],ye=f[B],be=m[B]):(le=(p[B]+p[B+1]|0)>>1,ye=(f[B]+f[B+1]|0)>>1,be=(m[B]+m[B+1]|0)>>1),ne.r[k]=Jt((le+be|0)>>16),ne.b[k]=Jt((le+ye|0)>>16),ne.g[k]=Jt((le-((Math.imul(50,ye)+Math.imul(130,be)|0)>>8)|0)>>16)}}function T(_,N,G){let $=2*_*u*4;for(let U=0;U<u;U++,$+=4)g[$]=a.picture[it(N.r[U],-256,511)+256],g[$+1]=a.picture[it(N.g[U],-256,511)+256],g[$+2]=a.picture[it(N.b[U],-256,511)+256],g[$+3]=255;for(let U=0;U<u;U++,$+=4)g[$]=a.between[it(N.r[U]+G.r[U]|0,-512,1023)+512],g[$+1]=a.between[it(N.g[U]+G.g[U]|0,-512,1023)+512],g[$+2]=a.between[it(N.b[U]+G.b[U]|0,-512,1023)+512],g[$+3]=255}let C=()=>new Int32Array(n+1),A=()=>({r:new Int32Array(u),g:new Int32Array(u),b:new Int32Array(u)}),j=C(),M=C(),S=C(),re=C();b(r>0?-1:0,c(-1),j,M);let K=A(),ce=A();for(let _=0;_<=i;_++){let N=c(_);_<i?(b(_,N,S,re),O(_,S,re,j,M,N,ce),[j,S]=[S,j],[M,re]=[re,M]):(b(_-1,N,S,re),O(_-1,S,re,j,M,N,ce)),_>0&&T(_-1,K,ce),[K,ce]=[ce,K]}return{width:u,height:2*i,rgba:g}}function Jt(e){return e<<16>>16}function it(e,t,r){return e<t?t:e>r?r:e}var Ti=`#version 300 es
// One triangle that covers the viewport.
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`,dt=class extends Error{};function Ii(e){let t=e.createElement("canvas");t.width=t.height=1;let r=t.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,preserveDrawingBuffer:!1,powerPreference:"default"});if(!r)return null;let n=!1,i=0,o=-1;t.addEventListener("webglcontextlost",d=>{d.preventDefault(),n=!0,i+=1}),t.addEventListener("webglcontextrestored",()=>{n=!1});function a(d,h){let u=r.createShader(d);if(r.shaderSource(u,h),r.compileShader(u),!r.getShaderParameter(u,r.COMPILE_STATUS))throw new dt(r.getShaderInfoLog(u)??"shader compilation failed");return u}function c(d){let h=r.createTexture();return r.activeTexture(r.TEXTURE0+d),r.bindTexture(r.TEXTURE_2D,h),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),h}function s(d,h,u,g,p,f,m,b){r.activeTexture(r.TEXTURE0+d),r.bindTexture(r.TEXTURE_2D,h),r.texImage2D(r.TEXTURE_2D,0,u,g,p,0,f,m,b)}return{canvas:t,gl:r,get usable(){return!n&&!r.isContextLost()},get generation(){return i},get limit(){return Math.min(r.getParameter(r.MAX_TEXTURE_SIZE),...r.getParameter(r.MAX_VIEWPORT_DIMS))},prepare(){o!==i&&(r.pixelStorei(r.UNPACK_ALIGNMENT,1),r.pixelStorei(r.PACK_ALIGNMENT,1),r.disable(r.BLEND),r.disable(r.DITHER),r.bindVertexArray(r.createVertexArray()),o=i)},program(d,h){let u=r.createProgram();if(r.attachShader(u,a(r.VERTEX_SHADER,Ti)),r.attachShader(u,a(r.FRAGMENT_SHADER,d)),r.linkProgram(u),!r.getProgramParameter(u,r.LINK_STATUS))throw new dt(r.getProgramInfoLog(u)??"program link failed");let g=new Proxy({},{get:(p,f)=>p[f]??=r.getUniformLocation(u,f)});r.useProgram(u);for(let[p,f]of Object.entries(h))r.uniform1i(g[p],f);return{program:u,uniforms:g}},texture:c,upload:s,target(d,h,u,g){let p=c(d),f=r.createFramebuffer(),m="";return{handle:p,framebuffer:f,resize(b,O){if(m!==`${b}x${O}`){if(s(d,p,h,b,O,u,g,null),r.bindFramebuffer(r.FRAMEBUFFER,f),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,p,0),r.checkFramebufferStatus(r.FRAMEBUFFER)!==r.FRAMEBUFFER_COMPLETE)throw new dt("incomplete framebuffer");m=`${b}x${O}`}}}},fit(d,h){return(t.width<d||t.height<h)&&(t.width=Math.max(t.width,d),t.height=Math.max(t.height,h)),r.drawingBufferWidth>=t.width&&r.drawingBufferHeight>=t.height},copy(d,h,u){d.drawImage(t,0,t.height-u,h,u,0,0,h,u)},read(d,h){let u=new Uint8Array(d*h*4);r.readPixels(0,0,d,h,r.RGBA,r.UNSIGNED_BYTE,u);let g=new Uint8ClampedArray(u.length),p=d*4;for(let f=0;f<h;f++)g.set(u.subarray((h-1-f)*p,(h-f)*p),f*p);return g}}}var vt;function An(){if(vt===void 0){vt=null;try{vt=typeof document>"u"?null:Ii(document)}catch{vt=null}}return vt}var En=`
int add(int a, int b) { return int(uint(a) + uint(b)); }
int subtract(int a, int b) { return int(uint(a) - uint(b)); }
int multiply(int a, int b) { return int(uint(a) * uint(b)); }
int shiftRight(int value, int bits) { return value >= 0 ? value >> bits : ~((~value) >> bits); }
int wrap16(int value) {
  int low = int(uint(value) & 0xffffu);
  return low >= 0x8000 ? low - 0x10000 : low;
}`,Mi=`#version 300 es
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
${En}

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
}`,Ri=`#version 300 es
precision highp float;
precision highp int;
precision highp isampler2D;
precision highp usampler2D;

uniform isampler2D channels;
uniform usampler2D pictureCurve;
uniform usampler2D betweenCurve;
out uvec4 frame;
${En}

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
}`,Si=`#version 300 es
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
}`,V=Object.freeze({indices:0,channels:1,pictureCurve:2,betweenCurve:3,frame:4,columnIndices:5,columnWeights:6,rowIndices:7,rowWeights:8,unitValues:9,entryTable:10}),zi=8,er=1024;function ji(e){let{gl:t}=e,r=null,n=!1,i=p=>Object.fromEntries(p.map(f=>[f,V[f]]));function o(){e.prepare();let p=e.program(Mi,i(["indices","entryTable"])),f=e.program(Ri,i(["channels","pictureCurve","betweenCurve"])),m=e.program(Si,i(["frame","columnIndices","columnWeights","rowIndices","rowWeights","unitValues"]));t.uniform1ui(m.uniforms.zero,0);let b={picture:e.texture(V.pictureCurve),between:e.texture(V.betweenCurve)},O={columnIndices:e.texture(V.columnIndices),columnWeights:e.texture(V.columnWeights),rowIndices:e.texture(V.rowIndices),rowWeights:e.texture(V.rowWeights)},T=e.texture(V.unitValues);return e.upload(V.unitValues,T,t.R32F,256,1,t.RED,t.FLOAT,jt),{generation:e.generation,unitValues:T,limit:e.limit,channels:p,frame:f,present:m,curves:b,taps:O,entryTable:e.texture(V.entryTable),channelRows:e.target(V.channels,t.RGBA16I,t.RGBA_INTEGER,t.SHORT),frameTexture:e.target(V.frame,t.RGBA8UI,t.RGBA_INTEGER,t.UNSIGNED_BYTE),images:new Map,boundImage:null,tablesKey:null,tablesPicture:null,tapsKey:null}}function a(p,f){let m=p.images.get(f);if(m)p.images.delete(f);else{if(m=e.texture(V.indices),f.rgba){let{entries:b}=nr(f);e.upload(V.indices,m,t.R32UI,f.width,f.height,t.RED_INTEGER,t.UNSIGNED_INT,b)}else e.upload(V.indices,m,t.R8UI,f.width,f.height,t.RED_INTEGER,t.UNSIGNED_BYTE,f.indices);if(p.images.size>=zi){let[b,O]=p.images.entries().next().value;p.images.delete(b),t.deleteTexture(O)}p.boundImage=null}p.images.set(f,m),p.boundImage!==f&&(t.activeTexture(t.TEXTURE0+V.indices),t.bindTexture(t.TEXTURE_2D,m),p.boundImage=f)}function c(p,f,m){let b=JSON.stringify(f),O=m.rgba?m:null;if(p.tablesKey===b&&p.tablesPicture===O)return;let T=O?nr(O).colors:null,C=xn(f,T),{uniforms:A}=p.channels;if(t.useProgram(p.channels.program),t.uniform1i(A.fullColor,O?1:0),O){let j=Math.ceil(T.length/er),M=new Int32Array(er*j*4);for(let S=0;S<T.length;S++)M.set([C.side[S],C.center[S],C.evenU[S],C.evenV[S]],S*4);if(j>p.limit)throw new dt("too many colors for the entry table");e.upload(V.entryTable,p.entryTable,t.RGBA32I,er,j,t.RGBA_INTEGER,t.INT,M)}else for(let j of["side","center","evenU","evenV","oddU","oddV"])t.uniform1iv(A[j],C[j]);t.uniform1i(A.oddLineGain,C.oddLineGain),t.uniform1i(A.uOnlyDelayLine,f.uOnlyDelayLine?1:0),e.upload(V.pictureCurve,p.curves.picture,t.R8UI,768,1,t.RED_INTEGER,t.UNSIGNED_BYTE,C.picture),e.upload(V.betweenCurve,p.curves.between,t.R8UI,1536,1,t.RED_INTEGER,t.UNSIGNED_BYTE,C.between),p.tablesKey=b,p.tablesPicture=O}function s(p,f,m){if(p.tapsKey===m)return;let{columns:b,rows:O,columnTaps:T,rowTaps:C}=f;if(T){let{taps:A}=p;e.upload(V.columnIndices,A.columnIndices,t.RGBA32I,b.count,1,t.RGBA_INTEGER,t.INT,T.index),e.upload(V.columnWeights,A.columnWeights,t.RGBA32F,b.count,1,t.RGBA,t.FLOAT,T.weight),e.upload(V.rowIndices,A.rowIndices,t.RGBA32I,O.count,1,t.RGBA_INTEGER,t.INT,C.index),e.upload(V.rowWeights,A.rowWeights,t.RGBA32F,O.count,1,t.RGBA,t.FLOAT,C.weight)}p.tapsKey=m}function d(p){let f=[[V.channels,p.channelRows.handle],[V.pictureCurve,p.curves.picture],[V.betweenCurve,p.curves.between],[V.frame,p.frameTexture.handle],[V.columnIndices,p.taps.columnIndices],[V.columnWeights,p.taps.columnWeights],[V.rowIndices,p.taps.rowIndices],[V.rowWeights,p.taps.rowWeights],[V.unitValues,p.unitValues],[V.entryTable,p.entryTable]];for(let[m,b]of f)t.activeTexture(t.TEXTURE0+m),t.bindTexture(t.TEXTURE_2D,b);p.boundImage=null}function h(p,f,m,b,O){t.bindFramebuffer(t.FRAMEBUFFER,m),t.viewport(0,0,b,O),t.useProgram(p[f].program),t.drawArrays(t.TRIANGLES,0,3)}function u(p,f,m,b,O,T,C){r?.generation!==e.generation&&(r=o());let A=r,{width:j,height:M}=p,S=2*j;if([j,M,S,2*M,m.width,m.height].some(_=>_>A.limit)||Math.max(m.columns.count,m.rows.count)>A.limit||!e.fit(m.width,m.height))return!1;d(A),a(A,p),c(A,f,p),s(A,m,JSON.stringify([j,M,b,O,T,C])),A.channelRows.resize(S,M+1),t.useProgram(A.channels.program);let{uniforms:K}=A.channels;t.uniform1i(K.width,j),t.uniform1i(K.height,M),t.uniform1i(K.firstRasterLine,On(j,M)),h(A,"channels",A.channelRows.framebuffer,S,M+1),A.frameTexture.resize(S,2*M),h(A,"frame",A.frameTexture.framebuffer,S,2*M),t.useProgram(A.present.program);let ce=A.present.uniforms;return t.uniform1i(ce.outputHeight,m.height),t.uniform1i(ce.unfiltered,gn(b,O,T)?1:0),t.uniform2i(ce.firstPixel,m.columns.first,m.rows.first),t.uniform2i(ce.pixelCount,m.columnTaps?m.columns.count:0,m.rowTaps?m.rows.count:0),h(A,"present",null,m.width,m.height),!t.isContextLost()}function g(p){if(n||!e.usable)return null;try{return p()}catch(f){if(f instanceof dt)return r=null,n=!0,null;throw f}}return{get usable(){return!n&&e.usable},draw(p,f,m,b,O,T,C,A){return g(()=>u(f,m,b,O,T,C,A)?(e.copy(p,b.width,b.height),!0):!1)??!1},read(p,f,m,b,O,T,C){return g(()=>u(p,f,m,b,O,T,C)?e.read(m.width,m.height):null)}}}function Pi(){let r=new Uint8Array(1248),n=new Uint8Array(1248*4);for(let i=0;i<r.length;i++)r[i]=i*7+Math.floor(i/48)*5&15,n.set([i*37&255,i*11+64&255,i*5+Math.floor(i/48)*29&255,255],i*4);return[{width:48,height:26,indices:r},{width:48,height:26,rgba:n}]}function Li(e){return ki(e).every(t=>t.differences===0)}function ki(e){let t={brightness:1100,contrast:1300,saturation:1400,tint:1080,gamma:1100,blur:600,scanlineShade:700,oddLineOffset:900,oddLinePhase:1250,uOnlyDelayLine:!1,model:"6569R1"},r=[];for(let n of Pi()){let i=fr(n,t);for(let[o,a,c,s]of[[3,"true",1,Ue],[2,"true",2,Ue],[2,"off",1,1],[3,"true",1,Math.fround(8/7)]]){let d=ut(i,o,a,c,s),h=lr(i,o,a,c,s),u=e.read(n,t,h,o,a,c,s),g=u?.length===d.rgba.length?0:1/0,p=0,f=null;for(let b=0;u&&g!==1/0&&b<u.length;b++){let O=Math.abs(u[b]-d.rgba[b]);O&&(g+=1,p=Math.max(p,O),f??={index:b,actual:u[b],expected:d.rgba[b]})}let m=n.rgba?"rgb":"c64";r.push({picture:m,scale:o,aspectMode:a,deviceScale:c,pixelAspect:s,differences:g,largest:p,first:f})}}return r}var xt,wt;function Di(){if(xt===void 0){let e=An();xt=e?ji(e):null}return xt}function Ni(){if(wt===void 0){wt=!1;try{let e=Di();wt=!!(e&&Li(e))}catch{wt=!1}}return wt&&xt?.usable?xt:null}function Ui(e,{settings:t,scale:r,aspectMode:n,deviceScale:i,pixelAspect:o=Ue}){let a=Ni();if(!a)return null;let c={width:2*e.width,height:2*e.height},s=lr(c,r,n,i,o),d=cr(c.width,c.height,r,n,o),h=null,u=null,g=null,p=()=>h??=fr(e,t);return{width:d.width,height:d.height,get rgba(){return u??=ut(p(),r,n,1,o),u.rgba},device:{width:s.width,height:s.height,draw(f){if(a.draw(f,e,t,s,r,n,i,o))return!0;g??=ut(p(),r,n,i,o);let m=f.createImageData(s.width,s.height);return m.data.set(g.rgba),f.putImageData(m,0,0),!1}}}}function _i(e,{settings:t,chipRevision:r,output:n,aspectCorrection:i,deviceScale:o,pixelAspect:a=Ue}){let{scale:c,aspectMode:s}=dr(n,e,i,a);return Ui(e,{settings:ar(t,r),scale:c,aspectMode:s,deviceScale:o,pixelAspect:a})}function Bi(e,{settings:t,chipRevision:r,output:n,aspectCorrection:i,deviceScale:o,pixelAspect:a=Ue}){let c=dr(n,e,i,a),{scale:s,aspectMode:d}=c,h=fr(e,ar(t,r));if(o===1)return ut(h,s,d,1,a);let u=ut(h,s,d,o,a),g=null;return{width:c.width,height:c.height,device:u,get rgba(){return g??=ut(h,s,d,1,a),g.rgba}}}var de=Math.fround,Rt=e=>Math.fround(Number(e));function Gi(e){let t=de(e.saturation/1e3),r=de(de(e.tint/de(2e3/50))-25),n=yn(e),i=o=>{let a=Math.min(Math.max(Re(de(o+.5)),0),255);return Math.min(Re(de(n.g(a)+.5)),255)};return Ai(e.model).map(o=>{let a=de(o.p*t),c=de(de(o.q+r)*t),s=de(o.y+de(Rt("1.402")*c)),d=de(de(o.y-de(Rt("0.344136")*a))-de(Rt("0.714136")*c)),h=de(o.y+de(Rt("1.772")*a));return Uint8ClampedArray.of(i(s),i(d),i(h))})}var hr=Object.freeze([Object.freeze({id:"vice-default",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([16777215,1]),Object.freeze([11484248,2]),Object.freeze([8319958,3]),Object.freeze([11157749,4]),Object.freeze([6477106,5]),Object.freeze([2899436,6]),Object.freeze([16777030,7]),Object.freeze([12018462,8]),Object.freeze([7820032,9]),Object.freeze([15629205,10]),Object.freeze([6447714,11]),Object.freeze([9737364,12]),Object.freeze([12058502,13]),Object.freeze([7570943,14]),Object.freeze([13487565,15])])}),Object.freeze({id:"hawkeye",entries:Object.freeze([Object.freeze([13013554,8]),Object.freeze([16777083,7]),Object.freeze([16777215,1]),Object.freeze([12282449,2]),Object.freeze([0,0]),Object.freeze([8487297,11]),Object.freeze([14417822,13]),Object.freeze([11974326,12]),Object.freeze([14737632,15]),Object.freeze([11640575,14]),Object.freeze([11138047,3]),Object.freeze([9271552,9]),Object.freeze([16100246,10]),Object.freeze([6902773,6]),Object.freeze([10020177,5]),Object.freeze([12545787,4])])}),Object.freeze({id:"iron-lord",entries:Object.freeze([Object.freeze([12057535,13]),Object.freeze([16513931,7]),Object.freeze([15722983,15]),Object.freeze([15696799,10]),Object.freeze([14195803,8]),Object.freeze([16579068,1]),Object.freeze([8344327,9]),Object.freeze([5723987,11]),Object.freeze([1645849,0]),Object.freeze([10725287,12]),Object.freeze([9648716,2]),Object.freeze([5194968,6]),Object.freeze([13794797,4]),Object.freeze([10721279,14]),Object.freeze([11991802,3]),Object.freeze([6999919,5])])}),Object.freeze({id:"armalyte",entries:Object.freeze([Object.freeze([1645849,0]),Object.freeze([10725287,12]),Object.freeze([15727079,15]),Object.freeze([5723987,11]),Object.freeze([5194968,6]),Object.freeze([8344327,9]),Object.freeze([10721279,14]),Object.freeze([15696799,10]),Object.freeze([11991802,3]),Object.freeze([16579068,1]),Object.freeze([14195803,8]),Object.freeze([16513931,7]),Object.freeze([9648716,2]),Object.freeze([6999919,5]),Object.freeze([12057535,13])])}),Object.freeze({id:"c64gfx",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([3421059,6]),Object.freeze([5131854,11]),Object.freeze([5389824,9]),Object.freeze([6068316,5]),Object.freeze([7171260,14]),Object.freeze([7683389,2]),Object.freeze([7763574,12]),Object.freeze([8107188,3]),Object.freeze([8148271,8]),Object.freeze([8209544,4]),Object.freeze([10476447,13]),Object.freeze([10724259,15]),Object.freeze([10973039,10]),Object.freeze([13356156,7]),Object.freeze([16777215,1])])}),Object.freeze({id:"pepto-default",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([16777215,1]),Object.freeze([8467256,2]),Object.freeze([7720648,3]),Object.freeze([9321623,4]),Object.freeze([5680205,5]),Object.freeze([3026075,6]),Object.freeze([15593841,7]),Object.freeze([9326633,8]),Object.freeze([5584896,9]),Object.freeze([12872817,10]),Object.freeze([4868682,11]),Object.freeze([8092539,12]),Object.freeze([11141023,13]),Object.freeze([7368171,14]),Object.freeze([11711154,15])])}),Object.freeze({id:"source-56f2",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([16777215,1]),Object.freeze([12282449,2]),Object.freeze([11138047,3]),Object.freeze([13463508,4]),Object.freeze([9037185,5]),Object.freeze([6902773,6]),Object.freeze([16777083,7]),Object.freeze([13013554,8]),Object.freeze([9271552,9]),Object.freeze([16100246,10]),Object.freeze([8487297,11]),Object.freeze([11974326,12]),Object.freeze([13500358,13]),Object.freeze([11640575,14]),Object.freeze([14737632,15])])}),Object.freeze({id:"source-249805",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([9689580,3]),Object.freeze([10771396,4]),Object.freeze([5783995,6]),Object.freeze([15400328,7]),Object.freeze([10442049,8]),Object.freeze([10132122,12])])}),Object.freeze({id:"aseprite",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([16777215,1]),Object.freeze([8535605,2]),Object.freeze([7582908,3]),Object.freeze([8669074,4]),Object.freeze([6528339,5]),Object.freeze([3946120,6]),Object.freeze([12766333,7]),Object.freeze([8803889,8]),Object.freeze([5587472,9]),Object.freeze([11627876,10]),Object.freeze([5263440,11]),Object.freeze([7895160,12]),Object.freeze([10607762,13]),Object.freeze([7630271,14]),Object.freeze([10461087,15])])})]);function Dt({r:e,g:t,b:r}){let n=f=>{let m=f/255;return m<=.04045?m/12.92:Math.pow((m+.055)/1.055,2.4)},i=n(e),o=n(t),a=n(r),c=i*.4124564+o*.3575761+a*.1804375,s=i*.2126729+o*.7151522+a*.072175,d=i*.0193339+o*.119192+a*.9503041,h=f=>f>.008856?Math.pow(f,1/3):7.787*f+16/116,u=h(c/.95047),g=h(s),p=h(d/1.08883);return{L:116*g-16,a:500*(u-g),b:200*(g-p)}}function Cn(e,t){let r=Math.sqrt(e.a*e.a+e.b*e.b),n=Math.sqrt(t.a*t.a+t.b*t.b),i=(r+n)/2,o=.5*(1-Math.sqrt(Math.pow(i,7)/(Math.pow(i,7)+Math.pow(25,7)))),a=e.a*(1+o),c=t.a*(1+o),s=Math.sqrt(a*a+e.b*e.b),d=Math.sqrt(c*c+t.b*t.b),h=(U,J)=>{if(U===0&&J===0)return 0;let ne=Math.atan2(J,U)*180/Math.PI;return ne<0&&(ne+=360),ne},u=h(a,e.b),g=h(c,t.b),p=t.L-e.L,f=d-s,m;s*d===0?m=0:Math.abs(g-u)<=180?m=g-u:g-u>180?m=g-u-360:m=g-u+360;let b=2*Math.sqrt(s*d)*Math.sin(m*Math.PI/360),O=(e.L+t.L)/2,T=(s+d)/2,C;s*d===0?C=u+g:Math.abs(u-g)<=180?C=(u+g)/2:u+g<360?C=(u+g+360)/2:C=(u+g-360)/2;let A=1-.17*Math.cos((C-30)*Math.PI/180)+.24*Math.cos(2*C*Math.PI/180)+.32*Math.cos((3*C+6)*Math.PI/180)-.2*Math.cos((4*C-63)*Math.PI/180),j=30*Math.exp(-Math.pow((C-275)/25,2)),M=2*Math.sqrt(Math.pow(T,7)/(Math.pow(T,7)+Math.pow(25,7))),S=(O-50)*(O-50),re=1+.015*S/Math.sqrt(20+S),K=1+.045*T,ce=1+.015*T*A,_=-Math.sin(2*j*Math.PI/180)*M,N=p/re,G=f/K,$=b/ce;return Math.sqrt(N*N+G*G+$*$+_*G*$)}function Fi(e){let t=e.length;if(t===0)return[];let r=e[0].length;if(r<t)throw new RangeError("assignment requires at least as many columns as rows");let n=new Float64Array(t+1),i=new Float64Array(r+1),o=new Int32Array(r+1),a=new Int32Array(r+1);for(let s=1;s<=t;s++){o[0]=s;let d=0,h=new Float64Array(r+1).fill(Number.MAX_VALUE),u=new Uint8Array(r+1);do{u[d]=1;let g=o[d],p=Number.MAX_VALUE,f=0;for(let m=1;m<=r;m++){if(u[m])continue;let b=e[g-1][m-1]-n[g]-i[m];b<h[m]&&(h[m]=b,a[m]=d),h[m]<p&&(p=h[m],f=m)}for(let m=0;m<=r;m++)u[m]?(n[o[m]]+=p,i[m]-=p):h[m]-=p;d=f}while(o[d]!==0);do{let g=a[d];o[d]=o[g],d=g}while(d!==0)}let c=new Array(t).fill(0);for(let s=1;s<=r;s++)o[s]>0&&o[s]<=t&&(c[o[s]-1]=s-1);return c}function Qi(e,t,r=hr){return pr(e,t,r)?.targets??null}function pr(e,t,r=hr){if(e.length===0)return null;let n=[],i=null;for(let a of r){let c=new Map(a.entries),s=new Set(a.ambiguousColors??[]);if(!e.every(h=>c.has(W(h))||s.has(W(h))))continue;if(e.some(h=>s.has(W(h))))return null;let d=e.map(h=>c.get(W(h)));if(!d.some(h=>h===void 0)){if(new Set(d).size!==d.length||i&&d.some((h,u)=>h!==i[u]))return null;i=d,n.push(a.id),n.push(...a.aliases??[])}}if(!i)return null;let o=new Set(t);return i.every(a=>o.has(a))?{targets:i,paletteIDs:n.sort()}:null}function Vi(e,t){let r=[...new Map(t.map(o=>[W(o),o])).values()],n=[],i=new Set;for(let o of e){let a=null,c=1/0,s=!1;for(let d of r){let h=(o.r-d.r)**2+(o.g-d.g)**2+(o.b-d.b)**2;h<c?(a=d,c=h,s=!1):h===c&&(s=!0)}if(!a||c>48||s||i.has(W(a)))return null;n.push(a),i.add(W(a))}return n}function Wi(e,t){if(!t?.isIndexed||!t.palette)return null;let r=Vi(e,t.palette);return r?pr(r,Array.from({length:16},(n,i)=>i)):null}var Tn=new WeakSet;function qi(e){return Tn.has(e)}function Xi(e){let t=Ut(e,"pngMetadata"),r=[137,80,78,71,13,10,26,10];(t.length<8||!r.every((o,a)=>t[a]===o))&&L("pngMetadata","invalidSignature"),t.length<33&&L("pngMetadata","truncatedChunk");let n=o=>t[o]*16777216+(t[o+1]<<16)+(t[o+2]<<8)+t[o+3];String.fromCharCode(...t.subarray(12,16))!=="IHDR"&&L("pngMetadata","invalidChunkOrder",{chunk:String.fromCharCode(...t.subarray(12,16))}),n(8)!==13&&L("pngMetadata","invalidHeader");let i=4294967295;for(let o=12;o<29;o++){i^=t[o];for(let a=0;a<8;a++)i=i&1?3988292384^i>>>1:i>>>1}return(i^4294967295)>>>0!==n(29)&&L("pngMetadata","invalidChunkChecksum",{chunk:"IHDR"}),In(t,16)}function In(e,t){let r=s=>e[s]*16777216+(e[s+1]<<16)+(e[s+2]<<8)+e[s+3],n=r(t),i=r(t+4),o=e[t+8],a=e[t+9],c={0:[1,2,4,8,16],2:[8,16],3:[1,2,4,8],4:[8,16],6:[8,16]};return(!n||!i||n>2147483647||i>2147483647||!c[a]?.includes(o)||e[t+10]!==0||e[t+11]!==0||e[t+12]>1)&&L("pngMetadata","invalidHeader"),{width:n,height:i,bitDepth:o,colorType:a,interlaceMethod:e[t+12]}}function Ki(e){let t=Ut(e,"pngMetadata"),r=[137,80,78,71,13,10,26,10],n=(u,g)=>L("pngMetadata",u,g===void 0?{}:{chunk:g});(t.length<8||!r.every((u,g)=>t[g]===u))&&n("invalidSignature");let i=u=>t[u]*16777216+(t[u+1]<<16)+(t[u+2]<<8)+t[u+3],o=(u,g)=>{let p=4294967295;for(let f=u;f<g;f++){p^=t[f];for(let m=0;m<8;m++)p=p&1?3988292384^p>>>1:p>>>1}return(p^4294967295)>>>0},a=8,c=null,s=null,d=null,h=!1;for(;a<t.length;){t.length-a<12&&n("truncatedChunk");let u=i(a),g=a+8,p=g+u;(u>2147483647||u>t.length-a-12)&&n("truncatedChunk");let f=Array.from(t.subarray(a+4,g));(!f.every(b=>b>=65&&b<=90||b>=97&&b<=122)||f[2]&32)&&n("invalidChunkType");let m=String.fromCharCode(...f);if(!c&&m!=="IHDR"&&n("invalidChunkOrder",m),m==="IHDR"&&u!==13&&n("invalidHeader"),m==="PLTE"&&(u===0||u>768||u%3)&&n("invalidPalette"),m==="tRNS"&&(u===0||u>256)&&n("invalidTransparency"),m==="IEND"&&u!==0&&n("invalidChunkOrder",m),["IHDR","PLTE","tRNS","IEND"].includes(m)&&o(a+4,p)!==i(p)&&n("invalidChunkChecksum",m),m==="IHDR")(c||a!==8)&&n("invalidChunkOrder",m),c=In(t,g);else if(m==="PLTE"){(h||s||d)&&n("invalidChunkOrder",m),([0,4].includes(c.colorType)||c.colorType===3&&u/3>2**c.bitDepth)&&n("invalidPalette"),s=[];for(let b=g;b<p;b+=3)s.push(Object.freeze({r:t[b],g:t[b+1],b:t[b+2]}))}else if(m==="tRNS")(h||d)&&n("invalidChunkOrder",m),c.colorType===3?(!s||u>s.length)&&n("invalidTransparency"):c.colorType===0?u!==2&&n("invalidTransparency"):c.colorType===2?u!==6&&n("invalidTransparency"):n("invalidTransparency"),d=Array.from(t.subarray(g,p));else if(m==="IDAT")c.colorType===3&&!s&&n("invalidPalette"),h=!0;else if(m==="IEND"){h||n("missingImageData");let b=c.colorType===3,O=b?[...d??[],...new Array(s.length-(d?.length??0)).fill(255)]:null,T=null;b&&[16,17].includes(s.length)&&mt.every((A,j)=>W(A)===W(s[j]))&&(s.length===16?T="sixteenColors":d?.length===17&&d.slice(0,16).every(A=>A===255)&&d[16]===0&&(T="sixteenColorsAndTransparency"));let C=Object.freeze({...c,palette:s&&Object.freeze(s),transparencyBytes:d&&Object.freeze(d),isIndexed:b,paletteEntryCount:s?.length??null,indexedPaletteAlpha:O&&Object.freeze(O),hasPartialPaletteTransparency:O?.some(A=>A!==0&&A!==255)??!1,canonicalPaletteLayout:T,declaresCanonicalC64Palette:T!==null});return Tn.add(C),C}else f[0]&32||n("unsupportedCriticalChunk",m);a=p+4}n("missingEnd")}var Ie=new WeakMap,Te=new WeakMap,Ce=new WeakMap,we=new WeakMap,Ke=new WeakMap,mr=e=>Object.freeze(e.map(Ve)),Je=e=>Object.freeze(e.map(t=>Object.freeze({sourceColor:Ve(t.sourceColor),targetIndex:t.targetIndex}))),qr=new Map(mt.map((e,t)=>[W(e),t])),$i=hr.find(e=>e.id==="pepto-default").entries,Mn=[[...$i].sort((e,t)=>e[1]-t[1]).map(([e])=>Dt({r:e>>16,g:e>>8&255,b:e&255})),mt.map(e=>Dt(e))],Gt=Array.from({length:16},(e,t)=>t),Hi=class{constructor(e){Ie.set(this,e),ze.set(this,"decoded"),Object.freeze(this)}get width(){return Ie.get(this).width}get height(){return Ie.get(this).height}get rowBytes(){return this.width*4}get colorSpace(){return Ie.get(this).colorSpace}get alphaMode(){return Ie.get(this).alphaMode}get rgba(){return new Uint8Array(Ie.get(this).rgba)}};function et({width:e,height:t,rgba:r,colorSpace:n="sRGB",alphaMode:i="straight"}){let o=cn(e,t),a=Ut(r);o!==a.length&&L("preparation","invalidRGBACount",{expected:o,actual:a.length});let c=new Uint8Array(a);if(o!==c.length&&L("preparation","invalidRGBACount",{expected:o,actual:c.length}),["sRGB","deviceRGB"].includes(n)||L("preparation","invalidColorSpace"),["straight","premultiplied"].includes(i)||L("preparation","invalidAlphaMode"),i==="premultiplied")for(let s=0;s<o;s+=4)[0,1,2].some(d=>c[s+d]>c[s+3])&&L("preparation","invalidPremultipliedPixel",{offset:s});return new Hi({width:e,height:t,rgba:c,colorSpace:n,alphaMode:i})}function ht(e){return Ie.has(e)?e:et(e)}function Yi(e,{stoppingAfter:t=Number.MAX_SAFE_INTEGER}={}){let r=Ut(e,"mapping");r.length%4&&L("mapping","invalidRGBACount",{expected:Math.floor(r.length/4)*4,actual:r.length}),(!Number.isSafeInteger(t)||t<0)&&L("mapping","invalidScanLimit");let n=new Set,i=[];for(let o=0;o<r.length;o+=4){let a=r[o+3];if(a===0)continue;a!==255&&L("mapping","partiallyTransparentPixel",{alpha:a});let c={r:r[o],g:r[o+1],b:r[o+2]},s=W(c);if(!n.has(s)&&(n.add(s),i.push(Ve(c)),i.length>t))return Object.freeze({colors:Object.freeze(i),exceededLimit:!0})}return i.length||L("mapping","noPixels"),Object.freeze({colors:Object.freeze(i),exceededLimit:!1})}function Zi(e,t=null){let r=mr(e).slice(),n=[];if(!t?.isIndexed||!t.palette)return Object.freeze(r);let i=(o,a)=>(o.r-a.r)**2+(o.g-a.g)**2+(o.b-a.b)**2;for(let o of t.palette){let a=-1,c=Number.MAX_VALUE;for(let s=0;s<r.length;s++){let d=i(r[s],o);d<c&&(c=d,a=s)}a>=0&&c<=48&&n.push(r.splice(a,1)[0])}return Object.freeze([...n,...r])}function Rn(e,t=Gt){if(!e.length)return Object.freeze([]);let r=Qi(e,t);if(r)return Je(e.map((o,a)=>({sourceColor:o,targetIndex:r[a]})));let n=e.map(o=>Dt(o)),i=null;for(let o of Mn){let a=n.map(d=>t.map(h=>Cn(d,o[h]))),c=Fi(a),s=0;for(let d=0;d<a.length;d+=1)s+=a[d][c[d]];(i===null||s<i.cost)&&(i={cost:s,assignment:c})}return Je(e.map((o,a)=>({sourceColor:o,targetIndex:t[i.assignment[a]]})))}var Ji=22;function eo(e){let t=0;for(let{sourceColor:r,targetIndex:n}of e){let i=Dt(r);t=Math.max(t,Math.min(...Mn.map(o=>Cn(i,o[n]))))}return t}function gr(e){return e.sourcePaletteRecognition.isRecognized||eo(e.proposedMappings)<=Ji}var Sn=class{constructor(e,t){e.length||L("mapping","noPixels"),e.length>16&&L("mapping","tooManyColors",{count:e.length,maximum:16});let r=new Set;for(let a of e){let c=W(a);r.has(c)&&L("mapping","duplicateSourceColor",{sourceColor:a}),r.add(c)}let n=rr(e,t),i=e.map(a=>n.get(W(a))),o=Gt.filter(a=>!i.includes(a));we.set(this,{colors:e,targets:i,unused:o,initialTargets:[...i],initialUnused:[...o]}),ze.set(this,"mapping"),Object.freeze(this)}get sourceColors(){return we.get(this).colors}get mappings(){let e=we.get(this);return Je(e.colors.map((t,r)=>({sourceColor:t,targetIndex:e.targets[r]})))}get usedTargetIndices(){return Uint8Array.from(we.get(this).targets).sort()}get unusedTargetIndices(){return Uint8Array.from(we.get(this).unused)}get targetPaletteIndices(){let e=we.get(this);return Uint8Array.from([...e.targets,...e.unused])}get targetPalette(){return Object.freeze(Array.from(this.targetPaletteIndices,e=>mt[e]))}targetIndexFor(e){let t=we.get(this),r=t.colors.findIndex(n=>W(n)===W(Ve(e)));return r<0?null:t.targets[r]}sourceColorAssignedTo(e){let t=we.get(this),r=t.targets.indexOf(e);return r<0?null:t.colors[r]}assign(e,t){(!Number.isInteger(t)||t<0||t>15)&&L("mapping","invalidTargetIndex",{targetIndex:t});let r=we.get(this),n=Ve(e),i=r.colors.findIndex(a=>W(a)===W(n));if(i<0&&L("mapping","missingSourceColor",{sourceColor:n}),r.targets[i]===t)return;let o=r.targets.indexOf(t);if(o>=0)[r.targets[i],r.targets[o]]=[r.targets[o],r.targets[i]];else{let a=r.unused.indexOf(t),c=r.targets[i];r.targets[i]=t,r.unused[a]=c}}swap(e,t){let r=we.get(this),n=a=>{let c=Ve(a),s=r.colors.findIndex(d=>W(d)===W(c));return s<0&&L("mapping","missingSourceColor",{sourceColor:c}),s},i=n(e),o=n(t);[r.targets[i],r.targets[o]]=[r.targets[o],r.targets[i]]}replaceMappings(e){let t=we.get(this),r=rr(t.colors,e),n=t.colors.map(a=>r.get(W(a))),i=new Set(n),o=[...t.unused.filter(a=>!i.has(a)),...t.targets.filter(a=>!i.has(a))];t.targets=n,t.unused=o}resetToInitialMappings(){let e=we.get(this);e.targets=[...e.initialTargets],e.unused=[...e.initialUnused]}};function to({sourceColors:e,mappings:t}){return new Sn(mr(e),t)}var ro=class{constructor(e){Te.set(this,e),ze.set(this,"prepared"),Object.freeze(this)}get sourceImage(){return Te.get(this).sourceImage}get pngMetadata(){return Te.get(this).metadata}get sourceColors(){return Te.get(this).colors}get sourceColorCount(){return this.sourceColors.length}get status(){return Te.get(this).status}get sourcePaletteRecognition(){return Te.get(this).recognition}get proposedMappings(){return Te.get(this).mappings}get transparentPixelMask(){return new Uint8Array(Te.get(this).mask)}get hasTransparency(){return Te.get(this).mask.includes(1)}get proposedTargetPalette(){return this.makeMappingState().targetPalette}get canonicalImage(){return this.status==="alreadyCanonical"?this.accept().indexedImage:null}makeMappingState(){return new Sn(this.sourceColors,this.proposedMappings)}accept(e=this.proposedMappings){let t=we.has(e)?e.mappings:e,r=Te.get(this),n=rr(r.colors,t),i=Ie.get(r.sourceImage),o=new Uint8Array(i.width*i.height);for(let c=0;c<o.length;c++){if(r.mask[c])continue;let s=c*4,d=i.rgba[s]<<16|i.rgba[s+1]<<8|i.rgba[s+2],h=n.get(d);h===void 0&&L("mapping","missingSourceColor",{sourceColor:Ve({r:i.rgba[s],g:i.rgba[s+1],b:i.rgba[s+2]})}),o[c]=h}let a=Je(r.colors.map(c=>({sourceColor:c,targetIndex:n.get(W(c))})));return new no({...r,prepared:this,mappings:a,indices:o,usesProposedMapping:a.every((c,s)=>c.targetIndex===r.mappings[s].targetIndex)})}},no=class{constructor(e){Ce.set(this,e),ze.set(this,"accepted"),Object.freeze(this)}get sourceImage(){return Ce.get(this).sourceImage}get pngMetadata(){return Ce.get(this).metadata}get sourceColors(){return Ce.get(this).colors}get preparedImport(){return Ce.get(this).prepared}get acceptedMappings(){return Ce.get(this).mappings}get sourcePaletteRecognition(){return Ce.get(this).recognition}get usesProposedMapping(){return Ce.get(this).usesProposedMapping}get indexedImage(){let e=Ce.get(this);return Object.freeze({width:e.sourceImage.width,height:e.sourceImage.height,indices:new Uint8Array(e.indices)})}get transparentPixelMask(){return new Uint8Array(Ce.get(this).mask)}get hasTransparency(){return Ce.get(this).mask.includes(1)}get usedCanonicalIndices(){return Uint8Array.from(this.acceptedMappings.map(e=>e.targetIndex)).sort()}get unusedCanonicalIndices(){let e=new Set(this.usedCanonicalIndices);return Uint8Array.from(Gt.filter(t=>!e.has(t)))}canonicalPreview(){let e=Ce.get(this),t=new Uint8Array(e.indices.length*4);for(let r=0;r<e.indices.length;r++){if(e.mask[r])continue;let n=mt[e.indices[r]],i=r*4;t[i]=n.r,t[i+1]=n.g,t[i+2]=n.b,t[i+3]=255}return et({width:e.sourceImage.width,height:e.sourceImage.height,rgba:t,colorSpace:"deviceRGB",alphaMode:"premultiplied"})}};function br(e,{metadata:t=null,diagnosticColorLimit:r=256,limits:n=Ne}={}){Me(e.width,e.height,n),(!Number.isSafeInteger(r)||r<16)&&L("preparation","invalidDiagnosticColorLimit",{limit:r});let i=ht(e),o=Ie.get(i),a;try{a=Yi(o.rgba,{stoppingAfter:r})}catch(f){throw f.code==="noPixels"&&L("preparation","noVisiblePixels"),f.code==="partiallyTransparentPixel"&&L("preparation",f.code,f.details),f}a.exceededLimit&&L("preparation","tooManyColors",{count:Object.freeze({kind:"exceeds",value:r}),maximum:16}),a.colors.length>16&&L("preparation","tooManyColors",{count:Object.freeze({kind:"exact",value:a.colors.length}),maximum:16}),t!==null&&!qi(t)&&L("preparation","invalidPNGMetadata");let c=t,s=Zi(a.colors,c),d=s.every(f=>qr.has(W(f))),h=d?null:Wi(s,c)??pr(s,Gt),u=Object.freeze({kind:d?"canonical":h?"known":"inferred",isRecognized:d||h!==null,paletteIDs:Object.freeze(h?[...h.paletteIDs]:[])}),g=d?Je(s.map(f=>({sourceColor:f,targetIndex:qr.get(W(f))}))):h?Je(s.map((f,m)=>({sourceColor:f,targetIndex:h.targets[m]}))):Rn(s),p=new Uint8Array(o.width*o.height);for(let f=0;f<p.length;f++)p[f]=o.rgba[f*4+3]===0?1:0;return new ro({sourceImage:i,metadata:c,colors:s,mappings:g,mask:p,status:d?"alreadyCanonical":"needsMapping",recognition:u})}function Xr(e){let t=Ie.get(ht(e));if(t.width<3)return null;let r=0,n=0,i=0,o=0;for(let a=0;a<t.height;a++)for(let c=0;c<t.width-1;c++){let s=(a*t.width+c)*4,d=s+4,h=[0,1,2,3].every(u=>t.rgba[s+u]===t.rgba[d+u]);c%2===0?(n++,h&&r++):(o++,h&&i++)}return r/n-i/o}function zn(e,t){let r=ht(e),n=ht(t);if(r.width!==n.width||r.height!==n.height||r.colorSpace!==n.colorSpace||r.alphaMode!==n.alphaMode)return null;let i=Xr(r),o=Xr(n);return i===null||o===null||Math.abs(i-o)<.02?null:i>o?0:1}function io({evenColumns:e,oddColumns:t,limits:r=Ne}){let n=Ie.get(ht(e)),i=Ie.get(ht(t));(n.width!==i.width||n.height!==i.height)&&L("relatedPhase","mismatchedDimensions"),(n.colorSpace!==i.colorSpace||n.alphaMode!==i.alphaMode)&&L("relatedPhase","incompatiblePixelFormat"),Me(n.width,n.height,r);let o=new Uint8Array(n.rgba);for(let a=0;a<n.height;a++)for(let c=1;c<n.width;c+=2){let s=(a*n.width+c)*4;o.set(i.rgba.subarray(s,s+4),s)}return et({width:n.width,height:n.height,rgba:o,colorSpace:n.colorSpace,alphaMode:n.alphaMode})}var oo=class{constructor(e){Ke.set(this,e),ze.set(this,"relatedPrepared"),Object.freeze(this)}get phaseA(){return Ke.get(this).phaseA}get phaseB(){return Ke.get(this).phaseB}get intent(){return Ke.get(this).intent}get evenColumnPhase(){return Ke.get(this).evenColumnPhase}get phaseOnlyColors(){return Ke.get(this).phaseOnlyColors}accept(e=this.intent.makeMappingState()){we.has(e)||L("mapping","invalidMappingState");let t=this.intent.accept(e),r=Array.from(t.unusedCanonicalIndices),n=new Set(this.phaseOnlyColors.map(W)),i=Ke.get(this).matchingPaletteMappings?.filter(h=>n.has(W(h.sourceColor))),o=i?.every(h=>r.includes(h.targetIndex))?i:Rn(this.phaseOnlyColors,r),a=Je([...t.acceptedMappings,...o]),c=new Map(a.map(h=>[W(h.sourceColor),h.targetIndex])),s=h=>h.accept(h.sourceColors.map(u=>({sourceColor:u,targetIndex:c.get(W(u))}))),d=Object.freeze({intent:t,phaseA:s(this.phaseA),phaseB:s(this.phaseB),evenColumnPhase:this.evenColumnPhase,sharedMappings:a,phaseOnlyMappings:o});return ze.set(d,"relatedAccepted"),d}};function jn({phaseA:e,phaseB:t,evenColumnPhase:r="phaseB",limits:n=Ne}){(!Te.has(e)||!Te.has(t))&&L("relatedPhase","invalidPreparedImport"),["phaseA","phaseB"].includes(r)||L("relatedPhase","invalidPhaseRole");let i=r==="phaseA"?e:t,o=r==="phaseA"?t:e,a=io({evenColumns:i.sourceImage,oddColumns:o.sourceImage,limits:n}),c=new Map([...e.sourceColors,...t.sourceColors].map(u=>[W(u),u]));c.size>16&&L("relatedPhase","tooManySourceColors",{count:c.size,maximum:16});let s=br(a,{limits:n}),d=new Set(s.sourceColors.map(W)),h=mr([...c.values()].filter(u=>!d.has(W(u))).sort((u,g)=>u.r-g.r||u.g-g.g||u.b-g.b));return new oo({phaseA:e,phaseB:t,intent:s,evenColumnPhase:r,phaseOnlyColors:h})}var y=Math.fround,vr=3.141592502593994,ge=Float32Array.from({length:256},(e,t)=>y(t/255));function Pn(e){let t=Math.round(e);return t-e===.5&&t%2!==0?t-1:t}function Ye(e){return e>0?e<1?Pn(y(e*255)):255:0}function ao(e){return{radius:y(e.radius),tubeGamma:y(e.crtGamma),spotSize:y(e.spotSize),spotGrowth:y(e.spotGrowth),maskStrength:y(e.maskStrength),maskBrightBoost:y(e.maskBrightBoost),halation:y(e.halation),blurWidth:y(e.blurWidth),rasterBloom:y(e.rasterBloom),overscan:1}}function Ln(e){let t=y(y(Math.round(e.brightness*1e3))*y(.001)),r=y(y(Math.round(e.contrast*1e3))*y(.001)),n=null;if(t!==1||r!==1){let s=y(.00392156862745098);n=Uint8Array.from({length:256},(d,h)=>{let u=y(h*s),g=Math.min(Math.max(y(y(y(u*r)+t)-1),0),1);return Math.trunc(y(g*255))})}let i=e.saturation===1?null:y(e.saturation);if(!n&&i===null)return null;let[o,a,c]=[y(.299),y(.587),y(.114)];return(s,d,h,u,g)=>{if(n&&([s,d,h]=[n[s],n[d],n[h]]),i===null){u[g]=s,u[g+1]=d,u[g+2]=h;return}let[p,f,m]=[ge[s],ge[d],ge[h]],b=y(y(y(p*o)+y(f*a))+y(m*c));u[g]=Ye(y(b+y(y(p-b)*i))),u[g+1]=Ye(y(b+y(y(f-b)*i))),u[g+2]=Ye(y(b+y(y(m-b)*i)))}}function so(e){if(e<960)return null;let t=y(500/e),r=y(40/e),n=y(t-y(.5*r)),i=y(t+y(.5*r)),o=Math.max(0,y(i-.5)),a=[y(y(i+n)-y(y(o*o)/y(i-n)))],c=y(2*vr);for(let s=1;s<=7;s++){let d=y(c*s),h=y(y(Math.cos(y(d*n)))-y(Math.cos(y(d*Math.min(i,.5)))));a.push(y(y(2*h)/y(y(d*d)*y(i-n))))}return Float32Array.from(a)}function co(e,t,r){return[y(e),y(y(t)/y(.75))].map(n=>{let i=y(y(r*n)/320),o=Array.from({length:9},(c,s)=>y(Math.exp(y(y(-(s*s)/i)/i)))),a=0;for(let c=1;c<=8;c++)a=y(a+o[c]);return o.push(y(1/y(1+y(2*a)))),Float32Array.from(o)})}function lo(e,t){let r=[],n=e,i=t,o=y(1/(e*t));do{n=Math.trunc((n+7)/8),i=Math.trunc((i+7)/8),o=y(o*64);let a=n===1&&i===1;r.push({width:n,height:i,gain:a?o:1})}while(n>1||i>1);return r}function uo(e){let t=y(1/e),r=y(.04),n=(i,o)=>Ye(y(Math.pow(y(y(Math.pow(i,e))+y(r*y(Math.pow(o,e)))),t)));return{redGreen:Uint8Array.from({length:256},(i,o)=>n(ge[o],ge[o])),blue:Uint8Array.from({length:256},(i,o)=>n(ge[o],ge[o&252]))}}function fo(e){return Float32Array.from(ge,t=>y(Math.pow(t,e)))}var l=Math.fround,Kr=l(1-2**-24),Et=(e,t)=>Number.isNaN(e)?t:Number.isNaN(t)?e:Math.max(e,t),Nt=(e,t)=>Number.isNaN(e)?t:Number.isNaN(t)?e:Math.min(e,t),kn=e=>Nt(Et(e,0),1),ct=(e,t)=>t<e?t:e;function Dn(e,t){let{width:r,height:n}=e,i=Ln(t),o=new Uint8Array(r*n*3);if(e.rgba){let{rgba:a}=e;for(let c=0,s=0;s<o.length;c+=4,s+=3)i?i(a[c],a[c+1],a[c+2],o,s):[o[s],o[s+1],o[s+2]]=[a[c],a[c+1],a[c+2]]}else{let a=new Uint8Array(48);mt.forEach(({r:c,g:s,b:d},h)=>{i?i(c,s,d,a,h*3):a.set([c,s,d],h*3)});for(let c=0,s=0;c<e.indices.length;c++,s+=3){let d=e.indices[c]*3;o[s]=a[d],o[s+1]=a[d+1],o[s+2]=a[d+2]}}return{width:r,height:n,rgb:o}}function ho(e){let t=Dn({width:16,height:1,indices:Uint8Array.from({length:16},(r,n)=>n)},e);return Array.from({length:16},(r,n)=>({r:t.rgb[n*3],g:t.rgb[n*3+1],b:t.rgb[n*3+2]}))}function po({width:e,height:t,rgb:r},n){let i=new Uint8Array(r.length);for(let o=0;o<t;o++){let a=o*e;for(let c=0;c<e;c++)for(let s=0;s<3;s++){let d=u=>u<0||u>=e?0:ge[r[(a+u)*3+s]],h=l(d(c)*n[0]);for(let u=1;u<=7;u++)h=l(h+l(d(c-u)*n[u])),h=l(h+l(d(c+u)*n[u]));i[(a+c)*3+s]=Ye(h)}}return{width:e,height:t,rgb:i}}function mo(e){let t=e;for(let r of lo(e.width,e.height)){let n=t,i=l(r.gain/64),o=new Uint8Array(r.width*r.height*3);for(let a=0;a<r.height;a++)for(let c=0;c<r.width;c++)for(let s=0;s<3;s++){let d=0;for(let u=a*8;u<Math.min(a*8+8,n.height);u++)for(let g=c*8;g<Math.min(c*8+8,n.width);g++)d+=n.rgb[(u*n.width+g)*3+s];let h=Pn(l(d*i));o[(a*r.width+c)*3+s]=Math.min(h,255)}t={width:r.width,height:r.height,rgb:o}}return l(l(l(ge[t.rgb[0]]+ge[t.rgb[1]])+ge[t.rgb[2]])/3)}function go({width:e,height:t,rgb:r},n){let{redGreen:i,blue:o}=uo(n),a=new Uint8Array(r.length);for(let c=0;c<r.length;c+=3)a[c]=i[r[c]],a[c+1]=i[r[c+1]],a[c+2]=o[r[c+2]];return{width:e,height:t,rgb:a}}function $r({width:e,height:t,rgb:r},n,i,o){let a=fo(o),c=l(1/o),s=new Uint8Array(r.length);for(let d=0;d<t;d++)for(let h=0;h<e;h++)for(let u=0;u<3;u++){let g=0;for(let p=-8;p<=8;p++){let f=n?h:Math.min(Math.max(h+p,0),e-1),m=n?Math.min(Math.max(d+p,0),t-1):d;g=l(g+l(a[r[(m*e+f)*3+u]]*i[Math.abs(p)]))}s[(d*e+h)*3+u]=Ye(l(Math.pow(l(g*i[9]),c)))}return{width:e,height:t,rgb:s}}var Hr=new WeakMap;function wr(e,t){let r=ao(t),n=JSON.stringify([t.brightness,t.contrast,t.saturation,t.crtGamma,t.blurWidth]),i=Hr.get(e);if(i?.key!==n){let o=r.tubeGamma,a=Dn(e,t),c=so(a.width),s=c?po(a,c):a,[d,h]=co(a.width,a.height,r.blurWidth),u=go(s,o),g=$r($r(u,!1,d,o),!0,h,o);i={key:n,image:u,blur:g,meanBrightness:mo(s)},Hr.set(e,i)}return{parameters:r,image:i.image,blur:i.blur,meanBrightness:i.meanBrightness}}var Pt=2,pt=l(.75);function Yr(e,t,r){let n=Et(l(Math.sqrt(l(l(e*e)+l(t*t)))),l(1e-5)),i=l(l(Math.sin(l(n/r)))/n),o=l(1-l(Math.cos(l(n/r)))),a=l(l(Pt/r)+o);return[l(l(Pt*l(e*i))/a),l(l(Pt*l(t*i))/a)]}function Nn(e,t){let r=l(1-l(e.rasterBloom*l(t-.5))),n=Yr(.5,0,e.radius)[0],i=Yr(0,l(.5*pt),e.radius)[1],o=l(l(2*n)/1),a=l(l(2*i)/pt),c=a>=o?a:o,s=l(e.spotSize+e.spotGrowth),d=l(s/l(1+l(Math.exp(l(-1/l(s*s))))));return{rasterBloom:r,stretch:c,beamNorm:d}}function bo(e,t,r,n,i,o,a,c){let s=l(l(e+.5)/r),d=l(l(t+.5)/n);if(!i){c[0]=l(l(l(s-.5)/o.overscan)+.5),c[1]=l(l(l(d-.5)/o.overscan)+.5);return}let h=o.radius,u=Pt,g=l(l(l(s-.5)*1)*a),p=l(l(l(d-.5)*pt)*a),f=l(l(l(g*g)+l(p*p))+l(u*u)),m=l(-2*l(l(h*u)+l(u*u))),b=l(l(u*u)+l(l(2*h)*u)),O=l(l(l(-m)-l(Math.sqrt(l(l(m*m)-l(l(4*f)*b)))))/l(2*f)),T=l(l(O*g)/h),C=l(l(O*p)/h),A=Et(Math.abs(l(h*l(Math.acos(l(Math.sqrt(l(1-l(l(T*T)+l(C*C))))))))),l(1e-5)),j=l(Math.sin(l(A/h)));c[0]=l(l(l(l(T*A)/j)/1)+.5),c[1]=l(l(l(l(C*A)/j)/pt)+.5)}function vo(e,t){let r=l(.01),n=l(ct(e,l(1-e))*1),i=l(ct(t,l(1-t))*pt),o=l(r-ct(n,r)),a=l(r-ct(i,r));return kn(l(l(r-l(Math.sqrt(l(l(o*o)+l(a*a)))))*1e3))}function St(e){let t=Et(Math.abs(l(e*vr)),l(1e-5));return l(l(l(2*l(Math.sin(t)))*l(Math.sin(l(t*.5))))/l(t*t))}var Zr=e=>Math.trunc(Nt(Et(e,-1e6),1e6));function ft({parameters:e,image:t,blur:r,meanBrightness:n},i,o,a){let{rasterBloom:c,stretch:s,beamNorm:d}=Nn(e,n),h=e.tubeGamma,{spotSize:u,spotGrowth:g,halation:p,maskStrength:f,maskBrightBoost:m}=e,b=l(e.blurWidth/320),O=l(1-l(f*l(1-m))),T=l(O+l(l(1-O)*.5)),C=l(T/.5),A=l(1-f),j=l(f*m),M=l(.0031308),S=l(12.92),re=l(1.055),K=l(.055),ce=l(1/l(2.4)),_=l(.1749),N=t.width,G=t.height,$=l(G),U=new Uint8Array(o*a*4).fill(255),J=o+o%2,ne=new Float32Array(J*2),ee=new Float32Array(J*2),te=new Float32Array(J*2),k=[0,0],B=[0,0,0,0],le=[[0,0,0],[0,0,0],[0,0,0]],ye=[0,0,0],be=[0,0,0],je=(Q,F,H)=>{for(let x=0;x<3;x++){let P=0;for(let ae=0;ae<4;ae++){let pe=Q-1+ae,fe=pe>=0&&F>=0&&pe<N&&F<G?ge[t.rgb[(F*N+pe)*3+x]]:0;P=l(ae===0?fe*B[0]:P+l(fe*B[ae]))}H[x]=l(Math.pow(kn(P),h))}},_e=(Q,F)=>{let H=l(Q/F);return l(l(d*l(Math.exp(l(-H*H))))/F)},Pe=(Q,F,H)=>{let x=l(u+l(g*l(Math.pow(H,3)))),P=l(l(l(_e(Q,x)+_e(l(Q+F),x))/3)+l(_e(l(Q-F),x)/3));return l(H*P)},Be=(Q,F,H)=>ge[r.rgb[(F*r.width+Q)*3+H]],qe=(Q,F)=>Q<=0?0:Q>=F-1?F-1:Math.trunc(Q),xe=Q=>{let F=l(Math.exp(l(-Q*Q)));return l(l(l((Q<0?-.5:.5)*l(Math.sqrt(l(1-F))))*l(1+l(_*F)))+.5)},ve=Q=>Q<M?l(S*Q):l(l(re*l(Math.pow(Q,ce)))-K);for(let Q=0;Q<a;Q+=2){for(let F=0;F<2;F++)for(let H=0;H<J;H++){let x=F*J+H;bo(H,Q+F,o,a,i,e,s,k),ne[x]=k[0],ee[x]=k[1],te[x]=l(l(l(l(k[1]-.5)*c)+.5)*$)}for(let F=0;F<2&&Q+F<a;F++)for(let H=0;H<o;H++){let x=F*J+H,P=F*J+(H&-2),ae=l(te[P+1]-te[P]),pe=l(te[J+H]-te[H]),fe=((Q+F)*o+H)*4,me=ne[x],Oe=ee[x];if(!Number.isFinite(me)||!Number.isFinite(Oe)){U[fe]=0,U[fe+1]=0,U[fe+2]=0;continue}let he=l(l(Math.abs(ae)+Math.abs(pe))/3),Ge=vo(me,Oe),ue=l(l(l(me-.5)*c)+.5),Ee=l(l(l(Oe-.5)*c)+.5),Fe=l(l(ue*N)-.5),w=l(l(Ee*G)-0),E=Math.floor(Fe),I=Math.floor(w),z=Nt(l(Fe-E),Kr),D=Nt(l(w-I),Kr),Z=Zr(E),Y=Zr(I);B[0]=St(l(1+z)),B[1]=St(z),B[2]=St(l(1-z)),B[3]=St(l(2-z));let Ae=l(l(l(B[0]+B[1])+B[2])+B[3]);for(let ie=0;ie<4;ie++)B[ie]=l(B[ie]/Ae);let Xe=l(D-.5);je(Z,Y,le[0]),je(Z,Y-1,le[1]),je(Z,Y+1,le[2]);let Sr=l(l(ue*r.width)-.5),zr=l(l(Ee*r.height)-.5),Xt=Math.floor(Sr),Kt=Math.floor(zr),jr=l(Sr-Xt),ti=l(zr-Kt),Pr=qe(Xt,r.width),Lr=qe(l(Xt+1),r.width),kr=qe(Kt,r.height),Dr=qe(l(Kt+1),r.height),ri=l(l(ct(ue,l(1-ue))*1)/b),ni=l(l(ct(Ee,l(1-Ee))*pt)/b),ii=l(xe(ri)*xe(ni)),oi=l(Ge*c);for(let ie=0;ie<3;ie++){let Qe=l(l(Pe(Xe,he,le[0][ie])+Pe(l(Xe+1),he,le[1][ie]))+Pe(l(Xe-1),he,le[2][ie])),nt=Be(Pr,kr,ie),$t=Be(Lr,kr,ie),Tt=Be(Pr,Dr,ie),si=Be(Lr,Dr,ie),Nr=l(nt+l(l($t-nt)*jr)),ci=l(Tt+l(l(si-Tt)*jr));be[ie]=l(Math.pow(l(Nr+l(l(ci-Nr)*ti)),h)),Qe=l(Qe+l(l(l(be[ie]*ii)-Qe)*p)),ye[ie]=l(Qe*oi)}let ai=(H&1)===0;for(let ie=0;ie<3;ie++){let Qe=ye[ie],nt=l(l(A*Qe)+l(l(j*Qe)*Qe)),$t=l(l(C*Qe)-l(l(l(1/.5)-1)*nt)),Tt=ie===1===ai?0:1;U[fe+ie]=Ye(ve(l(nt+l(l($t-nt)*Tt))))}}}return{width:o,height:a,rgba:U}}function wo(e,{settings:t,width:r,height:n,deviceScale:i}){let o=wr(e,t);if(i===1)return ft(o,t.curvature,r,n);let a=ft(o,t.curvature,r*i,n*i),c=null;return{width:r,height:n,device:a,get rgba(){return c??=ft(o,t.curvature,r,n),c.rgba}}}var tr=Object.freeze({presetMaximum:1,shareOverOne:.001,mean:.03});function yo(e,t){if(e.length!==t.length)return{maximum:1/0,shareOverOne:1,mean:1/0};let r=0,n=0,i=0;for(let a=0;a<e.length;a+=4){let c=0;for(let s=0;s<3;s++){let d=Math.abs(e[a+s]-t[a+s]);c=Math.max(c,d),i+=d}r=Math.max(r,c),c>1&&(n+=1)}let o=e.length/4;return{maximum:r,shareOverOne:n/o,mean:i/(o*3)}}function xo(e,t){return bi(t)?e.maximum<=tr.presetMaximum:e.shareOverOne<=tr.shareOverOne&&e.mean<=tr.mean}var Le=Math.fround,Oo=`#version 300 es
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

const float PI = ${vr};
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
}`,ke=Object.freeze({image:11,blur:12,unitValues:13});function Ao(e){let{gl:t}=e,r=null,n=!1;function i(){e.prepare();let s=e.program(Oo,ke);t.uniform1ui(s.uniforms.zero,0);let d=e.texture(ke.unitValues);return e.upload(ke.unitValues,d,t.R32F,256,1,t.RED,t.FLOAT,ge),{generation:e.generation,limit:e.limit,final:s,unitValues:d,image:e.texture(ke.image),blur:e.texture(ke.blur),planes:null}}function o(s,d){if(s.planes?.image===d.image&&s.planes?.blur===d.blur)return;let{width:h,height:u}=d.image;e.upload(ke.image,s.image,t.RGB8UI,h,u,t.RGB_INTEGER,t.UNSIGNED_BYTE,d.image.rgb),e.upload(ke.blur,s.blur,t.RGB8UI,h,u,t.RGB_INTEGER,t.UNSIGNED_BYTE,d.blur.rgb),s.planes={image:d.image,blur:d.blur}}function a(s,d,h,u){r?.generation!==e.generation&&(r=i());let g=r,{image:p}=s;if([p.width,p.height,h,u].some(S=>S>g.limit)||!e.fit(h,u))return!1;for(let[S,re]of[[ke.image,g.image],[ke.blur,g.blur],[ke.unitValues,g.unitValues]])t.activeTexture(t.TEXTURE0+S),t.bindTexture(t.TEXTURE_2D,re);o(g,s);let{parameters:f}=s,{rasterBloom:m,stretch:b,beamNorm:O}=Nn(f,s.meanBrightness),{maskStrength:T,maskBrightBoost:C}=f,A=Le(1-Le(T*Le(1-C))),j=Le(A+Le(Le(1-A)*.5)),M=g.final.uniforms;t.useProgram(g.final.program),t.uniform2i(M.imageSize,p.width,p.height),t.uniform2i(M.outputSize,h,u),t.uniform1i(M.curvature,d?1:0);for(let S of["radius","tubeGamma","spotSize","spotGrowth","halation","overscan"])t.uniform1f(M[S],f[S]);return t.uniform1f(M.rasterBloom,m),t.uniform1f(M.stretch,b),t.uniform1f(M.beamNorm,O),t.uniform1f(M.blurScale,Le(f.blurWidth/320)),t.uniform1f(M.darkGain,Le(1-T)),t.uniform1f(M.boost,Le(T*C)),t.uniform1f(M.brightGain,Le(j/.5)),t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,h,u),t.drawArrays(t.TRIANGLES,0,3),!t.isContextLost()}function c(s){if(n||!e.usable)return null;try{return s()}catch(d){if(d instanceof dt)return r=null,n=!0,null;throw d}}return{get usable(){return!n&&e.usable},draw(s,d,h,u,g){return c(()=>a(d,h,u,g)?(e.copy(s,u,g),!0):!1)??!1},read(s,d,h,u){return c(()=>a(s,d,h,u)?e.read(h,u):null)}}}function Eo(){let r=new Uint8Array(4e3);for(let o=0;o<1e3;o++){let a=o%40,c=Math.floor(o/40);r.set([a*6&255,c*10&255,(a+c)*13&255,255],o*4)}let n={width:40,height:25,rgba:r};return[[n,{curvature:!0},75,51],[n,{curvature:!1,saturation:1.6},80,50],[n,{curvature:!0,maskStrength:.6,maskBrightBoost:.25,spotSize:.38,spotGrowth:.2,rasterBloom:.04,halation:.2,blurWidth:3.5,radius:2.2,crtGamma:2.8,brightness:.9,contrast:1.15,saturation:.7},113,75]].map(([o,a,c,s])=>({picture:o,settings:pn(a),width:c,height:s}))}function Co(e){return Eo().map(({picture:t,settings:r,width:n,height:i})=>{let o=wr(t,r),a=ft(o,r.curvature,n,i).rgba,c=e.read(o,r.curvature,n,i),s=c?yo(a,c):null;return{width:n,height:i,curvature:r.curvature,difference:s,passes:s!==null&&xo(s,r)}})}var Ot,yt;function To(){if(Ot===void 0){let e=An();Ot=e?Ao(e):null}return Ot}function Io(){if(yt===void 0){yt=!1;try{let e=To();yt=!!(e&&Co(e).every(t=>t.passes))}catch{yt=!1}}return yt&&Ot?.usable?Ot:null}function Mo(e,{settings:t,width:r,height:n,deviceScale:i}){let o=Io();if(!o)return null;let a=wr(e,t),c={width:r*i,height:n*i},s=null,d=null;return{width:r,height:n,get rgba(){return s??=ft(a,t.curvature,r,n),s.rgba},device:{...c,draw(h){if(o.draw(h,a,t.curvature,c.width,c.height))return!0;d??=ft(a,t.curvature,c.width,c.height);let u=h.createImageData(c.width,c.height);return u.data.set(d.rgba),h.putImageData(u,0,0),!1}}}}var At=new WeakMap;function We(e){if(e?.aborted)throw new se("pngAdapter","aborted")}function ir(e,t,r=()=>{}){if(!t)return e;let n,i=new Promise((o,a)=>{n=()=>{r(),a(new se("pngAdapter","aborted"))},t.addEventListener("abort",n,{once:!0}),t.aborted&&n()});return Promise.race([e,i]).finally(()=>t.removeEventListener("abort",n))}var Ro=class{constructor(e,t){At.set(this,{bytes:e,metadata:t}),Object.freeze(this)}get metadata(){return At.get(this).metadata}get bytes(){return new Uint8Array(At.get(this).bytes)}};async function So(e,{signal:t,limits:r=Ne}={}){if(We(t),At.has(e))return Me(e.metadata.width,e.metadata.height,r),e;let n;if(typeof Blob<"u"&&e instanceof Blob){let o=new Uint8Array(await ir(e.slice(0,33).arrayBuffer(),t));We(t);let a=Xi(o);Me(a.width,a.height,r),n=new Uint8Array(await ir(e.arrayBuffer(),t))}else if(e instanceof ArrayBuffer)n=new Uint8Array(e.slice(0));else if(e instanceof Uint8Array)n=new Uint8Array(e);else throw new se("pngAdapter","invalidPNGInput");We(t);let i=Ki(n);return Me(i.width,i.height,r),new Ro(n,i)}async function Un(e,{signal:t,limits:r=Ne}={}){let n=await So(e,{signal:t,limits:r});if(We(t),typeof document>"u"||typeof Image>"u")throw new se("pngAdapter","browserUnavailable");let i=new Image,o=URL.createObjectURL(new Blob([At.get(n).bytes],{type:"image/png"})),a;try{i.src=o;try{await ir(i.decode(),t,()=>{i.src=""})}catch(u){throw u instanceof se?u:new se("pngAdapter","unreadableImage")}We(t);let c=i.naturalWidth,s=i.naturalHeight;Me(c,s,r),a=document.createElement("canvas"),a.width=c,a.height=s;let d=a.getContext("2d",{willReadFrequently:!0,colorSpace:"srgb"});if(!d)throw new se("pngAdapter","imageConversionFailed");d.imageSmoothingEnabled=!1,d.drawImage(i,0,0);let h=et({width:c,height:s,rgba:d.getImageData(0,0,c,s).data,colorSpace:"sRGB",alphaMode:"straight"});return We(t),Object.freeze({image:h,metadata:n.metadata})}finally{i.src="",URL.revokeObjectURL(o),a&&(a.width=0,a.height=0)}}async function _n(e,{signal:t,limits:r=Ne,diagnosticColorLimit:n=256}={}){if(We(t),!Number.isSafeInteger(n)||n<16)throw new se("preparation","invalidDiagnosticColorLimit",{limit:n});let i=await Un(e,{signal:t,limits:r});We(t);let o=br(i.image,{metadata:i.metadata,limits:r,diagnosticColorLimit:n});return We(t),o}var ot=new WeakMap,zo=Object.freeze(["c64","rgb"]),Bn=class{constructor(e){ot.set(this,e),ze.set(this,"picture"),Object.freeze(this)}get kind(){return ot.get(this).kind}get width(){return ot.get(this).width}get height(){return ot.get(this).height}get preparedImport(){return ot.get(this).prepared??null}get hasC64Colors(){let e=this.preparedImport;return e&&gr(e)}};function jo(e){return ot.get(e)}function Jr(e){let{width:t,height:r,alphaMode:n}=e,i=e.rgba,o=new Uint8Array(i.length),a=new Uint8Array(i.length),c=!1;for(let s=0;s<i.length;s+=4){let d=i[s+3];c||=d!==0,o[s+3]=a[s+3]=d;for(let h=s;h<s+3;h++)n==="premultiplied"?(a[h]=i[h],o[h]=d?Math.round(i[h]*255/d):0):(o[h]=i[h],a[h]=Math.round(i[h]*d/255))}if(!c)throw new se("preparation","noVisiblePixels");return new Bn({kind:"rgb",width:t,height:r,straight:o,premultiplied:a})}function Ft(e,{kind:t,metadata:r=null,limits:n,diagnosticColorLimit:i=256}={}){if(t!==void 0&&!zo.includes(t))throw new se("preparation","invalidPictureKind",{kind:t});let o=ze.get(e)==="decoded"?e:et(e);if(t==="rgb")return Me(o.width,o.height,n),Jr(o);try{let a=br(o,{metadata:r,limits:n,diagnosticColorLimit:i});if(t==="c64"||gr(a))return new Bn({kind:"c64",width:o.width,height:o.height,prepared:a})}catch(a){if(t==="c64"||!(a instanceof se)||!["tooManyColors","partiallyTransparentPixel"].includes(a.code))throw a}return Jr(o)}async function yr(e,{kind:t,signal:r,limits:n,diagnosticColorLimit:i=256}={}){let o=await Un(e,{signal:r,limits:n});if(r?.aborted)throw new se("pngAdapter","aborted");return Ft(o.image,{kind:t,metadata:o.metadata,limits:n,diagnosticColorLimit:i})}function X(e,t={},r){let n=new se("controller",e,t);return r!==void 0&&(n.cause=r),n}function Se(e,t){try{return t()}catch(r){throw r instanceof se?r:X(e,{},r)}}function Gn(e,t){if(!e||typeof e!="object"||Array.isArray(e))throw X("invalidOptions");for(let r of Object.keys(e))if(!t.includes(r))throw X("invalidOptions",{key:r})}function en(e){return Se("invalidOutput",()=>_t(e))}var xr=Object.freeze(["auto","vice","crt-geom-deluxe"]),Or="auto";function lt(e,t){return e!=="auto"?e:t==="rgb"?"crt-geom-deluxe":"vice"}function Ar(e,t="vice"){return t==="crt-geom-deluxe"?ho(zt(e)).map(({r,g:n,b:i})=>Uint8ClampedArray.of(r,n,i)):Gi(ar(e,e.chipRevision))}function tn(e){if(!["pixels","display"].includes(e))throw X("invalidMode");return e}function rn(e){if(!xr.includes(e))throw X("invalidRenderer");return e}function nn(e){return Se("invalidPixelAspect",()=>Bt(e)),e}function on(e){if(typeof e!="boolean")throw X("invalidAspectCorrection");return e}function an(e){if(!Number.isSafeInteger(e)||e<1)throw X("invalidDeviceScale");return e}function sn(e){if(typeof e!="number"||!Number.isFinite(e)||e<1)throw X("invalidPhaseDuration");return e}function Po(e){if(e!==void 0){if(ze.get(e)==="mapping"&&(e=e.mappings),!Array.isArray(e))throw X("invalidMapping");return Se("invalidMapping",()=>e.map(t=>({sourceColor:Ve(t.sourceColor),targetIndex:t.targetIndex})))}}function Lo(e){Gn(e,["mapping","signal","limits","diagnosticColorLimit"]);let{signal:t,diagnosticColorLimit:r=256}=e;if(t!==void 0&&(!t||typeof t.aborted!="boolean"||typeof t.addEventListener!="function"||typeof t.removeEventListener!="function"))throw X("invalidSignal");if(t?.aborted)throw X("aborted");if(Me(1,1,e.limits),!Number.isSafeInteger(r)||r<16)throw X("invalidOptions",{key:"diagnosticColorLimit"});return{signal:t,mapping:Po(e.mapping),limits:e.limits===void 0?void 0:{...e.limits},diagnosticColorLimit:r}}function ko(e,{mapping:t,limits:r}){if(t!==void 0)throw X("invalidMapping",{reason:"notC64Art"});let{width:n,height:i,straight:o,premultiplied:a}=jo(e);return Me(n,i,r),{kind:"still",pictureKind:"rgb",hasC64Colors:null,values:{},images:{intent:Object.freeze({width:n,height:i,rgba:a})},straight:Object.freeze({width:n,height:i,rgba:o}),frameKey:null,displayFrames:{}}}async function Do(e,{mapping:t,limits:r,diagnosticColorLimit:n},i){let o=ze.get(e),a,c=!1;if(o!=="picture"&&o!=="prepared"&&o!=="accepted"&&o!=="relatedAccepted"&&o!=="relatedPrepared"){if(o==="decoded"||e&&typeof e=="object"&&"rgba"in e)e=Se("invalidInput",()=>Ft(e,{limits:r,diagnosticColorLimit:n}));else if(typeof Blob<"u"&&e instanceof Blob||e instanceof Uint8Array||e instanceof ArrayBuffer)e=await yr(e,{signal:i,limits:r,diagnosticColorLimit:n});else throw X("invalidInput");o="picture"}if(o==="picture"){if(e.kind==="rgb")return ko(e,{mapping:t,limits:r});e=e.preparedImport,o="prepared"}if(o==="accepted"||o==="relatedAccepted"){if(t!==void 0)throw X("invalidMapping",{reason:"acceptedInputAlreadyMapped"});a=e,c=o==="relatedAccepted"}else if(o==="relatedPrepared"){let h=t===void 0?void 0:to({sourceColors:e.intent.sourceColors,mappings:t});a=e.accept(h),c=!0}else a=e.accept(t);let s=c?{intent:a.intent,phaseA:a.phaseA,phaseB:a.phaseB}:{intent:a},d={};for(let[h,u]of Object.entries(s)){let g=u.indexedImage;Me(g.width,g.height,r),d[h]=g}return{kind:c?"related":"still",pictureKind:"c64",hasC64Colors:Object.values(s).every(h=>gr(h.preparedImport)),values:s,images:d,frameKey:null,displayFrames:{}}}function Fn(e={}){Gn(e,["canvas","settings","output","mode","aspectCorrection","playing","phaseDurationMilliseconds","deviceScale","webgl","renderer","pixelAspect"]);let t=Se("invalidSettings",()=>at(e.settings)),r=rn(e.renderer===void 0?Or:e.renderer),n=nn(e.pixelAspect===void 0?ur:e.pixelAspect),i=en(e.output===void 0?or:e.output),o=tn(e.mode===void 0?"display":e.mode),a=on(e.aspectCorrection===void 0?!0:e.aspectCorrection),c=e.playing===void 0?!0:e.playing;if(typeof c!="boolean")throw X("invalidPlaying");let s=sn(e.phaseDurationMilliseconds===void 0?20:e.phaseDurationMilliseconds),d=an(e.deviceScale===void 0?1:e.deviceScale),h=e.webgl===void 0?!0:e.webgl;if(typeof h!="boolean")throw X("invalidOptions",{key:"webgl"});if(typeof document>"u"||!document.createElement)throw X("browserUnavailable");let u=e.canvas===void 0?document.createElement("canvas"):e.canvas,g=u?.ownerDocument?.defaultView?.HTMLCanvasElement;if(!g||!(u instanceof g))throw X("invalidCanvas");let p=Se("contextUnavailable",()=>u.getContext("2d",{willReadFrequently:!1}));if(!p)throw X("contextUnavailable");let f=u.ownerDocument.defaultView;if(!f?.requestAnimationFrame||!f.cancelAnimationFrame)throw X("browserUnavailable");let m=new EventTarget,b=null,O=null,T=!1,C="phaseA",A=!1,j=0,M=null,S=null,re=0,K=()=>{if(A)throw X("disposed")},ce=()=>!A&&b?.kind==="related"&&o==="display"&&c,_=()=>Object.freeze({hasImage:b!==null,sourceKind:b?.kind??null,pictureKind:b?.pictureKind??null,hasC64Colors:b?.hasC64Colors??null,renderer:r,activeRenderer:b?lt(r,b.pictureKind):null,pixelAspect:n,activePixelAspect:b?bn(n,b.pictureKind):null,settings:t,output:i,mode:o,aspectCorrection:a,playing:c,phase:b?.kind==="related"&&o==="display"?C:null,phaseDurationMilliseconds:s,loading:M!==null,animating:S!==null,accelerated:T,disposed:A});function N(w,E={}){m.dispatchEvent(new CustomEvent(w,{detail:Object.freeze({...E,state:_()})}))}function G(){S!==null&&f.cancelAnimationFrame(S),S=null}function $(){ce()&&S===null&&(S=f.requestAnimationFrame(_e))}function U(){G(),re=f.performance.now(),$()}let J=()=>({settings:t,output:i,mode:o,aspectCorrection:a,deviceScale:d,renderer:r,pixelAspect:n}),ne=(w,E)=>Bt(E.pixelAspect,w?.pictureKind);function ee({width:w,height:E},I){if(I.deviceScale===1)return 1;let z=Ne,D=w*I.deviceScale,Z=E*I.deviceScale;return D<=z.maximumDimension&&Z<=z.maximumDimension&&D*Z<=z.maximumPixelCount?I.deviceScale:1}function te(w,E,I){let z=dr(I.output,E,I.aspectCorrection,ne(w,I));return ln(z.width,z.height),z}function k(w,E){let I=w.images.intent,{width:z,height:D}=te(w,I,E),Z=lt(E.renderer,w.pictureKind);if(w.pictureKind==="rgb"){let Y=Z==="crt-geom-deluxe"?Ln(zt(E.settings)):null;return hi(w.straight,{width:z,height:D,adjust:Y})}return fi(I,{palette:Ar(E.settings,Z),width:z,height:D,transparentPixels:w.values.intent.transparentPixelMask})}function B(w,E,I){let z=ne(w,I),D=te(w,E,I),Z=ee(D,I);if(lt(I.renderer,w.pictureKind)==="crt-geom-deluxe"){let Ae={settings:zt(I.settings),width:D.width,height:D.height,deviceScale:Z};return h&&Mo(E,Ae)||wo(E,Ae)}let Y={settings:_r(I.settings),chipRevision:I.settings.chipRevision,output:I.output,aspectCorrection:I.aspectCorrection,deviceScale:Z,pixelAspect:z};return h&&_i(E,Y)||Bi(E,Y)}function le(w,E){let I=lt(E.renderer,w?.pictureKind),z=I==="vice"?{chipRevision:E.settings.chipRevision,..._r(E.settings)}:zt(E.settings);return JSON.stringify([E.mode,E.output,E.aspectCorrection,I,z,ne(w,E),E.mode==="display"?E.deviceScale:null])}function ye(w,E){return le(w,{...E,mode:"display"})}function be(w,E,I){let z=w.kind==="related"&&E.mode==="display"?I:"intent";if(E.mode==="pixels")return Se("renderFailed",()=>k(w,E));let D=ye(w,E);if(w.frameKey===D&&w.displayFrames[z])return w.displayFrames[z];let Z=Se("renderFailed",()=>B(w,w.images[z],E));return w.frameKey!==D&&(w.frameKey=D,w.displayFrames={}),w.displayFrames[z]=Z,Z}function je(w){let E=w.device??w,I=null;E.draw||(I=p.createImageData(E.width,E.height),I.data.set(E.rgba)),u.width=E.width,u.height=E.height,I?(p.putImageData(I,0,0),T=!1):T=E.draw(p),O=w}function _e(w){if(S=null,!!ce())try{let E=Math.max(0,w-re),I=Math.floor(E/s);if(I>0&&(re+=I*s),I%2===1){let z=C==="phaseA"?"phaseB":"phaseA",D=be(b,J(),z);je(D),C=z,$(),N("render",{reason:"phase"})}else $()}catch(E){c=!1,G(),N("statechange"),N("error",{error:E instanceof se?E:X("renderFailed",{},E)})}}function Pe(w){if(K(),w.id!==j)throw X("superseded");if(w.abort.signal.aborted)throw X("aborted")}async function Be(w,E={}){K();let I=Lo(E),z=M,D={id:++j,abort:new AbortController};M=D,z?.abort.abort();let Z=()=>D.abort.abort();I.signal?.addEventListener("abort",Z,{once:!0}),N("statechange");try{Pe(D);let Y=await Do(w,I,D.abort.signal);Pe(D);let Ae=be(Y,J(),"phaseA");return Pe(D),je(Ae),b=Y,C="phaseA",M=null,U(),N("render",{reason:"source"}),N("statechange"),u}catch(Y){throw A?X("disposed"):D.id!==j?X("superseded"):D.abort.signal.aborted?X("aborted"):Y instanceof se?Y:X("renderFailed",{},Y)}finally{I.signal?.removeEventListener("abort",Z),M===D&&(M=null,N("statechange"))}}let qe=(w,E)=>Object.keys(w).every(I=>w[I]===E[I]);function xe(w){return le(b,w)!==le(b,J())}function ve(w,E){K();let I=J(),z={...I,...w};if(Object.keys(z).every(Y=>Y==="settings"?qe(t,z.settings):z[Y]===I[Y]))return u;let D=b&&xe(z)?be(b,z,C):null;D&&Se("renderFailed",()=>je(D));let Z=o!==z.mode;return{settings:t,output:i,mode:o,aspectCorrection:a,deviceScale:d,renderer:r,pixelAspect:n}=z,Z&&U(),D&&N("render",{reason:E}),N("statechange"),u}function Q(w){if(!w||typeof w!="object"||Array.isArray(w))throw X("invalidSettings");return w}function F(w){K(),Q(w);let E=Se("invalidSettings",()=>at({...t,...w}));return ve({settings:E},"settings")}function H(w={}){K(),Q(w);let E=Se("invalidSettings",()=>at(w));return ve({settings:E},"settings")}function x(){return K(),ve({settings:at()},"settings")}function P(w){return K(),ve({output:en(w)},"output")}function ae(w){return K(),ve({mode:tn(w)},"mode")}function pe(w){return K(),ve({deviceScale:an(w)},"devicePixelRatio")}function fe(w){return K(),ve({renderer:rn(w)},"renderer")}function me(w){return K(),ve({pixelAspect:nn(w)},"pixelAspect")}function Oe(w){return K(),ve({aspectCorrection:on(w)},"aspectCorrection")}function he(){K(),c||(c=!0,U(),N("statechange"))}function Ge(){K(),c&&(c=!1,G(),N("statechange"))}function ue(w){K(),s=sn(w),U(),N("statechange")}function Ee(){if(K(),!O)throw X("noImage");return{width:O.width,height:O.height,rgba:new Uint8ClampedArray(O.rgba)}}function Fe(){A||(A=!0,c=!1,j++,M?.abort.abort(),M=null,G(),b=null,O=null,N("statechange"))}return Object.freeze({get canvas(){return u},get state(){return _()},get frameSize(){return O?{width:O.width,height:O.height}:null},get sourceSize(){let w=b?.images.intent;return w?{width:w.width,height:w.height}:null},get sourcePalette(){if(!b||b.pictureKind!=="c64")return null;let w=Array(16).fill(null);for(let E of Object.values(b.values))for(let{sourceColor:I,targetIndex:z}of E.acceptedMappings)w[z]??=Uint8ClampedArray.of(I.r,I.g,I.b);return w},setImage:Be,updateSettings:F,replaceSettings:H,resetSettings:x,setOutput:P,setMode:ae,setAspectCorrection:Oe,setDeviceScale:pe,setRenderer:fe,setPixelAspect:me,play:he,pause:Ge,setPhaseDuration:ue,readback:Ee,dispose:Fe,addEventListener:m.addEventListener.bind(m),removeEventListener:m.removeEventListener.bind(m)})}var Qn="0.3.0";function Er(e){return ze.get(e)}var Vn={brightness:'<svg viewBox="-177.003 -1377.001 1554.003 1554.001" aria-hidden="true"><path transform="scale(1 -1)" d=" M 1347 550 L 1174.857 550 Q 1159.2843 368.575 1041.824 228.884 L 1163.562 107.147 Q 1169.29946 101.41003 1171.34067 93.672 Q 1173.38188 85.93397 1171.34067 78.1957 Q 1169.29946 70.45743 1163.562 64.72 L 1135.279 36.437 Q 1126.528 27.68675 1114.0652 27.68675 Q 1101.6025 27.68675 1092.853 36.437 L 971.113 158.174 Q 831.422 40.718 649.998 25.145 L 649.998 -147 Q 649.998 -159.375 641.1855 -168.1875 Q 632.373 -177 619.998 -177 L 579.998 -177 Q 567.623 -177 558.8105 -168.1875 Q 549.998 -159.375 549.998 -147 L 549.998 25.145 Q 368.575 40.7177 228.884 158.176 L 107.144 36.436 Q 98.39375 27.68575 85.9309 27.68575 Q 73.468 27.68575 64.717 36.436 L 36.434 64.719 Q 27.68375 73.46925 27.68375 85.9321 Q 27.68375 98.395 36.434 107.146 L 158.174 228.887 Q 40.718 368.577 25.144 550 L -147.003 550 Q -159.378 550 -168.1905 558.8125 Q -177.003 567.625 -177.003 580 L -177.003 620 Q -177.003 632.375 -168.1905 641.1875 Q -159.378 650 -147.003 650 L 25.144 650 Q 40.717 831.425 158.174 971.115 L 36.432 1092.855 Q 27.68175 1101.606 27.68175 1114.0687 Q 27.68175 1126.5315 36.432 1135.281 L 64.716 1163.566 Q 68.15706 1167.00736 72.46622 1169.16664 Q 76.77538 1171.32592 81.35224 1171.96696 Q 85.9291 1172.608 90.50602 1171.96696 Q 95.08294 1171.325921 99.39228 1169.16664 Q 103.70162 1167.007359 107.14298 1163.566 L 228.88398 1041.824 Q 368.57298 1159.282 549.99798 1174.855 L 549.99798 1347.001 Q 549.99798 1359.376 558.81048 1368.1885 Q 567.62298 1377.001 579.99798 1377.001 L 619.99798 1377.001 Q 632.37298 1377.001 641.18548 1368.1885 Q 649.99798 1359.376 649.99798 1347.001 L 649.99798 1174.855 Q 831.42098 1159.2824 971.11498 1041.826 L 1092.85298 1163.566 Q 1097.1492 1167.86296 1102.76283 1170.10307 Q 1108.37645 1172.34318 1114.06523 1172.34318 Q 1119.75401 1172.34318 1125.36803 1170.10307 Q 1130.98204 1167.86296 1135.279 1163.566 L 1163.564 1135.281 Q 1167.86022 1130.98478 1170.09995 1125.37115 Q 1172.33968 1119.75753 1172.33968 1114.06875 Q 1172.33968 1108.37997 1170.09995 1102.76595 Q 1167.86022 1097.15194 1163.564 1092.85498 L 1041.824 971.11698 Q 1159.284 831.42698 1174.857 649.99998 L 1347 649.99998 Q 1359 649.99998 1368 640.99998 Q 1377 631.99998 1377 619.99998 L 1377 579.99998 Q 1377 567.99998 1368 558.99998 Q 1359 549.99998 1347 549.99998 Z M 600 1027 Q 513.1279 1027 434.053 993.1839 Q 354.9783 959.3678 297.804 902.1948 Q 240.6301 845.0218 206.8132 765.9468 Q 172.9963 686.8718 172.9963 599.9978 Q 172.9963 484.0058 230.1376 385.6428 Q 287.2789 287.2801 385.6426 230.1398 Q 484.0063 172.9995 599.9996 172.9996 Q 715.9926 172.9996 814.3556 230.1399 Q 912.7187 287.2802 969.8586 385.6429 Q 1026.9989 484.0055 1026.9989 599.9979 Q 1026.9989 715.9929 969.8585 814.3569 Q 912.7181 912.7209 814.3555 969.8599 Q 715.9927 1026.9998 599.9995 1026.9998 Z "/></svg>',contrast:'<svg viewBox="23 -1177 1154 1154" aria-hidden="true"><path transform="scale(1 -1)" d=" M 600 1177 Q 717 1177 824 1131.5 Q 931 1086 1008.5 1008.5 Q 1086 931 1131.5 824 Q 1177 717 1177 600 Q 1177 483 1131.5 376 Q 1086 269 1008.5 191.5 Q 931 114 824 68.5 Q 717 23 600 23 Q 483 23 376 68.5 Q 269 114 191.5 191.5 Q 114 269 68.5 376 Q 23 483 23 600 Q 23 717 68.5 824 Q 114 931 191.5 1008.5 Q 269 1086 376 1131.5 Q 483 1177 600 1177 Z M 600 173 L 600 1027 Q 484 1027 385.5 970 Q 287 913 230 814.5 Q 173 716 173 600 Q 173 484 230 385.5 Q 287 287 385.5 230 Q 484 173 600 173 Z "/></svg>',saturation:'<svg viewBox="22.999 -1177.001 1154.0018 1154.0006" aria-hidden="true"><path transform="scale(1 -1)" d=" M 1177 600 Q 1177 521.5411 1156.2682 446.732 Q 1135.5364 371.9227 1098.3432 308.657 Q 1061.15 245.3913 1007.8792 192.121 Q 954.6084 138.8507 891.3422 101.6573 Q 828.076 64.4639 753.2662 43.7323 Q 678.456 23.0004 599.9962 23.0004 Q 482.6072 23.0004 375.7552 68.6957 Q 268.9032 114.391 191.6462 191.6477 Q 114.3891 268.9049 68.6942 375.7577 Q 22.9993 482.6105 22.999 600.0007 Q 22.999 717.3907 68.6943 824.2437 Q 114.3896 931.0967 191.6463 1008.3537 Q 268.9034 1085.6109 375.7553 1131.3057 Q 482.6073 1177.001 599.9973 1177.001 Q 717.3883 1177.001 824.2413 1131.3056 Q 931.0943 1085.6102 1008.3523 1008.3526 Q 1085.6098 931.0952 1131.3053 824.2426 Q 1177.0008 717.39 1177.0006 600.0006 Z M 600 702 Q 646.5994 702 679.5497 734.9507 Q 712.5 767.9014 712.5 814.5 Q 712.5 861.099 679.5499 894.0491 Q 646.5998 926.9992 600 927 L 600 1027 Q 484.007 1027 385.643 969.8598 Q 287.2792 912.7196 230.138 814.3568 Q 172.9968 715.994 172.9967 600.0018 Q 172.9967 484.0068 230.1381 385.6428 Q 287.2795 287.2792 385.6431 230.1388 Q 484.0066 172.9989 600.0001 172.9989 L 600.0001 701.9989 Z M 839.232 562.134 Q 801.855 589.9627 755.748 583.2114 Q 709.641 576.4601 681.81 539.083 Q 663.5598 514.5713 660.1583 484.7951 Q 656.7568 455.0189 668.55266 427.4672 Q 680.34846 399.9155 704.86096 381.664 Q 742.23806 353.8354 788.34466 360.5864 Q 834.45126 367.3374 862.28086 404.713 Q 890.11046 442.0892 883.35966 488.1973 Q 876.60886 534.3054 839.23196 562.1341 Z M 599.998 927 Q 553.3998 927 520.4499 894.0495 Q 487.5 861.099 487.5 814.5 Q 487.5 767.901 520.4499 734.9505 Q 553.3998 702 599.998 702 L 600 702 L 600 927 L 599.998 927 Z M 518.186 539.085 Q 490.3578 576.4608 444.251 583.2114 Q 398.1442 589.962 360.767 562.132 Q 323.3907 534.3032 316.6395 488.1965 Q 309.8883 442.0898 337.717 404.715 Q 365.5454 367.337 411.6538 360.5859 Q 457.7622 353.8348 495.138 381.664 Q 532.5151 409.4935 539.2656 455.6004 Q 546.0161 501.7073 518.186 539.085 Z "/></svg>'};var Wn=`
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

`;var Qt=new WeakMap,No="(min-width: 48rem) and (min-height: 32rem)",Uo="(prefers-reduced-motion: reduce)",_o=16,qn=8,Cr=.5,Xn=["Black","White","Red","Cyan","Purple","Green","Blue","Yellow","Orange","Brown","Light red","Dark gray","Gray","Light green","Light blue","Light gray"],Hn=[["brightness","Brightness"],["contrast","Contrast"],["saturation","Saturation"]],Bo=Object.freeze({vice:{prefix:"vice",brightness:{min:0,max:200,step:1},contrast:{min:0,max:200,step:1},saturation:{min:0,max:200,step:1},text:e=>`${e}%`},"crt-geom-deluxe":{prefix:"crtGeomDeluxe",brightness:{min:.1,max:2,step:.01},contrast:{min:.1,max:2,step:.05},saturation:{min:0,max:4,step:.01},text:e=>e.toFixed(2)}}),Go=Object.freeze({c64:"PAL C64","amiga-pal":"PAL Amiga","amiga-ntsc":"NTSC Amiga",snes:"SNES","mega-drive":"Mega Drive","neo-geo":"Neo Geo",vga:"VGA"}),Fo=([e,t])=>`
  <div class="inspector-control">
    <label for="${e}">${Vn[e]} ${t}</label>
    <output for="${e}" aria-hidden="true"></output>
    <input type="range" id="${e}" name="vice${t}" min="0" max="200" step="1">
  </div>`,Qo=`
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
  <section class="palette" aria-labelledby="inspector-palette-heading">
    <h2 id="inspector-palette-heading"><span>Palette</span><span id="inspector-palette-kind"></span></h2>
    <ul class="palette-colors" role="list"></ul>
  </section>
  <div class="inspector-controls">${Hn.map(Fo).join("")}</div>
  <div class="inspector-buttons">
    <button type="button" id="inspector-crt">Turn off CRT</button>
    <button type="button" id="inspector-reset">Reset</button>
  </div>`,Kn=e=>e?`${e.width}\xD7${e.height}`:"",Vo=([e,t,r])=>`#${(e<<16|t<<8|r).toString(16).padStart(6,"0").toUpperCase()}`;function $n(e,t,r){return Math.round(Math.max(qn,Math.min(e,r-t-qn)))}function Wo(e,t){if(!e)return"";let r;try{r=new URL(e,t)}catch{return""}if(["blob:","data:"].includes(r.protocol))return"";let n=r.pathname.split("/").at(-1);try{return decodeURIComponent(n)}catch{return n}}function Yn(e,t,{sourceSize:r,defaultLabel:n,localFileName:i}){let o=e.ownerDocument,a=o.defaultView,c=e.shadowRoot,s=a.matchMedia(No),d=a.matchMedia(Uo),h=o.createElement("style");h.textContent=Wn;let u=o.createElement("button");u.className="artwork",u.type="button",u.setAttribute("part","artwork"),u.setAttribute("aria-controls","display-inspector"),u.setAttribute("aria-expanded","false");let g=o.createElement("slot");g.name="original";let p=o.createElement("slot");p.name="caption";let f=o.createElement("aside");f.className="inspector",f.id="display-inspector",f.hidden=!0,f.setAttribute("part","inspector"),f.setAttribute("aria-label","Artwork inspector"),f.innerHTML=Qo,t.before(u),u.append(t,g),c.append(h,p,f);let m=x=>f.querySelector(`#${x}`),b=f.querySelector(".inspector-filename"),O=f.querySelector(".inspector-close"),T=m("inspector-crt"),C=m("inspector-input"),A=m("inspector-aspect"),j=m("inspector-original-row"),M=m("inspector-original"),S=m("inspector-rendered"),re=m("inspector-palette-kind"),K=f.querySelector(".palette"),ce=[...f.querySelectorAll(".inspector-control")].map((x,P)=>({key:Hn[P][0],input:x.querySelector("input"),output:x.querySelector("output")})),_=e.settings,N=Xn.map(()=>{let x=o.createElement("li"),P=o.createElement("span");return P.setAttribute("role","img"),x.append(P),P});f.querySelector(".palette-colors").append(...N.map(x=>x.parentElement));let G=!1,$=!1,U=null,J=null,ne=null,ee={x:0,y:0},te=null;function k(){let x=g.assignedElements().find(z=>z.localName==="img"),P=!!(x&&e.hasAttribute("original-view")),ae=P&&x.alt||e.alt||n();if(u.title=P?"Click for image details":"Click to adjust display",u.setAttribute("aria-label",`Inspect ${ae}`),u.toggleAttribute("data-original",P),g.hidden=!P,u.disabled=e.state.status!=="ready",u.disabled&&G&&xe(!0),!G)return;let pe=P?x.currentSrc||x.src:e.src||e.srcA,fe=Wo(pe,o.baseURI)||i()||ae;b.textContent!==fe&&(b.textContent=fe,b.title=fe);let me=e.state.display,Oe=me?.pictureKind==="rgb";C.textContent=Oe?"RGB":"C64",C.title=Oe?"Drawn in its own colors":"Mapped to the C64's sixteen colors";let he=me?.activePixelAspect??"square",Ge=P||!e.aspectCorrection||he==="square"||he===1;f.dataset.view=P?"original":"display",A.textContent=Ge?"1:1":"True",A.title=Ge?"Square pixels":`True Aspect (${Go[he]??he} pixels)`;let ue=x?.naturalWidth?{width:x.naturalWidth,height:x.naturalHeight}:r();j.hidden=!ue,M.textContent=Kn(ue);let Ee=Number.parseInt(e.output,10);S.textContent=Kn(P&&ue?{width:ue.width*Ee,height:ue.height*Ee}:e.frameSize),K.hidden=Oe;let Fe=e.sourcePalette,w=P&&Fe,E=w?Fe:e.displayPalette;re.textContent=w?"Source":"Normalized";for(let[z,D]of N.entries()){let Z=E[z],Y=Z&&(!Fe||Fe[z]!==null),Ae=Y?Vo(Z):"#000000",Xe=`${Xn[z]}, ${Y?Ae:"not used"}`;D.className=Y?"palette-swatch":"palette-swatch palette-unused",D.style.backgroundColor=Ae,D.title!==Xe&&(D.title=Xe,D.setAttribute("aria-label",Xe))}T.disabled=d.matches&&e.state.display?.sourceKind==="related",T.textContent=e.mode==="pixels"?"Turn on CRT":"Turn off CRT";let I=Bo[me?.activeRenderer??"vice"];for(let{key:z,input:D,output:Z}of ce){let Y=`${I.prefix}${z[0].toUpperCase()}${z.slice(1)}`;D.name!==Y&&Object.assign(D,{name:Y,min:I[z].min,max:I[z].max,step:I[z].step});let Ae=e.settings[Y];D.valueAsNumber=Ae,D.setAttribute("aria-valuetext",I.text(Ae)),Z.textContent=I.text(Ae)}B()}function B(){if(!G||f.hidden||f.inert||!s.matches)return;let x=u.getBoundingClientRect(),P=ne??{x:x.right+_o,y:x.top};ee={x:$n(P.x,f.offsetWidth,o.documentElement.clientWidth),y:$n(P.y,f.offsetHeight,a.innerHeight)},f.style.left=`${ee.x}px`,f.style.top=`${ee.y}px`}function le(){f.hidden=!0,f.inert=!1,f.removeAttribute("popover"),te=null,delete f.dataset.dragging}function ye(){if(G){if(b.tabIndex=s.matches?0:-1,s.matches&&!$){if(f.hidden||f.inert)return;let x=_e({opacity:a.getComputedStyle(f).opacity},{opacity:0});x?(f.inert=!0,x.onfinish=le):le();return}f.inert&&(U?.cancel(),f.inert=!1),f.hidden=!1,s.matches&&typeof f.showPopover=="function"?f.hasAttribute("popover")||(f.setAttribute("popover","manual"),f.showPopover()):f.removeAttribute("popover"),B()}}function be(x){ne=x,B(),ne=ee}function je(){ne=null,B()}function _e(x,P){return U?.cancel(),U=d.matches||typeof f.animate!="function"?null:f.animate([x,P],{duration:180,easing:"cubic-bezier(0.2, 0.8, 0.2, 1)"}),U}let Pe={opacity:0,transform:"translateY(0.5rem) scale(0.98)"},Be={opacity:1,transform:"none"};function qe(){if(G||u.disabled)return;let x=Qt.get(o);x&&x!==xe&&x(!0,!1),Qt.set(o,xe),G=!0,ne=null;let P=u.getBoundingClientRect(),ae=Math.min(P.right,o.documentElement.clientWidth)-Math.max(P.left,0),pe=Math.min(P.bottom,a.innerHeight)-Math.max(P.top,0);$=ae>0&&pe>0&&ae*pe>=P.width*P.height*Cr,u.setAttribute("aria-expanded","true"),ye(),k(),!f.hidden&&!f.inert&&_e(Pe,Be);let fe=new a.AbortController,{signal:me}=fe;o.addEventListener("keydown",ue=>{ue.key==="Escape"&&!ue.defaultPrevented&&(ue.preventDefault(),xe())},{signal:me}),s.addEventListener("change",ye,{signal:me});let Oe=new a.ResizeObserver(B);Oe.observe(u),Oe.observe(f);let he=new a.IntersectionObserver(ue=>{if(me.aborted)return;let Ee=ue.at(-1).intersectionRatio>=Cr;Ee!==$&&($=Ee,ye())},{threshold:Cr});he.observe(u);let Ge=()=>{s.matches&&(he.takeRecords(),he.unobserve(u),he.observe(u),B())};a.addEventListener("resize",Ge,{signal:me}),a.addEventListener("scroll",Ge,{capture:!0,passive:!0,signal:me}),J=()=>{fe.abort(),Oe.disconnect(),he.disconnect()}}function xe(x=!1,P=!0){if(!G&&f.hidden)return;G=!1,J?.(),J=null,u.setAttribute("aria-expanded","false"),P&&f.contains(c.activeElement)&&u.focus({preventScroll:!0});let ae=()=>{le(),Qt.get(o)===xe&&Qt.delete(o)};if(x||f.hidden||f.inert)U?.cancel(),ae();else{let pe=_e(Be,Pe);pe?pe.onfinish=ae:ae()}}let ve=new a.AbortController,{signal:Q}=ve;u.addEventListener("click",()=>G?xe():qe()),O.addEventListener("click",()=>xe()),g.addEventListener("slotchange",k),e.addEventListener("load",k,{capture:!0,signal:Q}),d.addEventListener("change",k,{signal:Q});for(let{input:x}of ce)x.addEventListener("input",()=>{e[x.name]=x.valueAsNumber,k()});m("inspector-reset").addEventListener("click",()=>{let x={...e.settings};for(let{input:P}of ce)x[P.name]=_[P.name];e.settings=x,k()}),T.addEventListener("click",()=>{e.mode=e.mode==="pixels"?"display":"pixels",k()}),f.addEventListener("pointerdown",x=>{!G||!s.matches||x.button!==0||x.target.closest("input, button, a, label")||(U?.cancel(),te={pointer:x.pointerId,x:x.clientX-ee.x,y:x.clientY-ee.y},f.setPointerCapture(x.pointerId),f.dataset.dragging="",x.preventDefault())}),f.addEventListener("pointermove",x=>{!G||te?.pointer!==x.pointerId||be({x:x.clientX-te.x,y:x.clientY-te.y})});let F=x=>{te?.pointer===x.pointerId&&(te=null,delete f.dataset.dragging)};f.addEventListener("pointerup",F),f.addEventListener("pointercancel",F),f.addEventListener("lostpointercapture",F);let H={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};return b.addEventListener("keydown",x=>{let P=H[x.key];if(!G||!s.matches||!P&&x.key!=="Home")return;if(x.preventDefault(),!P){je();return}let ae=x.shiftKey?40:8;be({x:ee.x+P[0]*ae,y:ee.y+P[1]*ae})}),b.addEventListener("dblclick",je),k(),{update:k,disconnect(){xe(!0,!1),ve.abort(),u.before(t),u.remove(),h.remove(),p.remove(),f.remove()}}}var qo=e=>e[0].toUpperCase()+e.slice(1),Vt=Object.freeze(Object.fromEntries(Object.keys(sr).map(e=>[e==="chipRevision"||e.startsWith("crtGeomDeluxe")?e:`vice${qo(e)}`,e]))),Zn=Object.freeze(Object.fromEntries(Object.entries(Vt).map(([e,t])=>[e,sr[t]])));function gt(e){return Object.fromEntries(Object.entries(e).map(([t,r])=>[Vt[t],r]))}function bt(e={}){if(e===null||typeof e!="object"||Array.isArray(e))throw new TypeError("settings must be an object");for(let t of Object.keys(e))if(!Object.hasOwn(Vt,t))throw new TypeError(`unknown setting: ${t}`);return Jn(at(gt(e)))}function Jn(e){return Object.freeze(Object.fromEntries(Object.entries(Vt).map(([t,r])=>[t,e[r]])))}function Wt(e){return Object.freeze({...e,settings:Jn(e.settings)})}var Xo=Object.freeze(["auto","c64","rgb"]),Ko=e=>e.replace(/[A-Z]/g,t=>`-${t.toLowerCase()}`),$o=e=>e[0].toUpperCase()+e.slice(1),tt=Object.freeze({"chip-revision":"chipRevision","vice-brightness":"viceBrightness","vice-contrast":"viceContrast","vice-saturation":"viceSaturation","vice-tint":"viceTint","vice-gamma":"viceGamma","vice-blur":"viceBlur","vice-scanline-shade":"viceScanlineShade","vice-odd-line-offset":"viceOddLineOffset","vice-u-only-delay-line":"viceUOnlyDelayLine",...Object.fromEntries(Object.keys(Ze).map(e=>[`crt-geom-deluxe-${Ko(e)}`,`crtGeomDeluxe${$o(e)}`]))}),Ho=Object.freeze({renderer:"renderer",input:"input","pixel-aspect":"pixelAspect",output:"output",mode:"mode","aspect-correction":"aspectCorrection",playing:"playing","phase-duration":"phaseDurationMilliseconds"}),Tr=Object.freeze({renderer:Or,input:"auto",pixelAspect:ur,output:or,mode:"display",aspectCorrection:!0,playing:!0,phaseDurationMilliseconds:20}),rt=Object.freeze({...tt,...Ho});function oe(e,t={},r){let n=new se("component",e,t);return r!==void 0&&(n.cause=r),n}function Yo(e){let t=e.trim().toLowerCase();if(t===""||t==="true")return!0;if(t==="false")return!1;throw oe("invalidAttribute")}function qt(e,t){let r=rt[e];if(!r)throw oe("invalidAttribute",{attribute:e});let n=tt[e]?Zn[r]:Tr[r];if(t===null)return n;try{let i=t;if(typeof n=="boolean"&&(i=Yo(t)),typeof n=="number"){if(!t.trim())throw Error("empty numeric value");i=Number(t)}if(tt[e])bt({[r]:i});else{if(r==="renderer"&&!xr.includes(i))throw Error("invalid renderer");if(r==="input"&&!Xo.includes(i))throw Error("invalid input");if(r==="pixelAspect")i=i.trim(),/^[a-z]/.test(i)||(i=i?Number(i):NaN),Bt(i);else if(r==="output")_t(i);else{if(r==="mode"&&!["pixels","display"].includes(i))throw Error("invalid mode");if(r==="phaseDurationMilliseconds"&&(!Number.isFinite(i)||i<1))throw Error("invalid phase duration")}}return i}catch(i){throw oe("invalidAttribute",{attribute:e,value:t},i)}}var Ir="crt-monitor",Rr=Symbol.for("CRTMonitor.crt-monitor.contract"),Zo="1.0.0";function ei(){let e,t,r=new Promise((n,i)=>{e=n,t=i});return r.catch(()=>{}),{promise:r,resolve:e,reject:t,started:!1,settled:!1}}function Mr(e){if(typeof Blob<"u"){let t=!1;try{Object.getOwnPropertyDescriptor(Blob.prototype,"size").get.call(e),t=!0}catch{}if(t)return e instanceof Blob?e:new Blob([e],{type:e.type})}return e instanceof Uint8Array?new Uint8Array(e):e instanceof ArrayBuffer?e.slice(0):Er(e)!==void 0?e:e&&typeof e=="object"&&"rgba"in e?(Me(e.width,e.height),et(e)):e}var Ct=class extends(globalThis.HTMLElement??class{}){static[Rr]=2;static version=Zo;static crtDisplayKitVersion=Qn;static observedAttributes=["src","src-a","src-b","even-column-phase","alt","inspector","original-view",...Object.keys(rt)];#t;#T;#I;#e=null;#i=!1;#M=!1;#r={...Tr,settings:bt()};#n=null;#w=null;#u=null;#f=0;#o=ei();#p="idle";#d=null;#a=!1;#y=!1;#x="auto";#O;#g=null;#s=null;constructor(){super();let t=this.attachShadow({mode:"open"});t.innerHTML=`<style>
      :host { display:inline-block; max-width:100%; vertical-align:top; }
      :host([hidden]) { display:none; }
      canvas { display:block; width:100%; height:auto; background:var(--crt-monitor-background,transparent); image-rendering:var(--crt-monitor-image-rendering,auto); }
      :host([mode="pixels"]) canvas { image-rendering:var(--crt-monitor-image-rendering,pixelated); }
      [hidden] { display:none; }
      .status { color:var(--crt-monitor-status-color,inherit); font:inherit; padding:0.5em 0; }
    </style><style></style><canvas part="canvas" hidden role="img"></canvas>
    <div class="status" part="status" role="status" aria-live="polite"><slot name="fallback"><span></span></slot></div>`,this.#t=t.querySelector("canvas"),this.#O=t.querySelectorAll("style")[1],this.#T=t.querySelector(".status"),this.#I=t.querySelector("span")}connectedCallback(){if(!this.#i){if(!this.#M){this.#M=!0;for(let t of["settings",...Object.values(rt),"alt","src","srcA","srcB","evenColumnPhase","image"])if(Object.hasOwn(this,t)){let r=this[t];delete this[t],this[t]=r}}this.#i=!0,this.#z(),this.#R(),this.#v(),this.#B(),this.#n?(this.#o.settled&&this.#A(),this.#E(this.#f)):this.#l("idle")}}disconnectedCallback(){this.#k()}adoptedCallback(){this.#k();let t=this.ownerDocument.createElement("canvas");if(t.setAttribute("part","canvas"),t.setAttribute("role","img"),this.#a)try{let r=this.#t.getContext("2d").getImageData(0,0,this.#t.width,this.#t.height);t.width=r.width,t.height=r.height,t.getContext("2d").putImageData(r,0,0)}catch{this.#a=!1}t.hidden=!this.#a,this.#t.replaceWith(t),this.#t=t,this.#v(),this.isConnected&&this.connectedCallback()}#R(){if(this.#e)return;let{settings:t,input:r,...n}=this.#r;this.#e=Fn({canvas:this.#t,...n,settings:gt(t),deviceScale:this.#S()}),this.#e.addEventListener("render",this.#D),this.#e.addEventListener("error",this.#N)}#S(){let t=this.ownerDocument.defaultView?.devicePixelRatio;return Number.isFinite(t)&&t>1?Math.round(t):1}#z(){this.#j();let t=this.ownerDocument.defaultView;typeof t?.matchMedia=="function"&&Number.isFinite(t.devicePixelRatio)&&(this.#g=t.matchMedia(`(resolution: ${t.devicePixelRatio}dppx)`),this.#g.addEventListener("change",this.#P))}#j(){this.#g?.removeEventListener("change",this.#P),this.#g=null}#P=()=>{if(this.#i){this.#z();try{this.#e?.setDeviceScale(this.#S())}catch(t){this.#c(t)}}};#L(){let t=this.#a?this.#e?.frameSize:null,r=t&&this.#t.width!==t.width?`:host { contain: inline-size; contain-intrinsic-inline-size: ${t.width}px; }`:"";this.#O.textContent!==r&&(this.#O.textContent=r)}#k(){this.#i=!1,this.#s?.disconnect(),this.#s=null,this.#j(),this.#f++,this.#u?.abort(),this.#u=null,this.#e&&(this.#e.removeEventListener("render",this.#D),this.#e.removeEventListener("error",this.#N),this.#e.dispose(),this.#e=null),this.#o.started&&!this.#o.settled&&this.#m(!1,oe("disconnected")),this.#l("disconnected")}#D=t=>{this.#i&&(this.#a=!0,this.#t.hidden=!1,this.#L(),t.detail.reason==="source"&&this.#v(),t.detail.reason!=="phase"&&this.#s?.update(),this.#b("render",{reason:t.detail.reason,canvas:this.#t,state:Wt(t.detail.state)}))};#N=t=>{this.#r={...this.#r,playing:!1},this.#h("playing","false"),this.#c(t.detail.error)};#b(t,r={}){this.dispatchEvent(new CustomEvent(t,{bubbles:!0,composed:!0,detail:Object.freeze({...r,status:this.#p})}))}#v(){let t=this.getAttribute("alt");t===""?(this.#t.setAttribute("aria-hidden","true"),this.#t.removeAttribute("aria-label")):(this.#t.removeAttribute("aria-hidden"),this.#t.setAttribute("aria-label",t??this.#U())),this.#s?.update()}#U(){return(this.#e?.state.pictureKind??this.#_(this.#n))==="c64"?"C64 artwork":"Artwork"}#_(t){let{input:r}=this.#r;return r!=="auto"?r:t?.kind==="urls"?"c64":void 0}#B(){!this.#i||!this.ownerDocument.defaultView||(this.hasAttribute("inspector")?this.#s??=Yn(this,this.#t,{sourceSize:()=>this.#e?.sourceSize,defaultLabel:()=>this.#U(),localFileName:()=>this.#n?.kind==="image"?this.#n.value?.name:""}):(this.#s?.disconnect(),this.#s=null))}#l(t){this.#p=t,this.setAttribute("aria-busy",t==="loading"?"true":"false");let r={idle:"Choose an image to display.",loading:"Loading image...",error:"Unable to display this image.",disconnected:""};this.#I.textContent=r[t]??"",this.#T.hidden=t==="ready"||t==="disconnected",this.#t.hidden=!this.#a,this.#s?.update()}#c(t){this.#d=t instanceof se?t:oe("displayFailed",{},t),this.#l("error"),this.#b("error",{error:this.#d})}#A(){this.#f++,this.#u?.abort(),this.#u=null,this.#o.started&&!this.#o.settled&&this.#m(!1,oe("superseded")),(this.#o.started||this.#o.settled)&&(this.#o=ei()),this.#o.started=!0}#m(t,r){let n=this.#o;n.settled||(n.settled=!0,(t?n.resolve:n.reject)(r))}async#W(t,r){if(await null,r.throwIfAborted(),t.error)throw t.error;let n=this.#_(t);if(t.kind==="urls"&&n!=="c64")throw oe("phasesRequireC64Input");let i=t.value,o=null,a;if(t.kind==="urls"&&t.value.some(h=>!h?.trim()))throw oe("incompletePhasePair");if(t.kind==="url"||t.kind==="urls")try{t.kind==="urls"?(a=t.value.map(h=>new URL(h,this.ownerDocument.baseURI).href),o=JSON.stringify(a)):o=new URL(t.value,this.ownerDocument.baseURI).href}catch(h){throw oe("invalidSourceURL",{},h)}let c=this.#w;if(c?.source===t&&c.url===o&&c.pictureKind===n)return c;if(a){let[h,u]=await Promise.all(a.map(async f=>_n(await this.#G(f,r),{signal:r}))),g=t.role==="auto"?zn(h.sourceImage,u.sourceImage):t.role==="phaseA"?0:1,p=jn({phaseA:h,phaseB:u,evenColumnPhase:g===0?"phaseA":"phaseB"});if(g===null)throw oe("inconclusivePhaseAlignment");return{source:t,prepared:p,url:o,pictureKind:n}}o!==null&&(i=await this.#G(o,r));let s=Er(i),d;if(["picture","prepared","accepted","relatedPrepared","relatedAccepted"].includes(s))d=i;else if(s==="decoded"||i&&typeof i=="object"&&"rgba"in i)d=Ft(i,{kind:n});else if(typeof Blob<"u"&&i instanceof Blob||i instanceof Uint8Array||i instanceof ArrayBuffer)d=await yr(i,{kind:n,signal:r});else throw oe("invalidInput");return{source:t,prepared:d,url:o,pictureKind:n}}async#G(t,r){let n;try{n=await this.ownerDocument.defaultView.fetch(t,{signal:r})}catch(i){throw oe("sourceLoadFailed",{url:t},i)}if(!n.ok)throw oe("httpError",{url:t,status:n.status});return Mr(await n.blob())}async#E(t){if(!this.#i||!this.#n)return;let r=new AbortController,n=this.#n,i=this.#e;this.#u=r,this.#d=null,this.#l("loading"),this.#b("loading");let o=()=>this.#i&&t===this.#f&&!r.signal.aborted;try{if(!o())return;let a=await this.#W(n,r.signal);if(!o()||(await i.setImage(a.prepared,{signal:r.signal}),!o()))return;this.#w=a,this.#u=null,this.#d=null,this.#l("ready"),this.#m(!0,this.#t),this.#b("ready",{canvas:this.#t,state:Wt(i.state)})}catch(a){if(!o())return;let c=a instanceof se?a:oe("displayFailed",{},a);r.abort(),this.#u=null,this.#m(!1,c),this.#c(c)}}#C(t){this.#A(),this.#n=t,t?this.#i&&this.#E(this.#f):(this.#w=null,this.#e&&(this.#e.dispose(),this.#e=null),this.#t.width=this.#t.height=0,this.#a=!1,this.#L(),this.#m(!1,oe("noSource")),this.#l(this.#i?"idle":"disconnected"),this.#i&&this.#R())}#q(){this.#A(),this.#i&&this.#E(this.#f)}#F(){let t=this.getAttribute("src-a"),r=this.getAttribute("src-b"),n=this.getAttribute("src"),i=n?.trim()?{kind:"url",value:n}:t?.trim()||r?.trim()?{kind:"urls",value:[t,r],role:this.#x}:null;i&&this.#n?.kind===i.kind&&JSON.stringify(this.#n)===JSON.stringify(i)||this.#C(i)}#h(t,r){this.#y=!0;try{r===null?this.removeAttribute(t):this.setAttribute(t,r)}finally{this.#y=!1}}#Q(t,r){let n=this.#r;if(t==="input"&&r!==n.input&&this.#n){this.#r={...n,input:r},this.#q();return}Object.values(tt).includes(t)?this.#r={...n,settings:bt({...n.settings,[t]:r})}:this.#r={...n,[t]:r};try{this.#e&&t!=="input"&&(Object.values(tt).includes(t)?this.#e.updateSettings(gt({[t]:r})):t==="renderer"?this.#e.setRenderer(r):t==="pixelAspect"?this.#e.setPixelAspect(r):t==="output"?this.#e.setOutput(r):t==="mode"?this.#e.setMode(r):t==="aspectCorrection"?this.#e.setAspectCorrection(r):t==="playing"?this.#e[r?"play":"pause"]():this.#e.setPhaseDuration(r))}catch(i){throw this.#r=n,i}this.#d=null,this.#p==="error"&&this.#a&&this.#l("ready")}attributeChangedCallback(t,r,n){if(!(this.#y||r===n)){if(t==="alt"){this.#v();return}if(t==="inspector"){this.#B();return}if(t==="original-view"){this.#s?.update();return}if(["src","src-a","src-b"].includes(t)){if(n?.trim())for(let i of t==="src"?["src-a","src-b"]:["src"])this.#h(i,null);this.#F();return}if(t==="even-column-phase"){let i=n??"auto";if(!["auto","phaseA","phaseB"].includes(i)){this.#c(oe("invalidAttribute",{attribute:t,value:n}));return}this.#x=i,this.#n?.kind==="urls"&&this.#F();return}try{this.#Q(rt[t],qt(t,n))}catch(i){this.#c(i)}}}get canvas(){return this.#t}get ready(){return this.#o.promise}get state(){return Object.freeze({status:this.#p,error:this.#d,display:this.#e?Wt(this.#e.state):null})}get image(){return this.#n?.kind==="image"?Mr(this.#n.value):null}set image(t){for(let n of["src","src-a","src-b"])this.#h(n,null);let r=null;if(t!=null)try{r={kind:"image",value:Mr(t)}}catch(n){r={kind:"image",error:n}}this.#C(r)}get src(){return this.getAttribute("src")??""}set src(t){for(let r of["src-a","src-b"])this.#h(r,null);t==null?this.hasAttribute("src")?this.removeAttribute("src"):this.#C(null):this.setAttribute("src",String(t))}get srcA(){return this.getAttribute("src-a")??""}set srcA(t){this.#V("src-a",t)}get srcB(){return this.getAttribute("src-b")??""}set srcB(t){this.#V("src-b",t)}#V(t,r){r==null?this.removeAttribute(t):this.setAttribute(t,String(r))}get evenColumnPhase(){return this.#x}set evenColumnPhase(t){if(t!=null&&!["auto","phaseA","phaseB"].includes(t)){let r=oe("invalidAttribute",{attribute:"even-column-phase",value:t});throw this.#c(r),r}t==null?this.removeAttribute("even-column-phase"):this.setAttribute("even-column-phase",t)}get alt(){return this.getAttribute("alt")??""}set alt(t){t==null?this.removeAttribute("alt"):this.setAttribute("alt",String(t))}get settings(){return this.#r.settings}set settings(t){let r;try{r=bt(t)}catch(i){let o=oe("invalidSettings",{},i);throw this.#c(o),o}let n=this.#r;this.#r={...n,settings:r};try{this.#e?.replaceSettings(gt(r))}catch(i){throw this.#r=n,this.#c(i),i}for(let[i,o]of Object.entries(tt))this.#h(i,String(r[o]));this.#d=null,this.#p==="error"&&this.#a&&this.#l("ready")}get displayPalette(){let t=this.#e?.state.activeRenderer??lt(this.#r.renderer,"c64");return Ar(gt(this.#r.settings),t)}get frameSize(){let t=this.#a?this.#e?.frameSize:null;return t?Object.freeze({width:t.width,height:t.height}):null}get sourcePalette(){return this.#a?this.#e?.sourcePalette??null:null}#X(){if(!this.#e)throw oe("disconnected");return this.#e}play(){this.playing=!0}pause(){this.playing=!1}readback(){return this.#X().readback()}#K(t){return Object.hasOwn(this.#r.settings,t)?this.#r.settings[t]:this.#r[t]}#$(t,r){let n;try{let i=qt(t,null),o=t==="pixel-aspect"&&typeof r=="number";if(r!=null&&typeof r!=typeof i&&!o)throw oe("invalidAttribute",{attribute:t});n=qt(t,r==null?null:String(r)),this.#Q(rt[t],n)}catch(i){throw this.#c(i),i}this.#h(t,r==null?null:String(n))}static{for(let[t,r]of Object.entries(rt))Object.defineProperty(this.prototype,r,{configurable:!0,get(){return this.#K(r)},set(n){this.#$(t,n)}})}};function Jo(){if(!globalThis.customElements||!globalThis.HTMLElement)throw oe("browserUnavailable");let e=customElements.get(Ir);if(e){if(e[Rr]!==Ct[Rr])throw oe("registrationConflict",{name:Ir});return e}return customElements.define(Ir,Ct),Ct}var Ta=globalThis.customElements&&globalThis.HTMLElement?Jo():null;export{Ta as CRTMonitorElement,Jo as registerCRTMonitor};

// <crt-monitor> 1.0.0 (1b91f80, modified)
// CRTDisplayKit 0.3.0 (211ae04, modified)
// Renderer reproducing VICE 3.10's VIC-II PAL CRT emulation, https://vice-emu.sourceforge.io/
// WebGL 2 adaptation of MAME 0.289's CRT-Geom Deluxe shaders, GPL-2.0-or-later, https://github.com/mamedev/mame
// Copyright (C) 2010-2012 cgwg, Themaister and DOLLS (vertex shader)
// Copyright (C) 2010-2016 cgwg, Themaister and DOLLS (fragment shader)
(()=>{var Le=new WeakMap,ne=class extends Error{constructor(e,t,r={}){super(`${e}: ${t}`),this.name="C64ImportError",this.domain=e,this.code=t,this.details=Object.freeze({...r})}};function P(e,t,r){throw new ne(e,t,r)}function X({r:e,g:t,b:r}){return e<<16|t<<8|r}function Fe(e){return(!e||![e.r,e.g,e.b].every(t=>Number.isInteger(t)&&t>=0&&t<=255))&&P("mapping","invalidRGBColor"),Object.freeze({r:e.r,g:e.g,b:e.b})}var tt=Object.freeze([0,16777215,11484248,8319958,11157749,6477106,2899436,16777030,12018462,7820032,15629205,6447714,9737364,12058502,7570943,13487565].map(e=>Object.freeze({r:e>>16,g:e>>8&255,b:e&255}))),da=Object.freeze(["black","white","red","cyan","purple","green","blue","yellow","orange","brown","light red","dark gray","gray","light green","light blue","light gray"]),Ie=Object.freeze({maximumPixelCount:16777216,maximumDimension:16384});function fn(e,t){(!Number.isSafeInteger(e)||!Number.isSafeInteger(t)||e<=0||t<=0)&&P("preparation","invalidDimensions",{width:e,height:t});let r=e*t*4;return Number.isSafeInteger(r)||P("preparation","dimensionOverflow",{width:e,height:t}),r}function ye(e,t,r=Ie){(r===null||typeof r!="object"||Array.isArray(r))&&P("preparation","invalidLimits");let n={maximumPixelCount:r.maximumPixelCount??Ie.maximumPixelCount,maximumDimension:r.maximumDimension??Ie.maximumDimension};(!Number.isSafeInteger(n.maximumPixelCount)||!Number.isSafeInteger(n.maximumDimension)||n.maximumPixelCount<=0||n.maximumDimension<=0)&&P("preparation","invalidLimits");let i=fn(e,t);return(e>n.maximumDimension||t>n.maximumDimension||i/4>n.maximumPixelCount)&&P("preparation","imageTooLarge",{width:e,height:t,...n}),i}function xt(e,t="preparation"){return!(e instanceof Uint8Array)&&!(e instanceof Uint8ClampedArray)&&P(t,"invalidByteBuffer"),e}function ur(e,t){Array.isArray(t)||P("mapping","invalidMappings");let r=new Set(e.map(X)),n=new Set,i=new Map;for(let o of t){let a=Fe(o.sourceColor),s=X(a),c=o.targetIndex;r.has(s)||P("mapping","missingSourceColor",{sourceColor:a}),(!Number.isInteger(c)||c<0||c>15)&&P("mapping","invalidTargetIndex",{targetIndex:c}),i.has(s)&&P("mapping","duplicateSourceColor",{sourceColor:a}),n.has(c)&&P("mapping","duplicateTargetIndex",{targetIndex:c}),i.set(s,c),n.add(c)}for(let o of e)i.has(X(o))||P("mapping","missingSourceColor",{sourceColor:o});return i}var hi=16777216,Qr=16384,pi=Object.freeze(["2x","3x"]),hr="3x";function $t(e){if(!pi.includes(e))throw new RangeError(`unsupported output: ${e}`);return e}function hn(e,t){if(!Number.isSafeInteger(e)||!Number.isSafeInteger(t)||e<=0||t<=0)throw new RangeError("image dimensions must be positive safe integers");if(e>Qr||t>Qr||e*t>hi)throw new RangeError("Canvas dimensions exceed 16,384 per side or 16,777,216 pixels")}function mi({width:e,height:t,indices:r}){if(hn(e,t),!(r instanceof Uint8Array))throw new TypeError("indices must be a Uint8Array");if(r.length!==e*t)throw new RangeError(`expected ${e*t} color indices, got ${r.length}`);let n=new Uint8Array(r);for(let i=0;i<n.length;i++)if(n[i]>15)throw new RangeError(`invalid C64 color index ${n[i]} at offset ${i}`);return Object.freeze({width:e,height:t,indices:n})}function gi(e,{palette:t,width:r,height:n,transparentPixels:i}){let o=mi(e);if(i!==void 0&&i.length!==o.indices.length)throw new RangeError("pixel transparency mask must match the input raster");let a=r*4,s=new Uint8ClampedArray(a*n);for(let c=0;c<n;c++){let d=Math.floor((c+.5)*o.height/n),h=c*a;for(let l=0;l<r;l++){let m=d*o.width+Math.floor((l+.5)*o.width/r),g=h+l*4;if(i?.[m])continue;let f=t[o.indices[m]];s[g]=f[0],s[g+1]=f[1],s[g+2]=f[2],s[g+3]=255}}return{width:r,height:n,rgba:s}}function bi({width:e,height:t,rgba:r},{width:n,height:i,adjust:o=null}){let a=n*4,s=new Uint8ClampedArray(a*i);for(let c=0;c<i;c++){let d=Math.floor((c+.5)*t/i),h=c*a;for(let l=0;l<n;l++){let m=(d*e+Math.floor((l+.5)*e/n))*4,g=h+l*4;o?o(r[m],r[m+1],r[m+2],s,g):(s[g]=r[m],s[g+1]=r[m+1],s[g+2]=r[m+2]),s[g+3]=r[m+3]}}return{width:n,height:i,rgba:s}}var pn=Object.freeze({brightness:{min:0,max:200,scale:10,offset:0},contrast:{min:0,max:200,scale:10,offset:0},saturation:{min:0,max:200,scale:10,offset:0},tint:{min:-25,max:25,scale:40,offset:1e3},gamma:{min:0,max:4,scale:1e3,offset:0},blur:{min:0,max:100,scale:10,offset:0},scanlineShade:{min:0,max:100,scale:10,offset:0},oddLineOffset:{min:-50,max:50,scale:20,offset:1e3}}),Vt=Object.freeze({brightness:100,contrast:125,saturation:125,tint:0,gamma:1,blur:50,scanlineShade:75,oddLineOffset:-12.5,uOnlyDelayLine:!1}),vi=1250,mn=Object.freeze({"vicii-normal":"8565","vicii-first":"6569R1"});function wi(e={}){if(e===null||typeof e!="object"||Array.isArray(e))throw new TypeError("VICE settings must be an object");for(let r of Object.keys(e))if(!Object.hasOwn(Vt,r))throw new TypeError(`unknown VICE setting: ${r}`);let t={...Vt,...e};for(let[r,n]of Object.entries(pn)){let i=t[r];if(typeof i!="number"||!Number.isFinite(i)||i<n.min||i>n.max)throw new RangeError(`VICE ${r} must be a finite number from ${n.min} through ${n.max}`)}if(typeof t.uOnlyDelayLine!="boolean")throw new TypeError("VICE uOnlyDelayLine must be a Boolean");return Object.freeze(t)}var gn="vicii-normal";function yi(e){if(!Object.hasOwn(mn,e))throw new RangeError("chipRevision must be vicii-normal or vicii-first");return e}function pr(e,t){let r=mn[t];if(!r)throw new RangeError("chipRevision must be vicii-normal or vicii-first");let n={oddLinePhase:vi,uOnlyDelayLine:e.uOnlyDelayLine,model:r};for(let[i,o]of Object.entries(pn))n[i]=Math.round(o.offset+e[i]*o.scale);return n}var bn=Object.freeze({brightness:Object.freeze({min:.1,max:2,step:.01}),contrast:Object.freeze({min:.1,max:2,step:.05}),saturation:Object.freeze({min:0,max:4,step:.01}),maskStrength:Object.freeze({min:0,max:1,step:.05}),maskBrightBoost:Object.freeze({min:0,max:1,step:.05}),spotSize:Object.freeze({min:.1,max:.5,step:.01}),spotGrowth:Object.freeze({min:0,max:.4,step:.01}),rasterBloom:Object.freeze({min:0,max:.1,step:.001}),halation:Object.freeze({min:0,max:.3,step:.01}),blurWidth:Object.freeze({min:.1,max:8,step:.1}),radius:Object.freeze({min:.5,max:10,step:.1}),crtGamma:Object.freeze({min:.7,max:4,step:.05})}),Je=Object.freeze({curvature:!1,brightness:1,contrast:1,saturation:1,maskStrength:.4,maskBrightBoost:.4,spotSize:.3,spotGrowth:.1,rasterBloom:.01,halation:.1,blurWidth:2,radius:3.5,crtGamma:2.4});function vn(e={}){if(e===null||typeof e!="object"||Array.isArray(e))throw new TypeError("CRT-Geom Deluxe settings must be an object");for(let r of Object.keys(e))if(!Object.hasOwn(Je,r))throw new TypeError(`unknown CRT-Geom Deluxe setting: ${r}`);let t={...Je,...e};for(let[r,n]of Object.entries(bn)){let i=t[r];if(typeof i!="number"||!Number.isFinite(i)||i<n.min||i>n.max)throw new RangeError(`CRT-Geom Deluxe ${r} must be a finite number from ${n.min} through ${n.max}`)}if(typeof t.curvature!="boolean")throw new TypeError("CRT-Geom Deluxe curvature must be a Boolean");return Object.freeze(t)}function xi(e){return Object.keys(bn).every(t=>["brightness","contrast","saturation"].includes(t)||e[t]===Je[t])}var Ai="crtGeomDeluxe",wn=e=>Ai+e[0].toUpperCase()+e.slice(1),Wt=Object.freeze(Object.fromEntries(Object.keys(Je).map(e=>[wn(e),e]))),mr=Object.freeze({chipRevision:gn,...Vt,...Object.fromEntries(Object.entries(Wt).map(([e,t])=>[e,Je[t]]))});function ut(e={}){if(e===null||typeof e!="object"||Array.isArray(e))throw new TypeError("settings must be an object");let t={},r={},n=gn;for(let[i,o]of Object.entries(e))i==="chipRevision"?n=yi(o):Object.hasOwn(Wt,i)?r[Wt[i]]=o:t[i]=o;return Object.freeze({chipRevision:n,...wi(t),...Object.fromEntries(Object.entries(vn(r)).map(([i,o])=>[wn(i),o]))})}function Vr(e){return Object.fromEntries(Object.keys(Vt).map(t=>[t,e[t]]))}function _t(e){return Object.freeze(Object.fromEntries(Object.entries(Wt).map(([t,r])=>[r,e[t]])))}var w=Math.fround,ke=Math.fround(.93650794);function gr(e,t,r,n,i=ke){let o=Math.trunc(e*r/2),a=Math.trunc(t*r/2);return n==="off"?{width:o,height:a}:{width:Math.ceil(w(o*i)),height:a}}function Wr(e,t,r){let n=Math.min(r,Math.max(0,Math.ceil(w(e-.5)))),i=Math.min(r,Math.max(n,Math.ceil(w(t-.5))));return{first:n,count:i-n}}function Oi(e,t,r,n,i,o,a){let s=r*o,c=n*o,d=w(r/n),h=w(w(e/t)*a),l=1,m=1;i==="true"&&(h<d?l=w(h/d):m=w(d/h));let g=w(w(s*w(1-l))/2),f=w(w(s*w(1+l))/2),p=w(w(c*w(1-m))/2),b=w(w(c*w(1+m))/2),A=(C,T,E,j,M)=>{let z=w(w(C-T)/w(E-T));return w(w(w(.5+w(z*(j-1)))/j)*M)};return{width:s,height:c,columns:Wr(g,f,s),rows:Wr(p,b,c),textureX:C=>A(w(C+.5),g,f,r,e),textureY:C=>A(w(C+.5),p,b,n,t)}}var He=w(1/3),dt=w(1/3),ir=[w(w(12-w(9*He))-w(6*dt)),w(w(-18+w(12*He))+w(6*dt)),w(6-w(2*He))],Dt=[w(-He-w(6*dt)),w(w(6*He)+w(30*dt)),w(w(-12*He)-w(48*dt)),w(w(8*He)+w(24*dt))];function Ut(e){let t=Math.abs(e);if(t<1)return w(w(w(w(w(w(ir[0]*t)*t)*t)+w(w(ir[1]*t)*t))+ir[2])/6);if(t<2){let r=w(w(w(Dt[0]*t)*t)*t);return w(w(w(w(r+w(w(Dt[1]*t)*t))+w(Dt[2]*t))+Dt[3])/6)}return 0}function qr(e,t){let r=new Int32Array(e.length*4),n=new Float32Array(e.length*4);return e.forEach((i,o)=>{let a=w(i+.5),s=Math.floor(a),c=w(a-s),d=[Ut(w(c+1)),Ut(c),Ut(w(1-c)),Ut(w(2-c))],h=w(w(w(d[0]+d[1])+d[2])+d[3]);for(let l=0;l<4;l++)r[o*4+l]=Math.min(Math.max(s-2+l,0),t-1),n[o*4+l]=w(d[l]/h)}),{index:r,weight:n}}var Ft=Float32Array.from({length:256},(e,t)=>w(t/255));function or(e){return Math.round(w(255*Math.min(1,Math.max(0,e))))}function yn(e,t,r){if(!Number.isSafeInteger(r)||r<1)throw new RangeError(`invalid device scale: ${r}`);return e===2&&t==="off"&&r===1}function br(e,t,r,n=1,i=ke){let o=gr(e.width,e.height,t,r,i),a=Oi(e.width,e.height,o.width,o.height,r,n,i),{columns:s,rows:c}=a,d=s.count===0||c.count===0;return{width:a.width,height:a.height,columns:s,rows:c,columnTaps:d?null:qr(Array.from({length:s.count},(h,l)=>a.textureX(s.first+l)),e.width),rowTaps:d?null:qr(Array.from({length:c.count},(h,l)=>a.textureY(c.first+l)),e.height)}}function pt(e,t,r,n=1,i=ke){if(yn(t,r,n))return e;let{width:o,height:a,columns:s,rows:c,columnTaps:d,rowTaps:h}=br(e,t,r,n,i),l=new Uint8ClampedArray(o*a*4);if(s.count===0||c.count===0)return{width:o,height:a,rgba:l};let m=s.count,g=e.rgba,f=new Float32Array(e.height*m*3);for(let p=0;p<e.height;p++){let b=p*e.width*4,A=p*m*3;for(let C=0;C<m;C++,A+=3){let T=0,E=0,j=0;for(let M=C*4;M<C*4+4;M++){let z=d.weight[M],ee=b+d.index[M]*4;T=w(T+w(z*Ft[g[ee]])),E=w(E+w(z*Ft[g[ee+1]])),j=w(j+w(z*Ft[g[ee+2]]))}f[A]=T,f[A+1]=E,f[A+2]=j}}for(let p=0;p<c.count;p++){let b=((c.first+p)*o+s.first)*4;for(let A=0;A<m;A++,b+=4){let C=0,T=0,E=0;for(let j=p*4;j<p*4+4;j++){let M=h.weight[j],z=(h.index[j]*m+A)*3;C=w(C+w(M*f[z])),T=w(T+w(M*f[z+1])),E=w(E+w(M*f[z+2]))}l[b]=or(C),l[b+1]=or(T),l[b+2]=or(E),l[b+3]=255}}return{width:o,height:a,rgba:l}}var Ke=Math.fround,ar=Object.freeze({square:1,c64:ke,"amiga-pal":Ke(7.375/7.09379),"amiga-ntsc":Ke(6/7),snes:Ke(8/7),"mega-drive":Ke(32/35),"neo-geo":Ke(45/44),vga:Ke(5/6)}),vr="square";function St(e){if(typeof e=="string"&&Object.hasOwn(ar,e))return ar[e];let t=typeof e=="number"?Ke(e):NaN;if(!Number.isFinite(t)||t<.25||t>4)throw new RangeError(`pixel aspect must be ${Object.keys(ar).join(", ")}, or a number from 0.25 through 4`);return t}function Ei(e){return $t(e)==="2x"?2:3}function wr(e,{width:t,height:r},n,i=ke){let o=Ei(e),a=n&&i!==1?"true":"off";return{scale:o,aspectMode:a,pixelAspect:i,...gr(2*t,2*r,o,a,i)}}var R=Math.fround,Ge=e=>Math.fround(Number(e)),K=(e,t,r,n,i,o)=>({luminance:e,evenAngle:t,evenAmplitude:r,oddAngle:n,oddAmplitude:i,sign:o}),Xr=[K("0.000","0","0.000","0","0.000",0),K("1.000","0","0.000","0","0.000",0),K("0.306","89.00","0.202","102.00","0.232",1),K("0.639","89.25","0.191","101.75","0.228",-1),K("0.363","-131.50","0.226","-120.50","0.211",-1),K("0.500","235.45","0.222","247.95","0.205",1),K("0.237","-372.40","0.234","3.60","0.200",1),K("0.763","-11.40","0.231","2.60","0.191",-1),K("0.363","-58.00","0.213","-45.50","0.221",-1),K("0.237","140.00","0.226","153.00","0.202",1),K("0.500","89.00","0.202","102.00","0.232",1),K("0.306","0","0.000","0","0.000",0),K("0.461","0","0.000","0","0.000",0),K("0.763","-124.55","0.222","-112.05","0.205",1),K("0.461","-372.40","0.234","3.60","0.200",1),K("0.639","0","0.000","0","0.000",0)],Ci=[K("0.000","0","0.000","0","0.000",0),K("1.000","0","0.000","0","0.000",0),K("0.306","93.50","0.212","111.50","0.215",1),K("0.639","93.00","0.215","110.00","0.217",-1),K("0.363","-137.00","0.214","-121.00","0.213",-1),K("0.500","231.70","0.216","245.70","0.212",1),K("0.237","-384.40","0.215","-5.40","0.213",1),K("0.763","-10.40","0.215","-19.40","0.214",-1),K("0.363","-60.00","0.211","-48.00","0.215",-1),K("0.237","146.50","0.212","145.50","0.213",1),K("0.500","93.50","0.212","111.50","0.215",1),K("0.306","0","0.000","0","0.000",0),K("0.461","0","0.000","0","0.000",0),K("0.763","-128.30","0.216","-114.30","0.212",1),K("0.461","-384.40","0.215","-5.40","0.213",1),K("0.639","0","0.000","0","0.000",0)],Ti=["0.000","1.000","0.237","0.763","0.500","0.500","0.237","0.763","0.500","0.237","0.500","0.237","0.500","0.763","0.500","0.763"],xn={"6569R1":Xr.map((e,t)=>({...e,luminance:Ti[t]})),6569:Xr,8565:Ci},fa=Object.freeze(Object.keys(xn));function $r(e,t){let r=R(Number(e.luminance)*256),n=R(Number(t?e.oddAmplitude:e.evenAmplitude)*256),i=R(n/Ge("1.75")),o=R(Ge(t?e.oddAngle:e.evenAngle)+(t?180:0)),a=Math.PI/180,s=R(i*Math.cos(o*a)),c=R(i*Math.sin(o*a)),d=R(s/Ge("0.493111")),h=R(c/Ge("0.877283"));return e.sign===0?(d=0,h=0):e.sign===-1&&(d=-d,h=-h),{y:r,p:d,q:h}}var An=Object.fromEntries(Object.entries(xn).map(([e,t])=>[e,{even:t.map(r=>$r(r,!1)),odd:t.map(r=>$r(r,!0))}]));function Ii(e){return An[e].even}function je(e){if(Number.isNaN(e))return 0;if(e===1/0)return 2147483647;if(e===-1/0)return-2147483648;let t=Math.trunc(e);return t>=2147483648?2147483647:t<-2147483648?-2147483648:t}function On(e){let t=R((e.brightness-1e3)*Ge("0.128")),r=R(e.contrast/1e3),n=R(e.gamma/1e3),i=R(e.scanlineShade/1e3),o=Math.pow(255,R(1-n));return{g:s=>{let c=R(R(s+t)*r);return c<=0?0:Math.max(0,R(o*Math.pow(c,n)))},shade:i}}var Mi=(()=>{let[r,n,i]=[.299,.587,.114],o=1.25*1.772*1.25,a=1.25*1.402*1.25;return Object.freeze({yR:R(r/1.25),yG:R(n/1.25),yB:R(i/1.25),pR:R(-r/o),pG:R(-n/o),pB:R((1-i)/o),qR:R((1-r)/a),qG:R(-n/a),qB:R(-i/a)})})();function Kr(e,t,r){let n=Mi;return{y:R(R(R(n.yR*e)+R(n.yG*t))+R(n.yB*r)),p:R(R(R(n.pR*e)+R(n.pG*t))+R(n.pB*r)),q:R(R(R(n.qR*e)+R(n.qG*t))+R(n.qB*r))}}var Hr=new WeakMap;function dr(e){let t=Hr.get(e);return t||(t=Object.freeze(Ri(e)),Hr.set(e,t)),t}function Ri({width:e,height:t,rgba:r}){let n=new Uint32Array(e*t),i=new Map([[0,0]]),o=[Kr(0,0,0)];for(let a=0,s=0;a<n.length;a++,s+=4){let c=r[s]|r[s+1]<<8|r[s+2]<<16,d=i.get(c);d===void 0&&(d=o.length,i.set(c,d),o.push(Kr(r[s],r[s+1],r[s+2]))),n[a]=d}return{entries:n,colors:o}}function En(e,t=null){let r=R(R(e.saturation*Ge("0.256"))*Ge("1.75")),n=je(R(R(e.tint*Ge("0.025"))-25)),i=Math.trunc(64*e.blur/1e3)|0,o=je(R(R(R(e.oddLineOffset*Ge("0.00075"))+Ge("0.25"))*32)),{even:a,odd:s}=t?{even:t,odd:null}:An[e.model],c=Int32Array.from(a,f=>je(R(f.y*256))),d=On(e),h=new Uint8Array(768);for(let f=-256;f<=511;f++)h[f+256]=Math.min(255,je(d.g(f)));let l=new Uint8Array(1536);for(let f=-512;f<=1023;f++)l[f+512]=Math.min(255,je(R(d.g(R(f/2))*d.shade)));let m=Int32Array.from(a,f=>je(R(f.p*r))),g=Int32Array.from(a,f=>je(R(R(f.q+n)*r)));return{chromaScale:r,tint:n,sideWeight:i,centerWeight:255-2*i|0,side:c.map(f=>Math.imul(f,i)),center:c.map(f=>Math.imul(f,255-2*i|0)),evenU:m,evenV:g,oddU:s?Int32Array.from(s,f=>0-je(R(f.p*r))|0):m,oddV:s?Int32Array.from(s,f=>0-je(R(R(f.q-n)*r))|0):g,oddLineGain:o,picture:h,between:l}}function Cn(e,t){return e===384&&t===272?16:e===408&&t===293?8:51}function yr(e,t,r=Cn(e.width,e.height)){let{width:n,height:i}=e,o=e.rgba?dr(e):null,a=En(t,o?.colors),s=N=>(r+N&1)!==0,c=2*n+2,d=new(o?Uint32Array:Uint8Array)(n*i+2*c);if(o)d.set(o.entries,c);else for(let N=0;N<e.indices.length;N++)d[c+N]=Math.min(e.indices[N],15);let h=N=>(N+2)*n+2,l=2*n,m=new Uint8ClampedArray(l*2*i*4),g=new Int32Array(n+1),f=new Int32Array(n+1),p=new Int32Array(n+1);function b(N,U,B,$){let G=U?a.oddU:a.evenU,Y=U?a.oddV:a.evenV,H=h(N);for(let J=0;J<=n;J++){let Z=0,k=0;for(let V=H+J-2;V<=H+J+1;V++)Z=Z+G[d[V]]|0,k=k+Y[d[V]]|0;B[J]=Z,$[J]=k}}function A(N,U,B,$,G,Y,H){let J=h(N),Z=Y?a.oddLineGain:32;for(let k=0;k<=n;k++)g[k]=(a.side[d[J+k-1]]+a.center[d[J+k]]|0)+a.side[d[J+k+1]]|0,f[k]=Math.imul(U[k]+$[k]|0,Z),p[k]=t.uOnlyDelayLine?Math.imul(B[k]+B[k]|0,Z):Math.imul(B[k]+G[k]|0,Z);for(let k=0;k<l;k++){let V=k>>1,ce,be,xe;(k&1)===0?(ce=g[V],be=f[V],xe=p[V]):(ce=(g[V]+g[V+1]|0)>>1,be=(f[V]+f[V+1]|0)>>1,xe=(p[V]+p[V+1]|0)>>1),H.r[k]=sr((ce+xe|0)>>16),H.b[k]=sr((ce+be|0)>>16),H.g[k]=sr((ce-((Math.imul(50,be)+Math.imul(130,xe)|0)>>8)|0)>>16)}}function C(N,U,B){let $=2*N*l*4;for(let G=0;G<l;G++,$+=4)m[$]=a.picture[ct(U.r[G],-256,511)+256],m[$+1]=a.picture[ct(U.g[G],-256,511)+256],m[$+2]=a.picture[ct(U.b[G],-256,511)+256],m[$+3]=255;for(let G=0;G<l;G++,$+=4)m[$]=a.between[ct(U.r[G]+B.r[G]|0,-512,1023)+512],m[$+1]=a.between[ct(U.g[G]+B.g[G]|0,-512,1023)+512],m[$+2]=a.between[ct(U.b[G]+B.b[G]|0,-512,1023)+512],m[$+3]=255}let T=()=>new Int32Array(n+1),E=()=>({r:new Int32Array(l),g:new Int32Array(l),b:new Int32Array(l)}),j=T(),M=T(),z=T(),ee=T();b(r>0?-1:0,s(-1),j,M);let Q=E(),se=E();for(let N=0;N<=i;N++){let U=s(N);N<i?(b(N,U,z,ee),A(N,z,ee,j,M,U,se),[j,z]=[z,j],[M,ee]=[ee,M]):(b(N-1,U,z,ee),A(N-1,z,ee,j,M,U,se)),N>0&&C(N-1,Q,se),[Q,se]=[se,Q]}return{width:l,height:2*i,rgba:m}}function sr(e){return e<<16>>16}function ct(e,t,r){return e<t?t:e>r?r:e}var Si=`#version 300 es
// One triangle that covers the viewport.
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`,mt=class extends Error{};function zi(e){let t=e.createElement("canvas");t.width=t.height=1;let r=t.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,preserveDrawingBuffer:!1,powerPreference:"default"});if(!r)return null;let n=!1,i=0,o=-1;t.addEventListener("webglcontextlost",d=>{d.preventDefault(),n=!0,i+=1}),t.addEventListener("webglcontextrestored",()=>{n=!1});function a(d,h){let l=r.createShader(d);if(r.shaderSource(l,h),r.compileShader(l),!r.getShaderParameter(l,r.COMPILE_STATUS))throw new mt(r.getShaderInfoLog(l)??"shader compilation failed");return l}function s(d){let h=r.createTexture();return r.activeTexture(r.TEXTURE0+d),r.bindTexture(r.TEXTURE_2D,h),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),h}function c(d,h,l,m,g,f,p,b){r.activeTexture(r.TEXTURE0+d),r.bindTexture(r.TEXTURE_2D,h),r.texImage2D(r.TEXTURE_2D,0,l,m,g,0,f,p,b)}return{canvas:t,gl:r,get usable(){return!n&&!r.isContextLost()},get generation(){return i},get limit(){return Math.min(r.getParameter(r.MAX_TEXTURE_SIZE),...r.getParameter(r.MAX_VIEWPORT_DIMS))},prepare(){o!==i&&(r.pixelStorei(r.UNPACK_ALIGNMENT,1),r.pixelStorei(r.PACK_ALIGNMENT,1),r.disable(r.BLEND),r.disable(r.DITHER),r.bindVertexArray(r.createVertexArray()),o=i)},program(d,h){let l=r.createProgram();if(r.attachShader(l,a(r.VERTEX_SHADER,Si)),r.attachShader(l,a(r.FRAGMENT_SHADER,d)),r.linkProgram(l),!r.getProgramParameter(l,r.LINK_STATUS))throw new mt(r.getProgramInfoLog(l)??"program link failed");let m=new Proxy({},{get:(g,f)=>g[f]??=r.getUniformLocation(l,f)});r.useProgram(l);for(let[g,f]of Object.entries(h))r.uniform1i(m[g],f);return{program:l,uniforms:m}},texture:s,upload:c,target(d,h,l,m){let g=s(d),f=r.createFramebuffer(),p="";return{handle:g,framebuffer:f,resize(b,A){if(p!==`${b}x${A}`){if(c(d,g,h,b,A,l,m,null),r.bindFramebuffer(r.FRAMEBUFFER,f),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,g,0),r.checkFramebufferStatus(r.FRAMEBUFFER)!==r.FRAMEBUFFER_COMPLETE)throw new mt("incomplete framebuffer");p=`${b}x${A}`}}}},fit(d,h){return(t.width<d||t.height<h)&&(t.width=Math.max(t.width,d),t.height=Math.max(t.height,h)),r.drawingBufferWidth>=t.width&&r.drawingBufferHeight>=t.height},copy(d,h,l){d.drawImage(t,0,t.height-l,h,l,0,0,h,l)},read(d,h){let l=new Uint8Array(d*h*4);r.readPixels(0,0,d,h,r.RGBA,r.UNSIGNED_BYTE,l);let m=new Uint8ClampedArray(l.length),g=d*4;for(let f=0;f<h;f++)m.set(l.subarray((h-1-f)*g,(h-f)*g),f*g);return m}}}var Et;function Tn(){if(Et===void 0){Et=null;try{Et=typeof document>"u"?null:zi(document)}catch{Et=null}}return Et}var In=`
int add(int a, int b) { return int(uint(a) + uint(b)); }
int subtract(int a, int b) { return int(uint(a) - uint(b)); }
int multiply(int a, int b) { return int(uint(a) * uint(b)); }
int shiftRight(int value, int bits) { return value >= 0 ? value >> bits : ~((~value) >> bits); }
int wrap16(int value) {
  int low = int(uint(value) & 0xffffu);
  return low >= 0x8000 ? low - 0x10000 : low;
}`,ji=`#version 300 es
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
${In}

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
}`,Pi=`#version 300 es
precision highp float;
precision highp int;
precision highp isampler2D;
precision highp usampler2D;

uniform isampler2D channels;
uniform usampler2D pictureCurve;
uniform usampler2D betweenCurve;
out uvec4 frame;
${In}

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
}`,Li=`#version 300 es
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
}`,W=Object.freeze({indices:0,channels:1,pictureCurve:2,betweenCurve:3,frame:4,columnIndices:5,columnWeights:6,rowIndices:7,rowWeights:8,unitValues:9,entryTable:10}),ki=8,cr=1024;function Di(e){let{gl:t}=e,r=null,n=!1,i=g=>Object.fromEntries(g.map(f=>[f,W[f]]));function o(){e.prepare();let g=e.program(ji,i(["indices","entryTable"])),f=e.program(Pi,i(["channels","pictureCurve","betweenCurve"])),p=e.program(Li,i(["frame","columnIndices","columnWeights","rowIndices","rowWeights","unitValues"]));t.uniform1ui(p.uniforms.zero,0);let b={picture:e.texture(W.pictureCurve),between:e.texture(W.betweenCurve)},A={columnIndices:e.texture(W.columnIndices),columnWeights:e.texture(W.columnWeights),rowIndices:e.texture(W.rowIndices),rowWeights:e.texture(W.rowWeights)},C=e.texture(W.unitValues);return e.upload(W.unitValues,C,t.R32F,256,1,t.RED,t.FLOAT,Ft),{generation:e.generation,unitValues:C,limit:e.limit,channels:g,frame:f,present:p,curves:b,taps:A,entryTable:e.texture(W.entryTable),channelRows:e.target(W.channels,t.RGBA16I,t.RGBA_INTEGER,t.SHORT),frameTexture:e.target(W.frame,t.RGBA8UI,t.RGBA_INTEGER,t.UNSIGNED_BYTE),images:new Map,boundImage:null,tablesKey:null,tablesPicture:null,tapsKey:null}}function a(g,f){let p=g.images.get(f);if(p)g.images.delete(f);else{if(p=e.texture(W.indices),f.rgba){let{entries:b}=dr(f);e.upload(W.indices,p,t.R32UI,f.width,f.height,t.RED_INTEGER,t.UNSIGNED_INT,b)}else e.upload(W.indices,p,t.R8UI,f.width,f.height,t.RED_INTEGER,t.UNSIGNED_BYTE,f.indices);if(g.images.size>=ki){let[b,A]=g.images.entries().next().value;g.images.delete(b),t.deleteTexture(A)}g.boundImage=null}g.images.set(f,p),g.boundImage!==f&&(t.activeTexture(t.TEXTURE0+W.indices),t.bindTexture(t.TEXTURE_2D,p),g.boundImage=f)}function s(g,f,p){let b=JSON.stringify(f),A=p.rgba?p:null;if(g.tablesKey===b&&g.tablesPicture===A)return;let C=A?dr(A).colors:null,T=En(f,C),{uniforms:E}=g.channels;if(t.useProgram(g.channels.program),t.uniform1i(E.fullColor,A?1:0),A){let j=Math.ceil(C.length/cr),M=new Int32Array(cr*j*4);for(let z=0;z<C.length;z++)M.set([T.side[z],T.center[z],T.evenU[z],T.evenV[z]],z*4);if(j>g.limit)throw new mt("too many colors for the entry table");e.upload(W.entryTable,g.entryTable,t.RGBA32I,cr,j,t.RGBA_INTEGER,t.INT,M)}else for(let j of["side","center","evenU","evenV","oddU","oddV"])t.uniform1iv(E[j],T[j]);t.uniform1i(E.oddLineGain,T.oddLineGain),t.uniform1i(E.uOnlyDelayLine,f.uOnlyDelayLine?1:0),e.upload(W.pictureCurve,g.curves.picture,t.R8UI,768,1,t.RED_INTEGER,t.UNSIGNED_BYTE,T.picture),e.upload(W.betweenCurve,g.curves.between,t.R8UI,1536,1,t.RED_INTEGER,t.UNSIGNED_BYTE,T.between),g.tablesKey=b,g.tablesPicture=A}function c(g,f,p){if(g.tapsKey===p)return;let{columns:b,rows:A,columnTaps:C,rowTaps:T}=f;if(C){let{taps:E}=g;e.upload(W.columnIndices,E.columnIndices,t.RGBA32I,b.count,1,t.RGBA_INTEGER,t.INT,C.index),e.upload(W.columnWeights,E.columnWeights,t.RGBA32F,b.count,1,t.RGBA,t.FLOAT,C.weight),e.upload(W.rowIndices,E.rowIndices,t.RGBA32I,A.count,1,t.RGBA_INTEGER,t.INT,T.index),e.upload(W.rowWeights,E.rowWeights,t.RGBA32F,A.count,1,t.RGBA,t.FLOAT,T.weight)}g.tapsKey=p}function d(g){let f=[[W.channels,g.channelRows.handle],[W.pictureCurve,g.curves.picture],[W.betweenCurve,g.curves.between],[W.frame,g.frameTexture.handle],[W.columnIndices,g.taps.columnIndices],[W.columnWeights,g.taps.columnWeights],[W.rowIndices,g.taps.rowIndices],[W.rowWeights,g.taps.rowWeights],[W.unitValues,g.unitValues],[W.entryTable,g.entryTable]];for(let[p,b]of f)t.activeTexture(t.TEXTURE0+p),t.bindTexture(t.TEXTURE_2D,b);g.boundImage=null}function h(g,f,p,b,A){t.bindFramebuffer(t.FRAMEBUFFER,p),t.viewport(0,0,b,A),t.useProgram(g[f].program),t.drawArrays(t.TRIANGLES,0,3)}function l(g,f,p,b,A,C,T){r?.generation!==e.generation&&(r=o());let E=r,{width:j,height:M}=g,z=2*j;if([j,M,z,2*M,p.width,p.height].some(N=>N>E.limit)||Math.max(p.columns.count,p.rows.count)>E.limit||!e.fit(p.width,p.height))return!1;d(E),a(E,g),s(E,f,g),c(E,p,JSON.stringify([j,M,b,A,C,T])),E.channelRows.resize(z,M+1),t.useProgram(E.channels.program);let{uniforms:Q}=E.channels;t.uniform1i(Q.width,j),t.uniform1i(Q.height,M),t.uniform1i(Q.firstRasterLine,Cn(j,M)),h(E,"channels",E.channelRows.framebuffer,z,M+1),E.frameTexture.resize(z,2*M),h(E,"frame",E.frameTexture.framebuffer,z,2*M),t.useProgram(E.present.program);let se=E.present.uniforms;return t.uniform1i(se.outputHeight,p.height),t.uniform1i(se.unfiltered,yn(b,A,C)?1:0),t.uniform2i(se.firstPixel,p.columns.first,p.rows.first),t.uniform2i(se.pixelCount,p.columnTaps?p.columns.count:0,p.rowTaps?p.rows.count:0),h(E,"present",null,p.width,p.height),!t.isContextLost()}function m(g){if(n||!e.usable)return null;try{return g()}catch(f){if(f instanceof mt)return r=null,n=!0,null;throw f}}return{get usable(){return!n&&e.usable},draw(g,f,p,b,A,C,T,E){return m(()=>l(f,p,b,A,C,T,E)?(e.copy(g,b.width,b.height),!0):!1)??!1},read(g,f,p,b,A,C,T){return m(()=>l(g,f,p,b,A,C,T)?e.read(p.width,p.height):null)}}}function Ui(){let r=new Uint8Array(1248),n=new Uint8Array(1248*4);for(let i=0;i<r.length;i++)r[i]=i*7+Math.floor(i/48)*5&15,n.set([i*37&255,i*11+64&255,i*5+Math.floor(i/48)*29&255,255],i*4);return[{width:48,height:26,indices:r},{width:48,height:26,rgba:n}]}function Ni(e){return Bi(e).every(t=>t.differences===0)}function Bi(e){let t={brightness:1100,contrast:1300,saturation:1400,tint:1080,gamma:1100,blur:600,scanlineShade:700,oddLineOffset:900,oddLinePhase:1250,uOnlyDelayLine:!1,model:"6569R1"},r=[];for(let n of Ui()){let i=yr(n,t);for(let[o,a,s,c]of[[3,"true",1,ke],[2,"true",2,ke],[2,"off",1,1],[3,"true",1,Math.fround(8/7)]]){let d=pt(i,o,a,s,c),h=br(i,o,a,s,c),l=e.read(n,t,h,o,a,s,c),m=l?.length===d.rgba.length?0:1/0,g=0,f=null;for(let b=0;l&&m!==1/0&&b<l.length;b++){let A=Math.abs(l[b]-d.rgba[b]);A&&(m+=1,g=Math.max(g,A),f??={index:b,actual:l[b],expected:d.rgba[b]})}let p=n.rgba?"rgb":"c64";r.push({picture:p,scale:o,aspectMode:a,deviceScale:s,pixelAspect:c,differences:m,largest:g,first:f})}}return r}var It,Ct;function Gi(){if(It===void 0){let e=Tn();It=e?Di(e):null}return It}function _i(){if(Ct===void 0){Ct=!1;try{let e=Gi();Ct=!!(e&&Ni(e))}catch{Ct=!1}}return Ct&&It?.usable?It:null}function Fi(e,{settings:t,scale:r,aspectMode:n,deviceScale:i,pixelAspect:o=ke}){let a=_i();if(!a)return null;let s={width:2*e.width,height:2*e.height},c=br(s,r,n,i,o),d=gr(s.width,s.height,r,n,o),h=null,l=null,m=null,g=()=>h??=yr(e,t);return{width:d.width,height:d.height,get rgba(){return l??=pt(g(),r,n,1,o),l.rgba},device:{width:c.width,height:c.height,draw(f){if(a.draw(f,e,t,c,r,n,i,o))return!0;m??=pt(g(),r,n,i,o);let p=f.createImageData(c.width,c.height);return p.data.set(m.rgba),f.putImageData(p,0,0),!1}}}}function Qi(e,{settings:t,chipRevision:r,output:n,aspectCorrection:i,deviceScale:o,pixelAspect:a=ke}){let{scale:s,aspectMode:c}=wr(n,e,i,a);return Fi(e,{settings:pr(t,r),scale:s,aspectMode:c,deviceScale:o,pixelAspect:a})}function Vi(e,{settings:t,chipRevision:r,output:n,aspectCorrection:i,deviceScale:o,pixelAspect:a=ke}){let s=wr(n,e,i,a),{scale:c,aspectMode:d}=s,h=yr(e,pr(t,r));if(o===1)return pt(h,c,d,1,a);let l=pt(h,c,d,o,a),m=null;return{width:s.width,height:s.height,device:l,get rgba(){return m??=pt(h,c,d,1,a),m.rgba}}}var de=Math.fround,Nt=e=>Math.fround(Number(e));function Wi(e){let t=de(e.saturation/1e3),r=de(de(e.tint/de(2e3/50))-25),n=On(e),i=o=>{let a=Math.min(Math.max(je(de(o+.5)),0),255);return Math.min(je(de(n.g(a)+.5)),255)};return Ii(e.model).map(o=>{let a=de(o.p*t),s=de(de(o.q+r)*t),c=de(o.y+de(Nt("1.402")*s)),d=de(de(o.y-de(Nt("0.344136")*a))-de(Nt("0.714136")*s)),h=de(o.y+de(Nt("1.772")*a));return Uint8ClampedArray.of(i(c),i(d),i(h))})}var xr=Object.freeze([Object.freeze({id:"vice-default",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([16777215,1]),Object.freeze([11484248,2]),Object.freeze([8319958,3]),Object.freeze([11157749,4]),Object.freeze([6477106,5]),Object.freeze([2899436,6]),Object.freeze([16777030,7]),Object.freeze([12018462,8]),Object.freeze([7820032,9]),Object.freeze([15629205,10]),Object.freeze([6447714,11]),Object.freeze([9737364,12]),Object.freeze([12058502,13]),Object.freeze([7570943,14]),Object.freeze([13487565,15])])}),Object.freeze({id:"hawkeye",entries:Object.freeze([Object.freeze([13013554,8]),Object.freeze([16777083,7]),Object.freeze([16777215,1]),Object.freeze([12282449,2]),Object.freeze([0,0]),Object.freeze([8487297,11]),Object.freeze([14417822,13]),Object.freeze([11974326,12]),Object.freeze([14737632,15]),Object.freeze([11640575,14]),Object.freeze([11138047,3]),Object.freeze([9271552,9]),Object.freeze([16100246,10]),Object.freeze([6902773,6]),Object.freeze([10020177,5]),Object.freeze([12545787,4])])}),Object.freeze({id:"iron-lord",entries:Object.freeze([Object.freeze([12057535,13]),Object.freeze([16513931,7]),Object.freeze([15722983,15]),Object.freeze([15696799,10]),Object.freeze([14195803,8]),Object.freeze([16579068,1]),Object.freeze([8344327,9]),Object.freeze([5723987,11]),Object.freeze([1645849,0]),Object.freeze([10725287,12]),Object.freeze([9648716,2]),Object.freeze([5194968,6]),Object.freeze([13794797,4]),Object.freeze([10721279,14]),Object.freeze([11991802,3]),Object.freeze([6999919,5])])}),Object.freeze({id:"armalyte",entries:Object.freeze([Object.freeze([1645849,0]),Object.freeze([10725287,12]),Object.freeze([15727079,15]),Object.freeze([5723987,11]),Object.freeze([5194968,6]),Object.freeze([8344327,9]),Object.freeze([10721279,14]),Object.freeze([15696799,10]),Object.freeze([11991802,3]),Object.freeze([16579068,1]),Object.freeze([14195803,8]),Object.freeze([16513931,7]),Object.freeze([9648716,2]),Object.freeze([6999919,5]),Object.freeze([12057535,13])])}),Object.freeze({id:"c64gfx",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([3421059,6]),Object.freeze([5131854,11]),Object.freeze([5389824,9]),Object.freeze([6068316,5]),Object.freeze([7171260,14]),Object.freeze([7683389,2]),Object.freeze([7763574,12]),Object.freeze([8107188,3]),Object.freeze([8148271,8]),Object.freeze([8209544,4]),Object.freeze([10476447,13]),Object.freeze([10724259,15]),Object.freeze([10973039,10]),Object.freeze([13356156,7]),Object.freeze([16777215,1])])}),Object.freeze({id:"pepto-default",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([16777215,1]),Object.freeze([8467256,2]),Object.freeze([7720648,3]),Object.freeze([9321623,4]),Object.freeze([5680205,5]),Object.freeze([3026075,6]),Object.freeze([15593841,7]),Object.freeze([9326633,8]),Object.freeze([5584896,9]),Object.freeze([12872817,10]),Object.freeze([4868682,11]),Object.freeze([8092539,12]),Object.freeze([11141023,13]),Object.freeze([7368171,14]),Object.freeze([11711154,15])])}),Object.freeze({id:"source-56f2",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([16777215,1]),Object.freeze([12282449,2]),Object.freeze([11138047,3]),Object.freeze([13463508,4]),Object.freeze([9037185,5]),Object.freeze([6902773,6]),Object.freeze([16777083,7]),Object.freeze([13013554,8]),Object.freeze([9271552,9]),Object.freeze([16100246,10]),Object.freeze([8487297,11]),Object.freeze([11974326,12]),Object.freeze([13500358,13]),Object.freeze([11640575,14]),Object.freeze([14737632,15])])}),Object.freeze({id:"source-249805",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([9689580,3]),Object.freeze([10771396,4]),Object.freeze([5783995,6]),Object.freeze([15400328,7]),Object.freeze([10442049,8]),Object.freeze([10132122,12])])}),Object.freeze({id:"aseprite",entries:Object.freeze([Object.freeze([0,0]),Object.freeze([16777215,1]),Object.freeze([8535605,2]),Object.freeze([7582908,3]),Object.freeze([8669074,4]),Object.freeze([6528339,5]),Object.freeze([3946120,6]),Object.freeze([12766333,7]),Object.freeze([8803889,8]),Object.freeze([5587472,9]),Object.freeze([11627876,10]),Object.freeze([5263440,11]),Object.freeze([7895160,12]),Object.freeze([10607762,13]),Object.freeze([7630271,14]),Object.freeze([10461087,15])])})]);function qt({r:e,g:t,b:r}){let n=f=>{let p=f/255;return p<=.04045?p/12.92:Math.pow((p+.055)/1.055,2.4)},i=n(e),o=n(t),a=n(r),s=i*.4124564+o*.3575761+a*.1804375,c=i*.2126729+o*.7151522+a*.072175,d=i*.0193339+o*.119192+a*.9503041,h=f=>f>.008856?Math.pow(f,1/3):7.787*f+16/116,l=h(s/.95047),m=h(c),g=h(d/1.08883);return{L:116*m-16,a:500*(l-m),b:200*(m-g)}}function Mn(e,t){let r=Math.sqrt(e.a*e.a+e.b*e.b),n=Math.sqrt(t.a*t.a+t.b*t.b),i=(r+n)/2,o=.5*(1-Math.sqrt(Math.pow(i,7)/(Math.pow(i,7)+Math.pow(25,7)))),a=e.a*(1+o),s=t.a*(1+o),c=Math.sqrt(a*a+e.b*e.b),d=Math.sqrt(s*s+t.b*t.b),h=(G,Y)=>{if(G===0&&Y===0)return 0;let H=Math.atan2(Y,G)*180/Math.PI;return H<0&&(H+=360),H},l=h(a,e.b),m=h(s,t.b),g=t.L-e.L,f=d-c,p;c*d===0?p=0:Math.abs(m-l)<=180?p=m-l:m-l>180?p=m-l-360:p=m-l+360;let b=2*Math.sqrt(c*d)*Math.sin(p*Math.PI/360),A=(e.L+t.L)/2,C=(c+d)/2,T;c*d===0?T=l+m:Math.abs(l-m)<=180?T=(l+m)/2:l+m<360?T=(l+m+360)/2:T=(l+m-360)/2;let E=1-.17*Math.cos((T-30)*Math.PI/180)+.24*Math.cos(2*T*Math.PI/180)+.32*Math.cos((3*T+6)*Math.PI/180)-.2*Math.cos((4*T-63)*Math.PI/180),j=30*Math.exp(-Math.pow((T-275)/25,2)),M=2*Math.sqrt(Math.pow(C,7)/(Math.pow(C,7)+Math.pow(25,7))),z=(A-50)*(A-50),ee=1+.015*z/Math.sqrt(20+z),Q=1+.045*C,se=1+.015*C*E,N=-Math.sin(2*j*Math.PI/180)*M,U=g/ee,B=f/Q,$=b/se;return Math.sqrt(U*U+B*B+$*$+N*B*$)}function qi(e){let t=e.length;if(t===0)return[];let r=e[0].length;if(r<t)throw new RangeError("assignment requires at least as many columns as rows");let n=new Float64Array(t+1),i=new Float64Array(r+1),o=new Int32Array(r+1),a=new Int32Array(r+1);for(let c=1;c<=t;c++){o[0]=c;let d=0,h=new Float64Array(r+1).fill(Number.MAX_VALUE),l=new Uint8Array(r+1);do{l[d]=1;let m=o[d],g=Number.MAX_VALUE,f=0;for(let p=1;p<=r;p++){if(l[p])continue;let b=e[m-1][p-1]-n[m]-i[p];b<h[p]&&(h[p]=b,a[p]=d),h[p]<g&&(g=h[p],f=p)}for(let p=0;p<=r;p++)l[p]?(n[o[p]]+=g,i[p]-=g):h[p]-=g;d=f}while(o[d]!==0);do{let m=a[d];o[d]=o[m],d=m}while(d!==0)}let s=new Array(t).fill(0);for(let c=1;c<=r;c++)o[c]>0&&o[c]<=t&&(s[o[c]-1]=c-1);return s}function Xi(e,t,r=xr){return Ar(e,t,r)?.targets??null}function Ar(e,t,r=xr){if(e.length===0)return null;let n=[],i=null;for(let a of r){let s=new Map(a.entries),c=new Set(a.ambiguousColors??[]);if(!e.every(h=>s.has(X(h))||c.has(X(h))))continue;if(e.some(h=>c.has(X(h))))return null;let d=e.map(h=>s.get(X(h)));if(!d.some(h=>h===void 0)){if(new Set(d).size!==d.length||i&&d.some((h,l)=>h!==i[l]))return null;i=d,n.push(a.id),n.push(...a.aliases??[])}}if(!i)return null;let o=new Set(t);return i.every(a=>o.has(a))?{targets:i,paletteIDs:n.sort()}:null}function $i(e,t){let r=[...new Map(t.map(o=>[X(o),o])).values()],n=[],i=new Set;for(let o of e){let a=null,s=1/0,c=!1;for(let d of r){let h=(o.r-d.r)**2+(o.g-d.g)**2+(o.b-d.b)**2;h<s?(a=d,s=h,c=!1):h===s&&(c=!0)}if(!a||s>48||c||i.has(X(a)))return null;n.push(a),i.add(X(a))}return n}function Ki(e,t){if(!t?.isIndexed||!t.palette)return null;let r=$i(e,t.palette);return r?Ar(r,Array.from({length:16},(n,i)=>i)):null}var Rn=new WeakSet;function Hi(e){return Rn.has(e)}function Yi(e){let t=xt(e,"pngMetadata"),r=[137,80,78,71,13,10,26,10];(t.length<8||!r.every((o,a)=>t[a]===o))&&P("pngMetadata","invalidSignature"),t.length<33&&P("pngMetadata","truncatedChunk");let n=o=>t[o]*16777216+(t[o+1]<<16)+(t[o+2]<<8)+t[o+3];String.fromCharCode(...t.subarray(12,16))!=="IHDR"&&P("pngMetadata","invalidChunkOrder",{chunk:String.fromCharCode(...t.subarray(12,16))}),n(8)!==13&&P("pngMetadata","invalidHeader");let i=4294967295;for(let o=12;o<29;o++){i^=t[o];for(let a=0;a<8;a++)i=i&1?3988292384^i>>>1:i>>>1}return(i^4294967295)>>>0!==n(29)&&P("pngMetadata","invalidChunkChecksum",{chunk:"IHDR"}),Sn(t,16)}function Sn(e,t){let r=c=>e[c]*16777216+(e[c+1]<<16)+(e[c+2]<<8)+e[c+3],n=r(t),i=r(t+4),o=e[t+8],a=e[t+9],s={0:[1,2,4,8,16],2:[8,16],3:[1,2,4,8],4:[8,16],6:[8,16]};return(!n||!i||n>2147483647||i>2147483647||!s[a]?.includes(o)||e[t+10]!==0||e[t+11]!==0||e[t+12]>1)&&P("pngMetadata","invalidHeader"),{width:n,height:i,bitDepth:o,colorType:a,interlaceMethod:e[t+12]}}function Zi(e){let t=xt(e,"pngMetadata"),r=[137,80,78,71,13,10,26,10],n=(l,m)=>P("pngMetadata",l,m===void 0?{}:{chunk:m});(t.length<8||!r.every((l,m)=>t[m]===l))&&n("invalidSignature");let i=l=>t[l]*16777216+(t[l+1]<<16)+(t[l+2]<<8)+t[l+3],o=(l,m)=>{let g=4294967295;for(let f=l;f<m;f++){g^=t[f];for(let p=0;p<8;p++)g=g&1?3988292384^g>>>1:g>>>1}return(g^4294967295)>>>0},a=8,s=null,c=null,d=null,h=!1;for(;a<t.length;){t.length-a<12&&n("truncatedChunk");let l=i(a),m=a+8,g=m+l;(l>2147483647||l>t.length-a-12)&&n("truncatedChunk");let f=Array.from(t.subarray(a+4,m));(!f.every(b=>b>=65&&b<=90||b>=97&&b<=122)||f[2]&32)&&n("invalidChunkType");let p=String.fromCharCode(...f);if(!s&&p!=="IHDR"&&n("invalidChunkOrder",p),p==="IHDR"&&l!==13&&n("invalidHeader"),p==="PLTE"&&(l===0||l>768||l%3)&&n("invalidPalette"),p==="tRNS"&&(l===0||l>256)&&n("invalidTransparency"),p==="IEND"&&l!==0&&n("invalidChunkOrder",p),["IHDR","PLTE","tRNS","IEND"].includes(p)&&o(a+4,g)!==i(g)&&n("invalidChunkChecksum",p),p==="IHDR")(s||a!==8)&&n("invalidChunkOrder",p),s=Sn(t,m);else if(p==="PLTE"){(h||c||d)&&n("invalidChunkOrder",p),([0,4].includes(s.colorType)||s.colorType===3&&l/3>2**s.bitDepth)&&n("invalidPalette"),c=[];for(let b=m;b<g;b+=3)c.push(Object.freeze({r:t[b],g:t[b+1],b:t[b+2]}))}else if(p==="tRNS")(h||d)&&n("invalidChunkOrder",p),s.colorType===3?(!c||l>c.length)&&n("invalidTransparency"):s.colorType===0?l!==2&&n("invalidTransparency"):s.colorType===2?l!==6&&n("invalidTransparency"):n("invalidTransparency"),d=Array.from(t.subarray(m,g));else if(p==="IDAT")s.colorType===3&&!c&&n("invalidPalette"),h=!0;else if(p==="IEND"){h||n("missingImageData");let b=s.colorType===3,A=b?[...d??[],...new Array(c.length-(d?.length??0)).fill(255)]:null,C=null;b&&[16,17].includes(c.length)&&tt.every((E,j)=>X(E)===X(c[j]))&&(c.length===16?C="sixteenColors":d?.length===17&&d.slice(0,16).every(E=>E===255)&&d[16]===0&&(C="sixteenColorsAndTransparency"));let T=Object.freeze({...s,palette:c&&Object.freeze(c),transparencyBytes:d&&Object.freeze(d),isIndexed:b,paletteEntryCount:c?.length??null,indexedPaletteAlpha:A&&Object.freeze(A),hasPartialPaletteTransparency:A?.some(E=>E!==0&&E!==255)??!1,canonicalPaletteLayout:C,declaresCanonicalC64Palette:C!==null});return Rn.add(T),T}else f[0]&32||n("unsupportedCriticalChunk",p);a=g+4}n("missingEnd")}var Te=new WeakMap,Ce=new WeakMap,Ee=new WeakMap,we=new WeakMap,$e=new WeakMap,Or=e=>Object.freeze(e.map(Fe)),et=e=>Object.freeze(e.map(t=>Object.freeze({sourceColor:Fe(t.sourceColor),targetIndex:t.targetIndex}))),Yr=new Map(tt.map((e,t)=>[X(e),t])),Ji=xr.find(e=>e.id==="pepto-default").entries,zn=[[...Ji].sort((e,t)=>e[1]-t[1]).map(([e])=>qt({r:e>>16,g:e>>8&255,b:e&255})),tt.map(e=>qt(e))],Kt=Array.from({length:16},(e,t)=>t),eo=class{constructor(e){Te.set(this,e),Le.set(this,"decoded"),Object.freeze(this)}get width(){return Te.get(this).width}get height(){return Te.get(this).height}get rowBytes(){return this.width*4}get colorSpace(){return Te.get(this).colorSpace}get alphaMode(){return Te.get(this).alphaMode}get rgba(){return new Uint8Array(Te.get(this).rgba)}};function rt({width:e,height:t,rgba:r,colorSpace:n="sRGB",alphaMode:i="straight"}){let o=fn(e,t),a=xt(r);o!==a.length&&P("preparation","invalidRGBACount",{expected:o,actual:a.length});let s=new Uint8Array(a);if(o!==s.length&&P("preparation","invalidRGBACount",{expected:o,actual:s.length}),["sRGB","deviceRGB"].includes(n)||P("preparation","invalidColorSpace"),["straight","premultiplied"].includes(i)||P("preparation","invalidAlphaMode"),i==="premultiplied")for(let c=0;c<o;c+=4)[0,1,2].some(d=>s[c+d]>s[c+3])&&P("preparation","invalidPremultipliedPixel",{offset:c});return new eo({width:e,height:t,rgba:s,colorSpace:n,alphaMode:i})}function vt(e){return Te.has(e)?e:rt(e)}function to(e,{stoppingAfter:t=Number.MAX_SAFE_INTEGER}={}){let r=xt(e,"mapping");r.length%4&&P("mapping","invalidRGBACount",{expected:Math.floor(r.length/4)*4,actual:r.length}),(!Number.isSafeInteger(t)||t<0)&&P("mapping","invalidScanLimit");let n=new Set,i=[];for(let o=0;o<r.length;o+=4){let a=r[o+3];if(a===0)continue;a!==255&&P("mapping","partiallyTransparentPixel",{alpha:a});let s={r:r[o],g:r[o+1],b:r[o+2]},c=X(s);if(!n.has(c)&&(n.add(c),i.push(Fe(s)),i.length>t))return Object.freeze({colors:Object.freeze(i),exceededLimit:!0})}return i.length||P("mapping","noPixels"),Object.freeze({colors:Object.freeze(i),exceededLimit:!1})}function ro(e,t=null){let r=Or(e).slice(),n=[];if(!t?.isIndexed||!t.palette)return Object.freeze(r);let i=(o,a)=>(o.r-a.r)**2+(o.g-a.g)**2+(o.b-a.b)**2;for(let o of t.palette){let a=-1,s=Number.MAX_VALUE;for(let c=0;c<r.length;c++){let d=i(r[c],o);d<s&&(s=d,a=c)}a>=0&&s<=48&&n.push(r.splice(a,1)[0])}return Object.freeze([...n,...r])}function jn(e,t=Kt){if(!e.length)return Object.freeze([]);let r=Xi(e,t);if(r)return et(e.map((o,a)=>({sourceColor:o,targetIndex:r[a]})));let n=e.map(o=>qt(o)),i=null;for(let o of zn){let a=n.map(d=>t.map(h=>Mn(d,o[h]))),s=qi(a),c=0;for(let d=0;d<a.length;d+=1)c+=a[d][s[d]];(i===null||c<i.cost)&&(i={cost:c,assignment:s})}return et(e.map((o,a)=>({sourceColor:o,targetIndex:t[i.assignment[a]]})))}var no=22;function io(e){let t=0;for(let{sourceColor:r,targetIndex:n}of e){let i=qt(r);t=Math.max(t,Math.min(...zn.map(o=>Mn(i,o[n]))))}return t}function oo(e){return e.sourcePaletteRecognition.isRecognized||io(e.proposedMappings)<=no}var Pn=class{constructor(e,t){e.length||P("mapping","noPixels"),e.length>16&&P("mapping","tooManyColors",{count:e.length,maximum:16});let r=new Set;for(let a of e){let s=X(a);r.has(s)&&P("mapping","duplicateSourceColor",{sourceColor:a}),r.add(s)}let n=ur(e,t),i=e.map(a=>n.get(X(a))),o=Kt.filter(a=>!i.includes(a));we.set(this,{colors:e,targets:i,unused:o,initialTargets:[...i],initialUnused:[...o]}),Le.set(this,"mapping"),Object.freeze(this)}get sourceColors(){return we.get(this).colors}get mappings(){let e=we.get(this);return et(e.colors.map((t,r)=>({sourceColor:t,targetIndex:e.targets[r]})))}get usedTargetIndices(){return Uint8Array.from(we.get(this).targets).sort()}get unusedTargetIndices(){return Uint8Array.from(we.get(this).unused)}get targetPaletteIndices(){let e=we.get(this);return Uint8Array.from([...e.targets,...e.unused])}get targetPalette(){return Object.freeze(Array.from(this.targetPaletteIndices,e=>tt[e]))}targetIndexFor(e){let t=we.get(this),r=t.colors.findIndex(n=>X(n)===X(Fe(e)));return r<0?null:t.targets[r]}sourceColorAssignedTo(e){let t=we.get(this),r=t.targets.indexOf(e);return r<0?null:t.colors[r]}assign(e,t){(!Number.isInteger(t)||t<0||t>15)&&P("mapping","invalidTargetIndex",{targetIndex:t});let r=we.get(this),n=Fe(e),i=r.colors.findIndex(a=>X(a)===X(n));if(i<0&&P("mapping","missingSourceColor",{sourceColor:n}),r.targets[i]===t)return;let o=r.targets.indexOf(t);if(o>=0)[r.targets[i],r.targets[o]]=[r.targets[o],r.targets[i]];else{let a=r.unused.indexOf(t),s=r.targets[i];r.targets[i]=t,r.unused[a]=s}}swap(e,t){let r=we.get(this),n=a=>{let s=Fe(a),c=r.colors.findIndex(d=>X(d)===X(s));return c<0&&P("mapping","missingSourceColor",{sourceColor:s}),c},i=n(e),o=n(t);[r.targets[i],r.targets[o]]=[r.targets[o],r.targets[i]]}replaceMappings(e){let t=we.get(this),r=ur(t.colors,e),n=t.colors.map(a=>r.get(X(a))),i=new Set(n),o=[...t.unused.filter(a=>!i.has(a)),...t.targets.filter(a=>!i.has(a))];t.targets=n,t.unused=o}resetToInitialMappings(){let e=we.get(this);e.targets=[...e.initialTargets],e.unused=[...e.initialUnused]}};function ao({sourceColors:e,mappings:t}){return new Pn(Or(e),t)}var so=class{constructor(e){Ce.set(this,e),Le.set(this,"prepared"),Object.freeze(this)}get sourceImage(){return Ce.get(this).sourceImage}get pngMetadata(){return Ce.get(this).metadata}get sourceColors(){return Ce.get(this).colors}get sourceColorCount(){return this.sourceColors.length}get status(){return Ce.get(this).status}get sourcePaletteRecognition(){return Ce.get(this).recognition}get proposedMappings(){return Ce.get(this).mappings}get transparentPixelMask(){return new Uint8Array(Ce.get(this).mask)}get hasTransparency(){return Ce.get(this).mask.includes(1)}get proposedTargetPalette(){return this.makeMappingState().targetPalette}get canonicalImage(){return this.status==="alreadyCanonical"?this.accept().indexedImage:null}makeMappingState(){return new Pn(this.sourceColors,this.proposedMappings)}accept(e=this.proposedMappings){let t=we.has(e)?e.mappings:e,r=Ce.get(this),n=ur(r.colors,t),i=Te.get(r.sourceImage),o=new Uint8Array(i.width*i.height);for(let s=0;s<o.length;s++){if(r.mask[s])continue;let c=s*4,d=i.rgba[c]<<16|i.rgba[c+1]<<8|i.rgba[c+2],h=n.get(d);h===void 0&&P("mapping","missingSourceColor",{sourceColor:Fe({r:i.rgba[c],g:i.rgba[c+1],b:i.rgba[c+2]})}),o[s]=h}let a=et(r.colors.map(s=>({sourceColor:s,targetIndex:n.get(X(s))})));return new co({...r,prepared:this,mappings:a,indices:o,usesProposedMapping:a.every((s,c)=>s.targetIndex===r.mappings[c].targetIndex)})}},co=class{constructor(e){Ee.set(this,e),Le.set(this,"accepted"),Object.freeze(this)}get sourceImage(){return Ee.get(this).sourceImage}get pngMetadata(){return Ee.get(this).metadata}get sourceColors(){return Ee.get(this).colors}get preparedImport(){return Ee.get(this).prepared}get acceptedMappings(){return Ee.get(this).mappings}get sourcePaletteRecognition(){return Ee.get(this).recognition}get usesProposedMapping(){return Ee.get(this).usesProposedMapping}get indexedImage(){let e=Ee.get(this);return Object.freeze({width:e.sourceImage.width,height:e.sourceImage.height,indices:new Uint8Array(e.indices)})}get transparentPixelMask(){return new Uint8Array(Ee.get(this).mask)}get hasTransparency(){return Ee.get(this).mask.includes(1)}get usedCanonicalIndices(){return Uint8Array.from(this.acceptedMappings.map(e=>e.targetIndex)).sort()}get unusedCanonicalIndices(){let e=new Set(this.usedCanonicalIndices);return Uint8Array.from(Kt.filter(t=>!e.has(t)))}canonicalPreview(){let e=Ee.get(this),t=new Uint8Array(e.indices.length*4);for(let r=0;r<e.indices.length;r++){if(e.mask[r])continue;let n=tt[e.indices[r]],i=r*4;t[i]=n.r,t[i+1]=n.g,t[i+2]=n.b,t[i+3]=255}return rt({width:e.sourceImage.width,height:e.sourceImage.height,rgba:t,colorSpace:"deviceRGB",alphaMode:"premultiplied"})}};function Er(e,{metadata:t=null,diagnosticColorLimit:r=256,limits:n=Ie}={}){ye(e.width,e.height,n),(!Number.isSafeInteger(r)||r<16)&&P("preparation","invalidDiagnosticColorLimit",{limit:r});let i=vt(e),o=Te.get(i),a;try{a=to(o.rgba,{stoppingAfter:r})}catch(f){throw f.code==="noPixels"&&P("preparation","noVisiblePixels"),f.code==="partiallyTransparentPixel"&&P("preparation",f.code,f.details),f}a.exceededLimit&&P("preparation","tooManyColors",{count:Object.freeze({kind:"exceeds",value:r}),maximum:16}),a.colors.length>16&&P("preparation","tooManyColors",{count:Object.freeze({kind:"exact",value:a.colors.length}),maximum:16}),t!==null&&!Hi(t)&&P("preparation","invalidPNGMetadata");let s=t,c=ro(a.colors,s),d=c.every(f=>Yr.has(X(f))),h=d?null:Ki(c,s)??Ar(c,Kt),l=Object.freeze({kind:d?"canonical":h?"known":"inferred",isRecognized:d||h!==null,paletteIDs:Object.freeze(h?[...h.paletteIDs]:[])}),m=d?et(c.map(f=>({sourceColor:f,targetIndex:Yr.get(X(f))}))):h?et(c.map((f,p)=>({sourceColor:f,targetIndex:h.targets[p]}))):jn(c),g=new Uint8Array(o.width*o.height);for(let f=0;f<g.length;f++)g[f]=o.rgba[f*4+3]===0?1:0;return new so({sourceImage:i,metadata:s,colors:c,mappings:m,mask:g,status:d?"alreadyCanonical":"needsMapping",recognition:l})}function Zr(e){let t=Te.get(vt(e));if(t.width<3)return null;let r=0,n=0,i=0,o=0;for(let a=0;a<t.height;a++)for(let s=0;s<t.width-1;s++){let c=(a*t.width+s)*4,d=c+4,h=[0,1,2,3].every(l=>t.rgba[c+l]===t.rgba[d+l]);s%2===0?(n++,h&&r++):(o++,h&&i++)}return r/n-i/o}function Ln(e,t){let r=vt(e),n=vt(t);if(r.width!==n.width||r.height!==n.height||r.colorSpace!==n.colorSpace||r.alphaMode!==n.alphaMode)return null;let i=Zr(r),o=Zr(n);return i===null||o===null||Math.abs(i-o)<.02?null:i>o?0:1}function lo({evenColumns:e,oddColumns:t,limits:r=Ie}){let n=Te.get(vt(e)),i=Te.get(vt(t));(n.width!==i.width||n.height!==i.height)&&P("relatedPhase","mismatchedDimensions"),(n.colorSpace!==i.colorSpace||n.alphaMode!==i.alphaMode)&&P("relatedPhase","incompatiblePixelFormat"),ye(n.width,n.height,r);let o=new Uint8Array(n.rgba);for(let a=0;a<n.height;a++)for(let s=1;s<n.width;s+=2){let c=(a*n.width+s)*4;o.set(i.rgba.subarray(c,c+4),c)}return rt({width:n.width,height:n.height,rgba:o,colorSpace:n.colorSpace,alphaMode:n.alphaMode})}var uo=class{constructor(e){$e.set(this,e),Le.set(this,"relatedPrepared"),Object.freeze(this)}get phaseA(){return $e.get(this).phaseA}get phaseB(){return $e.get(this).phaseB}get intent(){return $e.get(this).intent}get evenColumnPhase(){return $e.get(this).evenColumnPhase}get phaseOnlyColors(){return $e.get(this).phaseOnlyColors}accept(e=this.intent.makeMappingState()){we.has(e)||P("mapping","invalidMappingState");let t=this.intent.accept(e),r=Array.from(t.unusedCanonicalIndices),n=new Set(this.phaseOnlyColors.map(X)),i=$e.get(this).matchingPaletteMappings?.filter(h=>n.has(X(h.sourceColor))),o=i?.every(h=>r.includes(h.targetIndex))?i:jn(this.phaseOnlyColors,r),a=et([...t.acceptedMappings,...o]),s=new Map(a.map(h=>[X(h.sourceColor),h.targetIndex])),c=h=>h.accept(h.sourceColors.map(l=>({sourceColor:l,targetIndex:s.get(X(l))}))),d=Object.freeze({intent:t,phaseA:c(this.phaseA),phaseB:c(this.phaseB),evenColumnPhase:this.evenColumnPhase,sharedMappings:a,phaseOnlyMappings:o});return Le.set(d,"relatedAccepted"),d}};function kn({phaseA:e,phaseB:t,evenColumnPhase:r="phaseB",limits:n=Ie}){(!Ce.has(e)||!Ce.has(t))&&P("relatedPhase","invalidPreparedImport"),["phaseA","phaseB"].includes(r)||P("relatedPhase","invalidPhaseRole");let i=r==="phaseA"?e:t,o=r==="phaseA"?t:e,a=lo({evenColumns:i.sourceImage,oddColumns:o.sourceImage,limits:n}),s=new Map([...e.sourceColors,...t.sourceColors].map(l=>[X(l),l]));s.size>16&&P("relatedPhase","tooManySourceColors",{count:s.size,maximum:16});let c=Er(a,{limits:n}),d=new Set(c.sourceColors.map(X)),h=Or([...s.values()].filter(l=>!d.has(X(l))).sort((l,m)=>l.r-m.r||l.g-m.g||l.b-m.b));return new uo({phaseA:e,phaseB:t,intent:c,evenColumnPhase:r,phaseOnlyColors:h})}var y=Math.fround,Cr=3.141592502593994,ge=Float32Array.from({length:256},(e,t)=>y(t/255));function Dn(e){let t=Math.round(e);return t-e===.5&&t%2!==0?t-1:t}function Ze(e){return e>0?e<1?Dn(y(e*255)):255:0}function fo(e){return{radius:y(e.radius),tubeGamma:y(e.crtGamma),spotSize:y(e.spotSize),spotGrowth:y(e.spotGrowth),maskStrength:y(e.maskStrength),maskBrightBoost:y(e.maskBrightBoost),halation:y(e.halation),blurWidth:y(e.blurWidth),rasterBloom:y(e.rasterBloom),overscan:1}}function Un(e){let t=y(y(Math.round(e.brightness*1e3))*y(.001)),r=y(y(Math.round(e.contrast*1e3))*y(.001)),n=null;if(t!==1||r!==1){let c=y(.00392156862745098);n=Uint8Array.from({length:256},(d,h)=>{let l=y(h*c),m=Math.min(Math.max(y(y(y(l*r)+t)-1),0),1);return Math.trunc(y(m*255))})}let i=e.saturation===1?null:y(e.saturation);if(!n&&i===null)return null;let[o,a,s]=[y(.299),y(.587),y(.114)];return(c,d,h,l,m)=>{if(n&&([c,d,h]=[n[c],n[d],n[h]]),i===null){l[m]=c,l[m+1]=d,l[m+2]=h;return}let[g,f,p]=[ge[c],ge[d],ge[h]],b=y(y(y(g*o)+y(f*a))+y(p*s));l[m]=Ze(y(b+y(y(g-b)*i))),l[m+1]=Ze(y(b+y(y(f-b)*i))),l[m+2]=Ze(y(b+y(y(p-b)*i)))}}function ho(e){if(e<960)return null;let t=y(500/e),r=y(40/e),n=y(t-y(.5*r)),i=y(t+y(.5*r)),o=Math.max(0,y(i-.5)),a=[y(y(i+n)-y(y(o*o)/y(i-n)))],s=y(2*Cr);for(let c=1;c<=7;c++){let d=y(s*c),h=y(y(Math.cos(y(d*n)))-y(Math.cos(y(d*Math.min(i,.5)))));a.push(y(y(2*h)/y(y(d*d)*y(i-n))))}return Float32Array.from(a)}function po(e,t,r){return[y(e),y(y(t)/y(.75))].map(n=>{let i=y(y(r*n)/320),o=Array.from({length:9},(s,c)=>y(Math.exp(y(y(-(c*c)/i)/i)))),a=0;for(let s=1;s<=8;s++)a=y(a+o[s]);return o.push(y(1/y(1+y(2*a)))),Float32Array.from(o)})}function mo(e,t){let r=[],n=e,i=t,o=y(1/(e*t));do{n=Math.trunc((n+7)/8),i=Math.trunc((i+7)/8),o=y(o*64);let a=n===1&&i===1;r.push({width:n,height:i,gain:a?o:1})}while(n>1||i>1);return r}function go(e){let t=y(1/e),r=y(.04),n=(i,o)=>Ze(y(Math.pow(y(y(Math.pow(i,e))+y(r*y(Math.pow(o,e)))),t)));return{redGreen:Uint8Array.from({length:256},(i,o)=>n(ge[o],ge[o])),blue:Uint8Array.from({length:256},(i,o)=>n(ge[o],ge[o&252]))}}function bo(e){return Float32Array.from(ge,t=>y(Math.pow(t,e)))}var u=Math.fround,Jr=u(1-2**-24),Pt=(e,t)=>Number.isNaN(e)?t:Number.isNaN(t)?e:Math.max(e,t),Xt=(e,t)=>Number.isNaN(e)?t:Number.isNaN(t)?e:Math.min(e,t),Nn=e=>Xt(Pt(e,0),1),ft=(e,t)=>t<e?t:e;function Bn(e,t){let{width:r,height:n}=e,i=Un(t),o=new Uint8Array(r*n*3);if(e.rgba){let{rgba:a}=e;for(let s=0,c=0;c<o.length;s+=4,c+=3)i?i(a[s],a[s+1],a[s+2],o,c):[o[c],o[c+1],o[c+2]]=[a[s],a[s+1],a[s+2]]}else{let a=new Uint8Array(48);tt.forEach(({r:s,g:c,b:d},h)=>{i?i(s,c,d,a,h*3):a.set([s,c,d],h*3)});for(let s=0,c=0;s<e.indices.length;s++,c+=3){let d=e.indices[s]*3;o[c]=a[d],o[c+1]=a[d+1],o[c+2]=a[d+2]}}return{width:r,height:n,rgb:o}}function vo(e){let t=Bn({width:16,height:1,indices:Uint8Array.from({length:16},(r,n)=>n)},e);return Array.from({length:16},(r,n)=>({r:t.rgb[n*3],g:t.rgb[n*3+1],b:t.rgb[n*3+2]}))}function wo({width:e,height:t,rgb:r},n){let i=new Uint8Array(r.length);for(let o=0;o<t;o++){let a=o*e;for(let s=0;s<e;s++)for(let c=0;c<3;c++){let d=l=>l<0||l>=e?0:ge[r[(a+l)*3+c]],h=u(d(s)*n[0]);for(let l=1;l<=7;l++)h=u(h+u(d(s-l)*n[l])),h=u(h+u(d(s+l)*n[l]));i[(a+s)*3+c]=Ze(h)}}return{width:e,height:t,rgb:i}}function yo(e){let t=e;for(let r of mo(e.width,e.height)){let n=t,i=u(r.gain/64),o=new Uint8Array(r.width*r.height*3);for(let a=0;a<r.height;a++)for(let s=0;s<r.width;s++)for(let c=0;c<3;c++){let d=0;for(let l=a*8;l<Math.min(a*8+8,n.height);l++)for(let m=s*8;m<Math.min(s*8+8,n.width);m++)d+=n.rgb[(l*n.width+m)*3+c];let h=Dn(u(d*i));o[(a*r.width+s)*3+c]=Math.min(h,255)}t={width:r.width,height:r.height,rgb:o}}return u(u(u(ge[t.rgb[0]]+ge[t.rgb[1]])+ge[t.rgb[2]])/3)}function xo({width:e,height:t,rgb:r},n){let{redGreen:i,blue:o}=go(n),a=new Uint8Array(r.length);for(let s=0;s<r.length;s+=3)a[s]=i[r[s]],a[s+1]=i[r[s+1]],a[s+2]=o[r[s+2]];return{width:e,height:t,rgb:a}}function en({width:e,height:t,rgb:r},n,i,o){let a=bo(o),s=u(1/o),c=new Uint8Array(r.length);for(let d=0;d<t;d++)for(let h=0;h<e;h++)for(let l=0;l<3;l++){let m=0;for(let g=-8;g<=8;g++){let f=n?h:Math.min(Math.max(h+g,0),e-1),p=n?Math.min(Math.max(d+g,0),t-1):d;m=u(m+u(a[r[(p*e+f)*3+l]]*i[Math.abs(g)]))}c[(d*e+h)*3+l]=Ze(u(Math.pow(u(m*i[9]),s)))}return{width:e,height:t,rgb:c}}var tn=new WeakMap;function Tr(e,t){let r=fo(t),n=JSON.stringify([t.brightness,t.contrast,t.saturation,t.crtGamma,t.blurWidth]),i=tn.get(e);if(i?.key!==n){let o=r.tubeGamma,a=Bn(e,t),s=ho(a.width),c=s?wo(a,s):a,[d,h]=po(a.width,a.height,r.blurWidth),l=xo(c,o),m=en(en(l,!1,d,o),!0,h,o);i={key:n,image:l,blur:m,meanBrightness:yo(c)},tn.set(e,i)}return{parameters:r,image:i.image,blur:i.blur,meanBrightness:i.meanBrightness}}var Qt=2,wt=u(.75);function rn(e,t,r){let n=Pt(u(Math.sqrt(u(u(e*e)+u(t*t)))),u(1e-5)),i=u(u(Math.sin(u(n/r)))/n),o=u(1-u(Math.cos(u(n/r)))),a=u(u(Qt/r)+o);return[u(u(Qt*u(e*i))/a),u(u(Qt*u(t*i))/a)]}function Gn(e,t){let r=u(1-u(e.rasterBloom*u(t-.5))),n=rn(.5,0,e.radius)[0],i=rn(0,u(.5*wt),e.radius)[1],o=u(u(2*n)/1),a=u(u(2*i)/wt),s=a>=o?a:o,c=u(e.spotSize+e.spotGrowth),d=u(c/u(1+u(Math.exp(u(-1/u(c*c))))));return{rasterBloom:r,stretch:s,beamNorm:d}}function Ao(e,t,r,n,i,o,a,s){let c=u(u(e+.5)/r),d=u(u(t+.5)/n);if(!i){s[0]=u(u(u(c-.5)/o.overscan)+.5),s[1]=u(u(u(d-.5)/o.overscan)+.5);return}let h=o.radius,l=Qt,m=u(u(u(c-.5)*1)*a),g=u(u(u(d-.5)*wt)*a),f=u(u(u(m*m)+u(g*g))+u(l*l)),p=u(-2*u(u(h*l)+u(l*l))),b=u(u(l*l)+u(u(2*h)*l)),A=u(u(u(-p)-u(Math.sqrt(u(u(p*p)-u(u(4*f)*b)))))/u(2*f)),C=u(u(A*m)/h),T=u(u(A*g)/h),E=Pt(Math.abs(u(h*u(Math.acos(u(Math.sqrt(u(1-u(u(C*C)+u(T*T))))))))),u(1e-5)),j=u(Math.sin(u(E/h)));s[0]=u(u(u(u(C*E)/j)/1)+.5),s[1]=u(u(u(u(T*E)/j)/wt)+.5)}function Oo(e,t){let r=u(.01),n=u(ft(e,u(1-e))*1),i=u(ft(t,u(1-t))*wt),o=u(r-ft(n,r)),a=u(r-ft(i,r));return Nn(u(u(r-u(Math.sqrt(u(u(o*o)+u(a*a)))))*1e3))}function Bt(e){let t=Pt(Math.abs(u(e*Cr)),u(1e-5));return u(u(u(2*u(Math.sin(t)))*u(Math.sin(u(t*.5))))/u(t*t))}var nn=e=>Math.trunc(Xt(Pt(e,-1e6),1e6));function gt({parameters:e,image:t,blur:r,meanBrightness:n},i,o,a){let{rasterBloom:s,stretch:c,beamNorm:d}=Gn(e,n),h=e.tubeGamma,{spotSize:l,spotGrowth:m,halation:g,maskStrength:f,maskBrightBoost:p}=e,b=u(e.blurWidth/320),A=u(1-u(f*u(1-p))),C=u(A+u(u(1-A)*.5)),T=u(C/.5),E=u(1-f),j=u(f*p),M=u(.0031308),z=u(12.92),ee=u(1.055),Q=u(.055),se=u(1/u(2.4)),N=u(.1749),U=t.width,B=t.height,$=u(B),G=new Uint8Array(o*a*4).fill(255),Y=o+o%2,H=new Float32Array(Y*2),J=new Float32Array(Y*2),Z=new Float32Array(Y*2),k=[0,0],V=[0,0,0,0],ce=[[0,0,0],[0,0,0],[0,0,0]],be=[0,0,0],xe=[0,0,0],Me=(D,F,x)=>{for(let S=0;S<3;S++){let te=0;for(let ue=0;ue<4;ue++){let ve=D-1+ue,ae=ve>=0&&F>=0&&ve<U&&F<B?ge[t.rgb[(F*U+ve)*3+S]]:0;te=u(ue===0?ae*V[0]:te+u(ae*V[ue]))}x[S]=u(Math.pow(Nn(te),h))}},De=(D,F)=>{let x=u(D/F);return u(u(d*u(Math.exp(u(-x*x))))/F)},Ve=(D,F,x)=>{let S=u(l+u(m*u(Math.pow(x,3)))),te=u(u(u(De(D,S)+De(u(D+F),S))/3)+u(De(u(D-F),S)/3));return u(x*te)},Ue=(D,F,x)=>ge[r.rgb[(F*r.width+D)*3+x]],pe=(D,F)=>D<=0?0:D>=F-1?F-1:Math.trunc(D),qe=D=>{let F=u(Math.exp(u(-D*D)));return u(u(u((D<0?-.5:.5)*u(Math.sqrt(u(1-F))))*u(1+u(N*F)))+.5)},ot=D=>D<M?u(z*D):u(u(ee*u(Math.pow(D,se)))-Q);for(let D=0;D<a;D+=2){for(let F=0;F<2;F++)for(let x=0;x<Y;x++){let S=F*Y+x;Ao(x,D+F,o,a,i,e,c,k),H[S]=k[0],J[S]=k[1],Z[S]=u(u(u(u(k[1]-.5)*s)+.5)*$)}for(let F=0;F<2&&D+F<a;F++)for(let x=0;x<o;x++){let S=F*Y+x,te=F*Y+(x&-2),ue=u(Z[te+1]-Z[te]),ve=u(Z[Y+x]-Z[x]),ae=((D+F)*o+x)*4,Ae=H[S],fe=J[S];if(!Number.isFinite(Ae)||!Number.isFinite(fe)){G[ae]=0,G[ae+1]=0,G[ae+2]=0;continue}let Re=u(u(Math.abs(ue)+Math.abs(ve))/3),me=Oo(Ae,fe),Oe=u(u(u(Ae-.5)*s)+.5),Se=u(u(u(fe-.5)*s)+.5),We=u(u(Oe*U)-.5),at=u(u(Se*B)-0),ze=Math.floor(We),he=Math.floor(at),v=Xt(u(We-ze),Jr),O=Xt(u(at-he),Jr),I=nn(ze),L=nn(he);V[0]=Bt(u(1+v)),V[1]=Bt(v),V[2]=Bt(u(1-v)),V[3]=Bt(u(2-v));let _=u(u(u(V[0]+V[1])+V[2])+V[3]);for(let re=0;re<4;re++)V[re]=u(V[re]/_);let oe=u(O-.5);Me(I,L,ce[0]),Me(I,L-1,ce[1]),Me(I,L+1,ce[2]);let le=u(u(Oe*r.width)-.5),Xe=u(u(Se*r.height)-.5),tr=Math.floor(le),rr=Math.floor(Xe),Ur=u(le-tr),oi=u(Xe-rr),Nr=pe(tr,r.width),Br=pe(u(tr+1),r.width),Gr=pe(rr,r.height),_r=pe(u(rr+1),r.height),ai=u(u(ft(Oe,u(1-Oe))*1)/b),si=u(u(ft(Se,u(1-Se))*wt)/b),ci=u(qe(ai)*qe(si)),li=u(me*s);for(let re=0;re<3;re++){let _e=u(u(Ve(oe,Re,ce[0][re])+Ve(u(oe+1),Re,ce[1][re]))+Ve(u(oe-1),Re,ce[2][re])),st=Ue(Nr,Gr,re),nr=Ue(Br,Gr,re),kt=Ue(Nr,_r,re),di=Ue(Br,_r,re),Fr=u(st+u(u(nr-st)*Ur)),fi=u(kt+u(u(di-kt)*Ur));xe[re]=u(Math.pow(u(Fr+u(u(fi-Fr)*oi)),h)),_e=u(_e+u(u(u(xe[re]*ci)-_e)*g)),be[re]=u(_e*li)}let ui=(x&1)===0;for(let re=0;re<3;re++){let _e=be[re],st=u(u(E*_e)+u(u(j*_e)*_e)),nr=u(u(T*_e)-u(u(u(1/.5)-1)*st)),kt=re===1===ui?0:1;G[ae+re]=Ze(ot(u(st+u(u(nr-st)*kt))))}}}return{width:o,height:a,rgba:G}}function Eo(e,{settings:t,width:r,height:n,deviceScale:i}){let o=Tr(e,t);if(i===1)return gt(o,t.curvature,r,n);let a=gt(o,t.curvature,r*i,n*i),s=null;return{width:r,height:n,device:a,get rgba(){return s??=gt(o,t.curvature,r,n),s.rgba}}}var lr=Object.freeze({presetMaximum:1,shareOverOne:.001,mean:.03});function Co(e,t){if(e.length!==t.length)return{maximum:1/0,shareOverOne:1,mean:1/0};let r=0,n=0,i=0;for(let a=0;a<e.length;a+=4){let s=0;for(let c=0;c<3;c++){let d=Math.abs(e[a+c]-t[a+c]);s=Math.max(s,d),i+=d}r=Math.max(r,s),s>1&&(n+=1)}let o=e.length/4;return{maximum:r,shareOverOne:n/o,mean:i/(o*3)}}function To(e,t){return xi(t)?e.maximum<=lr.presetMaximum:e.shareOverOne<=lr.shareOverOne&&e.mean<=lr.mean}var Ne=Math.fround,Io=`#version 300 es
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

const float PI = ${Cr};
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
}`,Be=Object.freeze({image:11,blur:12,unitValues:13});function Mo(e){let{gl:t}=e,r=null,n=!1;function i(){e.prepare();let c=e.program(Io,Be);t.uniform1ui(c.uniforms.zero,0);let d=e.texture(Be.unitValues);return e.upload(Be.unitValues,d,t.R32F,256,1,t.RED,t.FLOAT,ge),{generation:e.generation,limit:e.limit,final:c,unitValues:d,image:e.texture(Be.image),blur:e.texture(Be.blur),planes:null}}function o(c,d){if(c.planes?.image===d.image&&c.planes?.blur===d.blur)return;let{width:h,height:l}=d.image;e.upload(Be.image,c.image,t.RGB8UI,h,l,t.RGB_INTEGER,t.UNSIGNED_BYTE,d.image.rgb),e.upload(Be.blur,c.blur,t.RGB8UI,h,l,t.RGB_INTEGER,t.UNSIGNED_BYTE,d.blur.rgb),c.planes={image:d.image,blur:d.blur}}function a(c,d,h,l){r?.generation!==e.generation&&(r=i());let m=r,{image:g}=c;if([g.width,g.height,h,l].some(z=>z>m.limit)||!e.fit(h,l))return!1;for(let[z,ee]of[[Be.image,m.image],[Be.blur,m.blur],[Be.unitValues,m.unitValues]])t.activeTexture(t.TEXTURE0+z),t.bindTexture(t.TEXTURE_2D,ee);o(m,c);let{parameters:f}=c,{rasterBloom:p,stretch:b,beamNorm:A}=Gn(f,c.meanBrightness),{maskStrength:C,maskBrightBoost:T}=f,E=Ne(1-Ne(C*Ne(1-T))),j=Ne(E+Ne(Ne(1-E)*.5)),M=m.final.uniforms;t.useProgram(m.final.program),t.uniform2i(M.imageSize,g.width,g.height),t.uniform2i(M.outputSize,h,l),t.uniform1i(M.curvature,d?1:0);for(let z of["radius","tubeGamma","spotSize","spotGrowth","halation","overscan"])t.uniform1f(M[z],f[z]);return t.uniform1f(M.rasterBloom,p),t.uniform1f(M.stretch,b),t.uniform1f(M.beamNorm,A),t.uniform1f(M.blurScale,Ne(f.blurWidth/320)),t.uniform1f(M.darkGain,Ne(1-C)),t.uniform1f(M.boost,Ne(C*T)),t.uniform1f(M.brightGain,Ne(j/.5)),t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,h,l),t.drawArrays(t.TRIANGLES,0,3),!t.isContextLost()}function s(c){if(n||!e.usable)return null;try{return c()}catch(d){if(d instanceof mt)return r=null,n=!0,null;throw d}}return{get usable(){return!n&&e.usable},draw(c,d,h,l,m){return s(()=>a(d,h,l,m)?(e.copy(c,l,m),!0):!1)??!1},read(c,d,h,l){return s(()=>a(c,d,h,l)?e.read(h,l):null)}}}function Ro(){let r=new Uint8Array(4e3);for(let o=0;o<1e3;o++){let a=o%40,s=Math.floor(o/40);r.set([a*6&255,s*10&255,(a+s)*13&255,255],o*4)}let n={width:40,height:25,rgba:r};return[[n,{curvature:!0},75,51],[n,{curvature:!1,saturation:1.6},80,50],[n,{curvature:!0,maskStrength:.6,maskBrightBoost:.25,spotSize:.38,spotGrowth:.2,rasterBloom:.04,halation:.2,blurWidth:3.5,radius:2.2,crtGamma:2.8,brightness:.9,contrast:1.15,saturation:.7},113,75]].map(([o,a,s,c])=>({picture:o,settings:vn(a),width:s,height:c}))}function So(e){return Ro().map(({picture:t,settings:r,width:n,height:i})=>{let o=Tr(t,r),a=gt(o,r.curvature,n,i).rgba,s=e.read(o,r.curvature,n,i),c=s?Co(a,s):null;return{width:n,height:i,curvature:r.curvature,difference:c,passes:c!==null&&To(c,r)}})}var Mt,Tt;function zo(){if(Mt===void 0){let e=Tn();Mt=e?Mo(e):null}return Mt}function jo(){if(Tt===void 0){Tt=!1;try{let e=zo();Tt=!!(e&&So(e).every(t=>t.passes))}catch{Tt=!1}}return Tt&&Mt?.usable?Mt:null}function Po(e,{settings:t,width:r,height:n,deviceScale:i}){let o=jo();if(!o)return null;let a=Tr(e,t),s={width:r*i,height:n*i},c=null,d=null;return{width:r,height:n,get rgba(){return c??=gt(a,t.curvature,r,n),c.rgba},device:{...s,draw(h){if(o.draw(h,a,t.curvature,s.width,s.height))return!0;d??=gt(a,t.curvature,s.width,s.height);let l=h.createImageData(s.width,s.height);return l.data.set(d.rgba),h.putImageData(l,0,0),!1}}}}var Ye=e=>{throw new ne("pngExport",e)},zt=e=>{e?.aborted&&Ye("aborted")},jt=e=>Uint8Array.of(e>>>24&255,e>>>16&255,e>>>8&255,e&255),Lo=Uint32Array.from({length:256},(e,t)=>{let r=t;for(let n=0;n<8;n++)r=r&1?3988292384^r>>>1:r>>>1;return r>>>0});function ko(e){let t=4294967295;for(let r of e)t=Lo[(t^r)&255]^t>>>8;return(t^4294967295)>>>0}function yt(e){let t=new Uint8Array(e.reduce((n,i)=>n+i.length,0)),r=0;for(let n of e)t.set(n,r),r+=n.length;return t}function bt(e,t){let r=Uint8Array.from(e,i=>i.charCodeAt(0)),n=yt([r,t]);return yt([jt(t.length),n,jt(ko(n))])}function Gt(e){let t=1,r=0;for(let i of e)t=(t+i)%65521,r=(r+t)%65521;let n=[Uint8Array.of(120,1)];for(let i=0;i<e.length;){let o=Math.min(65535,e.length-i),a=i+o===e.length,s=~o&65535;n.push(Uint8Array.of(a?1:0,o&255,o>>>8,s&255,s>>>8),e.subarray(i,i+o)),i+=o}return n.push(jt((r<<16|t)>>>0)),yt(n)}async function Do(e,t){if(zt(t),typeof CompressionStream>"u")return Gt(e);let r;try{r=new CompressionStream("deflate")}catch{return Gt(e)}let n=new Blob([e]).stream().pipeThrough(r),i=n.getReader(),o=[],a;try{let s=new Promise((d,h)=>{a=()=>{i.cancel().catch(()=>{}),h(new ne("pngExport","aborted"))},t?.addEventListener("abort",a,{once:!0}),t?.aborted&&a()});for(;;){let d=await Promise.race([i.read(),s]);if(d.done)break;o.push(d.value)}zt(t);let c=yt(o);return c.length<e.length+6+5*Math.ceil(e.length/65535)?c:Gt(e)}catch(s){if(s instanceof ne)throw s;return Gt(e)}finally{t?.removeEventListener("abort",a),i.releaseLock()}}function Uo(e,t,r,n){return yt([jt(e),jt(t),Uint8Array.of(r,n,0,0,0)])}async function _n(e,t,r,n,i,o,a){let s=await Do(i,a);return zt(a),yt([Uint8Array.of(137,80,78,71,13,10,26,10),bt("IHDR",Uo(e,t,r,n)),...o,bt("IDAT",s),bt("IEND",new Uint8Array)])}async function No(e,{transparentPixels:t,signal:r,limits:n=Ie}={}){zt(r);let i=e.indexedImage??e,o=i.width,a=i.height;ye(o,a,n);let s=new Uint8Array(xt(i.indices));s.length!==o*a&&Ye("invalidIndexCount"),s.some(p=>p>15)&&Ye("invalidColorIndex");let c=t??e.transparentPixelMask,d;if(c===void 0)d=new Uint8Array(s.length);else{(!Array.isArray(c)&&!(c instanceof Uint8Array)||c.length!==s.length)&&Ye("invalidMask");for(let p of c)p!==0&&p!==1&&p!==!1&&p!==!0&&Ye("invalidMask");d=Uint8Array.from(c,Number)}let h=d.includes(1),l=h?o:Math.ceil(o/2),m=new Uint8Array(a*(l+1));for(let p=0;p<a;p++)for(let b=0;b<o;b++){let A=p*o+b,C=p*(l+1)+1;h?m[C+b]=d[A]?16:s[A]:b%2===0?m[C+(b>>1)]=s[A]<<4:m[C+(b>>1)]|=s[A]}let g=Uint8Array.from(tt.flatMap(p=>[p.r,p.g,p.b]).concat(h?[0,0,0]:[])),f=[bt("PLTE",g)];return h&&f.push(bt("tRNS",Uint8Array.from([...new Array(16).fill(255),0]))),_n(o,a,h?8:4,3,m,f,r)}async function Bo(e,t={}){return new Blob([await No(e,t)],{type:"image/png"})}async function Go(e,{signal:t,limits:r=Ie}={}){zt(t);let{width:n,height:i}=e,o=ye(n,i,r),a=new Uint8Array(xt(e.rgba));a.length!==o&&Ye("invalidRGBACount");let s=n*3,c=new Uint8Array(i*(s+1));for(let d=0;d<i;d++)for(let h=0;h<n;h++){let l=(d*n+h)*4,m=d*(s+1)+1+h*3;a[l+3]!==255&&Ye("nonOpaqueRenderedPixel"),c[m]=a[l],c[m+1]=a[l+1],c[m+2]=a[l+2]}return new Blob([await _n(n,i,8,2,c,[bt("sRGB",Uint8Array.of(0))],t)],{type:"image/png"})}var Rt=new WeakMap;function Qe(e){if(e?.aborted)throw new ne("pngAdapter","aborted")}function fr(e,t,r=()=>{}){if(!t)return e;let n,i=new Promise((o,a)=>{n=()=>{r(),a(new ne("pngAdapter","aborted"))},t.addEventListener("abort",n,{once:!0}),t.aborted&&n()});return Promise.race([e,i]).finally(()=>t.removeEventListener("abort",n))}var _o=class{constructor(e,t){Rt.set(this,{bytes:e,metadata:t}),Object.freeze(this)}get metadata(){return Rt.get(this).metadata}get bytes(){return new Uint8Array(Rt.get(this).bytes)}};async function Fo(e,{signal:t,limits:r=Ie}={}){if(Qe(t),Rt.has(e))return ye(e.metadata.width,e.metadata.height,r),e;let n;if(typeof Blob<"u"&&e instanceof Blob){let o=new Uint8Array(await fr(e.slice(0,33).arrayBuffer(),t));Qe(t);let a=Yi(o);ye(a.width,a.height,r),n=new Uint8Array(await fr(e.arrayBuffer(),t))}else if(e instanceof ArrayBuffer)n=new Uint8Array(e.slice(0));else if(e instanceof Uint8Array)n=new Uint8Array(e);else throw new ne("pngAdapter","invalidPNGInput");Qe(t);let i=Zi(n);return ye(i.width,i.height,r),new _o(n,i)}async function Fn(e,{signal:t,limits:r=Ie}={}){let n=await Fo(e,{signal:t,limits:r});if(Qe(t),typeof document>"u"||typeof Image>"u")throw new ne("pngAdapter","browserUnavailable");let i=new Image,o=URL.createObjectURL(new Blob([Rt.get(n).bytes],{type:"image/png"})),a;try{i.src=o;try{await fr(i.decode(),t,()=>{i.src=""})}catch(l){throw l instanceof ne?l:new ne("pngAdapter","unreadableImage")}Qe(t);let s=i.naturalWidth,c=i.naturalHeight;ye(s,c,r),a=document.createElement("canvas"),a.width=s,a.height=c;let d=a.getContext("2d",{willReadFrequently:!0,colorSpace:"srgb"});if(!d)throw new ne("pngAdapter","imageConversionFailed");d.imageSmoothingEnabled=!1,d.drawImage(i,0,0);let h=rt({width:s,height:c,rgba:d.getImageData(0,0,s,c).data,colorSpace:"sRGB",alphaMode:"straight"});return Qe(t),Object.freeze({image:h,metadata:n.metadata})}finally{i.src="",URL.revokeObjectURL(o),a&&(a.width=0,a.height=0)}}async function Qn(e,{signal:t,limits:r=Ie,diagnosticColorLimit:n=256}={}){if(Qe(t),!Number.isSafeInteger(n)||n<16)throw new ne("preparation","invalidDiagnosticColorLimit",{limit:n});let i=await Fn(e,{signal:t,limits:r});Qe(t);let o=Er(i.image,{metadata:i.metadata,limits:r,diagnosticColorLimit:n});return Qe(t),o}var lt=new WeakMap,Vn=class{constructor(e){lt.set(this,e),Le.set(this,"picture"),Object.freeze(this)}get kind(){return lt.get(this).kind}get width(){return lt.get(this).width}get height(){return lt.get(this).height}get preparedImport(){return lt.get(this).prepared??null}};function Qo(e){return lt.get(e)}function Vo(e){let{width:t,height:r,alphaMode:n}=e,i=e.rgba,o=new Uint8Array(i.length),a=new Uint8Array(i.length);for(let s=0;s<i.length;s+=4){let c=i[s+3];o[s+3]=a[s+3]=c;for(let d=s;d<s+3;d++)n==="premultiplied"?(a[d]=i[d],o[d]=c?Math.round(i[d]*255/c):0):(o[d]=i[d],a[d]=Math.round(i[d]*c/255))}return new Vn({kind:"rgb",width:t,height:r,straight:o,premultiplied:a})}function Ht(e,{metadata:t=null,limits:r,diagnosticColorLimit:n=256}={}){let i=Le.get(e)==="decoded"?e:rt(e);try{let o=Er(i,{metadata:t,limits:r,diagnosticColorLimit:n});if(oo(o))return new Vn({kind:"c64",width:i.width,height:i.height,prepared:o})}catch(o){if(!(o instanceof ne)||!["tooManyColors","partiallyTransparentPixel"].includes(o.code))throw o}return Vo(i)}async function Ir(e,{signal:t,limits:r,diagnosticColorLimit:n=256}={}){let i=await Fn(e,{signal:t,limits:r});if(t?.aborted)throw new ne("pngAdapter","aborted");return Ht(i.image,{metadata:i.metadata,limits:r,diagnosticColorLimit:n})}function q(e,t={},r){let n=new ne("controller",e,t);return r!==void 0&&(n.cause=r),n}function Pe(e,t){try{return t()}catch(r){throw r instanceof ne?r:q(e,{},r)}}function Wn(e,t){if(!e||typeof e!="object"||Array.isArray(e))throw q("invalidOptions");for(let r of Object.keys(e))if(!t.includes(r))throw q("invalidOptions",{key:r})}function on(e){return Pe("invalidOutput",()=>$t(e))}var Mr=Object.freeze(["auto","vice","crt-geom-deluxe"]),Rr="auto";function ht(e,t){return e!=="auto"?e:t==="rgb"?"crt-geom-deluxe":"vice"}function Sr(e,t="vice"){return t==="crt-geom-deluxe"?vo(_t(e)).map(({r,g:n,b:i})=>Uint8ClampedArray.of(r,n,i)):Wi(pr(e,e.chipRevision))}function an(e){if(!["pixels","display"].includes(e))throw q("invalidMode");return e}function sn(e){if(!Mr.includes(e))throw q("invalidRenderer");return e}function cn(e){return Pe("invalidPixelAspect",()=>St(e)),e}function ln(e){if(typeof e!="boolean")throw q("invalidAspectCorrection");return e}function un(e){if(!Number.isSafeInteger(e)||e<1)throw q("invalidDeviceScale");return e}function dn(e){if(typeof e!="number"||!Number.isFinite(e)||e<1)throw q("invalidPhaseDuration");return e}function Wo(e){if(e!==void 0){if(Le.get(e)==="mapping"&&(e=e.mappings),!Array.isArray(e))throw q("invalidMapping");return Pe("invalidMapping",()=>e.map(t=>({sourceColor:Fe(t.sourceColor),targetIndex:t.targetIndex})))}}function qo(e){Wn(e,["mapping","signal","limits","diagnosticColorLimit"]);let{signal:t,diagnosticColorLimit:r=256}=e;if(t!==void 0&&(!t||typeof t.aborted!="boolean"||typeof t.addEventListener!="function"||typeof t.removeEventListener!="function"))throw q("invalidSignal");if(t?.aborted)throw q("aborted");if(ye(1,1,e.limits),!Number.isSafeInteger(r)||r<16)throw q("invalidOptions",{key:"diagnosticColorLimit"});return{signal:t,mapping:Wo(e.mapping),limits:e.limits===void 0?void 0:{...e.limits},diagnosticColorLimit:r}}function Xo(e,{mapping:t,limits:r}){if(t!==void 0)throw q("invalidMapping",{reason:"notC64Art"});let{width:n,height:i,straight:o,premultiplied:a}=Qo(e);return ye(n,i,r),{kind:"still",pictureKind:"rgb",values:{},images:{intent:Object.freeze({width:n,height:i,rgba:a})},straight:Object.freeze({width:n,height:i,rgba:o}),frameKey:null,displayFrames:{}}}async function $o(e,{mapping:t,limits:r,diagnosticColorLimit:n},i){let o=Le.get(e),a,s=!1;if(o!=="picture"&&o!=="prepared"&&o!=="accepted"&&o!=="relatedAccepted"&&o!=="relatedPrepared"){if(o==="decoded"||e&&typeof e=="object"&&"rgba"in e)e=Pe("invalidInput",()=>Ht(e,{limits:r,diagnosticColorLimit:n}));else if(typeof Blob<"u"&&e instanceof Blob||e instanceof Uint8Array||e instanceof ArrayBuffer)e=await Ir(e,{signal:i,limits:r,diagnosticColorLimit:n});else throw q("invalidInput");o="picture"}if(o==="picture"){if(e.kind==="rgb")return Xo(e,{mapping:t,limits:r});e=e.preparedImport,o="prepared"}if(o==="accepted"||o==="relatedAccepted"){if(t!==void 0)throw q("invalidMapping",{reason:"acceptedInputAlreadyMapped"});a=e,s=o==="relatedAccepted"}else if(o==="relatedPrepared"){let h=t===void 0?void 0:ao({sourceColors:e.intent.sourceColors,mappings:t});a=e.accept(h),s=!0}else a=e.accept(t);let c=s?{intent:a.intent,phaseA:a.phaseA,phaseB:a.phaseB}:{intent:a},d={};for(let[h,l]of Object.entries(c)){let m=l.indexedImage;ye(m.width,m.height,r),d[h]=m}return{kind:s?"related":"still",pictureKind:"c64",values:c,images:d,frameKey:null,displayFrames:{}}}function qn(e={}){Wn(e,["canvas","settings","output","mode","aspectCorrection","playing","phaseDurationMilliseconds","deviceScale","webgl","renderer","pixelAspect"]);let t=Pe("invalidSettings",()=>ut(e.settings)),r=sn(e.renderer===void 0?Rr:e.renderer),n=cn(e.pixelAspect===void 0?vr:e.pixelAspect),i=on(e.output===void 0?hr:e.output),o=an(e.mode===void 0?"display":e.mode),a=ln(e.aspectCorrection===void 0?!0:e.aspectCorrection),s=e.playing===void 0?!0:e.playing;if(typeof s!="boolean")throw q("invalidPlaying");let c=dn(e.phaseDurationMilliseconds===void 0?20:e.phaseDurationMilliseconds),d=un(e.deviceScale===void 0?1:e.deviceScale),h=e.webgl===void 0?!0:e.webgl;if(typeof h!="boolean")throw q("invalidOptions",{key:"webgl"});if(typeof document>"u"||!document.createElement)throw q("browserUnavailable");let l=e.canvas===void 0?document.createElement("canvas"):e.canvas,m=l?.ownerDocument?.defaultView?.HTMLCanvasElement;if(!m||!(l instanceof m))throw q("invalidCanvas");let g=Pe("contextUnavailable",()=>l.getContext("2d",{willReadFrequently:!1}));if(!g)throw q("contextUnavailable");let f=l.ownerDocument.defaultView;if(!f?.requestAnimationFrame||!f.cancelAnimationFrame)throw q("browserUnavailable");let p=new EventTarget,b=null,A=null,C=!1,T="phaseA",E=!1,j=0,M=null,z=null,ee=0,Q=()=>{if(E)throw q("disposed")},se=()=>b?.kind==="related"&&o==="display"?T:"intent",N=()=>!E&&b?.kind==="related"&&o==="display"&&s,U=()=>Object.freeze({hasImage:b!==null,sourceKind:b?.kind??null,pictureKind:b?.pictureKind??null,renderer:r,activeRenderer:b?ht(r,b.pictureKind):null,pixelAspect:n,settings:t,output:i,mode:o,aspectCorrection:a,playing:s,phase:b?.kind==="related"&&o==="display"?T:null,phaseDurationMilliseconds:c,loading:M!==null,animating:z!==null,accelerated:C,disposed:E});function B(v,O={}){p.dispatchEvent(new CustomEvent(v,{detail:Object.freeze({...O,state:U()})}))}function $(){z!==null&&f.cancelAnimationFrame(z),z=null}function G(){N()&&z===null&&(z=f.requestAnimationFrame(Ve))}function Y(){$(),ee=f.performance.now(),G()}let H=()=>({settings:t,output:i,mode:o,aspectCorrection:a,deviceScale:d,renderer:r,pixelAspect:n}),J=(v,O)=>v.pictureKind==="rgb"?St(O.pixelAspect):ke;function Z({width:v,height:O},I){if(I.deviceScale===1)return 1;let L=Ie,_=v*I.deviceScale,oe=O*I.deviceScale;return _<=L.maximumDimension&&oe<=L.maximumDimension&&_*oe<=L.maximumPixelCount?I.deviceScale:1}function k(v,O,I){let L=wr(I.output,O,I.aspectCorrection,J(v,I));return hn(L.width,L.height),L}function V(v,O){let I=v.images.intent,{width:L,height:_}=k(v,I,O),oe=ht(O.renderer,v.pictureKind);if(v.pictureKind==="rgb"){let le=oe==="crt-geom-deluxe"?Un(_t(O.settings)):null;return bi(v.straight,{width:L,height:_,adjust:le})}return gi(I,{palette:Sr(O.settings,oe),width:L,height:_,transparentPixels:v.values.intent.transparentPixelMask})}function ce(v,O,I){let L=J(v,I),_=k(v,O,I),oe=Z(_,I);if(ht(I.renderer,v.pictureKind)==="crt-geom-deluxe"){let Xe={settings:_t(I.settings),width:_.width,height:_.height,deviceScale:oe};return h&&Po(O,Xe)||Eo(O,Xe)}let le={settings:Vr(I.settings),chipRevision:I.settings.chipRevision,output:I.output,aspectCorrection:I.aspectCorrection,deviceScale:oe,pixelAspect:L};return h&&Qi(O,le)||Vi(O,le)}function be(v,O){let I=ht(O.renderer,v?.pictureKind),L=I==="vice"?{chipRevision:O.settings.chipRevision,...Vr(O.settings)}:_t(O.settings);return JSON.stringify([O.mode,O.output,O.aspectCorrection,I,L,v?.pictureKind==="rgb"?St(O.pixelAspect):null,O.mode==="display"?O.deviceScale:null])}function xe(v,O){return be(v,{...O,mode:"display"})}function Me(v,O,I){let L=v.kind==="related"&&O.mode==="display"?I:"intent";if(O.mode==="pixels")return Pe("renderFailed",()=>V(v,O));let _=xe(v,O);if(v.frameKey===_&&v.displayFrames[L])return v.displayFrames[L];let oe=Pe("renderFailed",()=>ce(v,v.images[L],O));return v.frameKey!==_&&(v.frameKey=_,v.displayFrames={}),v.displayFrames[L]=oe,oe}function De(v){let O=v.device??v,I=null;O.draw||(I=g.createImageData(O.width,O.height),I.data.set(O.rgba)),l.width=O.width,l.height=O.height,I?(g.putImageData(I,0,0),C=!1):C=O.draw(g),A=v}function Ve(v){if(z=null,!!N())try{let O=Math.max(0,v-ee),I=Math.floor(O/c);if(I>0&&(ee+=I*c),I%2===1){let L=T==="phaseA"?"phaseB":"phaseA",_=Me(b,H(),L);De(_),T=L,G(),B("render",{reason:"phase"})}else G()}catch(O){s=!1,$(),B("statechange"),B("error",{error:O instanceof ne?O:q("renderFailed",{},O)})}}function Ue(v){if(Q(),v.id!==j)throw q("superseded");if(v.abort.signal.aborted)throw q("aborted")}async function pe(v,O={}){Q();let I=qo(O),L=M,_={id:++j,abort:new AbortController};M=_,L?.abort.abort();let oe=()=>_.abort.abort();I.signal?.addEventListener("abort",oe,{once:!0}),B("statechange");try{Ue(_);let le=await $o(v,I,_.abort.signal);Ue(_);let Xe=Me(le,H(),"phaseA");return Ue(_),De(Xe),b=le,T="phaseA",M=null,Y(),B("render",{reason:"source"}),B("statechange"),l}catch(le){throw E?q("disposed"):_.id!==j?q("superseded"):_.abort.signal.aborted?q("aborted"):le instanceof ne?le:q("renderFailed",{},le)}finally{I.signal?.removeEventListener("abort",oe),M===_&&(M=null,B("statechange"))}}let qe=(v,O)=>Object.keys(v).every(I=>v[I]===O[I]);function ot(v){return be(b,v)!==be(b,H())}function D(v,O){Q();let I=H(),L={...I,...v};if(Object.keys(L).every(le=>le==="settings"?qe(t,L.settings):L[le]===I[le]))return l;let _=b&&ot(L)?Me(b,L,T):null;_&&Pe("renderFailed",()=>De(_));let oe=o!==L.mode;return{settings:t,output:i,mode:o,aspectCorrection:a,deviceScale:d,renderer:r,pixelAspect:n}=L,oe&&Y(),_&&B("render",{reason:O}),B("statechange"),l}function F(v){if(!v||typeof v!="object"||Array.isArray(v))throw q("invalidSettings");return v}function x(v){Q(),F(v);let O=Pe("invalidSettings",()=>ut({...t,...v}));return D({settings:O},"settings")}function S(v={}){Q(),F(v);let O=Pe("invalidSettings",()=>ut(v));return D({settings:O},"settings")}function te(){return Q(),D({settings:ut()},"settings")}function ue(v){return Q(),D({output:on(v)},"output")}function ve(v){return Q(),D({mode:an(v)},"mode")}function ae(v){return Q(),D({deviceScale:un(v)},"devicePixelRatio")}function Ae(v){return Q(),D({renderer:sn(v)},"renderer")}function fe(v){return Q(),D({pixelAspect:cn(v)},"pixelAspect")}function Re(v){return Q(),D({aspectCorrection:ln(v)},"aspectCorrection")}function me(){Q(),s||(s=!0,Y(),B("statechange"))}function Oe(){Q(),s&&(s=!1,$(),B("statechange"))}function Se(v){Q(),c=dn(v),Y(),B("statechange")}function We(){if(Q(),!A)throw q("noImage");return{width:A.width,height:A.height,rgba:new Uint8ClampedArray(A.rgba)}}function at(v={}){if(Q(),!b)throw q("noImage");if(b.pictureKind==="rgb")throw q("noIndexedImage");return Bo(b.values[se()],v)}function ze(v={}){return Go(We(),v)}function he(){E||(E=!0,s=!1,j++,M?.abort.abort(),M=null,$(),b=null,A=null,B("statechange"))}return Object.freeze({get canvas(){return l},get state(){return U()},get frameSize(){return A?{width:A.width,height:A.height}:null},get sourceSize(){let v=b?.images.intent;return v?{width:v.width,height:v.height}:null},get sourcePalette(){if(!b||b.pictureKind!=="c64")return null;let v=Array(16).fill(null);for(let O of Object.values(b.values))for(let{sourceColor:I,targetIndex:L}of O.acceptedMappings)v[L]??=Uint8ClampedArray.of(I.r,I.g,I.b);return v},setImage:pe,updateSettings:x,replaceSettings:S,resetSettings:te,setOutput:ue,setMode:ve,setAspectCorrection:Re,setDeviceScale:ae,setRenderer:Ae,setPixelAspect:fe,play:me,pause:Oe,setPhaseDuration:Se,readback:We,exportIndexedPNG:at,exportRenderedPNG:ze,dispose:he,addEventListener:p.addEventListener.bind(p),removeEventListener:p.removeEventListener.bind(p)})}var Xn="0.3.0";function zr(e){return Le.get(e)}var $n={brightness:'<svg viewBox="-177.003 -1377.001 1554.003 1554.001" aria-hidden="true"><path transform="scale(1 -1)" d=" M 1347 550 L 1174.857 550 Q 1159.2843 368.575 1041.824 228.884 L 1163.562 107.147 Q 1169.29946 101.41003 1171.34067 93.672 Q 1173.38188 85.93397 1171.34067 78.1957 Q 1169.29946 70.45743 1163.562 64.72 L 1135.279 36.437 Q 1126.528 27.68675 1114.0652 27.68675 Q 1101.6025 27.68675 1092.853 36.437 L 971.113 158.174 Q 831.422 40.718 649.998 25.145 L 649.998 -147 Q 649.998 -159.375 641.1855 -168.1875 Q 632.373 -177 619.998 -177 L 579.998 -177 Q 567.623 -177 558.8105 -168.1875 Q 549.998 -159.375 549.998 -147 L 549.998 25.145 Q 368.575 40.7177 228.884 158.176 L 107.144 36.436 Q 98.39375 27.68575 85.9309 27.68575 Q 73.468 27.68575 64.717 36.436 L 36.434 64.719 Q 27.68375 73.46925 27.68375 85.9321 Q 27.68375 98.395 36.434 107.146 L 158.174 228.887 Q 40.718 368.577 25.144 550 L -147.003 550 Q -159.378 550 -168.1905 558.8125 Q -177.003 567.625 -177.003 580 L -177.003 620 Q -177.003 632.375 -168.1905 641.1875 Q -159.378 650 -147.003 650 L 25.144 650 Q 40.717 831.425 158.174 971.115 L 36.432 1092.855 Q 27.68175 1101.606 27.68175 1114.0687 Q 27.68175 1126.5315 36.432 1135.281 L 64.716 1163.566 Q 68.15706 1167.00736 72.46622 1169.16664 Q 76.77538 1171.32592 81.35224 1171.96696 Q 85.9291 1172.608 90.50602 1171.96696 Q 95.08294 1171.325921 99.39228 1169.16664 Q 103.70162 1167.007359 107.14298 1163.566 L 228.88398 1041.824 Q 368.57298 1159.282 549.99798 1174.855 L 549.99798 1347.001 Q 549.99798 1359.376 558.81048 1368.1885 Q 567.62298 1377.001 579.99798 1377.001 L 619.99798 1377.001 Q 632.37298 1377.001 641.18548 1368.1885 Q 649.99798 1359.376 649.99798 1347.001 L 649.99798 1174.855 Q 831.42098 1159.2824 971.11498 1041.826 L 1092.85298 1163.566 Q 1097.1492 1167.86296 1102.76283 1170.10307 Q 1108.37645 1172.34318 1114.06523 1172.34318 Q 1119.75401 1172.34318 1125.36803 1170.10307 Q 1130.98204 1167.86296 1135.279 1163.566 L 1163.564 1135.281 Q 1167.86022 1130.98478 1170.09995 1125.37115 Q 1172.33968 1119.75753 1172.33968 1114.06875 Q 1172.33968 1108.37997 1170.09995 1102.76595 Q 1167.86022 1097.15194 1163.564 1092.85498 L 1041.824 971.11698 Q 1159.284 831.42698 1174.857 649.99998 L 1347 649.99998 Q 1359 649.99998 1368 640.99998 Q 1377 631.99998 1377 619.99998 L 1377 579.99998 Q 1377 567.99998 1368 558.99998 Q 1359 549.99998 1347 549.99998 Z M 600 1027 Q 513.1279 1027 434.053 993.1839 Q 354.9783 959.3678 297.804 902.1948 Q 240.6301 845.0218 206.8132 765.9468 Q 172.9963 686.8718 172.9963 599.9978 Q 172.9963 484.0058 230.1376 385.6428 Q 287.2789 287.2801 385.6426 230.1398 Q 484.0063 172.9995 599.9996 172.9996 Q 715.9926 172.9996 814.3556 230.1399 Q 912.7187 287.2802 969.8586 385.6429 Q 1026.9989 484.0055 1026.9989 599.9979 Q 1026.9989 715.9929 969.8585 814.3569 Q 912.7181 912.7209 814.3555 969.8599 Q 715.9927 1026.9998 599.9995 1026.9998 Z "/></svg>',contrast:'<svg viewBox="23 -1177 1154 1154" aria-hidden="true"><path transform="scale(1 -1)" d=" M 600 1177 Q 717 1177 824 1131.5 Q 931 1086 1008.5 1008.5 Q 1086 931 1131.5 824 Q 1177 717 1177 600 Q 1177 483 1131.5 376 Q 1086 269 1008.5 191.5 Q 931 114 824 68.5 Q 717 23 600 23 Q 483 23 376 68.5 Q 269 114 191.5 191.5 Q 114 269 68.5 376 Q 23 483 23 600 Q 23 717 68.5 824 Q 114 931 191.5 1008.5 Q 269 1086 376 1131.5 Q 483 1177 600 1177 Z M 600 173 L 600 1027 Q 484 1027 385.5 970 Q 287 913 230 814.5 Q 173 716 173 600 Q 173 484 230 385.5 Q 287 287 385.5 230 Q 484 173 600 173 Z "/></svg>',saturation:'<svg viewBox="22.999 -1177.001 1154.0018 1154.0006" aria-hidden="true"><path transform="scale(1 -1)" d=" M 1177 600 Q 1177 521.5411 1156.2682 446.732 Q 1135.5364 371.9227 1098.3432 308.657 Q 1061.15 245.3913 1007.8792 192.121 Q 954.6084 138.8507 891.3422 101.6573 Q 828.076 64.4639 753.2662 43.7323 Q 678.456 23.0004 599.9962 23.0004 Q 482.6072 23.0004 375.7552 68.6957 Q 268.9032 114.391 191.6462 191.6477 Q 114.3891 268.9049 68.6942 375.7577 Q 22.9993 482.6105 22.999 600.0007 Q 22.999 717.3907 68.6943 824.2437 Q 114.3896 931.0967 191.6463 1008.3537 Q 268.9034 1085.6109 375.7553 1131.3057 Q 482.6073 1177.001 599.9973 1177.001 Q 717.3883 1177.001 824.2413 1131.3056 Q 931.0943 1085.6102 1008.3523 1008.3526 Q 1085.6098 931.0952 1131.3053 824.2426 Q 1177.0008 717.39 1177.0006 600.0006 Z M 600 702 Q 646.5994 702 679.5497 734.9507 Q 712.5 767.9014 712.5 814.5 Q 712.5 861.099 679.5499 894.0491 Q 646.5998 926.9992 600 927 L 600 1027 Q 484.007 1027 385.643 969.8598 Q 287.2792 912.7196 230.138 814.3568 Q 172.9968 715.994 172.9967 600.0018 Q 172.9967 484.0068 230.1381 385.6428 Q 287.2795 287.2792 385.6431 230.1388 Q 484.0066 172.9989 600.0001 172.9989 L 600.0001 701.9989 Z M 839.232 562.134 Q 801.855 589.9627 755.748 583.2114 Q 709.641 576.4601 681.81 539.083 Q 663.5598 514.5713 660.1583 484.7951 Q 656.7568 455.0189 668.55266 427.4672 Q 680.34846 399.9155 704.86096 381.664 Q 742.23806 353.8354 788.34466 360.5864 Q 834.45126 367.3374 862.28086 404.713 Q 890.11046 442.0892 883.35966 488.1973 Q 876.60886 534.3054 839.23196 562.1341 Z M 599.998 927 Q 553.3998 927 520.4499 894.0495 Q 487.5 861.099 487.5 814.5 Q 487.5 767.901 520.4499 734.9505 Q 553.3998 702 599.998 702 L 600 702 L 600 927 L 599.998 927 Z M 518.186 539.085 Q 490.3578 576.4608 444.251 583.2114 Q 398.1442 589.962 360.767 562.132 Q 323.3907 534.3032 316.6395 488.1965 Q 309.8883 442.0898 337.717 404.715 Q 365.5454 367.337 411.6538 360.5859 Q 457.7622 353.8348 495.138 381.664 Q 532.5151 409.4935 539.2656 455.6004 Q 546.0161 501.7073 518.186 539.085 Z "/></svg>'};var Kn=`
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

`;var Yt=new WeakMap,Ko="(min-width: 48rem) and (min-height: 32rem)",Ho="(prefers-reduced-motion: reduce)",Yo=16,Hn=8,jr=.5,Yn=["Black","White","Red","Cyan","Purple","Green","Blue","Yellow","Orange","Brown","Light red","Dark gray","Gray","Light green","Light blue","Light gray"],ei=[["brightness","Brightness"],["contrast","Contrast"],["saturation","Saturation"]],Zo=Object.freeze({vice:{prefix:"vice",brightness:{min:0,max:200,step:1},contrast:{min:0,max:200,step:1},saturation:{min:0,max:200,step:1},text:e=>`${e}%`},"crt-geom-deluxe":{prefix:"crtGeomDeluxe",brightness:{min:.1,max:2,step:.01},contrast:{min:.1,max:2,step:.05},saturation:{min:0,max:4,step:.01},text:e=>e.toFixed(2)}}),Jo=Object.freeze({c64:"PAL C64","amiga-pal":"PAL Amiga","amiga-ntsc":"NTSC Amiga",snes:"SNES","mega-drive":"Mega Drive","neo-geo":"Neo Geo",vga:"VGA"}),ea=([e,t])=>`
  <div class="inspector-control">
    <label for="${e}">${$n[e]} ${t}</label>
    <output for="${e}" aria-hidden="true"></output>
    <input type="range" id="${e}" name="vice${t}" min="0" max="200" step="1">
  </div>`,ta=`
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
  <div class="inspector-controls">${ei.map(ea).join("")}</div>
  <div class="inspector-buttons">
    <button type="button" id="inspector-crt">Turn off CRT</button>
    <button type="button" id="inspector-reset">Reset</button>
  </div>`,Zn=e=>e?`${e.width}\xD7${e.height}`:"",ra=([e,t,r])=>`#${(e<<16|t<<8|r).toString(16).padStart(6,"0").toUpperCase()}`;function Jn(e,t,r){return Math.round(Math.max(Hn,Math.min(e,r-t-Hn)))}function na(e,t){if(!e)return"";let r;try{r=new URL(e,t)}catch{return""}if(["blob:","data:"].includes(r.protocol))return"";let n=r.pathname.split("/").at(-1);try{return decodeURIComponent(n)}catch{return n}}function ti(e,t,{sourceSize:r,defaultLabel:n,localFileName:i}){let o=e.ownerDocument,a=o.defaultView,s=e.shadowRoot,c=a.matchMedia(Ko),d=a.matchMedia(Ho),h=o.createElement("style");h.textContent=Kn;let l=o.createElement("button");l.className="artwork",l.type="button",l.setAttribute("part","artwork"),l.setAttribute("aria-controls","display-inspector"),l.setAttribute("aria-expanded","false");let m=o.createElement("slot");m.name="original";let g=o.createElement("slot");g.name="caption";let f=o.createElement("aside");f.className="inspector",f.id="display-inspector",f.hidden=!0,f.setAttribute("part","inspector"),f.setAttribute("aria-label","Artwork inspector"),f.innerHTML=ta,t.before(l),l.append(t,m),s.append(h,g,f);let p=x=>f.querySelector(`#${x}`),b=f.querySelector(".inspector-filename"),A=f.querySelector(".inspector-close"),C=p("inspector-crt"),T=p("inspector-aspect"),E=p("inspector-original-row"),j=p("inspector-original"),M=p("inspector-rendered"),z=p("inspector-palette-kind"),ee=f.querySelector(".palette"),Q=[...f.querySelectorAll(".inspector-control")].map((x,S)=>({key:ei[S][0],input:x.querySelector("input"),output:x.querySelector("output")})),se=e.settings,N=Yn.map(()=>{let x=o.createElement("li"),S=o.createElement("span");return S.setAttribute("role","img"),x.append(S),S});f.querySelector(".palette-colors").append(...N.map(x=>x.parentElement));let U=!1,B=!1,$=null,G=null,Y=null,H={x:0,y:0},J=null;function Z(){let x=m.assignedElements().find(he=>he.localName==="img"),S=!!(x&&e.hasAttribute("original-view")),te=S&&x.alt||e.alt||n();if(l.title=S?"Click for image details":"Click to adjust display",l.setAttribute("aria-label",`Inspect ${te}`),l.toggleAttribute("data-original",S),m.hidden=!S,l.disabled=e.state.status!=="ready",l.disabled&&U&&pe(!0),!U)return;let ue=S?x.currentSrc||x.src:e.src||e.srcA,ve=na(ue,o.baseURI)||i()||te;b.textContent!==ve&&(b.textContent=ve,b.title=ve);let ae=e.state.display,Ae=ae?.pictureKind==="rgb",fe=Ae?ae.pixelAspect:"c64",Re=S||!e.aspectCorrection||fe==="square"||fe===1;f.dataset.view=S?"original":"display",T.textContent=Re?"1:1":"True",T.title=Re?"Square pixels":`True Aspect (${Jo[fe]??fe} pixels)`;let me=x?.naturalWidth?{width:x.naturalWidth,height:x.naturalHeight}:r();E.hidden=!me,j.textContent=Zn(me);let Oe=Number.parseInt(e.output,10);M.textContent=Zn(S&&me?{width:me.width*Oe,height:me.height*Oe}:e.frameSize),ee.hidden=Ae;let Se=e.sourcePalette,We=S&&Se,at=We?Se:e.displayPalette;z.textContent=We?"Source":"Normalized";for(let[he,v]of N.entries()){let O=at[he],I=O&&(!Se||Se[he]!==null),L=I?ra(O):"#000000",_=`${Yn[he]}, ${I?L:"not used"}`;v.className=I?"palette-swatch":"palette-swatch palette-unused",v.style.backgroundColor=L,v.title!==_&&(v.title=_,v.setAttribute("aria-label",_))}C.disabled=d.matches&&e.state.display?.sourceKind==="related",C.textContent=e.mode==="pixels"?"Turn on CRT":"Turn off CRT";let ze=Zo[ae?.activeRenderer??"vice"];for(let{key:he,input:v,output:O}of Q){let I=`${ze.prefix}${he[0].toUpperCase()}${he.slice(1)}`;v.name!==I&&Object.assign(v,{name:I,min:ze[he].min,max:ze[he].max,step:ze[he].step});let L=e.settings[I];v.valueAsNumber=L,v.setAttribute("aria-valuetext",ze.text(L)),O.textContent=ze.text(L)}k()}function k(){if(!U||f.hidden||f.inert||!c.matches)return;let x=l.getBoundingClientRect(),S=Y??{x:x.right+Yo,y:x.top};H={x:Jn(S.x,f.offsetWidth,o.documentElement.clientWidth),y:Jn(S.y,f.offsetHeight,a.innerHeight)},f.style.left=`${H.x}px`,f.style.top=`${H.y}px`}function V(){f.hidden=!0,f.inert=!1,f.removeAttribute("popover"),J=null,delete f.dataset.dragging}function ce(){if(U){if(b.tabIndex=c.matches?0:-1,c.matches&&!B){if(f.hidden||f.inert)return;let x=Me({opacity:a.getComputedStyle(f).opacity},{opacity:0});x?(f.inert=!0,x.onfinish=V):V();return}f.inert&&($?.cancel(),f.inert=!1),f.hidden=!1,c.matches&&typeof f.showPopover=="function"?f.hasAttribute("popover")||(f.setAttribute("popover","manual"),f.showPopover()):f.removeAttribute("popover"),k()}}function be(x){Y=x,k(),Y=H}function xe(){Y=null,k()}function Me(x,S){return $?.cancel(),$=d.matches||typeof f.animate!="function"?null:f.animate([x,S],{duration:180,easing:"cubic-bezier(0.2, 0.8, 0.2, 1)"}),$}let De={opacity:0,transform:"translateY(0.5rem) scale(0.98)"},Ve={opacity:1,transform:"none"};function Ue(){if(U||l.disabled)return;let x=Yt.get(o);x&&x!==pe&&x(!0,!1),Yt.set(o,pe),U=!0,Y=null;let S=l.getBoundingClientRect(),te=Math.min(S.right,o.documentElement.clientWidth)-Math.max(S.left,0),ue=Math.min(S.bottom,a.innerHeight)-Math.max(S.top,0);B=te>0&&ue>0&&te*ue>=S.width*S.height*jr,l.setAttribute("aria-expanded","true"),ce(),Z(),!f.hidden&&!f.inert&&Me(De,Ve);let ve=new a.AbortController,{signal:ae}=ve;o.addEventListener("keydown",me=>{me.key==="Escape"&&!me.defaultPrevented&&(me.preventDefault(),pe())},{signal:ae}),c.addEventListener("change",ce,{signal:ae});let Ae=new a.ResizeObserver(k);Ae.observe(l),Ae.observe(f);let fe=new a.IntersectionObserver(me=>{if(ae.aborted)return;let Oe=me.at(-1).intersectionRatio>=jr;Oe!==B&&(B=Oe,ce())},{threshold:jr});fe.observe(l);let Re=()=>{c.matches&&(fe.takeRecords(),fe.unobserve(l),fe.observe(l),k())};a.addEventListener("resize",Re,{signal:ae}),a.addEventListener("scroll",Re,{capture:!0,passive:!0,signal:ae}),G=()=>{ve.abort(),Ae.disconnect(),fe.disconnect()}}function pe(x=!1,S=!0){if(!U&&f.hidden)return;U=!1,G?.(),G=null,l.setAttribute("aria-expanded","false"),S&&f.contains(s.activeElement)&&l.focus({preventScroll:!0});let te=()=>{V(),Yt.get(o)===pe&&Yt.delete(o)};if(x||f.hidden||f.inert)$?.cancel(),te();else{let ue=Me(Ve,De);ue?ue.onfinish=te:te()}}let qe=new a.AbortController,{signal:ot}=qe;l.addEventListener("click",()=>U?pe():Ue()),A.addEventListener("click",()=>pe()),m.addEventListener("slotchange",Z),e.addEventListener("load",Z,{capture:!0,signal:ot}),d.addEventListener("change",Z,{signal:ot});for(let{input:x}of Q)x.addEventListener("input",()=>{e[x.name]=x.valueAsNumber,Z()});p("inspector-reset").addEventListener("click",()=>{let x={...e.settings};for(let{input:S}of Q)x[S.name]=se[S.name];e.settings=x,Z()}),C.addEventListener("click",()=>{e.mode=e.mode==="pixels"?"display":"pixels",Z()}),f.addEventListener("pointerdown",x=>{!U||!c.matches||x.button!==0||x.target.closest("input, button, a, label")||($?.cancel(),J={pointer:x.pointerId,x:x.clientX-H.x,y:x.clientY-H.y},f.setPointerCapture(x.pointerId),f.dataset.dragging="",x.preventDefault())}),f.addEventListener("pointermove",x=>{!U||J?.pointer!==x.pointerId||be({x:x.clientX-J.x,y:x.clientY-J.y})});let D=x=>{J?.pointer===x.pointerId&&(J=null,delete f.dataset.dragging)};f.addEventListener("pointerup",D),f.addEventListener("pointercancel",D),f.addEventListener("lostpointercapture",D);let F={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};return b.addEventListener("keydown",x=>{let S=F[x.key];if(!U||!c.matches||!S&&x.key!=="Home")return;if(x.preventDefault(),!S){xe();return}let te=x.shiftKey?40:8;be({x:H.x+S[0]*te,y:H.y+S[1]*te})}),b.addEventListener("dblclick",xe),Z(),{update:Z,disconnect(){pe(!0,!1),qe.abort(),l.before(t),l.remove(),h.remove(),g.remove(),f.remove()}}}var ia=e=>e[0].toUpperCase()+e.slice(1),Zt=Object.freeze(Object.fromEntries(Object.keys(mr).map(e=>[e==="chipRevision"||e.startsWith("crtGeomDeluxe")?e:`vice${ia(e)}`,e]))),ri=Object.freeze(Object.fromEntries(Object.entries(Zt).map(([e,t])=>[e,mr[t]])));function At(e){return Object.fromEntries(Object.entries(e).map(([t,r])=>[Zt[t],r]))}function Ot(e={}){if(e===null||typeof e!="object"||Array.isArray(e))throw new TypeError("settings must be an object");for(let t of Object.keys(e))if(!Object.hasOwn(Zt,t))throw new TypeError(`unknown setting: ${t}`);return ni(ut(At(e)))}function ni(e){return Object.freeze(Object.fromEntries(Object.entries(Zt).map(([t,r])=>[t,e[r]])))}function Jt(e){return Object.freeze({...e,settings:ni(e.settings)})}var oa=e=>e.replace(/[A-Z]/g,t=>`-${t.toLowerCase()}`),aa=e=>e[0].toUpperCase()+e.slice(1),nt=Object.freeze({"chip-revision":"chipRevision","vice-brightness":"viceBrightness","vice-contrast":"viceContrast","vice-saturation":"viceSaturation","vice-tint":"viceTint","vice-gamma":"viceGamma","vice-blur":"viceBlur","vice-scanline-shade":"viceScanlineShade","vice-odd-line-offset":"viceOddLineOffset","vice-u-only-delay-line":"viceUOnlyDelayLine",...Object.fromEntries(Object.keys(Je).map(e=>[`crt-geom-deluxe-${oa(e)}`,`crtGeomDeluxe${aa(e)}`]))}),sa=Object.freeze({renderer:"renderer","pixel-aspect":"pixelAspect",output:"output",mode:"mode","aspect-correction":"aspectCorrection",playing:"playing","phase-duration":"phaseDurationMilliseconds"}),Pr=Object.freeze({renderer:Rr,pixelAspect:vr,output:hr,mode:"display",aspectCorrection:!0,playing:!0,phaseDurationMilliseconds:20}),it=Object.freeze({...nt,...sa});function ie(e,t={},r){let n=new ne("component",e,t);return r!==void 0&&(n.cause=r),n}function ca(e){let t=e.trim().toLowerCase();if(t===""||t==="true")return!0;if(t==="false")return!1;throw ie("invalidAttribute")}function er(e,t){let r=it[e];if(!r)throw ie("invalidAttribute",{attribute:e});let n=nt[e]?ri[r]:Pr[r];if(t===null)return n;try{let i=t;if(typeof n=="boolean"&&(i=ca(t)),typeof n=="number"){if(!t.trim())throw Error("empty numeric value");i=Number(t)}if(nt[e])Ot({[r]:i});else{if(r==="renderer"&&!Mr.includes(i))throw Error("invalid renderer");if(r==="pixelAspect")i=i.trim(),/^[a-z]/.test(i)||(i=i?Number(i):NaN),St(i);else if(r==="output")$t(i);else{if(r==="mode"&&!["pixels","display"].includes(i))throw Error("invalid mode");if(r==="phaseDurationMilliseconds"&&(!Number.isFinite(i)||i<1))throw Error("invalid phase duration")}}return i}catch(i){throw ie("invalidAttribute",{attribute:e,value:t},i)}}var Lr="crt-monitor",Dr=Symbol.for("CRTMonitor.crt-monitor.contract"),la="1.0.0";function ii(){let e,t,r=new Promise((n,i)=>{e=n,t=i});return r.catch(()=>{}),{promise:r,resolve:e,reject:t,started:!1,settled:!1}}function kr(e){if(typeof Blob<"u"){let t=!1;try{Object.getOwnPropertyDescriptor(Blob.prototype,"size").get.call(e),t=!0}catch{}if(t)return e instanceof Blob?e:new Blob([e],{type:e.type})}return e instanceof Uint8Array?new Uint8Array(e):e instanceof ArrayBuffer?e.slice(0):zr(e)!==void 0?e:e&&typeof e=="object"&&"rgba"in e?(ye(e.width,e.height),rt(e)):e}var Lt=class extends(globalThis.HTMLElement??class{}){static[Dr]=1;static version=la;static crtDisplayKitVersion=Xn;static observedAttributes=["src","src-a","src-b","even-column-phase","alt","inspector","original-view",...Object.keys(it)];#t;#C;#T;#e=null;#n=!1;#I=!1;#r={...Pr,settings:Ot()};#i=null;#h=null;#u=null;#p=0;#o=ii();#m="idle";#d=null;#a=!1;#y=!1;#x="auto";#A;#b=null;#s=null;constructor(){super();let t=this.attachShadow({mode:"open"});t.innerHTML=`<style>
      :host { display:inline-block; max-width:100%; vertical-align:top; }
      :host([hidden]) { display:none; }
      canvas { display:block; width:100%; height:auto; background:var(--crt-monitor-background,transparent); image-rendering:var(--crt-monitor-image-rendering,auto); }
      :host([mode="pixels"]) canvas { image-rendering:var(--crt-monitor-image-rendering,pixelated); }
      [hidden] { display:none; }
      .status { color:var(--crt-monitor-status-color,inherit); font:inherit; padding:0.5em 0; }
    </style><style></style><canvas part="canvas" hidden role="img"></canvas>
    <div class="status" part="status" role="status" aria-live="polite"><slot name="fallback"><span></span></slot></div>`,this.#t=t.querySelector("canvas"),this.#A=t.querySelectorAll("style")[1],this.#C=t.querySelector(".status"),this.#T=t.querySelector("span")}connectedCallback(){if(!this.#n){if(!this.#I){this.#I=!0;for(let t of["settings",...Object.values(it),"alt","src","srcA","srcB","evenColumnPhase","image"])if(Object.hasOwn(this,t)){let r=this[t];delete this[t],this[t]=r}}this.#n=!0,this.#S(),this.#M(),this.#w(),this.#N(),this.#i?(this.#o.settled&&this.#B(),this.#_(this.#p)):this.#l("idle")}}disconnectedCallback(){this.#L()}adoptedCallback(){this.#L();let t=this.ownerDocument.createElement("canvas");if(t.setAttribute("part","canvas"),t.setAttribute("role","img"),this.#a)try{let r=this.#t.getContext("2d").getImageData(0,0,this.#t.width,this.#t.height);t.width=r.width,t.height=r.height,t.getContext("2d").putImageData(r,0,0)}catch{this.#a=!1}t.hidden=!this.#a,this.#t.replaceWith(t),this.#t=t,this.#w(),this.isConnected&&this.connectedCallback()}#M(){if(this.#e)return;let{settings:t,...r}=this.#r;this.#e=qn({canvas:this.#t,...r,settings:At(t),deviceScale:this.#R()}),this.#e.addEventListener("render",this.#k),this.#e.addEventListener("error",this.#D)}#R(){let t=this.ownerDocument.defaultView?.devicePixelRatio;return Number.isFinite(t)&&t>1?Math.round(t):1}#S(){this.#z();let t=this.ownerDocument.defaultView;typeof t?.matchMedia=="function"&&Number.isFinite(t.devicePixelRatio)&&(this.#b=t.matchMedia(`(resolution: ${t.devicePixelRatio}dppx)`),this.#b.addEventListener("change",this.#j))}#z(){this.#b?.removeEventListener("change",this.#j),this.#b=null}#j=()=>{if(this.#n){this.#S();try{this.#e?.setDeviceScale(this.#R())}catch(t){this.#c(t)}}};#P(){let t=this.#a?this.#e?.frameSize:null,r=t&&this.#t.width!==t.width?`:host { contain: inline-size; contain-intrinsic-inline-size: ${t.width}px; }`:"";this.#A.textContent!==r&&(this.#A.textContent=r)}#L(){this.#n=!1,this.#s?.disconnect(),this.#s=null,this.#z(),this.#p++,this.#u?.abort(),this.#u=null,this.#e&&(this.#e.removeEventListener("render",this.#k),this.#e.removeEventListener("error",this.#D),this.#e.dispose(),this.#e=null),this.#o.started&&!this.#o.settled&&this.#g(!1,ie("disconnected")),this.#l("disconnected")}#k=t=>{this.#n&&(this.#a=!0,this.#t.hidden=!1,this.#P(),t.detail.reason==="source"&&this.#w(),t.detail.reason!=="phase"&&this.#s?.update(),this.#v("render",{reason:t.detail.reason,canvas:this.#t,state:Jt(t.detail.state)}))};#D=t=>{this.#r={...this.#r,playing:!1},this.#f("playing","false"),this.#c(t.detail.error)};#v(t,r={}){this.dispatchEvent(new CustomEvent(t,{bubbles:!0,composed:!0,detail:Object.freeze({...r,status:this.#m})}))}#w(){let t=this.getAttribute("alt");t===""?(this.#t.setAttribute("aria-hidden","true"),this.#t.removeAttribute("aria-label")):(this.#t.removeAttribute("aria-hidden"),this.#t.setAttribute("aria-label",t??this.#U())),this.#s?.update()}#U(){return this.#e?.state.pictureKind==="rgb"?"Artwork":"C64 artwork"}#N(){!this.#n||!this.ownerDocument.defaultView||(this.hasAttribute("inspector")?this.#s??=ti(this,this.#t,{sourceSize:()=>this.#e?.sourceSize,defaultLabel:()=>this.#U(),localFileName:()=>this.#i?.kind==="image"?this.#i.value?.name:""}):(this.#s?.disconnect(),this.#s=null))}#l(t){this.#m=t,this.setAttribute("aria-busy",t==="loading"?"true":"false");let r={idle:"Choose an image to display.",loading:"Loading image...",error:"Unable to display this image.",disconnected:""};this.#T.textContent=r[t]??"",this.#C.hidden=t==="ready"||t==="disconnected",this.#t.hidden=!this.#a,this.#s?.update()}#c(t){this.#d=t instanceof ne?t:ie("displayFailed",{},t),this.#l("error"),this.#v("error",{error:this.#d})}#B(){this.#p++,this.#u?.abort(),this.#u=null,this.#o.started&&!this.#o.settled&&this.#g(!1,ie("superseded")),(this.#o.started||this.#o.settled)&&(this.#o=ii()),this.#o.started=!0}#g(t,r){let n=this.#o;n.settled||(n.settled=!0,(t?n.resolve:n.reject)(r))}async#W(t,r){if(t.error)throw t.error;let n=t.value,i=null,o;if(t.kind==="urls"&&t.value.some(c=>!c?.trim()))throw ie("incompletePhasePair");if(t.kind==="url"||t.kind==="urls")try{t.kind==="urls"?(o=t.value.map(c=>new URL(c,this.ownerDocument.baseURI).href),i=JSON.stringify(o)):i=new URL(t.value,this.ownerDocument.baseURI).href}catch(c){throw ie("invalidSourceURL",{},c)}if(this.#h?.source===t&&this.#h.url===i)return{prepared:this.#h.prepared,url:i};if(o){let[c,d]=await Promise.all(o.map(async m=>Qn(await this.#G(m,r),{signal:r}))),h=t.role==="auto"?Ln(c.sourceImage,d.sourceImage):t.role==="phaseA"?0:1,l=kn({phaseA:c,phaseB:d,evenColumnPhase:h===0?"phaseA":"phaseB"});if(h===null)throw ie("inconclusivePhaseAlignment");return{prepared:l,url:i}}i!==null&&(n=await this.#G(i,r));let a=zr(n),s;if(["picture","prepared","accepted","relatedPrepared","relatedAccepted"].includes(a))s=n;else if(a==="decoded"||n&&typeof n=="object"&&"rgba"in n)s=Ht(n);else if(typeof Blob<"u"&&n instanceof Blob||n instanceof Uint8Array||n instanceof ArrayBuffer)s=await Ir(n,{signal:r});else throw ie("invalidInput");return{prepared:s,url:i}}async#G(t,r){let n;try{n=await this.ownerDocument.defaultView.fetch(t,{signal:r})}catch(i){throw ie("sourceLoadFailed",{url:t},i)}if(!n.ok)throw ie("httpError",{url:t,status:n.status});return kr(await n.blob())}async#_(t){if(!this.#n||!this.#i)return;let r=new AbortController,n=this.#i,i=this.#e;this.#u=r,this.#d=null,this.#l("loading"),this.#v("loading");let o=()=>this.#n&&t===this.#p&&!r.signal.aborted;try{if(!o())return;let a=await this.#W(n,r.signal);if(!o())return;let s=a.prepared;if(await i.setImage(s,{signal:r.signal}),!o())return;this.#h={source:n,url:a.url,prepared:s},this.#u=null,this.#d=null,this.#l("ready"),this.#g(!0,this.#t),this.#v("ready",{canvas:this.#t,state:Jt(i.state)})}catch(a){if(!o())return;let s=a instanceof ne?a:ie("displayFailed",{},a);r.abort(),this.#u=null,this.#g(!1,s),this.#c(s)}}#O(t){this.#B(),this.#i=t,t?this.#n&&this.#_(this.#p):(this.#h=null,this.#e&&(this.#e.dispose(),this.#e=null),this.#t.width=this.#t.height=0,this.#a=!1,this.#P(),this.#g(!1,ie("noSource")),this.#l(this.#n?"idle":"disconnected"),this.#n&&this.#M())}#F(){let t=this.getAttribute("src-a"),r=this.getAttribute("src-b"),n=this.getAttribute("src"),i=n?.trim()?{kind:"url",value:n}:t?.trim()||r?.trim()?{kind:"urls",value:[t,r],role:this.#x}:null;i&&this.#i?.kind===i.kind&&JSON.stringify(this.#i)===JSON.stringify(i)||this.#O(i)}#f(t,r){this.#y=!0;try{r===null?this.removeAttribute(t):this.setAttribute(t,r)}finally{this.#y=!1}}#Q(t,r){let n=this.#r;Object.values(nt).includes(t)?this.#r={...n,settings:Ot({...n.settings,[t]:r})}:this.#r={...n,[t]:r};try{this.#e&&(Object.values(nt).includes(t)?this.#e.updateSettings(At({[t]:r})):t==="renderer"?this.#e.setRenderer(r):t==="pixelAspect"?this.#e.setPixelAspect(r):t==="output"?this.#e.setOutput(r):t==="mode"?this.#e.setMode(r):t==="aspectCorrection"?this.#e.setAspectCorrection(r):t==="playing"?this.#e[r?"play":"pause"]():this.#e.setPhaseDuration(r))}catch(i){throw this.#r=n,i}this.#d=null,this.#m==="error"&&this.#a&&this.#l("ready")}attributeChangedCallback(t,r,n){if(!(this.#y||r===n)){if(t==="alt"){this.#w();return}if(t==="inspector"){this.#N();return}if(t==="original-view"){this.#s?.update();return}if(["src","src-a","src-b"].includes(t)){if(n?.trim())for(let i of t==="src"?["src-a","src-b"]:["src"])this.#f(i,null);this.#F();return}if(t==="even-column-phase"){let i=n??"auto";if(!["auto","phaseA","phaseB"].includes(i)){this.#c(ie("invalidAttribute",{attribute:t,value:n}));return}this.#x=i,this.#i?.kind==="urls"&&this.#F();return}try{this.#Q(it[t],er(t,n))}catch(i){this.#c(i)}}}get canvas(){return this.#t}get ready(){return this.#o.promise}get state(){return Object.freeze({status:this.#m,error:this.#d,display:this.#e?Jt(this.#e.state):null})}get image(){return this.#i?.kind==="image"?kr(this.#i.value):null}set image(t){for(let n of["src","src-a","src-b"])this.#f(n,null);let r=null;if(t!=null)try{r={kind:"image",value:kr(t)}}catch(n){r={kind:"image",error:n}}this.#O(r)}get src(){return this.getAttribute("src")??""}set src(t){for(let r of["src-a","src-b"])this.#f(r,null);t==null?this.hasAttribute("src")?this.removeAttribute("src"):this.#O(null):this.setAttribute("src",String(t))}get srcA(){return this.getAttribute("src-a")??""}set srcA(t){this.#V("src-a",t)}get srcB(){return this.getAttribute("src-b")??""}set srcB(t){this.#V("src-b",t)}#V(t,r){r==null?this.removeAttribute(t):this.setAttribute(t,String(r))}get evenColumnPhase(){return this.#x}set evenColumnPhase(t){if(t!=null&&!["auto","phaseA","phaseB"].includes(t)){let r=ie("invalidAttribute",{attribute:"even-column-phase",value:t});throw this.#c(r),r}t==null?this.removeAttribute("even-column-phase"):this.setAttribute("even-column-phase",t)}get alt(){return this.getAttribute("alt")??""}set alt(t){t==null?this.removeAttribute("alt"):this.setAttribute("alt",String(t))}get settings(){return this.#r.settings}set settings(t){let r;try{r=Ot(t)}catch(i){let o=ie("invalidSettings",{},i);throw this.#c(o),o}let n=this.#r;this.#r={...n,settings:r};try{this.#e?.replaceSettings(At(r))}catch(i){throw this.#r=n,this.#c(i),i}for(let[i,o]of Object.entries(nt))this.#f(i,String(r[o]));this.#d=null,this.#m==="error"&&this.#a&&this.#l("ready")}get displayPalette(){let t=this.#e?.state.activeRenderer??ht(this.#r.renderer,"c64");return Sr(At(this.#r.settings),t)}get frameSize(){let t=this.#a?this.#e?.frameSize:null;return t?Object.freeze({width:t.width,height:t.height}):null}get sourcePalette(){return this.#a?this.#e?.sourcePalette??null:null}#E(){if(!this.#e)throw ie("disconnected");return this.#e}play(){this.playing=!0}pause(){this.playing=!1}readback(){return this.#E().readback()}exportIndexedPNG(t){return this.#E().exportIndexedPNG(t)}exportRenderedPNG(t){return this.#E().exportRenderedPNG(t)}#q(t){return Object.hasOwn(this.#r.settings,t)?this.#r.settings[t]:this.#r[t]}#X(t,r){let n;try{let i=er(t,null),o=t==="pixel-aspect"&&typeof r=="number";if(r!=null&&typeof r!=typeof i&&!o)throw ie("invalidAttribute",{attribute:t});n=er(t,r==null?null:String(r)),this.#Q(it[t],n)}catch(i){throw this.#c(i),i}this.#f(t,r==null?null:String(n))}static{for(let[t,r]of Object.entries(it))Object.defineProperty(this.prototype,r,{configurable:!0,get(){return this.#q(r)},set(n){this.#X(t,n)}})}};function ua(){if(!globalThis.customElements||!globalThis.HTMLElement)throw ie("browserUnavailable");let e=customElements.get(Lr);if(e){if(e[Dr]!==Lt[Dr])throw ie("registrationConflict",{name:Lr});return e}return customElements.define(Lr,Lt),Lt}var Ua=globalThis.customElements&&globalThis.HTMLElement?ua():null;})();

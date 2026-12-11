import{R as e,T as t,V as n,_ as r,a as i,b as a,c as o,d as s,f as c,g as l,h as u,i as d,l as f,m as p,n as m,o as h,p as g,r as _,s as v,t as y,u as b,v as x,y as S}from"./vendor-soundfonts-DRnP3dwk.js";import{i as C,n as w,r as T,t as E}from"./vendor-strudel-BAINlwtI.js";import{i as D,n as O,r as k,t as A}from"./vendor-storage-SLssz9c7.js";import{_ as ee,a as te,b as ne,c as j,d as re,f as ie,g as ae,h as oe,i as se,l as ce,m as M,n as le,o as ue,p as de,r as fe,s as pe,t as me,u as he,v as ge,y as _e}from"./vendor-codemirror-DaTJBBn6.js";(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();function N(e){let t=e,n=new Set,r=()=>{for(let e of n)e(t)};return{get value(){return t},get(){return t},set(e){Object.is(t,e)||(t=e,r())},update(e){let n=e(t);Object.is(t,n)||(t=n,r())},subscribe(e,r=!1){return n.add(e),r&&e(t),()=>{n.delete(e)}}}}var ve=[`#22d3ee`,`#f59e0b`,`#60a5fa`,`#a78bfa`,`#34d399`,`#fb7185`],P={transport:N(`stopped`),bpm:N(128),swing:N(12),key:N(`F:minor`),code:N(`$kick: s("bd*4")
  .bank("core909")
  .gain(0.95)

$bass: n("0 3 5 [7 10]")
  .scale("F:minor")
  .s("acid303")
  .lpf(k5)
  .resonance(k6)
  .decay(k4)
  .gain(0.75)

$arp: note("F3 Ab3 C4 Eb4 G4")
  .s("sine")
  .fm(k3)
  .fmh(k2)
  .delay(k8)
  .delayfeedback(0.45)
  .room(k7)
  .gain(0.48)

$perc: s("~ hh [~ hh] oh")
  .bank("core909")
  .gain(0.65)
  .pan(sine.slow(4))`),stems:N([]),activeStemId:N(`$bass`),evalError:N(null),telemetry:N({dspLoadPercent:0,heapMb:null,cycle:0,masterPeak:0}),aiConfig:N({mode:`openai-compat`,baseUrl:`http://localhost:1234/v1`,model:`gemma4-26b-e4b-it-qat@q4_k_xl`,temperature:.25,status:`ready`,statusMessage:`LM STUDIO // GEMMA4-26B`}),workspaceName:N(null)},F=[{id:`k1`,index:0,label:`MORPH`,min:0,max:1,defaultValue:.45,curve:`linear`,unit:``,accent:`cyan`},{id:`k2`,index:1,label:`TIMBRE`,min:.5,max:8,defaultValue:2,curve:`linear`,unit:`x`,accent:`cyan`},{id:`k3`,index:2,label:`FM DEPTH`,min:0,max:12,defaultValue:2.5,curve:`linear`,unit:``,accent:`cyan`},{id:`k4`,index:3,label:`DECAY`,min:.02,max:1.5,defaultValue:.28,curve:`log`,unit:`s`,accent:`amber`},{id:`k5`,index:4,label:`CUTOFF`,min:120,max:9e3,defaultValue:1400,curve:`log`,unit:`Hz`,accent:`amber`},{id:`k6`,index:5,label:`RESO`,min:.5,max:20,defaultValue:6,curve:`linear`,unit:`Q`,accent:`cyan`},{id:`k7`,index:6,label:`REVERB`,min:0,max:.95,defaultValue:.25,curve:`linear`,unit:``,accent:`cyan`},{id:`k8`,index:7,label:`DELAY`,min:0,max:.85,defaultValue:.35,curve:`linear`,unit:``,accent:`cyan`}];function ye(e,t,n,r){let i=Math.min(1,Math.max(0,e));return r===`log`&&t>0&&n>t?t*(n/t)**+i:t+(n-t)*i}function I(e,t,n,r){let i=Math.min(n,Math.max(t,e));return r===`log`&&t>0&&n>t?Math.log(i/t)/Math.log(n/t):n===t?0:(i-t)/(n-t)}var L=new class{normalized=new Float32Array(8);scaled=new Float32Array(8);named=new Map;descriptors=new Map;listeners=new Set;constructor(e=F){for(let t of e){this.descriptors.set(t.id,t);let e=I(t.defaultValue,t.min,t.max,t.curve);this.normalized[t.index]=e,this.scaled[t.index]=t.defaultValue,this.named.set(t.id,t.defaultValue)}}getDescriptors(){return Array.from(this.descriptors.values()).sort((e,t)=>e.index-t.index)}getDescriptor(e){let t=this.descriptors.get(e);if(!t)throw Error(`Unknown knob descriptor: ${e}`);return t}getScaled(e,t=0){let n=this.descriptors.get(e);return n?this.scaled[n.index]:this.named.get(e)??t}hasKey(e){return this.descriptors.has(e)||this.named.has(e)}entries(){return this.named.entries()}getNormalized(e){let t=this.descriptors.get(e);return t?this.normalized[t.index]:0}setNormalized(e,t){let n=this.getDescriptor(e),r=Math.min(1,Math.max(0,t)),i=ye(r,n.min,n.max,n.curve);return this.normalized[n.index]=r,this.scaled[n.index]=i,this.named.set(e,i),this.emit(e,i,r),i}setScaled(e,t){let n=this.descriptors.get(e);if(n){let r=Math.min(n.max,Math.max(n.min,t)),i=I(r,n.min,n.max,n.curve);this.normalized[n.index]=i,this.scaled[n.index]=r,this.named.set(e,r),this.emit(e,r,i)}else this.named.set(e,t),this.emit(e,t,t)}resetKnob(e){let t=this.getDescriptor(e);return this.setScaled(e,t.defaultValue),t.defaultValue}subscribe(e){return this.listeners.add(e),()=>{this.listeners.delete(e)}}emit(e,t,n){for(let r of this.listeners)r(e,t,n)}};function be(e,t){e&&e.type===`CallExpression`&&(e.callee?.type===`MemberExpression`&&e.callee.property?.name?(t.add(e.callee.property.name),be(e.callee.object,t)):e.callee?.type===`Identifier`&&e.callee.name&&t.add(e.callee.name))}function xe(e,t){if(!e||typeof e!=`object`)return;if(Array.isArray(e)){for(let n of e)xe(n,t);return}let n=e;n.type===`Identifier`&&typeof n.name==`string`&&/^k[1-8]$/.test(n.name)&&t.add(n.name);for(let e of Object.keys(n))e!==`loc`&&e!==`start`&&e!==`end`&&xe(n[e],t)}function Se(e){return e?e.type===`Literal`&&typeof e.value==`number`&&Number.isFinite(e.value)?e.value:e.type===`UnaryExpression`&&e.operator===`-`&&e.argument?.type===`Literal`&&typeof e.argument.value==`number`&&Number.isFinite(e.argument.value)?-e.argument.value:null:null}function R(e,t=[]){let n;try{n=w(e,{ecmaVersion:2022,allowAwaitOutsideFunction:!0,locations:!0})}catch{return[]}let r=new Map(t.map(e=>[e.id,e])),i=Array.isArray(n.body)?n.body:[],a=[],o=0;for(let e of i){if(e.type!==`LabeledStatement`||!e.label)continue;let t=e.label.name,n=t.startsWith(`_`)||t.endsWith(`_`),i=t.replace(/^_+|_+$/g,``)||`$`,s=i===`$`?`$${++o}`:i,c=e.body,l=c?.type===`ExpressionStatement`?c.expression:void 0;if(!l)continue;let u=new Set,d=new Set;be(l,u),xe(l,d);let f=a.length+1,p=r.get(s);a.push({id:s,label:s.replace(/^\$/,``).toUpperCase(),orbit:f,color:p?.color??ve[(f-1)%ve.length],muted:n||(p?.muted??!1),solo:p?.solo??!1,gain:p?.gain??.85,lineStart:e.loc?.start.line??1,lineEnd:e.loc?.end.line??1,stmtStart:e.start,stmtEnd:e.end,exprStart:l.start,exprEnd:l.end,hasExplicitOrbit:u.has(`orbit`),detectedMethods:Array.from(u),usedMacros:Array.from(d)})}return a}function Ce(e,t){let n=t.filter(e=>!e.hasExplicitOrbit).sort((e,t)=>t.exprEnd-e.exprEnd),r=e;for(let e of n)r=r.slice(0,e.exprEnd)+`.orbit(${e.orbit})`+r.slice(e.exprEnd);return r}function we(e,t){if(!e.length)return null;for(let n of e)if(t>=n.stmtStart&&t<=n.stmtEnd)return n;let n=e[0],r=1/0;for(let i of e){let e=t<i.stmtStart?i.stmtStart-t:t>i.stmtEnd?t-i.stmtEnd:0;e<r&&(r=e,n=i)}return n}function Te(e,t){let n=new Map,r;try{r=w(e,{ecmaVersion:2022,allowAwaitOutsideFunction:!0})}catch{return n}let i=t.startsWith(`$`)?t:`$${t}`,a=Array.isArray(r.body)?r.body:[],o=0;for(let t of a){if(t.type!==`LabeledStatement`||!t.label)continue;let r=t.label.name.replace(/^_+|_+$/g,``)||`$`;if((r===`$`?`$${++o}`:r)!==i)continue;let a=t.body,s=a?.type===`ExpressionStatement`?a.expression:void 0;for(;s&&s.type===`CallExpression`&&s.callee?.type===`MemberExpression`&&s.callee.property?.name;){let t=s.callee.property.name,r=s.arguments?.[0];if(r&&!n.has(t)){if(r.type===`Identifier`&&typeof r.name==`string`&&/^k[1-8]$/.test(r.name))n.set(t,{kind:`macro`,macroId:r.name,argStart:r.start,argEnd:r.end});else if(r.type===`CallExpression`&&r.callee?.type===`Identifier`&&r.callee.name===`knob`&&r.arguments?.[0]?.type===`Literal`&&typeof r.arguments[0].value==`string`)n.set(t,{kind:`knob`,knobKey:r.arguments[0].value,fallbackValue:Se(r.arguments[1])??.5,argStart:r.start,argEnd:r.end});else{let i=Se(r);i===null?n.set(t,{kind:`expression`,rawText:e.slice(r.start,r.end),argStart:r.start,argEnd:r.end}):n.set(t,{kind:`literal`,literalValue:i,argStart:r.start,argEnd:r.end})}}s=s.callee.object}break}return n}function Ee(e,t){let n=Te(e,t),r=n.get(`s`)??n.get(`sound`);if(r&&r.kind===`expression`){let e=r.rawText.trim().replace(/^['"`]|['"`]$/g,``).trim().split(/[\s,[\]<>:*~]+/).filter(Boolean)[0];if(e)return e.toLowerCase()}return null}var z=new class{strips=new Map;masterAnalyser=null;masterTimeBuffer=new Float32Array(new ArrayBuffer(4096));masterFreqBuffer=new Uint8Array(new ArrayBuffer(512));installedController=null;ensureMasterTap(){let e=f(),t=s();if(!e||!t)return null;if(!this.masterAnalyser||this.installedController!==e){this.strips.clear(),this.installedController=e;let n=t.createAnalyser();n.fftSize=1024,n.smoothingTimeConstant=.78,e.output.destinationGain.connect(n),this.masterAnalyser=n,this.masterTimeBuffer=new Float32Array(new ArrayBuffer(n.fftSize*4)),this.masterFreqBuffer=new Uint8Array(new ArrayBuffer(n.frequencyBinCount))}return this.masterAnalyser}ensureOrbitStrip(e,t=.85){this.ensureMasterTap();let n=this.strips.get(e);if(n)return n;let r=f(),i=s(),a=r.getOrbit(e);a.output.disconnect();let o=new GainNode(i,{gain:t,channelCount:2,channelCountMode:`explicit`}),c=i.createAnalyser();c.fftSize=512,c.smoothingTimeConstant=.74,a.output.connect(o),o.connect(c),r.output.connectToDestination(o);let l={orbit:e,gain:t,muted:!1,solo:!1,stripGain:o,analyser:c,timeBuffer:new Float32Array(new ArrayBuffer(c.fftSize*4)),freqBuffer:new Uint8Array(new ArrayBuffer(c.frequencyBinCount))};return this.strips.set(e,l),this.applySoloMuteMatrix(),l}setGain(e,t){let n=Math.max(0,Math.min(1.5,t)),r=this.ensureOrbitStrip(e,n);r.gain=n,this.applySoloMuteMatrix()}setMuted(e,t){let n=this.ensureOrbitStrip(e);n.muted=t,this.applySoloMuteMatrix()}setSolo(e,t){let n=this.ensureOrbitStrip(e);n.solo=t,this.applySoloMuteMatrix()}muteAll(e){for(let t of this.strips.values())t.muted=e;this.applySoloMuteMatrix()}getStrip(e){return this.strips.get(e)}readOrbitRms(e){let t=this.strips.get(e);if(!t)return 0;t.analyser.getFloatTimeDomainData(t.timeBuffer);let n=0,r=t.timeBuffer;for(let e=0;e<r.length;e++){let t=r[e];n+=t*t}return Math.min(1,Math.sqrt(n/r.length)*2.4)}readOrbitAnalysis(e){let t=this.strips.get(e);if(!t)return{timeDomain:this.masterTimeBuffer,frequency:this.masterFreqBuffer,rms:0};t.analyser.getFloatTimeDomainData(t.timeBuffer),t.analyser.getByteFrequencyData(t.freqBuffer);let n=0,r=t.timeBuffer;for(let e=0;e<r.length;e++){let t=r[e];n+=t*t}return{timeDomain:t.timeBuffer,frequency:t.freqBuffer,rms:Math.min(1,Math.sqrt(n/r.length)*2.4)}}readMasterAnalysis(){if(!this.masterAnalyser)return{timeDomain:this.masterTimeBuffer,frequency:this.masterFreqBuffer,peak:0};this.masterAnalyser.getFloatTimeDomainData(this.masterTimeBuffer),this.masterAnalyser.getByteFrequencyData(this.masterFreqBuffer);let e=0;for(let t=0;t<this.masterTimeBuffer.length;t++){let n=Math.abs(this.masterTimeBuffer[t]);n>e&&(e=n)}return{timeDomain:this.masterTimeBuffer,frequency:this.masterFreqBuffer,peak:Math.min(1,e)}}applySoloMuteMatrix(){let e=s();if(!e)return;let t=e.currentTime,n=!1;for(let e of this.strips.values())if(e.solo){n=!0;break}for(let e of this.strips.values()){let r=n?e.solo&&!e.muted:!e.muted,i=e.gain<=.001?0:e.gain**1.5,a=r?i:0;e.stripGain.gain.setTargetAtTime(a,t,.012)}}},B=new class extends D{sampleBanks;sampleBlobs;projects;midiProfiles;plugins;workspaceHandles;constructor(e=`strudel-ai-db`){super(e),this.version(1).stores({sampleBanks:`id, name, source, updatedAt`,sampleBlobs:`key, bankId, soundName, [bankId+soundName]`,projects:`id, name, updatedAt`,midiProfiles:`id, deviceName, source, updatedAt`,plugins:`id, type, name, enabled, source`,workspaceHandles:`id, name, lastOpenedAt`})}};async function De(){let[e,t,n,r]=await Promise.all([navigator.storage?.estimate?.()??Promise.resolve({usage:0,quota:0}),navigator.storage?.persisted?.()??Promise.resolve(!1),B.sampleBanks.count(),B.sampleBlobs.count()]);return{usageBytes:e.usage??0,quotaBytes:e.quota??0,bankCount:n,blobCount:r,persisted:t}}async function Oe(){if(!navigator.storage?.persist)return!1;try{return await navigator.storage.persist()}catch{return!1}}var ke=new class{cache=new Map;inflight=new Map;totalBytes=0;maxBytes;constructor(e=128){this.maxBytes=e*1024*1024}get sizeBytes(){return this.totalBytes}get entryCount(){return this.cache.size}getSync(e){let t=this.cache.get(e);return t?(t.lastUsed=performance.now(),t.buffer):null}evictPrefix(e){for(let[t,n]of this.cache.entries())t.startsWith(e)&&(this.cache.delete(t),this.totalBytes=Math.max(0,this.totalBytes-n.approxBytes))}async getDecoded(e,t){let n=this.cache.get(e);if(n)return n.lastUsed=performance.now(),n.buffer;let r=this.inflight.get(e);if(r)return r;let i=(async()=>{try{let n=await B.sampleBlobs.get(e);if(!n)return null;let r=await n.blob.arrayBuffer(),i=await t.decodeAudioData(r.slice(0)),a=i.length*i.numberOfChannels*4;return this.insert(e,i,a),i}finally{this.inflight.delete(e)}})();return this.inflight.set(e,i),i}clear(){this.cache.clear(),this.totalBytes=0}insert(e,t,n){this.cache.set(e,{buffer:t,approxBytes:n,lastUsed:performance.now()}),this.totalBytes+=n,this.evictIfNeeded()}evictIfNeeded(){if(this.totalBytes<=this.maxBytes)return;let e=Array.from(this.cache.entries()).sort((e,t)=>e[1].lastUsed-t[1].lastUsed);for(let[t,n]of e){if(this.totalBytes<=this.maxBytes)break;this.cache.delete(t),this.totalBytes-=n.approxBytes}}}(128);function Ae(e,t){let n=t*2,r=e.length*2,i=new ArrayBuffer(44+r),a=new DataView(i),o=(e,t)=>{for(let n=0;n<t.length;n++)a.setUint8(e+n,t.charCodeAt(n))};o(0,`RIFF`),a.setUint32(4,36+r,!0),o(8,`WAVE`),o(12,`fmt `),a.setUint32(16,16,!0),a.setUint16(20,1,!0),a.setUint16(22,1,!0),a.setUint32(24,t,!0),a.setUint32(28,n,!0),a.setUint16(32,2,!0),a.setUint16(34,16,!0),o(36,`data`),a.setUint32(40,r,!0);let s=44;for(let t=0;t<e.length;t++){let n=Math.max(-1,Math.min(1,e[t]));a.setInt16(s,n<0?n*32768:n*32767,!0),s+=2}return new Blob([i],{type:`audio/wav`})}function je(e=44100){let t=Math.floor(e*.42),n=new Float32Array(t),r=0;for(let i=0;i<t;i++){let t=i/e,a=46+150*Math.exp(-t*34)+320*Math.exp(-t*180);r+=2*Math.PI*a/e;let o=Math.exp(-t*7.8),s=t<.006?(1-t/.006)*.45:0;n[i]=Math.tanh((Math.sin(r)*o+s)*1.45)}return n}function Me(e=44100){let t=Math.floor(e*.28),n=new Float32Array(t),r=0x9e3779b9,i=()=>(r=r*1664525+0x3c6ef35f>>>0,r/0xffffffff*2-1),a=0;for(let r=0;r<t;r++){let t=r/e,o=(Math.sin(2*Math.PI*(185+60*Math.exp(-t*45))*t)+.5*Math.sin(2*Math.PI*330*t))*Math.exp(-t*18),s=i();a+=.35*(s-a);let c=(s-a)*Math.exp(-t*13.5)*.72;n[r]=Math.tanh((o*.75+c)*1.2)}return n}function Ne(e,t,n=44100){let r=Math.floor(n*e),i=new Float32Array(r),a=[205.3,304.4,369.6,522.7,540,800],o=0;for(let e=0;e<r;e++){let r=e/n,s=0;for(let e of a)s+=Math.sign(Math.sin(2*Math.PI*e*r));s/=a.length;let c=s-o*.85;o=s,i[e]=Math.tanh(c*Math.exp(-r*t)*.85)}return i}function Pe(e=44100){let t=Math.floor(e*.32),n=new Float32Array(t),r=305419896,i=()=>(r=r*1664525+0x3c6ef35f>>>0,r/0xffffffff*2-1),a=0;for(let r=0;r<t;r++){let t=r/e,o=+(t<.011)+(t>=.012&&t<.023?.9:0)+(t>=.024&&t<.036?.85:0),s=t>=.032?Math.exp(-(t-.032)*14)*.75:0,c=i(),l=(c-a)*.7;a=c,n[r]=Math.tanh(l*Math.max(o,s)*1.4)}return n}var Fe=`core909`;async function Ie(){let e=await B.sampleBanks.get(Fe);if(e)return e;let t=44100,n=[{sound:`bd`,pcm:je(t)},{sound:`sd`,pcm:Me(t)},{sound:`hh`,pcm:Ne(.08,42,t)},{sound:`oh`,pcm:Ne(.36,7.5,t)},{sound:`cp`,pcm:Pe(t)}],r=n.map(({sound:e,pcm:n})=>{let r=Ae(n,t);return{key:`${Fe}/${e}/0`,bankId:Fe,soundName:e,index:0,mimeType:`audio/wav`,bytes:r.size,blob:r}}),i=Date.now(),a={id:Fe,name:`Core 909 Offline Pack`,source:`core`,sampleCount:r.length,totalBytes:r.reduce((e,t)=>e+t.bytes,0),sounds:n.map(e=>e.sound),createdAt:i,updatedAt:i};return await B.transaction(`rw`,B.sampleBanks,B.sampleBlobs,async()=>{await B.sampleBlobs.bulkPut(r),await B.sampleBanks.put(a)}),a}var Le=`strudel-ai-dsp-meter`,Re=`
class StrudelDspMeterProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._quanta = 0;
    this._lastTimestamp = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this._accumJitter = 0;
    this._accumPeakSq = 0;
    this._smoothedLoad = 0;
  }

  process(inputs) {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const dt = now - this._lastTimestamp;
    this._lastTimestamp = now;

    const idealMs = (128 / sampleRate) * 1000;
    const jitterRatio = Math.max(0, (dt - idealMs) / Math.max(0.5, idealMs));
    this._accumJitter += Math.min(1, jitterRatio);

    let sumSq = 0;
    let count = 0;
    const input = inputs[0];
    if (input && input.length > 0) {
      for (let ch = 0; ch < input.length; ch++) {
        const channel = input[ch];
        for (let i = 0; i < channel.length; i++) {
          const s = channel[i];
          sumSq += s * s;
          count++;
        }
      }
    }
    const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
    this._accumPeakSq += Math.min(1, rms * 1.4);
    this._quanta++;

    if (this._quanta >= 75) {
      const avgJitter = this._accumJitter / this._quanta;
      const avgActivity = this._accumPeakSq / this._quanta;
      const rawLoad = Math.min(99, Math.max(2, avgJitter * 48 + avgActivity * 26 + 3));
      this._smoothedLoad = this._smoothedLoad * 0.45 + rawLoad * 0.55;

      this.port.postMessage({
        dspLoadPercent: Math.round(this._smoothedLoad),
        rms: avgActivity,
      });

      this._quanta = 0;
      this._accumJitter = 0;
      this._accumPeakSq = 0;
    }

    return true;
  }
}

registerProcessor('${Le}', StrudelDspMeterProcessor);
`,ze=new class{loadedContexts=new WeakSet;workletNode=null;silentSink=null;async attach(e,t){if(e.audioWorklet&&typeof AudioWorkletNode<`u`)try{if(!this.loadedContexts.has(e)){let t=new Blob([Re],{type:`text/javascript`}),n=URL.createObjectURL(t);try{await e.audioWorklet.addModule(n),this.loadedContexts.add(e)}finally{URL.revokeObjectURL(n)}}this.workletNode?.disconnect(),this.silentSink?.disconnect();let n=new AudioWorkletNode(e,Le,{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2]}),r=e.createGain();r.gain.value=0,t.connect(n),n.connect(r),r.connect(e.destination),n.port.onmessage=e=>{let t=typeof e.data?.dspLoadPercent==`number`?e.data.dspLoadPercent:0,n=performance.memory,r=typeof n?.usedJSHeapSize==`number`?Math.round(n.usedJSHeapSize/1048576):Math.round(ke.sizeBytes/1048576)||null;P.telemetry.update(e=>({...e,dspLoadPercent:t,heapMb:r}))},this.workletNode=n,this.silentSink=r}catch(e){console.warn(`[dspTelemetry] AudioWorklet unavailable, telemetry degraded gracefully:`,e)}}},Be=`strudel-ai-beat-repeat`,Ve=`
class StrudelBeatRepeatProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    const maxLen = Math.max(4096, Math.ceil(sampleRate * 2.5));
    this._maxLen = maxLen;
    this._bufL = new Float32Array(maxLen);
    this._bufR = new Float32Array(maxLen);
    this._writeIdx = 0;
    this._captureStart = 0;
    this._readOffset = 0;
    this._loopSamples = 1024;
    this._stutterGate = 1.0;
    this._active = false;
    this._wetMix = 0.0;

    this.port.onmessage = (ev) => {
      const msg = ev.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'engage') {
        const clamped = Math.max(128, Math.min(this._maxLen - 128, Math.round(msg.loopSamples || 1024)));
        this._loopSamples = clamped;
        this._stutterGate = typeof msg.stutterGate === 'number' ? Math.max(0.15, Math.min(1, msg.stutterGate)) : 1.0;
        this._captureStart = (this._writeIdx - clamped + this._maxLen) % this._maxLen;
        this._readOffset = 0;
        this._active = true;
      } else if (msg.type === 'updateLoop') {
        const clamped = Math.max(128, Math.min(this._maxLen - 128, Math.round(msg.loopSamples || 1024)));
        this._loopSamples = clamped;
        if (typeof msg.stutterGate === 'number') {
          this._stutterGate = Math.max(0.15, Math.min(1, msg.stutterGate));
        }
        if (this._readOffset >= clamped) {
          this._readOffset = this._readOffset % clamped;
        }
      } else if (msg.type === 'release') {
        this._active = false;
      }
    };
  }

  process(inputs, outputs) {
    const input = inputs[0];
    const output = outputs[0];
    if (!output || output.length === 0) return true;

    const outL = output[0];
    const outR = output[1] || outL;
    const inL = input && input[0] ? input[0] : null;
    const inR = input && input[1] ? input[1] : inL;
    const blockSize = outL.length;
    const maxLen = this._maxLen;
    const fadeStep = 1 / 32;

    for (let i = 0; i < blockSize; i++) {
      const sL = inL ? inL[i] : 0;
      const sR = inR ? inR[i] : 0;

      // Always record live input so engaging a pad repeats the most recent audio slice
      this._bufL[this._writeIdx] = sL;
      this._bufR[this._writeIdx] = sR;
      this._writeIdx = (this._writeIdx + 1) % maxLen;

      if (this._active && this._wetMix < 1) {
        this._wetMix = Math.min(1, this._wetMix + fadeStep);
      } else if (!this._active && this._wetMix > 0) {
        this._wetMix = Math.max(0, this._wetMix - fadeStep);
      }

      if (this._wetMix <= 0 && !this._active) {
        outL[i] = sL;
        if (outR !== outL) outR[i] = sR;
        continue;
      }

      const readIdx = (this._captureStart + this._readOffset) % maxLen;
      let wetEnv = 1.0;
      const activeEnd = Math.max(48, Math.floor(this._loopSamples * this._stutterGate));
      if (this._readOffset >= activeEnd) {
        wetEnv = 0.0;
      } else if (this._readOffset < 24) {
        wetEnv = this._readOffset / 24;
      } else if (this._readOffset > activeEnd - 24) {
        wetEnv = (activeEnd - this._readOffset) / 24;
      }

      const dryMix = 1 - this._wetMix;
      const wetGain = wetEnv * this._wetMix;
      outL[i] = sL * dryMix + this._bufL[readIdx] * wetGain;
      if (outR !== outL) {
        outR[i] = sR * dryMix + this._bufR[readIdx] * wetGain;
      }

      this._readOffset++;
      if (this._readOffset >= this._loopSamples) {
        this._readOffset = 0;
      }
    }

    return true;
  }
}

registerProcessor('${Be}', StrudelBeatRepeatProcessor);
`,He={"roll-8":{beats:.5,gate:1},"roll-16":{beats:.25,gate:1},"stutter-24":{beats:1/6,gate:.82},"stutter-32":{beats:.125,gate:.72}},V=new class{activeMode=N(null);loadedContexts=new WeakSet;workletNode=null;currentContext=null;async attach(e,t){if(e.audioWorklet&&typeof AudioWorkletNode<`u`)try{if(!this.loadedContexts.has(e)){let t=new Blob([Ve],{type:`text/javascript`}),n=URL.createObjectURL(t);try{await e.audioWorklet.addModule(n),this.loadedContexts.add(e)}finally{URL.revokeObjectURL(n)}}if(this.workletNode&&this.currentContext===e)return;this.workletNode?.disconnect();let n=new AudioWorkletNode(e,Be,{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2]});t.output.channelMerger.disconnect(),t.output.channelMerger.connect(n),n.connect(t.output.destinationGain),this.workletNode=n,this.currentContext=e}catch(e){console.warn(`[punchInFx] Beat-Repeat AudioWorklet unavailable, keeping dry bus:`,e);try{t.output.channelMerger.connect(t.output.destinationGain)}catch{}}}engage(e,t){let n=He[e],r=this.currentContext?.sampleRate??48e3,i=Math.round(60/Math.max(40,t)*n.beats*r);this.activeMode.set(e),this.workletNode?.port.postMessage({type:`engage`,loopSamples:i,stutterGate:n.gate})}updateBpm(e){let t=this.activeMode.value;if(!t)return;let n=He[t],r=this.currentContext?.sampleRate??48e3,i=Math.round(60/Math.max(40,e)*n.beats*r);this.workletNode?.port.postMessage({type:`updateLoop`,loopSamples:i,stutterGate:n.gate})}release(e){e&&this.activeMode.value!==e||this.activeMode.value!==null&&(this.activeMode.set(null),this.workletNode?.port.postMessage({type:`release`}))}};async function Ue(e){if(!await B.sampleBanks.get(e))return[];let t=await B.sampleBlobs.where(`bankId`).equals(e).toArray(),n=new Map;for(let e of t){let t=n.get(e.soundName)??[];t[e.index]=e.key,n.set(e.soundName,t)}let r=[];for(let[t,i]of n.entries()){let n=i.filter(Boolean);if(!n.length)continue;let a=(e,t,n,r,i)=>{if(e.currentTime>n+.08){i();return}let a=e.createBufferSource();a.buffer=t;let o=typeof r.speed==`number`&&r.speed!==0?Math.abs(r.speed):1;a.playbackRate.setValueAtTime(o,n);let s=e.createGain(),c=Math.min(typeof r.duration==`number`&&r.clip?r.duration:t.duration/o,t.duration/o);return s.gain.setValueAtTime(1,n),s.gain.setValueAtTime(1,Math.max(n,n+c-.008)),s.gain.linearRampToValueAtTime(1e-4,n+c+.01),a.connect(s),b(a,()=>{a.disconnect(),s.disconnect(),i()}),a.start(n),a.stop(n+c+.02),{node:s,stop:e=>{try{a.stop(e)}catch{}}}},o=(e,t,r)=>{let i=s(),o=typeof t.n==`number`?t.n:0,c=(Math.floor(o)%n.length+n.length)%n.length,l=n[c],u=ke.getSync(l);return u?a(i,u,e,t,r):ke.getDecoded(l,i).then(n=>{if(!n)r();else return a(i,n,e,t,r)})},l=`${e}_${t}`;c(l,o,{type:`dexie-sample`,bankId:e,soundName:t}),r.push(l),e!==`core909`&&p(t)||c(t,o,{type:`dexie-sample`,bankId:e,soundName:t,bareAlias:!0})}return r}function We(e){let t={...g.get()},n=!1;for(let[r,i]of Object.entries(t))i?.data?.bankId===e&&(delete t[r],n=!0);n&&g.set(t)}async function Ge(){let e=await B.sampleBanks.toArray(),t=[];for(let n of e)await Ue(n.id),t.push(n.id);return t}async function Ke(e,t){let n=await B.sampleBlobs.where(`[bankId+soundName]`).equals([e,t]).first();if(!n)return!1;await v();let r=s();r.state===`suspended`&&await r.resume();let i=await ke.getDecoded(n.key,r);if(!i)return!1;let a=r.createBufferSource();a.buffer=i;let o=r.createGain();return o.gain.value=.75,a.connect(o),o.connect(r.destination),b(a,()=>{a.disconnect(),o.disconnect()}),a.start(),!0}var qe=/\.(wav|mp3|ogg|flac|webm|m4a|aac)$/i,Je={wav:`audio/wav`,mp3:`audio/mpeg`,ogg:`audio/ogg`,flac:`audio/flac`,webm:`audio/webm`,m4a:`audio/mp4`,aac:`audio/aac`};function H(e){return e.trim().toLowerCase().replace(/[_\s/\\]+/g,`-`).replace(/[^a-z0-9-]/g,``).replace(/-+/g,`-`).replace(/^-|-$/g,``)||`custom-bank`}function Ye(e){return e.trim().toLowerCase().replace(/[^a-z0-9]+/g,``)||`sample`}function Xe(e){return Je[e.split(`.`).pop()?.toLowerCase()??`wav`]??`audio/wav`}function Ze(e){return qe.test(e.trim())}function Qe(e,t){let n=e.replace(/\\/g,`/`).split(`/`).map(e=>e.trim()).filter(Boolean);if(n.length>=2){let e=n[n.length-2];if(!t||e.toLowerCase()!==t.toLowerCase())return Ye(e)}let r=(n[n.length-1]??`sample.wav`).replace(qe,``);return Ye(r.replace(/[-_.\s]*\d+$/,``)||r)}function $e(e){let t=e.trim();if(t.startsWith(`github:`)){let e=t.slice(7).replace(/^\/+|\/+$/g,``).split(`/`).filter(Boolean);if(e.length<2)throw Error(`Formato GitHub inválido. Usa github:usuario/repositorio o github:usuario/repo/rama`);let[n,r,i=`main`,...a]=e,o=a.length?`${a.join(`/`)}/`:``;return{manifestUrl:`https://raw.githubusercontent.com/${n}/${r}/${i}/${o.endsWith(`.json`)?o.slice(0,-1):`${o}strudel.json`}`,suggestedBankId:H(r)}}let n=new URL(t),r=n.pathname.replace(/\/+$/,``),i=r.split(`/`).filter(Boolean).pop()??`remote-bank`;if(r.endsWith(`.json`)){let e=r.split(`/`).filter(Boolean).slice(-2,-1)[0]??`remote-bank`;return{manifestUrl:n.toString(),suggestedBankId:H(i===`strudel.json`?e:i.replace(/\.json$/i,``))}}return n.pathname=`${r}/strudel.json`,{manifestUrl:n.toString(),suggestedBankId:H(i)}}function et(e,t,n=16){let r=typeof e._base==`string`?e._base.trim():``,i=r?new URL(r.endsWith(`/`)?r:`${r}/`,t).toString():new URL(`./`,t).toString(),a=[];for(let[t,r]of Object.entries(e)){if(t.startsWith(`_`))continue;let e=Ye(t);if(!e)continue;let o=[];typeof r==`string`?o=[r]:Array.isArray(r)?o=r.filter(e=>typeof e==`string`):r&&typeof r==`object`&&(o=Object.values(r).filter(e=>typeof e==`string`)),o.slice(0,Math.max(1,n)).forEach((t,n)=>{let r=new URL(t,i).toString();a.push({soundName:e,index:n,url:r})})}return a}var tt=`core808`;function nt(e=44100){let t=Math.floor(e*.68),n=new Float32Array(t),r=0;for(let i=0;i<t;i++){let t=i/e,a=48+95*Math.exp(-t*28);r+=2*Math.PI*a/e;let o=Math.exp(-t*4.2),s=t<.004?(1-t/.004)*.25:0;n[i]=Math.tanh((Math.sin(r)*o+s)*1.3)}return n}function rt(e=44100){let t=Math.floor(e*.24),n=new Float32Array(t),r=0x51f2a3b4,i=()=>(r=r*1664525+0x3c6ef35f>>>0,r/0xffffffff*2-1);for(let r=0;r<t;r++){let t=r/e,a=(Math.sin(2*Math.PI*180*t)+.6*Math.sin(2*Math.PI*332*t))*Math.exp(-t*22),o=i()*Math.exp(-t*17)*.65;n[r]=Math.tanh((a*.65+o)*1.25)}return n}function it(e=44100){let t=Math.floor(e*.28),n=new Float32Array(t);for(let r=0;r<t;r++){let t=r/e,i=Math.sign(Math.sin(2*Math.PI*540*t)),a=Math.sign(Math.sin(2*Math.PI*800*t)),o=Math.exp(-t*14)*.7+Math.exp(-t*5.5)*.25;n[r]=Math.tanh((i+a)*.35*o)}return n}function at(e,t=44100){let n=Math.floor(t*.34),r=new Float32Array(n),i=0;for(let a=0;a<n;a++){let n=a/t,o=e*(1+.55*Math.exp(-n*22));i+=2*Math.PI*o/t,r[a]=Math.tanh(Math.sin(i)*Math.exp(-n*8.5)*1.15)}return r}function ot(e,t,n=44100){let r=Math.floor(n*e),i=new Float32Array(r),a=[243,367,451,612,735,918],o=0;for(let e=0;e<r;e++){let r=e/n,s=0;for(let e of a)s+=Math.sign(Math.sin(2*Math.PI*e*r));s/=a.length;let c=s-o*.88;o=s,i[e]=Math.tanh(c*Math.exp(-r*t)*.9)}return i}var U=new class{banks=N([]);async refresh(){let e=await B.sampleBanks.orderBy(`id`).toArray();return this.banks.set(e),e}getBankIds(){let e=this.banks.value.map(e=>e.id);return e.length?e:[Fe]}async saveAndMountBank(e){let t=H(e.bankId);if(!e.items.length)throw Error(`No se encontraron archivos de audio válidos para el banco.`);let n=new Map,r=[],i=0;for(let a of e.items){let e=Ye(a.soundName),o=n.get(e)??0;n.set(e,o+1);let s=a.blob.size;i+=s,r.push({key:`${t}/${e}/${o}`,bankId:t,soundName:e,index:o,mimeType:a.mimeType||a.blob.type||`audio/wav`,bytes:s,blob:a.blob})}e.onProgress?.({phase:`persist`,current:r.length,total:r.length,bytes:i,label:`Guardando ${r.length} samples en IndexedDB (Dexie)...`});let a=Date.now(),o=await B.sampleBanks.get(t),s={id:t,name:e.name.trim()||t,source:e.source,manifestUrl:e.manifestUrl,sampleCount:r.length,totalBytes:i,sounds:Array.from(n.keys()).sort(),createdAt:o?.createdAt??a,updatedAt:a};return ke.evictPrefix(`${t}/`),We(t),await B.transaction(`rw`,B.sampleBanks,B.sampleBlobs,async()=>{await B.sampleBlobs.where(`bankId`).equals(t).delete(),await B.sampleBlobs.bulkPut(r),await B.sampleBanks.put(s)}),await Ue(t),await this.refresh(),e.onProgress?.({phase:`done`,current:r.length,total:r.length,bytes:i,label:`Banco "${t}" listo (${r.length} samples, ${s.sounds.join(`, `)}).`}),s}async installOffline808Bank(e){let t=44100,n=[{soundName:`bd`,pcm:nt(t)},{soundName:`sd`,pcm:rt(t)},{soundName:`hh`,pcm:ot(.065,48,t)},{soundName:`oh`,pcm:ot(.34,8.5,t)},{soundName:`cb`,pcm:it(t)},{soundName:`lt`,pcm:at(98,t)},{soundName:`ht`,pcm:at(165,t)}].map(e=>({soundName:e.soundName,blob:Ae(e.pcm,t),mimeType:`audio/wav`}));return this.saveAndMountBank({bankId:tt,name:`Core 808 Analog Pack`,source:`core`,items:n,onProgress:e})}async importFromUrl(e,t){let n=e.trim();if(!n)throw Error(`Introduce una URL strudel.json, un archivo .zip o github:usuario/repo.`);if(/\.zip(\?.*)?$/i.test(n)&&!n.startsWith(`github:`)){t?.onProgress?.({phase:`download`,current:0,total:1,bytes:0,label:`Descargando paquete .zip remoto...`});let e=await fetch(n);if(!e.ok)throw Error(`HTTP ${e.status} al descargar ${n}`);let r=await e.arrayBuffer(),i=new URL(n).pathname.split(`/`).pop()?.replace(/\.zip$/i,``)||`zip-bank`;return this.importFromZip(r,t?.bankId||i,`remote`,t?.onProgress)}let{manifestUrl:r,suggestedBankId:i}=$e(n),a=H(t?.bankId?.trim()||i);t?.onProgress?.({phase:`manifest`,current:0,total:1,bytes:0,label:`Leyendo manifiesto ${r}...`});let o=await fetch(r);if(!o.ok)throw Error(`No se pudo descargar strudel.json (HTTP ${o.status}). Verifica la URL y CORS.`);let s=et(await o.json(),r,t?.maxVariationsPerSound??8);if(!s.length)throw Error(`El manifiesto strudel.json no contiene entradas de audio válidas.`);let c=[],l=0,u=0,d=0,f=Math.min(6,s.length),p=async()=>{for(;d<s.length;){let e=d++,n=s[e],r=await fetch(n.url);if(r.ok){let e=await r.blob(),t=e.type||Xe(n.url);u+=e.size,c.push({soundName:n.soundName,index:n.index,blob:new Blob([e],{type:t}),mimeType:t})}l++,t?.onProgress?.({phase:`download`,current:l,total:s.length,bytes:u,label:`Descargando ${n.soundName} (${l}/${s.length})...`})}};if(await Promise.all(Array.from({length:f},()=>p())),!c.length)throw Error(`Ningún sample pudo descargarse desde el manifiesto remoto.`);return c.sort((e,t)=>e.soundName.localeCompare(t.soundName)||e.index-t.index),this.saveAndMountBank({bankId:a,name:t?.bankId?.trim()||i,source:`remote`,manifestUrl:r,items:c.map(e=>({soundName:e.soundName,blob:e.blob,mimeType:e.mimeType})),onProgress:t?.onProgress})}async importFromZip(e,t,n=`local-import`,r){let i=e instanceof Uint8Array?e:e instanceof Blob?new Uint8Array(await e.arrayBuffer()):new Uint8Array(e);r?.({phase:`extract`,current:0,total:1,bytes:i.byteLength,label:`Descomprimiendo archivo .zip en memoria...`});let a=O(i),o=Object.keys(a).filter(e=>!e.endsWith(`/`)&&!e.includes(`__MACOSX`)&&!e.split(`/`).pop()?.startsWith(`.`)),s=new Set(o.map(e=>e.split(`/`)[0]).filter((e,t)=>o[t].includes(`/`))),c=s.size===1?Array.from(s)[0]:void 0,l=[];for(let e of o){if(!Ze(e))continue;let t=a[e];if(!t||t.byteLength===0)continue;let n=Xe(e),r=Qe(e,c),i=new Uint8Array(t.byteLength);i.set(t),l.push({soundName:r,blob:new Blob([i.buffer],{type:n}),mimeType:n})}return this.saveAndMountBank({bankId:H(t||c||`zip-kit`),name:t||c||`ZIP Sample Kit`,source:n,items:l,onProgress:r})}async importFromFiles(e,t,n=`local-import`,r){let i=Array.from(e);if(!i.length)throw Error(`Selecciona o arrastra al menos un archivo de audio o .zip.`);if(i.length===1&&/\.zip$/i.test(i[0].name)){let e=t.trim()||i[0].name.replace(/\.zip$/i,``);return this.importFromZip(i[0],e,n,r)}let a=i[0].webkitRelativePath||``,o=a.includes(`/`)?a.split(`/`)[0]:void 0,s=t.trim()||o||`local-kit`,c=[];for(let e of i){if(!Ze(e.name))continue;let t=Qe(e.webkitRelativePath||e.name,o),n=e.type||Xe(e.name);c.push({soundName:t,blob:e,mimeType:n})}return this.saveAndMountBank({bankId:H(s),name:s,source:n,items:c,onProgress:r})}async deleteBank(e){if(e===`core909`)throw Error(`El banco base core909 forma parte del motor offline y no se puede eliminar.`);ke.evictPrefix(`${e}/`),We(e),await B.transaction(`rw`,B.sampleBanks,B.sampleBlobs,async()=>{await B.sampleBlobs.where(`bankId`).equals(e).delete(),await B.sampleBanks.delete(e)}),await this.refresh()}};function st(e){if(!e||typeof e!=`object`)return!1;let t=e;return typeof t.id==`string`&&/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(t.id)&&typeof t.label==`string`&&typeof t.min==`number`&&typeof t.max==`number`&&t.max>t.min&&typeof t.defaultValue==`number`&&(t.curve===`linear`||t.curve===`log`)}function ct(e){if(!e||typeof e!=`object`)throw Error(`El módulo del plugin debe exportar un objeto o factoría por defecto.`);let t=e;if(typeof t.id!=`string`||!t.id.trim())throw Error(`El plugin debe definir un "id" string no vacío.`);if(typeof t.name!=`string`||!t.name.trim())throw Error(`El plugin debe definir un "name" string no vacío.`);if(t.version=typeof t.version==`string`&&t.version.trim()?t.version.trim():`1.0.0`,t.type===`dsp-synth`){if(typeof t.soundName!=`string`||!/^[a-z0-9-]+$/i.test(t.soundName.trim()))throw Error(`Un plugin dsp-synth debe definir un "soundName" alfanumérico válido (ej. "supersaw").`);if(t.soundName=t.soundName.trim().toLowerCase(),!Array.isArray(t.params)||!t.params.every(st))throw Error(`Un plugin dsp-synth debe definir un array "params" con especificaciones válidas.`);if(typeof t.trigger!=`function`)throw Error(`Un plugin dsp-synth debe implementar el método trigger(time, value, onended, ctx).`);return t}if(t.type===`visual-cartridge`){if(t.renderer!==`canvas2d`&&t.renderer!==`webgl2`)throw Error(`Un plugin visual-cartridge debe especificar renderer: "canvas2d" | "webgl2".`);if(typeof t.mount!=`function`||typeof t.render!=`function`||typeof t.unmount!=`function`)throw Error(`Un plugin visual-cartridge debe implementar mount(), render() y unmount().`);if(t.params!==void 0&&(!Array.isArray(t.params)||!t.params.every(st)))throw Error(`La propiedad opcional "params" del cartucho visual contiene entradas inválidas.`);return t}throw Error(`Tipo de plugin desconocido. Usa type: "dsp-synth" o "visual-cartridge".`)}async function lt(e){let t=e.trim();if(!t)throw Error(`El código fuente del plugin está vacío.`);let n=`${t}\n//# sourceURL=strudel-dynamic-plugin-${Date.now()}-${Math.random().toString(36).slice(2,8)}.mjs`,r=null;if(typeof window<`u`&&typeof URL.createObjectURL==`function`){let e=new Blob([n],{type:`text/javascript`}),t=URL.createObjectURL(e);try{r=await import(t)}finally{URL.revokeObjectURL(t)}}else r=await import(`data:text/javascript;charset=utf-8,${encodeURIComponent(n)}`);let i=r?.default??r?.plugin??r?.createPlugin;return ct(typeof i==`function`?await i():i)}var ut=new WeakMap;function dt(e){let t=0x811c9dc5;for(let n=0;n<e.length;n++)t^=e.charCodeAt(n),t=Math.imul(t,16777619);return(t>>>0).toString(16)}async function ft(e,t,n){if(!n.trim()||!e.audioWorklet)return;let r=ut.get(e);r||(r=new Set,ut.set(e,r));let i=`${t}:${dt(n)}`;if(r.has(i))return;let a=new Blob([n],{type:`application/javascript`}),o=URL.createObjectURL(a);try{await e.audioWorklet.addModule(o),r.add(i)}finally{URL.revokeObjectURL(o)}}async function pt(e){if(e&&e.byteLength!==0)return WebAssembly.compile(e)}function mt(e){let t={},i=Object.getPrototypeOf(n);for(let n of e){let e=n.id.trim();if(e&&/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(e)&&!(u(e)||e in i))try{Object.assign(t,S(e))}catch{}}return Object.keys(t).length>0&&r(t),t}var ht=new class{active=new Map;onFaultCallback;setFaultHandler(e){this.onFaultCallback=e}getActivePlugins(){return Array.from(this.active.values()).filter(e=>!e.faultReason).map(e=>e.plugin)}getBySoundName(e){let t=e.trim().toLowerCase();for(let e of this.active.values())if(!e.faultReason&&e.plugin.soundName.toLowerCase()===t)return e.plugin}async registerDspPlugin(e,t){this.active.has(e.id)&&this.unregisterDspPlugin(e.id),mt(e.params);let n=t?.wasmBinary,r=t?.workletCode,i=await pt(n),a=new WeakSet,o=null,l=async t=>{a.has(t)||(o||=(async()=>{r&&await ft(t,e.id,r),await e.init?.({audioContext:t,wasmBinary:n,wasmModule:i}),a.add(t)})().finally(()=>{o=null}),await o)},u={plugin:e,workletCode:r,wasmBinary:n};this.active.set(e.id,u);let d=t=>{let n=t instanceof Error?t.message:String(t);u.faultReason=n,this.unregisterDspPlugin(e.id),this.onFaultCallback?.(e.id,n)};c(e.soundName,(t,o,c)=>{if(u.faultReason){c();return}let f=s(),p=()=>{try{return e.trigger(t,o,c,{audioContext:f,wasmBinary:n,wasmModule:i})}catch(e){c(),d(e);return}};return a.has(f)||!r&&!e.init?(a.add(f),p()):l(f).then(()=>p()).catch(e=>{c(),d(e)})},{type:`dsp-synth`,pluginId:e.id,soundName:e.soundName})}unregisterDspPlugin(e){let t=this.active.get(e);if(!t)return;try{t.plugin.dispose?.()}catch{}let n={...g.get()},r=t.plugin.soundName.toLowerCase();n[r]?.data?.pluginId===e&&(delete n[r],g.set(n)),this.active.delete(e)}},gt=[{id:`lpf`,label:`303 CUTOFF`,min:80,max:9e3,defaultValue:900,curve:`log`,unit:`Hz`},{id:`resonance`,label:`303 RESO`,min:.7,max:20,defaultValue:8,curve:`linear`,unit:`Q`},{id:`decay`,label:`ENV DECAY`,min:.04,max:1.4,defaultValue:.22,curve:`log`,unit:`s`},{id:`accent`,label:`303 ACCENT`,min:0,max:1,defaultValue:.5,curve:`linear`,unit:``}];function _t(e=3.2,t=256){let n=new Float32Array(new ArrayBuffer(t*4));for(let r=0;r<t;r++){let i=r*2/t-1;n[r]=Math.tanh(i*e)}return n}var vt=_t(2.8);function yt(e){if(typeof e.freq==`number`&&Number.isFinite(e.freq))return e.freq;if(typeof e.note==`number`&&Number.isFinite(e.note))return 440*2**((e.note-69)/12);if(typeof e.note==`string`){let t=/^([a-gA-G])([#b]?)(-?\d)$/.exec(e.note.trim());if(t){let e={c:0,d:2,e:4,f:5,g:7,a:9,b:11}[t[1].toLowerCase()]??0,n=t[2]===`#`?1:t[2]===`b`?-1:0;return 440*2**(((Number(t[3])+1)*12+e+n-69)/12)}}return 110}function bt(){mt(gt),c(`acid303`,(e,t,n)=>{let r=s(),i=yt(t),a=typeof t.duration==`number`?Math.max(.05,t.duration):.25,o=typeof t.lpf==`number`?t.lpf:typeof t.cutoff==`number`?t.cutoff:900,c=typeof t.resonance==`number`?t.resonance:typeof t.lpq==`number`?t.lpq:8,l=typeof t.decay==`number`?Math.max(.03,t.decay):.22,u=typeof t.accent==`number`?Math.min(1,Math.max(0,t.accent)):.5,d=r.createOscillator();d.type=u>.72?`square`:`sawtooth`,d.frequency.setValueAtTime(i,e);let f=r.createBiquadFilter(),p=r.createBiquadFilter();f.type=`lowpass`,p.type=`lowpass`;let m=Math.max(80,Math.min(14e3,o)),h=Math.min(16e3,m*(2.2+u*2.8)),g=Math.max(.7,Math.min(22,c*.75));f.Q.setValueAtTime(g,e),p.Q.setValueAtTime(g*.6,e),f.frequency.setValueAtTime(h,e),f.frequency.exponentialRampToValueAtTime(m,e+l),p.frequency.setValueAtTime(h,e),p.frequency.exponentialRampToValueAtTime(m,e+l);let _=r.createWaveShaper();_.curve=vt,_.oversample=`2x`;let v=r.createGain(),y=e+a+.04;return v.gain.setValueAtTime(1e-4,e),v.gain.linearRampToValueAtTime(.42+u*.18,e+.006),v.gain.exponentialRampToValueAtTime(.14,e+Math.min(a,l)),v.gain.exponentialRampToValueAtTime(1e-4,y),d.connect(f),f.connect(p),p.connect(_),_.connect(v),b(d,()=>{d.disconnect(),f.disconnect(),p.disconnect(),_.disconnect(),v.disconnect(),n()}),d.start(e),d.stop(y+.015),{node:v,stop:e=>{try{d.stop(e)}catch{}}}},{type:`dsp-synth`,pluginId:`builtin:acid303`})}var xt={keys:`PIANO / KEYS / ORGAN`,bass:`BASS`,guitar:`GUITAR / ETHNIC`,strings:`STRINGS / CHOIR`,"brass-wind":`BRASS / WIND`,"synth-lead":`SYNTH LEAD`,"synth-pad":`SYNTH PAD`,"perc-fx":`PERC / FX`};function St(e){let t=e.toLowerCase();return t.startsWith(`gm_lead_`)?`synth-lead`:t.startsWith(`gm_pad_`)?`synth-pad`:t.startsWith(`gm_fx_`)?`perc-fx`:t.includes(`bass`)&&!t.includes(`bassoon`)&&!t.includes(`contrabass`)?`bass`:t.includes(`piano`)||t.includes(`harpsichord`)||t.includes(`clavinet`)||t.includes(`celesta`)||t.includes(`organ`)||t.includes(`accordion`)||t.includes(`harmonica`)||t.includes(`bandoneon`)?`keys`:t.includes(`guitar`)&&!t.includes(`fret_noise`)||t.includes(`sitar`)||t.includes(`banjo`)||t.includes(`shamisen`)||t.includes(`koto`)||t.includes(`dulcimer`)?`guitar`:t.includes(`violin`)||t.includes(`viola`)||t.includes(`cello`)||t.includes(`contrabass`)||t.includes(`string`)||t.includes(`harp`)||t.includes(`choir`)||t.includes(`voice_oohs`)||t.includes(`orchestra_hit`)||t.includes(`fiddle`)?`strings`:t.includes(`trumpet`)||t.includes(`trombone`)||t.includes(`tuba`)||t.includes(`horn`)||t.includes(`brass`)||t.includes(`sax`)||t.includes(`oboe`)||t.includes(`bassoon`)||t.includes(`clarinet`)||t.includes(`piccolo`)||t.includes(`flute`)||t.includes(`recorder`)||t.includes(`bottle`)||t.includes(`shakuhachi`)||t.includes(`whistle`)||t.includes(`ocarina`)||t.includes(`bagpipe`)||t.includes(`shanai`)?`brass-wind`:`perc-fx`}function Ct(e){return e.replace(/^gm_/,``).split(`_`).map(e=>e?e[0].toUpperCase()+e.slice(1):``).join(` `)}var wt=N([]),Tt=!1;function Et(){Tt||=(_(),!0);let e=g.get(),t=[];for(let[n,r]of Object.entries(e)){if(r?.data?.type!==`soundfont`)continue;let e=Array.isArray(r.data.fonts)?r.data.fonts:[];t.push({name:n,label:Ct(n),family:St(n),variations:e.length,defaultFont:e[0]??``})}return wt.set(t),t}async function Dt(e,t=`c4`){let n=(wt.value.length?wt.value:Et()).find(t=>t.name===e);if(!n||!n.defaultFont)return!1;await v();let r=s();r.state===`suspended`&&await r.resume();let i=await y(n.defaultFont,{note:t},r),a=r.createGain(),o=r.currentTime;return a.gain.setValueAtTime(1e-4,o),a.gain.linearRampToValueAtTime(.45,o+.015),a.gain.setValueAtTime(.42,o+.45),a.gain.exponentialRampToValueAtTime(1e-4,o+.72),i.connect(a),a.connect(r.destination),b(i,()=>{i.disconnect(),a.disconnect()}),i.start(o),i.stop(o+.75),!0}var W=new class{plugins=N([]);loadedInstances=new Map;errors=new Map;tftHost=null;onFaultNotice;constructor(){ht.setFaultHandler((e,t)=>{this.errors.set(e,t),B.plugins.update(e,{enabled:!1}).then(()=>this.emitSnapshot()),this.onFaultNotice?.(`Fault Guard DSP: plugin "${e}" desactivado tras excepción (${t}).`)})}attachTftHost(e){this.tftHost=e;for(let e of this.loadedInstances.values())e.type===`visual-cartridge`&&this.tftHost.registerCartridge(e)}setFaultNoticeHandler(e){this.onFaultNotice=e}async restoreFromDexie(){let e=await B.plugins.toArray();for(let t of e)if(t.enabled)try{await this.activateRecord(t,!1)}catch(e){let n=e instanceof Error?e.message:String(e);this.errors.set(t.id,n)}await this.emitSnapshot()}async installOrUpdateFromSource(e){let t=await lt(e.entryCode),n=e.enabled??!0,r=Date.now(),i={id:t.id,type:t.type,name:t.name,version:t.version,source:e.source,enabled:n,entryCode:e.entryCode,workletCode:e.workletCode,wasmBinary:e.wasmBinary,updatedAt:r};return await B.plugins.put(i),this.errors.delete(t.id),n?await this.mountPluginInstance(t,i,e.autoSelectVisual??!1):this.unmountPluginInstance(t.id,t.type),await this.emitSnapshot(),t}async setPluginEnabled(e,t){let n=await B.plugins.get(e);n&&(n.enabled=t,n.updatedAt=Date.now(),await B.plugins.put(n),t?(this.errors.delete(e),await this.activateRecord(n,n.type===`visual-cartridge`)):this.unmountPluginInstance(n.id,n.type),await this.emitSnapshot())}async removePlugin(e){let t=await B.plugins.get(e);t&&(this.unmountPluginInstance(t.id,t.type),await B.plugins.delete(e)),this.errors.delete(e),await this.emitSnapshot()}getActiveDspSynthSummaries(){let e=[{id:`builtin:acid303`,name:`Acid 303 Bassline (Built-in)`,soundName:`acid303`,params:gt}];for(let t of ht.getActivePlugins())e.push({id:t.id,name:t.name,soundName:t.soundName,params:t.params});return e}getDspSynthBySoundName(e){let t=e.trim().toLowerCase();if(t===`acid303`)return{id:`builtin:acid303`,name:`Acid 303`,soundName:`acid303`,params:gt};let n=ht.getBySoundName(t);return n?{id:n.id,name:n.name,soundName:n.soundName,params:n.params}:null}async activateRecord(e,t){let n=await lt(e.entryCode);await this.mountPluginInstance(n,e,t)}async mountPluginInstance(e,t,n){if(this.loadedInstances.set(e.id,e),e.type===`dsp-synth`)await ht.registerDspPlugin(e,{workletCode:t.workletCode,wasmBinary:t.wasmBinary});else if(e.type===`visual-cartridge`){let t=e;this.tftHost?.registerCartridge(t),n&&this.tftHost?.selectCartridge(t.id)}}unmountPluginInstance(e,t){t===`dsp-synth`?ht.unregisterDspPlugin(e):t===`visual-cartridge`&&this.tftHost?.unregisterCartridge(e),this.loadedInstances.delete(e)}async emitSnapshot(){let e=[{id:`builtin:acid303`,type:`dsp-synth`,name:`Acid 303 Bassline`,version:`1.0.0`,author:`Strudel AI`,soundName:`acid303`,params:gt,source:`builtin`,enabled:!0,updatedAt:0},{id:`builtin:tft-groovebox`,type:`visual-cartridge`,name:`GROOVEBOX TFT (4-VIEW)`,version:`1.0.0`,author:`Strudel AI`,renderer:`canvas2d`,params:[],source:`builtin`,enabled:!0,updatedAt:0},{id:`builtin:spectrum-matrix`,type:`visual-cartridge`,name:`SPECTRUM + STEM MATRIX`,version:`1.0.0`,author:`Strudel AI`,renderer:`canvas2d`,params:[],source:`builtin`,enabled:!0,updatedAt:0}],t=await B.plugins.toArray();t.sort((e,t)=>t.updatedAt-e.updatedAt);let n=t.map(e=>{let t=this.loadedInstances.get(e.id);return{id:e.id,type:e.type,name:t?.name??e.name,version:t?.version??e.version,author:t?.author,soundName:t?.type===`dsp-synth`?t.soundName:void 0,renderer:t?.type===`visual-cartridge`?t.renderer:void 0,params:t?.params??[],source:e.source,enabled:e.enabled,error:this.errors.get(e.id),updatedAt:e.updatedAt}}),r=[...e,...n];return this.plugins.set(r),r}};function Ot(e){let t=e.trim();if(!t)return t;let n;try{n=w(t,{ecmaVersion:2022,allowAwaitOutsideFunction:!0})}catch{return t}let r=Array.isArray(n.body)?n.body:[];if(!r.length)return t;let i=[];for(let e of r){if(e.type===`LabeledStatement`&&e.body&&!Array.isArray(e.body)&&e.body.type===`ExpressionStatement`&&e.body.expression){let n=e.body,r=n.expression,a=[];for(;r&&r.type===`CallExpression`&&r.callee?.type===`MemberExpression`&&!r.callee.computed&&r.callee.property;){let e=`.`+t.slice(r.callee.property.start,r.end).trim();a.push(e),r=r.callee.object}if(r&&a.length>0){let o=t.slice(e.start,n.start).trim(),s=t.slice(r.start,r.end).trim();a.reverse(),i.push(`${o} ${s}\n  ${a.join(`
  `)}`);continue}}i.push(t.slice(e.start,e.end).trim())}return i.join(`

`)}function kt(e,t,n,r){let i=Ot(t.trim()),a=R(e),o=n.startsWith(`$`)?n:`$${n}`,s=a.find(e=>e.id===o);if(s&&(r===`mutate`||r===`generate`)){let t=e.split(`
`),n=t.slice(0,s.lineStart-1),r=t.slice(s.lineEnd);return[...n,i,...r].join(`
`).replace(/\n{3,}/g,`

`).trim()}return e.trim()?`${e.trim()}\n\n${i}`:i}function At(e,t){let n=e.split(`
`),r=[];for(let e=0;e<n.length;e++){let i=e+1,a=n[e],o=a.trim();if(!o){r.push({line:i,indentRatio:0,lengthRatio:0,color:`#334155`});continue}let s=a.length-a.trimStart().length,c=Math.min(.5,s/64),l=Math.min(1,Math.max(.08,o.length/64)),u=`#64748b`;if(o.startsWith(`//`))u=`#475569`;else{let e=t.find(e=>i>=e.lineStart&&i<=e.lineEnd);e&&(u=e.color)}r.push({line:i,indentRatio:c,lengthRatio:l,color:u})}return r}function jt(e){if(!Number.isFinite(e))return`0`;let t=Math.abs(e);return String(t>=100?Math.round(e):Number(t>=10?e.toFixed(1):e.toFixed(3)))}function Mt(e,t,n,r,i){let a=t.startsWith(`$`)?t:`$${t}`,o=R(e).find(e=>e.id===a);if(!o)return{code:e,injectedNewBinding:!1};let s=Te(e,a).get(n);if(s?.kind===`macro`)return{code:e,injectedNewBinding:!1,boundMacroId:s.macroId};let c=jt(i);if(s?.kind===`knob`){let t=`knob("${s.knobKey}", ${c})`;return{code:e.slice(0,s.argStart)+t+e.slice(s.argEnd),injectedNewBinding:!1}}let l=`knob("${r}", ${c})`;if(s)return{code:e.slice(0,s.argStart)+l+e.slice(s.argEnd),injectedNewBinding:!0};let u=`\n  .${n}(${l})`;return{code:e.slice(0,o.exprEnd)+u+e.slice(o.exprEnd),injectedNewBinding:!0}}function Nt(e){let t=!1,n=[];for(let r=0;r<16;r++){let i=!!e[r];i&&(t=!0),n.push(i?`x`:`~`)}return t?n.join(` `):`~`}function Pt(e,t,n){let r=t.startsWith(`$`)?t:`$${t}`,i=R(e).find(e=>e.id===r);if(!i)return e;let a=Nt(n),o=Te(e,r).get(`struct`);if(o)return e.slice(0,o.argStart)+`"${a}"`+e.slice(o.argEnd);let s=`\n  .struct("${a}")`;return e.slice(0,i.exprEnd)+s+e.slice(i.exprEnd)}function Ft(){let e={};for(let t=1;t<=4;t++)for(let n=0;n<=4;n++)t!==n+1&&Object.assign(e,S(`fmi${t}${n}`,`fm${t}${n}`));return e}var It=[`cascade`,`dual-stack`,`branch`,`parallel`],Lt={cascade:`ALG 1 · CASCADE (4→3→2→1)`,"dual-stack":`ALG 2 · DUAL (2→1 + 4→3)`,branch:`ALG 3 · BRANCH (4+3→2→1)`,parallel:`ALG 4 · PARALLEL (1+2+3+4)`},Rt=new Set([`fm2`,`fmi2`,`fm3`,`fmi3`,`fm4`,`fmi4`,`fm20`,`fmi20`,`fm30`,`fmi30`,`fm40`,`fmi40`,`fm42`,`fmi42`,`fm31`,`fmi31`,`fm41`,`fmi41`]);function G(e,t,n){for(let r of t){let t=e.get(r);if(t)return t.kind===`macro`?{value:L.getScaled(t.macroId,n),present:!0}:t.kind===`knob`?{value:L.getScaled(t.knobKey,t.fallbackValue),present:!0}:t.kind===`literal`?{value:t.literalValue,present:!0}:{value:n,present:!0}}return{value:n,present:!1}}function zt(e,t,n){return n===`ratio`?t===1?`fmh`:`fmh${t}`:t===1?`fm`:t===2?e===`parallel`?`fm20`:`fm2`:t===3?e===`parallel`||e===`dual-stack`?`fm30`:`fm3`:e===`parallel`?`fm40`:e===`branch`?`fm42`:`fm4`}function Bt(e,t){let n=t?Te(e,t):new Map,r=n.has(`fm20`)||n.has(`fmi20`),i=n.has(`fm30`)||n.has(`fmi30`),a=n.has(`fm40`)||n.has(`fmi40`),o=n.has(`fm42`)||n.has(`fmi42`),s=`cascade`;r&&i&&a?s=`parallel`:o?s=`branch`:i&&(s=`dual-stack`);let c=G(n,[`fm`,`fm1`,`fmi`,`fmi1`],0),l=r?G(n,[`fm20`,`fmi20`],0):G(n,[`fm2`,`fmi2`],0),u=i?G(n,[`fm30`,`fmi30`],0):G(n,[`fm3`,`fmi3`],0),d=a?G(n,[`fm40`,`fmi40`],0):o?G(n,[`fm42`,`fmi42`],0):G(n,[`fm4`,`fmi4`],0),f=G(n,[`fmh`,`fmh1`],1),p=G(n,[`fmh2`],2),m=G(n,[`fmh3`],3),h=G(n,[`fmh4`],4),g=G(n,[`fmdecay`,`fmdecay1`,`fmdec`],.25),_=G(n,[`fmdecay2`,`fmdec2`],.2),v=G(n,[`fmdecay3`,`fmdec3`],.2),y=G(n,[`fmdecay4`,`fmdec4`],.18),b=[{id:1,ratio:f.value,index:c.value,decay:g.value,active:c.value>.01},{id:2,ratio:p.value,index:l.value,decay:_.value,active:l.value>.01},{id:3,ratio:m.value,index:u.value,decay:v.value,active:u.value>.01},{id:4,ratio:h.value,index:d.value,decay:y.value,active:d.value>.01}],x;return x=s===`parallel`?[{fromOp:1,toOp:0,amount:c.value},{fromOp:2,toOp:0,amount:l.value},{fromOp:3,toOp:0,amount:u.value},{fromOp:4,toOp:0,amount:d.value}]:s===`dual-stack`?[{fromOp:2,toOp:1,amount:l.value},{fromOp:1,toOp:0,amount:c.value},{fromOp:4,toOp:3,amount:d.value},{fromOp:3,toOp:0,amount:u.value}]:s===`branch`?[{fromOp:4,toOp:2,amount:d.value},{fromOp:3,toOp:2,amount:u.value},{fromOp:2,toOp:1,amount:l.value},{fromOp:1,toOp:0,amount:c.value}]:[{fromOp:4,toOp:3,amount:d.value},{fromOp:3,toOp:2,amount:u.value},{fromOp:2,toOp:1,amount:l.value},{fromOp:1,toOp:0,amount:c.value}],{algorithmId:s,algorithmLabel:Lt[s],operators:b,edges:x}}function Vt(e){let t=e.trim(),n;try{n=w(t,{ecmaVersion:2022,allowAwaitOutsideFunction:!0})}catch{return t}let r=Array.isArray(n.body)?n.body[0]:void 0;if(!r||r.type!==`LabeledStatement`||!r.body||Array.isArray(r.body)||r.body.type!==`ExpressionStatement`||!r.body.expression)return t;let i=r.body,a=i.expression,o=[];for(;a&&a.type===`CallExpression`&&a.callee?.type===`MemberExpression`&&!a.callee.computed&&a.callee.property;){let e=a.callee.property.name??``;Rt.has(e)||o.push(`.`+t.slice(a.callee.property.start,a.end).trim()),a=a.callee.object}if(!a)return t;let s=t.slice(r.start,i.start).trim(),c=t.slice(a.start,a.end).trim();return o.reverse(),o.length>0?`${s} ${c}\n  ${o.join(`
  `)}`:`${s} ${c}`}function Ht(e,t,n){let r=t.startsWith(`$`)?t:`$${t}`,i=R(e).find(e=>e.id===r);if(!i)return e;let a=r.replace(/^\$/,``),o=Vt(e.slice(i.stmtStart,i.stmtEnd));for(let e of{cascade:[{method:`fm`,val:2.5},{method:`fm2`,val:1.8},{method:`fm3`,val:1.2},{method:`fm4`,val:.8},{method:`fmh`,val:1},{method:`fmh2`,val:2},{method:`fmh3`,val:3},{method:`fmh4`,val:4}],"dual-stack":[{method:`fm`,val:2.4},{method:`fm2`,val:1.8},{method:`fm30`,val:2},{method:`fm4`,val:1.4},{method:`fmh`,val:1},{method:`fmh2`,val:2},{method:`fmh3`,val:1.5},{method:`fmh4`,val:3}],branch:[{method:`fm`,val:2.5},{method:`fm2`,val:1.8},{method:`fm3`,val:1.3},{method:`fm42`,val:1.5},{method:`fmh`,val:1},{method:`fmh2`,val:2},{method:`fmh3`,val:3},{method:`fmh4`,val:4}],parallel:[{method:`fm`,val:2.2},{method:`fm20`,val:1.6},{method:`fm30`,val:1.2},{method:`fm40`,val:.9},{method:`fmh`,val:1},{method:`fmh2`,val:2},{method:`fmh3`,val:3},{method:`fmh4`,val:5}]}[n]){let t=`${a}.${e.method}`;L.setScaled(t,e.val),o=Mt(o,r,e.method,t,e.val).code}return o=Ot(o),kt(e,o,r,`mutate`)}async function Ut(t){let r=new Uint8Array(16);if(!t.trim())return r;try{let i=Object.getPrototypeOf(n),o=typeof i.p==`function`,s=i.p;o||(i.p=function(){return this});try{let{pattern:n}=await a(t,E,{emitMiniLocations:!1,emitWidgets:!1});if(e(n)){let e=n.queryArc(0,1);for(let t of e){if(!t.hasOnset())continue;let e=((t.whole?t.whole.begin.valueOf():t.part.begin.valueOf())%1+1)%1,n=Math.min(15,Math.max(0,Math.floor(e*16+1e-6)));r[n]=1}}}finally{o||(s===void 0?delete i.p:i.p=s)}}catch{}return r}var Wt=class{bounds=new Float32Array(64);render(e,t,n,r,i,a,o){e.save();let s=4*o,c=3.5*o,l=(Math.max(32,i-s*2)-c*15)/16,u=11*o,d=r+u,f=Math.max(12*o,a-u-2*o);e.font=`600 ${Math.round(8*o)}px monospace`,e.textAlign=`center`;for(let i=0;i<16;i++){let a=n+s+i*(l+c),p=t.isPlaying&&t.step16===i,m=t.stepMask16[i]===1,h=i*4;this.bounds[h]=a/o,this.bounds[h+1]=r/o,this.bounds[h+2]=l/o,this.bounds[h+3]=(u+f)/o,e.fillStyle=p?`#67e8f9`:m?`#fbbf24`:i%4==0?`#94a3b8`:`#475569`,e.fillText(String(i+1),a+l*.5,r+8.5*o),e.beginPath(),e.roundRect(a,d,l,f,3*o),p?(e.fillStyle=`#22d3ee`,e.shadowColor=`#22d3ee`,e.shadowBlur=9*o,e.fill(),e.shadowBlur=0,e.strokeStyle=`#cffafe`,e.lineWidth=1.2*o,e.stroke(),e.strokeStyle=`#083344`,e.lineWidth=1.2*o,e.beginPath(),e.moveTo(a+l*.5,d+2*o),e.lineTo(a+l*.5,d+f-2*o),e.stroke()):m?(e.fillStyle=`#f59e0b`,e.shadowColor=`rgba(245, 158, 11, 0.55)`,e.shadowBlur=7*o,e.fill(),e.shadowBlur=0,e.strokeStyle=`#fde68a`,e.lineWidth=o,e.stroke()):(e.fillStyle=i%4==0?`#151c28`:`#0f141e`,e.fill(),e.strokeStyle=`#263144`,e.lineWidth=o,e.stroke())}e.restore()}hitTest(e,t){for(let n=0;n<16;n++){let r=n*4;if(e>=this.bounds[r]&&e<=this.bounds[r]+this.bounds[r+2]&&t>=this.bounds[r+1]&&t<=this.bounds[r+1]+this.bounds[r+3])return n}return-1}},K=new class{replInstance=null;initialized=!1;scopeReady=!1;parsedStems=[];async ensureScopeReady(){this.scopeReady||=(await r(x,C,T,h,{loadSoundfont:d,setSoundfontUrl:m},this.createControlBridgeScope()),!0)}createControlBridgeScope(){let e={knob:(e,n=.5)=>t(()=>L.getScaled(e,n))};for(let n of F)e[n.id]=t(()=>L.getScaled(n.id,n.defaultValue));return Object.assign(e,Ft()),e}async init(){if(this.initialized){let e=s();e.state===`suspended`&&await e.resume();return}await this.ensureScopeReady(),await v();let e=s();e.state===`suspended`&&await e.resume(),o(),bt(),Et(),await Ie(),await U.refresh(),await Ge(),await W.restoreFromDexie(),z.ensureMasterTap(),await V.attach(e,f()),await ze.attach(e,f().output.destinationGain),this.replInstance=l({getTime:()=>s().currentTime,onSchedule:i,transpiler:E,onEvalError:e=>{P.evalError.set(e?.message??String(e))},onToggle:e=>{e?P.transport.set(`playing`):P.transport.value===`playing`&&P.transport.set(`stopped`)}}),this.setBpm(P.bpm.value),this.initialized=!0}async evaluate(e,t=!0){if(await this.init(),!this.replInstance)return!1;let n=R(e,P.stems.value);this.parsedStems=n,P.code.set(e),P.stems.set(n),n.length&&!n.some(e=>e.id===P.activeStemId.value)&&P.activeStemId.set(n[0].id);for(let e of n)z.ensureOrbitStrip(e.orbit,e.gain),z.setMuted(e.orbit,e.muted),z.setSolo(e.orbit,e.solo);let r=Ce(e,n);P.evalError.set(null);try{return await this.replInstance.evaluate(r,t),this.setBpm(P.bpm.value),t&&P.transport.set(`playing`),!this.replInstance.state.evalError}catch(e){return P.evalError.set(e instanceof Error?e.message:String(e)),!1}}async play(){await this.evaluate(P.code.value,!0)}stop(){this.replInstance?.stop(),P.transport.set(`stopped`)}pause(){this.replInstance?.pause(),P.transport.set(`paused`)}setBpm(e){let t=Math.max(40,Math.min(240,e));P.bpm.set(t),V.updateBpm(t),this.replInstance&&this.replInstance.setCps(t/240)}getCycle(){if(!this.replInstance||P.transport.value!==`playing`)return 0;try{return this.replInstance.scheduler.now()}catch{return 0}}getParsedStems(){return this.parsedStems}getRegisteredBankNames(){return U.getBankIds()}getRegisteredBankDetails(){let e=U.banks.value;return e.length?e.map(e=>({id:e.id,sounds:[...e.sounds],source:e.source})):[{id:`core909`,sounds:[`bd`,`sd`,`hh`,`oh`,`cp`],source:`core`}]}getRegisteredCustomSynths(){return W.getActiveDspSynthSummaries().map(e=>({soundName:e.soundName,name:e.name,params:e.params.map(e=>e.id)}))}async computeStemStepMask16(e){return e.trim()?(await this.ensureScopeReady(),Ut(e)):new Uint8Array(16)}},Gt=[{regex:/^\s*d\d+\s*\$/m,message:"Sintaxis de TidalCycles/Haskell (`d1 $`) no válida en Strudel JS. Usa `$pista: ...`."},{regex:/^\s*\$[a-zA-Z0-9_]+\s*=/m,message:"Asignación `$pista = ...` detectada. En Strudel las pistas etiquetadas usan dos puntos: `$pista: ...`."},{regex:/\.feedback\s*\(/,message:"Método `.feedback()` no existe en Strudel. Usa `.delayfeedback()` o `.dfb()`."},{regex:/\.s\(\s*["']fm:synth["']\s*\)/,message:'`.s("fm:synth")` no existe. Usa `.s("sine").fm(index).fmh(ratio)` o un sinte registrado.'},{regex:/\bs\(\s*["'][^"']*\b(?:hc|ho)\b[^"']*["']\s*\)/,message:"Los nombres de charles `hc`/`ho` no existen en el kit base. Usa `hh` y `oh`."},{regex:/\b(?:window|document|fetch|eval|Function|localStorage|sessionStorage|indexedDB|importScripts|XMLHttpRequest)\b/,message:`Identificador de navegador no permitido dentro de un patrón Strudel generado por IA.`}];function Kt(e){let t=e.trim(),n=/^```(?:js|javascript|strudel|ts|json)?\s*\n([\s\S]*?)\n```$/i.exec(t);return n?n[1].trim():t}async function qt(t,r){let i=Kt(t),o=[],s=[],c=0;if(!i)return{valid:!1,sanitizedCode:i,eventCount:0,errors:[`El código generado está vacío.`],warnings:s};for(let e of Gt)e.regex.test(i)&&o.push(e.message);if(o.length>0)return{valid:!1,sanitizedCode:i,eventCount:0,errors:o,warnings:s};try{E(i,{emitMiniLocations:!1,emitWidgets:!1})}catch(e){return o.push(`Error de sintaxis/transpilación: ${e instanceof Error?e.message:String(e)}`),{valid:!1,sanitizedCode:i,eventCount:0,errors:o,warnings:s}}let l=Ot(i);try{await r();let t=Object.getPrototypeOf(n),i=typeof t.p==`function`,u=t.p;i||(t.p=function(){return this});try{let{pattern:t}=await a(l,E,{emitMiniLocations:!1,emitWidgets:!1});e(t)?(c=t.queryArc(0,1).length,c===0&&s.push(`El patrón no generó eventos en el primer ciclo (0..1).`)):o.push(`La expresión evaluada no devolvió un Pattern válido de Strudel.`)}finally{i||(u===void 0?delete t.p:t.p=u)}}catch(e){o.push(`Error en dry-run de Strudel: ${e instanceof Error?e.message:String(e)}`)}return{valid:o.length===0,sanitizedCode:l,eventCount:c,errors:o,warnings:s}}var Jt=oe.theme({"&":{height:`100%`,maxHeight:`100%`,fontSize:`0.78rem`,backgroundColor:`#070a10`,color:`#e2e8f0`},"&.cm-focused":{outline:`none`},".cm-scroller":{overflow:`auto`,fontFamily:`var(--font-mono)`,lineHeight:`1.55`,scrollbarGutter:`stable`},".cm-content":{caretColor:`#22d3ee`,padding:`6px 0`},".cm-cursor, .cm-dropCursor":{borderLeftColor:`#22d3ee`,borderLeftWidth:`2px`},"&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection":{backgroundColor:`rgba(34, 211, 238, 0.18)`},".cm-activeLine":{backgroundColor:`rgba(34, 211, 238, 0.055)`},".cm-gutters":{backgroundColor:`#090d15`,borderRight:`1px solid #1d2432`,color:`#475569`,fontFamily:`var(--font-mono)`,fontSize:`0.68rem`,userSelect:`none`},".cm-activeLineGutter":{backgroundColor:`#111827`,color:`#22d3ee`},".cm-foldPlaceholder":{backgroundColor:`#161c27`,border:`1px solid #2a3345`,color:`#f59e0b`,borderRadius:`3px`,padding:`0 4px`,fontSize:`0.68rem`},".cm-tooltip.cm-tooltip-autocomplete":{backgroundColor:`#11161f`,border:`1px solid #2a3345`,borderRadius:`6px`,boxShadow:`0 8px 24px rgba(0, 0, 0, 0.65)`,fontFamily:`var(--font-mono)`,fontSize:`0.72rem`},".cm-tooltip-autocomplete ul li[aria-selected]":{backgroundColor:`rgba(34, 211, 238, 0.18)`,color:`#cffafe`}},{dark:!0}),Yt=pe.define([{tag:[M.string,M.special(M.string)],color:`#f59e0b`},{tag:M.number,color:`#34d399`},{tag:[M.keyword,M.operator,M.definitionKeyword],color:`#22d3ee`},{tag:[M.propertyName,M.function(M.propertyName)],color:`#a78bfa`},{tag:[M.function(M.variableName),M.variableName],color:`#e2e8f0`},{tag:M.labelName,color:`#22d3ee`,fontWeight:`700`},{tag:M.comment,color:`#64748b`,fontStyle:`italic`},{tag:[M.bool,M.null],color:`#fb7185`}]),Xt=[Jt,ie(Yt)],Zt=[{label:`s`,type:`function`,info:`Pattern de samples o sintes: s("bd sd")`},{label:`sound`,type:`function`,info:`Alias de s()`},{label:`note`,type:`function`,info:`Notas musicales: note("c3 e3 g3")`},{label:`n`,type:`function`,info:`Grados de escala o índices: n("0 2 4 7")`},{label:`scale`,type:`method`,info:`.scale("F:minor")`},{label:`bank`,type:`method`,info:`.bank("core909")`},{label:`struct`,type:`method`,info:`.struct("x ~ x x ~ x ~ x")`},{label:`euclid`,type:`method`,info:`.euclid(3, 8)`},{label:`lpf`,type:`method`,info:`Filtro paso bajo (Hz)`},{label:`hpf`,type:`method`,info:`Filtro paso alto (Hz)`},{label:`resonance`,type:`method`,info:`Resonancia Q del filtro`},{label:`decay`,type:`method`,info:`Decay en segundos`},{label:`gain`,type:`method`,info:`Ganancia por evento`},{label:`pan`,type:`method`,info:`Panorama estéreo (0..1)`},{label:`room`,type:`method`,info:`Envío a reverb (0..1)`},{label:`delay`,type:`method`,info:`Envío a delay (0..1)`},{label:`delayfeedback`,type:`method`,info:`Feedback de delay (0..0.95)`},{label:`fm`,type:`method`,info:`Índice de modulación FM`},{label:`fmh`,type:`method`,info:`Ratio armónico FM`},{label:`fmdecay`,type:`method`,info:`Decay de envolvente FM`},{label:`jux`,type:`method`,info:`.jux(rev)`},{label:`every`,type:`method`,info:`.every(4, x => x.rev())`},{label:`fast`,type:`method`,info:`.fast(2)`},{label:`slow`,type:`method`,info:`.slow(2)`},{label:`degradeBy`,type:`method`,info:`.degradeBy(0.25)`},{label:`sometimesBy`,type:`method`,info:`.sometimesBy(0.25, x => x.fast(2))`},{label:`off`,type:`method`,info:`.off(0.125, x => x.gain(0.5))`},{label:`loadSoundfont`,type:`function`,info:`Carga un archivo SoundFont2 (.sf2) externo`},{label:`soundfont`,type:`method`,info:`.soundfont(sf, presetIndex)`},{label:`acid303`,type:`constant`,info:`Motor DSP 303 integrado`},{label:`core909`,type:`constant`,info:`Banco offline 909 en Dexie`},{label:`sawtooth`,type:`constant`,info:`Oscilador diente de sierra`},{label:`sine`,type:`constant`,info:`Oscilador senoidal`},{label:`square`,type:`constant`,info:`Oscilador cuadrado`},{label:`triangle`,type:`constant`,info:`Oscilador triangular`},{label:`k1`,type:`variable`,info:`Macro vivo k1 (MORPH)`},{label:`k2`,type:`variable`,info:`Macro vivo k2 (TIMBRE)`},{label:`k3`,type:`variable`,info:`Macro vivo k3 (FM DEPTH)`},{label:`k4`,type:`variable`,info:`Macro vivo k4 (DECAY)`},{label:`k5`,type:`variable`,info:`Macro vivo k5 (CUTOFF)`},{label:`k6`,type:`variable`,info:`Macro vivo k6 (RESO)`},{label:`k7`,type:`variable`,info:`Macro vivo k7 (REVERB)`},{label:`k8`,type:`variable`,info:`Macro vivo k8 (DELAY)`}];function Qt(e){let t=e.matchBefore(/[\w$]+/);if(!t||t.from===t.to&&!e.explicit)return null;let n=[...Zt],r=new Set(n.map(e=>e.label));for(let e of wt.value)r.has(e.name)||(r.add(e.name),n.push({label:e.name,type:`constant`,info:`SoundFont GM: ${e.label} (${e.variations} variaciones via .n())`}));for(let e of U.banks.value)r.has(e.id)||(r.add(e.id),n.push({label:e.id,type:`constant`,info:`Banco Dexie (${e.sounds.slice(0,6).join(`, `)})`}));for(let e of W.getActiveDspSynthSummaries()){r.has(e.soundName)||(r.add(e.soundName),n.push({label:e.soundName,type:`constant`,info:`Plugin DSP activo: ${e.name}`}));for(let t of e.params)r.has(t.id)||(r.add(t.id),n.push({label:t.id,type:`method`,info:`Parámetro DSP (${e.soundName}): ${t.label}`}))}return{from:t.from,options:n,validFor:/^[\w$]*$/}}var $t=le({override:[Qt]}),en=class{callbacks;rail;strips=[];view=null;stems=[];constructor(e,t){this.callbacks=t,this.rail=e,this.rail.className=`relative min-w-[88px] w-[5.5rem] shrink-0 bg-chassis-950/95 border-r border-chassis-700 overflow-clip select-none`}attachView(e){this.view=e,this.rebuild(this.stems)}rebuild(e){if(this.stems=e,this.rail.innerHTML=``,this.strips=[],!this.view)return;let t=P.activeStemId.value,n=this.view.state.doc;for(let r of e){let e=Math.max(0,Math.min(n.length,r.stmtStart)),i=Math.max(e,Math.min(n.length,r.stmtEnd)),a=n.lineAt(e),o=i>a.to+1,s=o&&this.isRangeFolded(a.to,i),c=document.createElement(`div`),l=r.id===t;c.dataset.stemCard=r.id,c.className=`absolute inset-x-0.5 rounded bg-chassis-900/90 border transition-colors duration-100 flex items-stretch overflow-clip cursor-pointer `+(l?`border-cyan-400/70 bg-chassis-850`:`border-chassis-700/80 hover:border-slate-500`),c.style.borderRightWidth=`3px`,c.style.borderRightColor=r.color,l&&(c.style.boxShadow=`inset -2px 0 10px ${r.color}33`);let u=document.createElement(`div`);u.className=`flex gap-[2px] px-1 py-1 bg-chassis-950/80 shrink-0 items-end`;let d=()=>{let e=document.createElement(`div`);e.className=`w-[3px] h-full min-h-[12px] bg-chassis-800 rounded-full overflow-clip flex items-end`;let t=document.createElement(`div`);return t.className=`w-full rounded-full transition-[height] duration-75`,t.style.height=`0%`,t.style.background=`linear-gradient(to top, #10b981, ${r.color})`,e.appendChild(t),{track:e,fill:t}},f=d(),p=d();u.append(f.track,p.track);let m=document.createElement(`div`);m.className=`flex-1 min-w-0 px-1 py-0.5 flex flex-col justify-between`;let h=document.createElement(`div`);h.className=`flex items-center justify-between gap-0.5 font-mono text-[9px] leading-none`;let g=document.createElement(`span`);g.className=`truncate font-bold`,g.style.color=r.color,g.textContent=r.id;let _=document.createElement(`button`);_.type=`button`,_.dataset.stemFold=r.id,_.className=o?`text-[10px] leading-none text-slate-400 hover:text-cyan-300 px-0.5`:`hidden`,_.textContent=s?`▸`:`▾`,_.title=s?`Desplegar bloque`:`Colapsar bloque`,_.setAttribute(`aria-label`,`${s?`Desplegar`:`Colapsar`} ${r.id}`),_.addEventListener(`click`,e=>{e.stopPropagation(),this.toggleFold(a.to,i)}),h.append(g,_);let v=document.createElement(`div`);v.className=`flex items-center gap-0.5 font-mono text-[9px]`;let y=document.createElement(`button`);y.type=`button`,y.dataset.stemMute=r.id,y.textContent=`M`,y.title=`Mute ${r.id}`,y.className=`flex-1 rounded py-[1px] border text-center leading-tight `+(r.muted?`bg-rose-500/25 border-rose-500 text-rose-300 font-bold`:`bg-chassis-850 border-chassis-700 text-slate-400 hover:text-white`),y.addEventListener(`click`,e=>{e.stopPropagation(),this.callbacks.onToggleMute(r)});let b=document.createElement(`button`);b.type=`button`,b.dataset.stemSolo=r.id,b.textContent=`S`,b.title=`Solo ${r.id}`,b.className=`flex-1 rounded py-[1px] border text-center leading-tight `+(r.solo?`bg-amber-500/25 border-amber-400 text-amber-200 font-bold`:`bg-chassis-850 border-chassis-700 text-slate-400 hover:text-white`),b.addEventListener(`click`,e=>{e.stopPropagation(),this.callbacks.onToggleSolo(r)});let x=document.createElement(`button`);x.type=`button`,x.dataset.stemMutate=r.id,x.textContent=`✦`,x.title=`Mutar ${r.id} con IA`,x.className=`px-1 rounded py-[1px] border bg-chassis-850 border-chassis-700 text-cyan-300 hover:border-cyan-400 leading-tight`,x.addEventListener(`click`,e=>{e.stopPropagation(),this.callbacks.onMutateStem(r)}),v.append(y,b,x),m.append(h,v),c.append(u,m),c.addEventListener(`click`,()=>{this.callbacks.onFocusStem(r)}),this.rail.appendChild(c),this.strips.push({orbit:r.orbit,el:c,vuLeft:f.fill,vuRight:p.fill,foldBtn:_,stem:r,foldFrom:a.to,foldTo:i})}this.syncPositions()}syncPositions(){if(!this.view)return;let e=this.view.state.doc.length,t=this.view.scrollDOM.scrollTop;for(let n of this.strips){let r=Math.max(0,Math.min(e,n.stem.stmtStart)),i=Math.max(r,Math.min(e,n.stem.stmtEnd-1));try{let e=this.view.lineBlockAt(r),a=this.view.lineBlockAt(i),o=Math.round(e.top-t),s=Math.round(a.bottom-e.top),c=Math.max(24,s);n.el.style.top=`${o}px`,n.el.style.height=`${c}px`;let l=this.isRangeFolded(n.foldFrom,n.foldTo);n.foldBtn.textContent=l?`▸`:`▾`,n.foldBtn.title=l?`Desplegar bloque`:`Colapsar bloque`,n.foldBtn.setAttribute(`aria-label`,`${l?`Desplegar`:`Colapsar`} ${n.stem.id}`)}catch{}}}updateVuLevels(e){for(let t of this.strips){let n=e(t.orbit),r=Math.round(n*100),i=Math.round(Math.min(1,n*.94)*100);t.vuLeft.style.height=`${r}%`,t.vuRight.style.height=`${i}%`}}isRangeFolded(e,t){if(!this.view||t<=e)return!1;let n=!1;return re(this.view.state).between(e,t,()=>{n=!0}),n}toggleFold(e,t){if(!this.view||t<=e)return;let n=this.isRangeFolded(e,t);this.view.dispatch({effects:n?de.of({from:e,to:t}):ce.of({from:e,to:t})}),requestAnimationFrame(()=>this.syncPositions())}},tn=class{canvas;ctx;resizeObserver;view=null;stems=[];isDragging=!1;constructor(e){this.canvas=document.createElement(`canvas`),this.canvas.className=`w-full h-full cursor-pointer`,this.canvas.setAttribute(`aria-label`,`Minimapa de código`),e.appendChild(this.canvas),this.ctx=this.canvas.getContext(`2d`),this.resizeObserver=new ResizeObserver(()=>this.draw()),this.resizeObserver.observe(e),this.canvas.addEventListener(`pointerdown`,e=>{this.isDragging=!0,this.canvas.setPointerCapture(e.pointerId),this.scrollToPointer(e.clientY)}),this.canvas.addEventListener(`pointermove`,e=>{this.isDragging&&this.scrollToPointer(e.clientY)});let t=e=>{this.isDragging&&(this.isDragging=!1,this.canvas.releasePointerCapture?.(e.pointerId))};this.canvas.addEventListener(`pointerup`,t),this.canvas.addEventListener(`pointercancel`,t)}attachView(e){this.view=e,this.draw()}update(e){this.stems=e,this.draw()}draw(){if(!this.ctx||!this.view)return;let e=window.devicePixelRatio||1,t=this.canvas.clientWidth,n=this.canvas.clientHeight;if(t<=0||n<=0)return;let r=Math.floor(t*e),i=Math.floor(n*e);(this.canvas.width!==r||this.canvas.height!==i)&&(this.canvas.width=r,this.canvas.height=i);let a=this.ctx;a.fillStyle=`#070a10`,a.fillRect(0,0,r,i);let o=At(this.view.state.doc.toString(),this.stems),s=Math.max(2*e,Math.min(4*e,(i-8*e)/Math.max(1,o.length))),c=Math.max(1.5*e,s*.6),l=4*e,u=Math.max(4*e,r-l*2);for(let t=0;t<o.length;t++){let n=o[t];if(n.lengthRatio<=0)continue;let r=4*e+t*s;if(r>i)break;let d=l+n.indentRatio*u,f=Math.max(2*e,n.lengthRatio*(u-n.indentRatio*u));a.fillStyle=n.color,a.globalAlpha=.72,a.fillRect(d,r,f,c)}a.globalAlpha=1;let d=this.view.scrollDOM,f=Math.max(1,d.scrollHeight),p=Math.min(i,Math.max(i*.2,o.length*s)),m=d.scrollTop/f*p,h=Math.max(12*e,d.clientHeight/f*p);a.fillStyle=`rgba(34, 211, 238, 0.14)`,a.fillRect(0,m,r,h),a.strokeStyle=`rgba(34, 211, 238, 0.45)`,a.lineWidth=e,a.strokeRect(.5*e,m+.5*e,r-e,Math.max(4*e,h-e))}destroy(){this.resizeObserver.disconnect()}scrollToPointer(e){if(!this.view)return;let t=this.canvas.getBoundingClientRect();if(t.height<=0)return;let n=Math.max(0,Math.min(1,(e-t.top)/t.height)),r=this.view.scrollDOM;r.scrollTop=n*Math.max(0,r.scrollHeight-r.clientHeight),this.draw()}},nn=`$main: s("bd*4")
  .bank("core909")
  .gain(0.85)`;function rn(e,t){e.innerHTML=`
    <div class="flex items-center justify-between gap-2 flex-wrap">
      <div class="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-slate-400">
        <span>CONSOLA STRUDEL // CODEMIRROR 6</span>
        <span data-stem-count class="px-1.5 py-0.5 rounded bg-chassis-950 border border-chassis-700 text-cyan-300">4 STEMS</span>
        <span class="text-emerald-400 hidden md:inline">ORBITS AUTO</span>
      </div>
      <div class="flex items-center gap-1.5 font-mono text-[10px]">
        <button type="button" data-auto-eval class="hw-btn px-2 py-1 rounded text-slate-400" title="Auto-evaluar al editar (si pasa validación AST)">AUTO</button>
        <button type="button" data-run-code class="hw-btn px-2.5 py-1 rounded text-emerald-300 border-emerald-500/40" title="Evaluar (Ctrl+Enter)">▶ RUN</button>
        <button type="button" data-stop-code class="hw-btn px-2 py-1 rounded text-slate-300" title="Detener (Ctrl+.)">■ STOP</button>
        <button type="button" data-clear-code class="hw-btn px-2 py-1 rounded text-slate-300" title="Limpiar a plantilla mínima (deshacer con Ctrl+Z)">CLEAR</button>
        <button type="button" data-mute-all class="hw-btn px-2 py-1 rounded text-amber-300">MUTE ALL</button>
      </div>
    </div>

    <div data-error-banner class="hidden rounded px-2.5 py-1.5 bg-rose-950/70 border border-rose-500/50 font-mono text-[11px] text-rose-200 whitespace-pre-wrap"></div>

    <div class="hw-bezel rounded flex-1 min-h-0 flex overflow-clip">
      <div data-stem-gutter></div>
      <div data-cm-host class="flex-1 min-w-0 min-h-0 overflow-clip"></div>
      <div data-minimap-host class="hidden sm:block w-14 shrink-0 border-l border-chassis-700/80 bg-chassis-950"></div>
    </div>
  `;let n=e.querySelector(`[data-stem-count]`),r=e.querySelector(`[data-auto-eval]`),i=e.querySelector(`[data-mute-all]`),a=e.querySelector(`[data-error-banner]`),o=e.querySelector(`[data-stem-gutter]`),s=e.querySelector(`[data-cm-host]`),c=e.querySelector(`[data-minimap-host]`),l=R(P.code.value,P.stems.value),u=!1,d=!1,f,p,m=new tn(c),h=new en(o,{onFocusStem:e=>{P.activeStemId.set(e.id);let t=Math.max(0,Math.min(y.state.doc.length,e.stmtStart));y.dispatch({selection:{anchor:t},scrollIntoView:!0}),y.focus()},onToggleMute:e=>{let t=!e.muted;z.setMuted(e.orbit,t),P.stems.update(n=>n.map(n=>n.id===e.id?{...n,muted:t}:n))},onToggleSolo:e=>{let t=!e.solo;z.setSolo(e.orbit,t),P.stems.update(n=>n.map(n=>n.id===e.id?{...n,solo:t}:n))},onMutateStem:e=>{P.activeStemId.set(e.id),t.onMutateStem(e.id)}}),g=he.of((e,t)=>{let n=e.doc.lineAt(t),r=l.find(e=>e.lineStart===n.number&&e.stmtEnd>n.to+1);return r?{from:n.to,to:Math.min(e.doc.length,r.stmtEnd)}:null}),_=e=>{let t=R(e,P.stems.value);(t.length>0||!e.trim())&&P.stems.set(t)},v=e=>{u&&(window.clearTimeout(p),p=window.setTimeout(async()=>{(await qt(e,()=>K.ensureScopeReady())).valid&&t.onEvaluate(e)},550))},y=new oe({state:ne.create({doc:P.code.value,extensions:[_e(),se(),j(),ae(),ee(),me(),g,Xt,$t,ge.of([{key:`Mod-Enter`,run:()=>(t.onEvaluate(y.state.doc.toString()),!0)},{key:`Mod-.`,run:()=>(t.onStop(),!0)},{key:`Alt-Enter`,run:()=>{let e=P.activeStemId.value;return e&&t.onMutateStem(e),!0}},ue,...fe,...te]),oe.updateListener.of(e=>{if(e.docChanged){let t=e.state.doc.toString();P.code.set(t),window.clearTimeout(f),f=window.setTimeout(()=>_(t),90),v(t)}if(e.selectionSet&&!e.docChanged){let t=e.state.selection.main.head,n=we(l,t);n&&n.id!==P.activeStemId.value&&P.activeStemId.set(n.id)}(e.geometryChanged||e.viewportChanged)&&(h.syncPositions(),m.draw())})]}),parent:s});h.attachView(y),m.attachView(y);let b=()=>{h.syncPositions(),m.draw()};y.scrollDOM.addEventListener(`scroll`,b,{passive:!0});let x=P.activeStemId.subscribe(()=>{h.rebuild(l)}),S=P.stems.subscribe(e=>{l=e,n.textContent=`${e.length} STEM${e.length===1?``:`S`}`,h.rebuild(e),m.update(e)},!0);_(P.code.value),requestAnimationFrame(()=>{h.syncPositions(),m.draw()});let C=P.evalError.subscribe(e=>{e?(a.textContent=e,a.classList.remove(`hidden`)):a.classList.add(`hidden`),requestAnimationFrame(()=>{h.syncPositions(),m.draw()})});return e.querySelector(`[data-run-code]`).addEventListener(`click`,()=>{t.onEvaluate(y.state.doc.toString())}),e.querySelector(`[data-stop-code]`).addEventListener(`click`,()=>{t.onStop()}),e.querySelector(`[data-clear-code]`).addEventListener(`click`,()=>{y.dispatch({changes:{from:0,to:y.state.doc.length,insert:nn},selection:{anchor:0}}),y.focus()}),r.addEventListener(`click`,()=>{u=!u,r.className=u?`hw-btn px-2 py-1 rounded bg-cyan-500/20 border-cyan-400 text-cyan-200`:`hw-btn px-2 py-1 rounded text-slate-400`}),i.addEventListener(`click`,()=>{d=!d,i.classList.toggle(`border-rose-500`,d),i.classList.toggle(`text-rose-300`,d),t.onMuteAllToggle(d)}),{getCode(){return y.state.doc.toString()},setCode(e,t,n=!1){let r=y.state.doc.toString();if(r!==e){let t=Math.min(e.length,y.state.selection.main.head),i=y.scrollDOM.scrollTop;y.dispatch({changes:{from:0,to:r.length,insert:e},selection:n?{anchor:t}:void 0}),n&&(y.scrollDOM.scrollTop=i)}if(_(e),t&&!n){let e=l.find(e=>e.id===t);if(e){let t=Math.max(0,Math.min(y.state.doc.length,e.stmtStart));y.dispatch({selection:{anchor:t},scrollIntoView:!0})}}},updateVuMeters(){h.updateVuLevels(e=>z.readOrbitRms(e))},focus(){y.focus()},destroy(){window.clearTimeout(f),window.clearTimeout(p),y.scrollDOM.removeEventListener(`scroll`,b),x(),S(),C(),m.destroy(),y.destroy()}}}function an(e,t,n,r){let i=(r-90)*Math.PI/180;return{x:e+n*Math.cos(i),y:t+n*Math.sin(i)}}function on(e,t,n,r,i){if(i-r<=.5)return``;let a=an(e,t,n,r),o=an(e,t,n,i),s=i-r<=180?0:1;return`M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${n} ${n} 0 ${s} 1 ${o.x.toFixed(2)} ${o.y.toFixed(2)}`}function sn(e,t){let n=Math.abs(e);return n>=1e3?`${(e/1e3).toFixed(2)}k${t===`Hz`?``:t}`:n>=100?`${Math.round(e)}${t}`:n>=10?`${e.toFixed(1)}${t}`:`${e.toFixed(2)}${t}`}var cn=class{callbacks;element;spec;norm=.5;scaled=.5;bound=!1;dialEl;valueArcEl;pointerLineEl;ledDotEl;badgeEl;valueEl;labelEl;activePointerId=null;dragStartY=0;dragStartNorm=0;wheelTimer;constructor(e,t){this.callbacks=t,this.spec={...e},this.element=document.createElement(`div`),this.element.className=`hw-bezel rounded-md px-1.5 py-1 flex flex-col items-center justify-between gap-0.5 select-none min-w-0`;let n=document.createElement(`div`);n.className=`w-full flex items-center justify-between gap-1 px-0.5`,this.badgeEl=document.createElement(`span`),this.badgeEl.className=`font-mono text-[8px] px-1 rounded bg-chassis-850 text-slate-400 leading-tight truncate max-w-[3rem]`,this.ledDotEl=document.createElement(`span`),this.ledDotEl.className=`w-1.5 h-1.5 rounded-full shrink-0 transition-colors duration-150`,n.append(this.badgeEl,this.ledDotEl),this.dialEl=document.createElement(`div`),this.dialEl.className=`relative w-11 h-11 sm:w-12 sm:h-12 cursor-ns-resize touch-none focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400 rounded-full`,this.dialEl.setAttribute(`role`,`slider`),this.dialEl.setAttribute(`tabindex`,`0`);let r=on(32,32,24,-135,135);this.dialEl.innerHTML=`
      <svg viewBox="0 0 64 64" class="w-full h-full overflow-visible">
        <path d="${r}" fill="none" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round" />
        <path data-value-arc d="" fill="none" stroke="#22d3ee" stroke-width="4.5" stroke-linecap="round" />
        <circle cx="32" cy="32" r="17.5" fill="#121822" stroke="#334155" stroke-width="1.5" />
        <circle cx="32" cy="32" r="14" fill="#0d121a" />
        <line data-pointer x1="32" y1="32" x2="32" y2="19" stroke="#f8fafc" stroke-width="2.4" stroke-linecap="round" />
      </svg>
    `,this.valueArcEl=this.dialEl.querySelector(`[data-value-arc]`),this.pointerLineEl=this.dialEl.querySelector(`[data-pointer]`),this.valueEl=document.createElement(`div`),this.valueEl.className=`font-mono text-[9px] text-slate-200 tabular-nums leading-none`,this.labelEl=document.createElement(`div`),this.labelEl.className=`font-mono text-[9px] font-semibold uppercase tracking-wider text-slate-400 truncate max-w-full leading-tight`,this.element.append(n,this.dialEl,this.valueEl,this.labelEl),this.bindEvents(),this.configure(e)}configure(e){this.spec={...e},this.labelEl.textContent=e.label,this.dialEl.setAttribute(`aria-label`,e.label),this.dialEl.setAttribute(`aria-valuemin`,String(e.min)),this.dialEl.setAttribute(`aria-valuemax`,String(e.max)),this.valueArcEl.setAttribute(`stroke`,e.accentColor),this.valueArcEl.style.filter=`drop-shadow(0 0 4px ${e.accentColor}66)`,this.setValueFromScaled(e.defaultValue,!1,e.badgeText)}setValueFromScaled(e,t,n){this.bound=t;let r=Math.min(this.spec.max,Math.max(this.spec.min,e));this.scaled=r,this.norm=I(r,this.spec.min,this.spec.max,this.spec.curve),this.renderVisuals(n)}applyNorm(e){this.norm=Math.min(1,Math.max(0,e)),this.scaled=ye(this.norm,this.spec.min,this.spec.max,this.spec.curve),this.bound=!0,this.renderVisuals(),this.callbacks.onChange(this.norm,this.scaled)}renderVisuals(e){let t=-135+this.norm*270;this.valueArcEl.setAttribute(`d`,on(32,32,24,-135,t));let n=an(32,32,6,t),r=an(32,32,15,t);this.pointerLineEl.setAttribute(`x1`,n.x.toFixed(2)),this.pointerLineEl.setAttribute(`y1`,n.y.toFixed(2)),this.pointerLineEl.setAttribute(`x2`,r.x.toFixed(2)),this.pointerLineEl.setAttribute(`y2`,r.y.toFixed(2));let i=sn(this.scaled,this.spec.unit);this.valueEl.textContent=i,this.dialEl.setAttribute(`aria-valuenow`,String(Number(this.scaled.toFixed(3)))),this.dialEl.setAttribute(`aria-valuetext`,i);let a=e??this.spec.badgeText??``;this.badgeEl.textContent=a,this.badgeEl.classList.toggle(`invisible`,!a),this.bound?(this.ledDotEl.style.backgroundColor=this.spec.accentColor,this.ledDotEl.style.boxShadow=`0 0 6px ${this.spec.accentColor}`):(this.ledDotEl.style.backgroundColor=`#334155`,this.ledDotEl.style.boxShadow=`none`)}bindEvents(){this.dialEl.addEventListener(`pointerdown`,e=>{(e.button===0||e.pointerType!==`mouse`)&&(e.preventDefault(),this.activePointerId=e.pointerId,this.dragStartY=e.clientY,this.dragStartNorm=this.norm,this.dialEl.setPointerCapture(e.pointerId),this.dialEl.focus(),this.callbacks.onTurnStart?.())}),this.dialEl.addEventListener(`pointermove`,e=>{if(this.activePointerId!==e.pointerId)return;let t=e.shiftKey?650:130,n=(this.dragStartY-e.clientY)/t;this.applyNorm(this.dragStartNorm+n)});let e=e=>{this.activePointerId===e.pointerId&&(this.activePointerId=null,this.dialEl.releasePointerCapture?.(e.pointerId),this.callbacks.onTurnEnd?.(this.norm,this.scaled))};this.dialEl.addEventListener(`pointerup`,e),this.dialEl.addEventListener(`pointercancel`,e),this.dialEl.addEventListener(`dblclick`,()=>{this.callbacks.onTurnStart?.();let e=I(this.spec.defaultValue,this.spec.min,this.spec.max,this.spec.curve);this.applyNorm(e),this.callbacks.onTurnEnd?.(this.norm,this.scaled)}),this.dialEl.addEventListener(`wheel`,e=>{e.preventDefault();let t=e.shiftKey?.004:.02,n=e.deltaY<0?1:-1;this.callbacks.onTurnStart?.(),this.applyNorm(this.norm+n*t),window.clearTimeout(this.wheelTimer),this.wheelTimer=window.setTimeout(()=>{this.callbacks.onTurnEnd?.(this.norm,this.scaled)},180)},{passive:!1}),this.dialEl.addEventListener(`keydown`,e=>{let t=0;e.key===`ArrowUp`||e.key===`ArrowRight`?t=e.shiftKey?.005:.025:e.key===`ArrowDown`||e.key===`ArrowLeft`?t=-(e.shiftKey?.005:.025):e.key===`Home`?t=-1:e.key===`End`&&(t=1),t!==0&&(e.preventDefault(),this.callbacks.onTurnStart?.(),this.applyNorm(this.norm+t),this.callbacks.onTurnEnd?.(this.norm,this.scaled))})}},ln=1.2,un=class{callbacks;element;stem;activePointerId=null;headerBtn;trackEl;fillEl;capEl;vuFillEl;muteBtn;soloBtn;constructor(e,t,n){this.callbacks=n,this.stem=e,this.element=document.createElement(`div`),this.element.className=`hw-bezel rounded p-1.5 flex flex-col items-center justify-between gap-1 min-h-0 min-w-0 select-none`,this.headerBtn=document.createElement(`button`),this.headerBtn.type=`button`,this.headerBtn.className=`w-full font-mono text-[9px] font-bold tracking-wider truncate rounded py-0.5 border transition-colors`,this.headerBtn.addEventListener(`click`,()=>this.callbacks.onFocusStem(this.stem));let r=document.createElement(`div`);r.className=`w-full flex-1 min-h-[4.5rem] flex items-stretch justify-center gap-1.5 px-0.5`,this.trackEl=document.createElement(`div`),this.trackEl.className=`relative w-5 flex-1 bg-chassis-950 rounded border border-chassis-700 cursor-ns-resize touch-none flex items-end justify-center focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400`,this.trackEl.setAttribute(`role`,`slider`),this.trackEl.setAttribute(`tabindex`,`0`),this.trackEl.setAttribute(`aria-orientation`,`vertical`),this.trackEl.setAttribute(`aria-valuemin`,`0`),this.trackEl.setAttribute(`aria-valuemax`,`120`);let i=document.createElement(`div`);i.className=`absolute inset-y-1.5 w-[2px] bg-slate-800 rounded-full pointer-events-none`,this.fillEl=document.createElement(`div`),this.fillEl.className=`absolute bottom-1 w-1.5 rounded-full pointer-events-none opacity-85`,this.capEl=document.createElement(`div`),this.capEl.className=`absolute inset-x-0.5 h-3 -translate-y-1/2 rounded-sm bg-gradient-to-b from-slate-200 via-slate-400 to-slate-600 border border-slate-950 shadow pointer-events-none flex items-center justify-center`;let a=document.createElement(`span`);a.className=`w-3 h-[1.5px] bg-slate-950`,this.capEl.appendChild(a),this.trackEl.append(i,this.fillEl,this.capEl);let o=document.createElement(`div`);o.className=`w-2 bg-chassis-950 rounded-full border border-chassis-700 overflow-clip flex items-end p-[1px]`,this.vuFillEl=document.createElement(`div`),this.vuFillEl.className=`w-full rounded-full transition-[height] duration-75`,this.vuFillEl.style.height=`0%`,o.appendChild(this.vuFillEl),r.append(this.trackEl,o);let s=document.createElement(`div`);s.className=`grid grid-cols-2 gap-1 w-full font-mono text-[9px]`,this.muteBtn=document.createElement(`button`),this.muteBtn.type=`button`,this.muteBtn.textContent=`M`,this.muteBtn.addEventListener(`click`,()=>this.callbacks.onToggleMute(this.stem)),this.soloBtn=document.createElement(`button`),this.soloBtn.type=`button`,this.soloBtn.textContent=`S`,this.soloBtn.addEventListener(`click`,()=>this.callbacks.onToggleSolo(this.stem)),s.append(this.muteBtn,this.soloBtn),this.element.append(this.headerBtn,r,s),this.bindEvents(),this.updateStem(e,t)}get orbit(){return this.stem.orbit}updateStem(e,t){this.stem=e,this.headerBtn.textContent=e.label,this.headerBtn.style.color=e.color,this.headerBtn.className=`w-full font-mono text-[9px] font-bold tracking-wider truncate rounded py-0.5 border transition-colors `+(t?`bg-chassis-800 border-cyan-400/60`:`border-transparent hover:bg-chassis-850`),this.trackEl.setAttribute(`aria-label`,`Fader ${e.label}`),this.trackEl.dataset.channelFader=e.id,this.muteBtn.dataset.orbitMute=e.id,this.soloBtn.dataset.orbitSolo=e.id,this.muteBtn.className=`hw-btn rounded py-0.5 ${e.muted?`border-rose-500 bg-rose-500/20 text-rose-300 font-bold`:`text-slate-400`}`,this.soloBtn.className=`hw-btn rounded py-0.5 ${e.solo?`border-amber-400 bg-amber-500/20 text-amber-200 font-bold`:`text-slate-400`}`,this.fillEl.style.backgroundColor=e.color,this.fillEl.style.boxShadow=`0 0 8px ${e.color}66`,this.vuFillEl.style.background=`linear-gradient(to top, #10b981, ${e.color})`,this.renderGainPosition(e.gain)}updateVu(e){this.vuFillEl.style.height=`${Math.round(Math.min(1,Math.max(0,e))*100)}%`}renderGainPosition(e){let t=Math.min(1,Math.max(0,e/ln)),n=10+(1-t)*80,r=t*88;this.capEl.style.top=`${n.toFixed(1)}%`,this.fillEl.style.height=`${r.toFixed(1)}%`,this.trackEl.setAttribute(`aria-valuenow`,String(Math.round(e*100)))}setFromClientY(e){let t=this.trackEl.getBoundingClientRect();if(t.height<=0)return;let n=t.height*.08,r=Math.max(1,t.height-n*2),i=Math.min(1,Math.max(0,1-(e-t.top-n)/r)),a=Number((i*ln).toFixed(3));this.stem.gain=a,this.renderGainPosition(a),this.callbacks.onGainChange(this.stem,a)}bindEvents(){this.trackEl.addEventListener(`pointerdown`,e=>{(e.button===0||e.pointerType!==`mouse`)&&(e.preventDefault(),this.activePointerId=e.pointerId,this.trackEl.setPointerCapture(e.pointerId),this.trackEl.focus(),this.setFromClientY(e.clientY))}),this.trackEl.addEventListener(`pointermove`,e=>{this.activePointerId===e.pointerId&&this.setFromClientY(e.clientY)});let e=e=>{this.activePointerId===e.pointerId&&(this.activePointerId=null,this.trackEl.releasePointerCapture?.(e.pointerId))};this.trackEl.addEventListener(`pointerup`,e),this.trackEl.addEventListener(`pointercancel`,e),this.trackEl.addEventListener(`dblclick`,()=>{this.stem.gain=.85,this.renderGainPosition(.85),this.callbacks.onGainChange(this.stem,.85)}),this.trackEl.addEventListener(`wheel`,e=>{e.preventDefault();let t=(e.deltaY<0?1:-1)*(e.shiftKey?.01:.04),n=Math.min(ln,Math.max(0,this.stem.gain+t));this.stem.gain=n,this.renderGainPosition(n),this.callbacks.onGainChange(this.stem,n)},{passive:!1}),this.trackEl.addEventListener(`keydown`,e=>{let t=0;if(e.key===`ArrowUp`||e.key===`ArrowRight`?t=.05:(e.key===`ArrowDown`||e.key===`ArrowLeft`)&&(t=-.05),t===0)return;e.preventDefault();let n=Math.min(ln,Math.max(0,this.stem.gain+t));this.stem.gain=n,this.renderGainPosition(n),this.callbacks.onGainChange(this.stem,n)})}},q=class{config;element;active=!1;heldPointerId=null;heldByKey=!1;constructor(e){this.config=e,this.element=document.createElement(`button`),this.element.type=`button`,this.element.dataset.perfPad=e.id,this.element.className=`hw-btn rounded-md px-1 py-1.5 flex flex-col items-center justify-center gap-0.5 font-mono select-none touch-none transition-all duration-75 min-w-0`;let t=document.createElement(`span`);if(t.className=`text-[9px] font-bold tracking-wider leading-none truncate max-w-full`,t.textContent=e.label,this.element.appendChild(t),e.sublabel){let t=document.createElement(`span`);t.className=`text-[8px] text-slate-400 leading-none`,t.textContent=e.sublabel,this.element.appendChild(t)}this.bindEvents(),this.renderState()}setActive(e){this.active!==e&&(this.active=e,this.renderState())}renderState(){let e=this.config.accentColor;this.active?(this.element.style.borderColor=e,this.element.style.color=e,this.element.style.background=`linear-gradient(180deg, ${e}2e 0%, ${e}14 100%)`,this.element.style.boxShadow=`inset 0 1px 0 rgba(255,255,255,0.14), 0 0 12px ${e}55`,this.element.setAttribute(`aria-pressed`,`true`)):(this.element.style.borderColor=``,this.element.style.color=`#cbd5e1`,this.element.style.background=``,this.element.style.boxShadow=``,this.element.setAttribute(`aria-pressed`,`false`))}engageMomentary(){this.active||(this.active=!0,this.renderState(),this.config.onPress?.())}releaseMomentary(){(this.active||this.heldPointerId!==null||this.heldByKey)&&(this.heldPointerId=null,this.heldByKey=!1,this.active&&(this.active=!1,this.renderState(),this.config.onRelease?.()))}bindEvents(){if(this.config.mode===`toggle`){this.element.addEventListener(`click`,()=>{this.config.onToggle?.()});return}this.element.addEventListener(`pointerdown`,e=>{(e.button===0||e.pointerType!==`mouse`)&&(e.preventDefault(),this.heldPointerId=e.pointerId,this.element.setPointerCapture?.(e.pointerId),this.engageMomentary())});let e=e=>{this.heldPointerId===e.pointerId&&(this.element.releasePointerCapture?.(e.pointerId),this.releaseMomentary())};this.element.addEventListener(`pointerup`,e),this.element.addEventListener(`pointercancel`,e),this.element.addEventListener(`lostpointercapture`,()=>this.releaseMomentary()),this.element.addEventListener(`blur`,()=>this.releaseMomentary()),this.element.addEventListener(`keydown`,e=>{e.repeat||(e.key===` `||e.key===`Enter`)&&(e.preventDefault(),this.heldByKey=!0,this.engageMomentary())}),this.element.addEventListener(`keyup`,e=>{(e.key===` `||e.key===`Enter`)&&(e.preventDefault(),this.releaseMomentary())})}},dn={fx:[{method:`lpf`,label:`LPF CUT`,min:80,max:12e3,defaultValue:2200,curve:`log`,unit:`Hz`,accent:`amber`},{method:`hpf`,label:`HPF CUT`,min:20,max:4e3,defaultValue:40,curve:`log`,unit:`Hz`,accent:`cyan`},{method:`resonance`,label:`RESO Q`,min:.5,max:20,defaultValue:4,curve:`linear`,unit:`Q`,accent:`amber`},{method:`distort`,label:`DRIVE`,min:0,max:4,defaultValue:0,curve:`linear`,unit:``,accent:`cyan`},{method:`delay`,label:`DELAY`,min:0,max:.9,defaultValue:.25,curve:`linear`,unit:``,accent:`cyan`},{method:`delayfeedback`,label:`DELAY FB`,min:0,max:.92,defaultValue:.45,curve:`linear`,unit:``,accent:`cyan`},{method:`room`,label:`REVERB`,min:0,max:.95,defaultValue:.25,curve:`linear`,unit:``,accent:`cyan`},{method:`pan`,label:`PAN`,min:0,max:1,defaultValue:.5,curve:`linear`,unit:``,accent:`cyan`}],fm:[{method:`fm`,label:`FM DEPTH`,min:0,max:16,defaultValue:2.5,curve:`linear`,unit:``,accent:`cyan`},{method:`fmh`,label:`FM RATIO`,min:.25,max:8,defaultValue:2,curve:`linear`,unit:`x`,accent:`cyan`},{method:`fmdecay`,label:`FM DECAY`,min:.01,max:1.5,defaultValue:.2,curve:`log`,unit:`s`,accent:`amber`},{method:`fmattack`,label:`FM ATK`,min:.001,max:.5,defaultValue:.01,curve:`log`,unit:`s`,accent:`cyan`},{method:`attack`,label:`AMP ATK`,min:.001,max:.8,defaultValue:.005,curve:`log`,unit:`s`,accent:`cyan`},{method:`decay`,label:`AMP DEC`,min:.02,max:2,defaultValue:.25,curve:`log`,unit:`s`,accent:`amber`},{method:`sustain`,label:`AMP SUS`,min:0,max:1,defaultValue:.4,curve:`linear`,unit:``,accent:`cyan`},{method:`release`,label:`AMP REL`,min:.01,max:2,defaultValue:.12,curve:`log`,unit:`s`,accent:`cyan`}],matrix:[{method:`gain`,label:`GAIN`,min:0,max:1.4,defaultValue:.8,curve:`linear`,unit:``,accent:`amber`},{method:`speed`,label:`SPEED`,min:.25,max:2,defaultValue:1,curve:`linear`,unit:`x`,accent:`cyan`},{method:`crush`,label:`CRUSH`,min:2,max:16,defaultValue:16,curve:`linear`,unit:`b`,accent:`cyan`},{method:`coarse`,label:`COARSE`,min:1,max:24,defaultValue:1,curve:`linear`,unit:``,accent:`cyan`},{method:`phaser`,label:`PHASER`,min:0,max:8,defaultValue:0,curve:`linear`,unit:`Hz`,accent:`cyan`},{method:`vibrato`,label:`VIBRATO`,min:0,max:12,defaultValue:0,curve:`linear`,unit:`Hz`,accent:`cyan`},{method:`shape`,label:`SHAPE`,min:0,max:.95,defaultValue:0,curve:`linear`,unit:``,accent:`amber`},{method:`djf`,label:`DJ FILT`,min:0,max:1,defaultValue:.5,curve:`linear`,unit:``,accent:`amber`}]},fn=[{id:`macro`,label:`MACRO`},{id:`fx`,label:`FX`},{id:`fm`,label:`FM SYNTH`},{id:`matrix`,label:`MATRIX`}];function pn(e,t){e.className=`zone-rack hw-panel hw-screws rounded-lg p-2.5 grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-3 min-h-0 min-w-0`,e.innerHTML=`
    <!-- LEFT: 8 SVG Rotary Encoders + Contextual Bank Tabs -->
    <div class="flex flex-col justify-between gap-2 min-h-0 min-w-0">
      <div class="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-slate-400 pl-3">
        <span>ENCODERS // <strong data-rack-context class="text-cyan-300">MACRO (k1..k8)</strong></span>
        <span data-rack-stem-tag class="text-amber-300">$BASS</span>
      </div>

      <div data-encoder-grid class="grid grid-cols-4 gap-1.5 flex-1 content-center min-w-0"></div>

      <div data-rack-tabs class="grid grid-cols-4 gap-1.5 font-mono text-[10px]" role="tablist" aria-label="Bancos de controles del rack"></div>
    </div>

    <!-- RIGHT: 4 Vertical Faders + 2x4 / 1x4 Performance Pads -->
    <div class="flex flex-col justify-between gap-1.5 min-h-0 min-w-0 border-t lg:border-t-0 lg:border-l border-chassis-700 pt-2 lg:pt-0 lg:pl-3 pr-2">
      <div class="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-slate-400">
        <span>MIXER // ORBITS</span>
        <div class="flex items-center gap-1.5">
          <button type="button" data-bank-toggle class="hidden hw-btn px-1.5 py-0.5 rounded text-[9px] text-cyan-300">1-4</button>
          <span class="text-amber-300">0ms GAIN</span>
        </div>
      </div>

      <div data-fader-grid class="grid grid-cols-4 gap-1.5 flex-1 min-h-0"></div>

      <div class="flex flex-col gap-1 shrink-0">
        <div data-pad-row-1 class="grid grid-cols-4 gap-1.5"></div>
        <div data-pad-row-2 class="hidden lg:grid grid-cols-4 gap-1.5"></div>
        <div class="grid grid-cols-4 gap-1.5 text-center font-mono text-[8px] tracking-widest text-slate-500 uppercase">
          <span>MUTE</span>
          <span>SOLO</span>
          <span>ROLL</span>
          <span>STUTTER</span>
        </div>
      </div>
    </div>
  `;let n=e.querySelector(`[data-rack-context]`),r=e.querySelector(`[data-rack-stem-tag]`),i=e.querySelector(`[data-encoder-grid]`),a=e.querySelector(`[data-rack-tabs]`),o=e.querySelector(`[data-fader-grid]`),s=e.querySelector(`[data-bank-toggle]`),c=e.querySelector(`[data-pad-row-1]`),l=e.querySelector(`[data-pad-row-2]`),u=`macro`,d=0,f=!1,p=!1,m=``,h=Array.from({length:8},(e,t)=>({targetKind:`macro`,targetKey:`k${t+1}`,method:``,isKnobBound:!1,gestureInjected:!1})),g=()=>{let e=P.stems.value;return e.find(e=>e.id===P.activeStemId.value)??e[0]},_=[];for(let e=0;e<8;e++){let n=F[e],r=new cn({id:n.id,label:n.label,min:n.min,max:n.max,defaultValue:n.defaultValue,curve:n.curve,unit:n.unit,accentColor:n.accent===`amber`?`#f59e0b`:`#22d3ee`,badgeText:n.id.toUpperCase()},{onTurnStart:()=>{f=!0,h[e].gestureInjected=!1},onChange:(n,r)=>{let i=h[e];if(u===`macro`||i.targetKind===`macro`){L.setScaled(i.targetKey,r);return}let a=g();if(a&&(L.setScaled(i.targetKey,r),!i.gestureInjected&&!i.isKnobBound)){i.gestureInjected=!0;let e=Mt(t.getCode(),a.id,i.method,i.targetKey,r);e.injectedNewBinding&&(i.isKnobBound=!0,t.setCode(e.code,void 0,!0),P.transport.value===`playing`&&t.onHotSwap(e.code))}},onTurnEnd:(n,r)=>{f=!1;let i=h[e];if(u===`macro`||i.targetKind===`macro`||!i.isKnobBound)return;let a=g();if(!a)return;let o=t.getCode(),s=Mt(o,a.id,i.method,i.targetKey,r);s.code!==o&&t.setCode(s.code,void 0,!0)}});_.push(r),i.appendChild(r.element)}let v=new Map,y=()=>{for(let[e,t]of v.entries()){let n=e===u;t.setAttribute(`aria-selected`,String(n)),t.className=n?`hw-btn rounded py-1 border-cyan-400 bg-cyan-500/20 text-cyan-200 font-bold shadow-[0_0_8px_rgba(34,211,238,0.28)]`:`hw-btn rounded py-1 text-slate-400 hover:text-slate-200`}};for(let e of fn){let t=document.createElement(`button`);t.type=`button`,t.role=`tab`,t.dataset.rackTab=e.id,t.textContent=e.label,t.addEventListener(`click`,()=>{u=e.id,y(),b(!0)}),v.set(e.id,t),a.appendChild(t)}y();let b=e=>{if(f)return;let i=g(),a=i?i.id.toUpperCase():`NO STEM`,o=i?i.id.replace(/^\$/,``):`global`;r.textContent=a,r.style.color=i?.color??`#f59e0b`;let s=t.getCode(),c=R(s,P.stems.value),l=i?c.find(e=>e.id===i.id):void 0;if(u===`macro`){n.textContent=`MACRO (k1..k8)`;let t=new Set(l?.usedMacros??[]);for(let n=0;n<8;n++){let r=F[n];h[n]={targetKind:`macro`,targetKey:r.id,method:r.id,isKnobBound:t.has(r.id),gestureInjected:!1},e&&_[n].configure({id:r.id,label:r.label,min:r.min,max:r.max,defaultValue:r.defaultValue,curve:r.curve,unit:r.unit,accentColor:r.accent===`amber`?`#f59e0b`:`#22d3ee`,badgeText:r.id.toUpperCase()}),_[n].setValueFromScaled(L.getScaled(r.id,r.defaultValue),t.has(r.id),r.id.toUpperCase())}return}let d=fn.find(e=>e.id===u)?.label??u.toUpperCase(),p=[...dn[u]],v=`${u}:default`;if(u===`fm`&&i){let e=Ee(s,i.id),t=e?W.getDspSynthBySoundName(e):null;if(t&&t.params.length>0){let e=t.params.slice(0,8).map((e,t)=>({method:e.id,label:e.label,min:e.min,max:e.max,defaultValue:e.defaultValue,curve:e.curve,unit:e.unit??``,accent:t%2==0?`amber`:`cyan`})),r=new Set(e.map(e=>e.method));for(let t of dn.fm){if(e.length>=8)break;r.has(t.method)||(e.push(t),r.add(t.method))}p=e,v=`fm:dsp:${t.id}`,n.textContent=`DSP: ${t.soundName.toUpperCase()} // ${a}`}else n.textContent=`${d} // ${a}`}else n.textContent=`${d} // ${a}`;let y=e||v!==m;m=v;let b=i?Te(s,i.id):new Map;for(let e=0;e<8;e++){let t=p[e],n=b.get(t.method),r=`${o}.${t.method}`,a=i?.color??(t.accent===`amber`?`#f59e0b`:`#22d3ee`),s=`knob`,c=r,l=!1,u=!1,d=t.defaultValue,f=i?i.label:``;n?.kind===`macro`?(s=`macro`,c=n.macroId,d=L.getScaled(n.macroId,t.defaultValue),u=!0,f=n.macroId.toUpperCase()):n?.kind===`knob`?(c=n.knobKey,L.hasKey(n.knobKey)||L.setScaled(n.knobKey,n.fallbackValue),d=L.getScaled(n.knobKey,n.fallbackValue),l=!0,u=!0,f=`LIVE`):n?.kind===`literal`?(d=L.hasKey(r)?L.getScaled(r):n.literalValue,u=!0,f=`LIT`):n?.kind===`expression`?(d=L.hasKey(r)?L.getScaled(r):t.defaultValue,u=!0,f=`EXP`):(d=L.getScaled(r,t.defaultValue),u=!1,f=i?i.label:``),h[e]={targetKind:s,targetKey:c,method:t.method,isKnobBound:l,gestureInjected:!1},y&&_[e].configure({id:t.method,label:t.label,min:t.min,max:t.max,defaultValue:t.defaultValue,curve:t.curve,unit:t.unit,accentColor:a,badgeText:f}),_[e].setValueFromScaled(d,u,f)}},x=[],S=()=>{let e=P.stems.value,n=Math.max(1,Math.ceil(e.length/4));d>=n&&(d=0),s.classList.toggle(`hidden`,e.length<=4),s.textContent=d===0?`1-4`:`5-8`;let r=e.slice(d*4,d*4+4);o.innerHTML=``,x=[];for(let e of r){let n=new un(e,e.id===P.activeStemId.value,{onFocusStem:e=>t.onFocusStem(e),onGainChange:(e,t)=>{z.setGain(e.orbit,t)},onToggleMute:e=>{let t=!e.muted;z.setMuted(e.orbit,t),P.stems.update(n=>n.map(n=>n.id===e.id?{...n,muted:t}:n))},onToggleSolo:e=>{let t=!e.solo;z.setSolo(e.orbit,t),P.stems.update(n=>n.map(n=>n.id===e.id?{...n,solo:t}:n))}});x.push(n),o.appendChild(n.element)}};s.addEventListener(`click`,()=>{d=+(d===0),S()});let C=new q({id:`mute`,label:`MUTE`,mode:`toggle`,accentColor:`#f43f5e`,onToggle:()=>{let e=g();if(!e)return;let t=!e.muted;z.setMuted(e.orbit,t),P.stems.update(n=>n.map(n=>n.id===e.id?{...n,muted:t}:n))}}),w=new q({id:`solo`,label:`SOLO`,mode:`toggle`,accentColor:`#f59e0b`,onToggle:()=>{let e=g();if(!e)return;let t=!e.solo;z.setSolo(e.orbit,t),P.stems.update(n=>n.map(n=>n.id===e.id?{...n,solo:t}:n))}}),T=new q({id:`roll-16`,label:`ROLL`,sublabel:`1/16`,mode:`momentary`,accentColor:`#22d3ee`,onPress:()=>V.engage(`roll-16`,P.bpm.value),onRelease:()=>V.release(`roll-16`)}),E=new q({id:`stutter-32`,label:`STUT`,sublabel:`1/32`,mode:`momentary`,accentColor:`#a78bfa`,onPress:()=>V.engage(`stutter-32`,P.bpm.value),onRelease:()=>V.release(`stutter-32`)}),D=new q({id:`mute-all`,label:`MUTE ALL`,mode:`toggle`,accentColor:`#f43f5e`,onToggle:()=>{p=!p,z.muteAll(p),P.stems.update(e=>e.map(e=>({...e,muted:p})))}}),O=new q({id:`clr-solo`,label:`CLR SOLO`,mode:`toggle`,accentColor:`#f59e0b`,onToggle:()=>{for(let e of P.stems.value)z.setSolo(e.orbit,!1);P.stems.update(e=>e.map(e=>({...e,solo:!1})))}}),k=new q({id:`roll-8`,label:`ROLL`,sublabel:`1/8`,mode:`momentary`,accentColor:`#22d3ee`,onPress:()=>V.engage(`roll-8`,P.bpm.value),onRelease:()=>V.release(`roll-8`)}),A=new q({id:`stutter-24`,label:`TRIP`,sublabel:`1/24`,mode:`momentary`,accentColor:`#a78bfa`,onPress:()=>V.engage(`stutter-24`,P.bpm.value),onRelease:()=>V.release(`stutter-24`)});c.append(C.element,w.element,T.element,E.element),l.append(D.element,O.element,k.element,A.element);let ee=()=>{let e=g(),t=P.stems.value;C.setActive(!!e?.muted),w.setActive(!!e?.solo),p=t.length>0&&t.every(e=>e.muted),D.setActive(p),O.setActive(t.some(e=>e.solo))},te=P.activeStemId.subscribe(()=>{S(),b(!0),ee()}),ne=P.stems.subscribe(()=>{S(),b(!0),ee()},!0),j=W.plugins.subscribe(()=>{b(!0)}),re=L.subscribe((e,t)=>{if(!f)for(let n=0;n<8;n++)h[n].targetKey===e&&_[n].setValueFromScaled(t,h[n].isKnobBound||h[n].targetKind===`macro`)});return{updateVuMeters(){for(let e of x)e.updateVu(z.readOrbitRms(e.orbit))},setTab(e){u=e,y(),b(!0)},destroy(){te(),ne(),j(),re()}}}var mn=class{lastX=0;lastY=0;lastW=0;lastH=0;render(e,t,n,r,i,a,o){this.lastX=n/o,this.lastY=r/o,this.lastW=i/o,this.lastH=a/o,e.save(),e.beginPath(),e.roundRect(n,r,i,a,4*o),e.fillStyle=`#05080e`,e.fill(),e.strokeStyle=`#1e293b`,e.lineWidth=o,e.stroke(),e.clip(),e.strokeStyle=`rgba(34, 211, 238, 0.08)`,e.lineWidth=o,e.beginPath();for(let t=1;t<4;t++){let o=n+i*t/4;e.moveTo(o,r),e.lineTo(o,r+a)}for(let t=1;t<4;t++){let o=r+a*t/4;e.moveTo(n,o),e.lineTo(n+i,o)}e.stroke();let s=t.timeDomain,c=Math.floor(s.length*.5),l=!1,u=0;for(let e=1;e<c;e++)if(s[e]<-.012)l=!0;else if(l&&s[e-1]<0&&s[e]>=0){u=e;break}let d=Math.min(256,s.length-u),f=5*o,p=Math.max(4,i-f*2),m=r+a*.52,h=a*.4,g=t.scopeSource===`stem`&&t.activeStem?t.activeStem.color:`#22d3ee`;if(d>8){e.strokeStyle=`rgba(56, 189, 248, 0.22)`,e.lineWidth=1.2*o,e.beginPath();let t=Math.min(24,s.length-u-d);for(let r=0;r<d;r++){let i=n+f+r/(d-1)*p,a=m-s[u+t+r]*(h*.78);r===0?e.moveTo(i,a):e.lineTo(i,a)}e.stroke(),e.strokeStyle=g,e.lineWidth=1.8*o,e.shadowColor=g,e.shadowBlur=6*o,e.beginPath();for(let t=0;t<d;t++){let r=n+f+t/(d-1)*p,i=m-s[u+t]*h;t===0?e.moveTo(r,i):e.lineTo(r,i)}e.stroke(),e.shadowBlur=0}e.fillStyle=`rgba(148, 163, 184, 0.8)`,e.font=`600 ${Math.round(8.5*o)}px monospace`;let _=t.scopeSource===`stem`&&t.activeStem?`SCOPE · ${t.activeStem.id.toUpperCase()}`:`SCOPE · MASTER`;e.fillText(_,n+6*o,r+11*o),e.restore()}hitTest(e,t){return e>=this.lastX&&e<=this.lastX+this.lastW&&t>=this.lastY&&t<=this.lastY+this.lastH}},hn=28,gn=12,_n=class{peaks=new Float32Array(hn);holdTimers=new Uint8Array(hn);render(e,t,n,r,i,a,o){e.save(),e.beginPath(),e.roundRect(n,r,i,a,4*o),e.fillStyle=`#05080e`,e.fill(),e.strokeStyle=`#1e293b`,e.lineWidth=o,e.stroke(),e.clip();let s=t.frequency,c=6*o,l=15*o,u=5*o,d=Math.max(10,i-c*2),f=Math.max(10,a-l-u),p=2*o,m=Math.max(2*o,(d-p*27)/hn),h=1.4*o,g=Math.max(1.5*o,(f-h*11)/gn);for(let t=0;t<hn;t++){let i=(t/hn)**1.85,l=Math.min(s.length-1,Math.max(1,Math.floor(i*s.length*.72))),d=s.length>0?s[l]/255:0;d>=this.peaks[t]?(this.peaks[t]=d,this.holdTimers[t]=16):this.holdTimers[t]>0?this.holdTimers[t]--:this.peaks[t]=Math.max(0,this.peaks[t]-.022);let f=n+c+t*(m+p),_=Math.round(d*gn);for(let t=0;t<gn;t++){let n=r+a-u-(t+1)*g-t*h;e.fillStyle=t<_?t>=10?`#f59e0b`:t>=7?`#22d3ee`:`#10b981`:`rgba(30, 41, 59, 0.36)`,e.fillRect(f,n,m,g)}if(this.peaks[t]>.04){let n=Math.min(11,Math.floor(this.peaks[t]*gn)),i=r+a-u-(n+1)*g-n*h;e.fillStyle=n>=10?`#fbbf24`:`#67e8f9`,e.fillRect(f,i-1.5*o,m,Math.max(1.5*o,g*.55))}}e.fillStyle=`rgba(148, 163, 184, 0.8)`,e.font=`600 ${Math.round(8.5*o)}px monospace`,e.fillText(`SPECTRUM · FFT PEAK`,n+6*o,r+11*o),e.restore()}},vn=class{algoPillBounds={x:0,y:0,w:0,h:0};dialHits=[];render(e,t,n,r,i,a,o){e.save(),this.dialHits.length=0;let s=14*o,c=Math.min(i*.62,168*o),l=n+4*o,u=r;this.algoPillBounds={x:l/o,y:u/o,w:c/o,h:s/o},e.beginPath(),e.roundRect(l,u,c,s,3*o),e.fillStyle=`#0e1726`,e.fill(),e.strokeStyle=`rgba(34, 211, 238, 0.45)`,e.lineWidth=o,e.stroke(),e.fillStyle=`#67e8f9`,e.font=`700 ${Math.round(8*o)}px monospace`,e.textAlign=`left`,e.fillText(t.fmAlgorithmLabel,l+5*o,u+10*o),e.fillStyle=`#64748b`,e.textAlign=`right`,e.fillText(`DRAG DIALS · CLICK ALG`,n+i-4*o,u+10*o);let d=r+s+4*o,f=Math.max(26*o,a-s-6*o),p=4*o,m=8*o,h=(i-p*2-m*3)/4,g=new Float32Array(5),_=new Float32Array(5),v=new Float32Array(5),y=new Float32Array(5);for(let r=0;r<4;r++){let i=t.fmOperators[r],a=r+1,s=n+p+r*(h+m),c=d;g[a]=s+h*.22,_[a]=c+f*.72,v[a]=s+h*.56,y[a]=c+f*.72,e.beginPath(),e.roundRect(s,c,h,f,4*o),e.fillStyle=`#070b12`,e.fill(),e.strokeStyle=i?.active?`rgba(34, 211, 238, 0.55)`:`#1e293b`,e.lineWidth=o,e.stroke();let l=Math.min(h*.44,28*o),u=12*o;e.beginPath(),e.roundRect(s+3*o,c+3*o,l,u,2*o),e.fillStyle=i?.active?`rgba(34, 211, 238, 0.2)`:`#131b29`,e.fill(),e.fillStyle=i?.active?`#22d3ee`:`#94a3b8`,e.font=`700 ${Math.round(8.5*o)}px monospace`,e.textAlign=`center`,e.fillText(`OP${a}`,s+3*o+l*.5,c+11.5*o),e.strokeStyle=i?.active?`rgba(34, 211, 238, 0.45)`:`rgba(71, 85, 105, 0.35)`,e.lineWidth=1.1*o,e.beginPath(),e.moveTo(s+6*o,c+f-5*o),e.quadraticCurveTo(s+h*.34,c+f*(i?.active?.38:.65),s+h*.62,c+f-7*o),e.stroke();let b=Math.max(5.5*o,Math.min(8*o,f*.17)),x=s+h-b-5*o,S=c+b+4*o,C=c+f-b-4*o,w=i?.ratio??a,T=i?.index??0;this.drawMiniDial(e,x,S,b,Math.min(1,w/8),`#22d3ee`,`${w.toFixed(1)}x`,o),this.drawMiniDial(e,x,C,b,Math.min(1,T/12),`#f59e0b`,T.toFixed(1),o),this.dialHits.push({op:a,param:`ratio`,cx:x/o,cy:S/o,r:(b+4*o)/o,val:w},{op:a,param:`index`,cx:x/o,cy:C/o,r:(b+4*o)/o,val:T})}g[0]=n+p+4*o,_[0]=d+f-3*o;let b=(t.cycle*2%1+1)%1;for(let n of t.fmEdges){let r=v[n.fromOp],i=y[n.fromOp],a=n.toOp===0?v[n.fromOp]-10*o:g[n.toOp],s=n.toOp===0?d+f-2*o:_[n.toOp],c=n.amount>.01,l=n.toOp===0?`#22d3ee`:`#f59e0b`,u=(r+a)*.5,p=i-12*o,m=(r+a)*.5,h=s+10*o;if(e.save(),c?(e.strokeStyle=l,e.lineWidth=Math.min(2.6,1.2+n.amount*.2)*o,e.shadowColor=l,e.shadowBlur=5*o):(e.setLineDash([3*o,3*o]),e.strokeStyle=`rgba(100, 116, 139, 0.35)`,e.lineWidth=o),e.beginPath(),e.moveTo(r,i),e.bezierCurveTo(u,p,m,h,a,s),e.stroke(),c&&t.isPlaying){let t=1-b,n=t*t*t*r+3*t*t*b*u+3*t*b*b*m+b*b*b*a,c=t*t*t*i+3*t*t*b*p+3*t*b*b*h+b*b*b*s;e.fillStyle=`#f8fafc`,e.beginPath(),e.arc(n,c,2*o,0,Math.PI*2),e.fill()}e.restore()}e.restore()}hitTestAlgoPill(e,t){let n=this.algoPillBounds;return e>=n.x&&e<=n.x+n.w&&t>=n.y&&t<=n.y+n.h}hitTestDial(e,t){for(let n of this.dialHits){let r=e-n.cx,i=t-n.cy;if(r*r+i*i<=n.r*n.r)return{op:n.op,param:n.param,currentValue:n.val}}return null}drawMiniDial(e,t,n,r,i,a,o,s){let c=135*Math.PI/180,l=(135+Math.min(1,Math.max(0,i))*270)*Math.PI/180;e.beginPath(),e.arc(t,n,r,0,Math.PI*2),e.fillStyle=`#0f172a`,e.fill(),e.strokeStyle=`#334155`,e.lineWidth=s,e.stroke(),i>.01&&(e.beginPath(),e.arc(t,n,r,c,l),e.strokeStyle=a,e.lineWidth=1.6*s,e.stroke());let u=t+r*.72*Math.cos(l),d=n+r*.72*Math.sin(l);e.beginPath(),e.moveTo(t,n),e.lineTo(u,d),e.strokeStyle=`#e2e8f0`,e.lineWidth=1.2*s,e.stroke(),e.fillStyle=`#94a3b8`,e.font=`600 ${Math.round(6.8*s)}px monospace`,e.textAlign=`right`,e.fillText(o,t-r-2.5*s,n+2.5*s)}},yn=`builtin:tft-groovebox`;function bn(){let e=null,t=null,n=null,r=1,i=new mn,a=new _n,o=new Wt,s=new vn,c=null,l=(e,t)=>Number(e===`ratio`?Math.min(8,Math.max(.25,t)).toFixed(2):Math.min(16,Math.max(0,t)).toFixed(2));return{id:yn,type:`visual-cartridge`,name:`GROOVEBOX TFT (4-VIEW)`,version:`1.0.0`,author:`Strudel AI`,renderer:`canvas2d`,mount(i,a){e=i,t=i.getContext(`2d`),n=a,r=window.devicePixelRatio||1},resize(e,t,n){r=n},render(n){if(!t||!e)return;let c=e.width,l=e.height,u=r;t.fillStyle=`#070b12`,t.fillRect(0,0,c,l);let d=4*u,f=5*u,p=Math.max(60*u,l-d*2-f*2),m=Math.floor(p*.41),h=Math.floor(p*.21),g=p-m-h,_=Math.max(80*u,c-d*2),v=Math.floor((_-f)*.5),y=d,b=y+m+f,x=b+h+f;i.render(t,n,d,y,v,m,u),a.render(t,n,d+v+f,y,_-v-f,m,u),o.render(t,n,d,b,_,h,u),s.render(t,n,d,x,_,g,u)},onPointer(e){if(n){if(e.type===`down`&&e.button===0){let t=s.hitTestDial(e.x,e.y);if(t){c={hit:t,startY:e.y,lastValue:t.currentValue},n.setCursor(`ns-resize`),n.onAdjustFmOperator(t.op,t.param,t.currentValue,`start`);return}if(s.hitTestAlgoPill(e.x,e.y)){n.onCycleFmAlgorithm();return}let r=o.hitTest(e.x,e.y);if(r>=0){n.onToggleStep(r);return}if(i.hitTest(e.x,e.y)){n.onToggleScopeSource();return}}else if(e.type===`move`){if(c){let t=c.hit.param===`ratio`?8:16,r=e.shiftKey?420:110,i=(c.startY-e.y)/r*t,a=l(c.hit.param,c.hit.currentValue+i);c.lastValue=a,n.onAdjustFmOperator(c.hit.op,c.hit.param,a,`change`);return}s.hitTestDial(e.x,e.y)?n.setCursor(`ns-resize`):s.hitTestAlgoPill(e.x,e.y)||o.hitTest(e.x,e.y)>=0||i.hitTest(e.x,e.y)?n.setCursor(`pointer`):n.setCursor(`default`)}else if((e.type===`up`||e.type===`cancel`)&&c){let{hit:e,lastValue:t}=c;c=null,n.setCursor(`default`),n.onAdjustFmOperator(e.op,e.param,t,`end`)}}},unmount(){c=null,e=null,t=null,n=null}}}var xn=`builtin:spectrum-matrix`;function Sn(){let e=null,t=null,n=1,r=new Float32Array(48);return{id:xn,type:`visual-cartridge`,name:`SPECTRUM + STEM MATRIX`,version:`1.0.0`,author:`Strudel AI`,renderer:`canvas2d`,mount(i){e=i,t=i.getContext(`2d`),n=window.devicePixelRatio||1,r.fill(0)},resize(e,t,r){n=r},render(i){if(!t||!e)return;let a=e.width,o=e.height,s=n;t.fillStyle=`#05080f`,t.fillRect(0,0,a,o),t.fillStyle=`rgba(34, 211, 238, 0.03)`;for(let e=0;e<o;e+=4*s)t.fillRect(0,e,a,s);let c=10*s,l=32*s,u=Math.max(40*s,o-c*2-l-12*s),d=2*s,f=Math.max(2*s,(a-c*2-d*47)/48),p=i.frequency;for(let e=0;e<48;e++){let n=Math.min(p.length-1,Math.max(1,Math.floor((e/48)**1.75*p.length*.78))),i=p.length>0?p[n]/255:0;r[e]=Math.max(i,r[e]-.016);let a=Math.max(2*s,i*(u-14*s)),o=c+e*(f+d),l=c+u-a,m=t.createLinearGradient(0,c+u,0,c);m.addColorStop(0,`#10b981`),m.addColorStop(.65,`#22d3ee`),m.addColorStop(1,`#f59e0b`),t.fillStyle=m,t.fillRect(o,l,f,a);let h=c+u-r[e]*(u-14*s)-2*s;t.fillStyle=`#f8fafc`,t.fillRect(o,h,f,1.6*s)}let m=i.stems,h=o-c-l,g=Math.max(1,m.length),_=6*s,v=(a-c*2-_*(g-1))/g;t.font=`700 ${Math.round(9*s)}px monospace`,t.textAlign=`left`;for(let e=0;e<m.length;e++){let n=m[e],r=c+e*(v+_);t.beginPath(),t.roundRect(r,h,v,l,4*s),t.fillStyle=`#0c121d`,t.fill(),t.strokeStyle=n.muted?`#334155`:n.color,t.lineWidth=s,t.stroke(),t.fillStyle=n.muted?`#64748b`:n.color,t.fillText(n.label,r+6*s,h+12*s);let i=Math.max(4*s,v-12*s);t.fillStyle=`#1e293b`,t.fillRect(r+6*s,h+19*s,i,6*s),t.fillStyle=n.color,t.fillRect(r+6*s,h+19*s,i*Math.min(1,n.rms),6*s)}t.fillStyle=`#67e8f9`,t.font=`700 ${Math.round(9*s)}px monospace`,t.textAlign=`left`,t.fillText(`CARTRIDGE // SPECTRUM + STEM MATRIX · STEP ${i.step16>=0?i.step16+1:`--`}/16`,c,c+8*s)},unmount(){e=null,t=null}}}function Cn(e,t,n,r,i=32,a=12){if(n)return{tripped:!0,nextSlowFrames:0,reason:`Excepción en cartucho visual: ${r??`Error desconocido`}`};if(t>i){let t=e+1;return t>=a?{tripped:!0,nextSlowFrames:0,reason:`Watchdog activado: cartucho superó ${i}ms durante ${t} frames seguidos.`}:{tripped:!1,nextSlowFrames:t}}return{tripped:!1,nextSlowFrames:0}}function wn(e,t){e.className=`zone-tft hw-panel hw-screws rounded-lg p-2.5 flex flex-col gap-1.5 min-h-0 min-w-0`,e.innerHTML=`
    <div class="flex items-center justify-between gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400 px-2.5 min-w-0">
      <div class="flex items-center gap-1.5 min-w-0">
        <label for="tft-cartridge-select" class="text-slate-500 hidden sm:inline shrink-0">TFT:</label>
        <select
          id="tft-cartridge-select"
          name="tft-cartridge"
          data-tft-select
          aria-label="Selector de cartucho visual TFT"
          class="bg-chassis-900 border border-chassis-700 rounded px-1.5 py-0.5 text-[10px] font-bold text-cyan-300 focus:outline-none focus:border-cyan-400 cursor-pointer truncate max-w-[12.5rem]"
        ></select>
        <button
          type="button"
          data-tft-source
          class="hw-btn px-1.5 py-0.5 rounded text-[9px] text-cyan-200 shrink-0"
          title="Alternar fuente de osciloscopio/FFT entre Master y Stem enfocado"
        >SRC: MASTER</button>
        <button
          type="button"
          data-tft-alg
          class="hw-btn px-1.5 py-0.5 rounded text-[9px] text-amber-300 shrink-0"
          title="Cambiar algoritmo FM de 4 operadores en la pista enfocada"
        >FM ALG</button>
      </div>
      <span data-active-stem-badge class="text-amber-300 font-bold shrink-0">FOCUS: $BASS</span>
    </div>

    <div data-tft-screen class="hw-bezel rounded-md flex-1 min-h-0 min-w-0 relative overflow-clip">
      <div
        data-fault-banner
        class="hidden absolute inset-x-2 top-2 z-20 rounded bg-amber-950/90 border border-amber-400/60 px-2.5 py-1 font-mono text-[10px] text-amber-200 flex items-center justify-between gap-2"
      >
        <span data-fault-text class="truncate"></span>
        <button type="button" data-fault-dismiss class="hw-btn px-1.5 py-0.5 rounded text-[9px] text-amber-100 shrink-0">OK</button>
      </div>
    </div>
  `;let n=e.querySelector(`[data-tft-select]`),r=e.querySelector(`[data-tft-source]`),i=e.querySelector(`[data-tft-alg]`),a=e.querySelector(`[data-active-stem-badge]`),o=e.querySelector(`[data-tft-screen]`),s=e.querySelector(`[data-fault-banner]`),c=e.querySelector(`[data-fault-text]`),l=new Map,u=bn(),d=Sn();l.set(u.id,u),l.set(d.id,d);let f=u,p=null,m=null,h=`master`,g=0,_=[],v={time:0,dt:.016,bpm:128,cycle:0,step16:-1,isPlaying:!1,scopeSource:`master`,timeDomain:new Float32Array(512),frequency:new Uint8Array(256),masterPeak:0,activeStem:null,stems:_,stepMask16:new Uint8Array(16),fmAlgorithmId:`cascade`,fmAlgorithmLabel:`ALG 1 · CASCADE (4→3→2→1)`,fmOperators:[],fmEdges:[],knobsNormalized:L.normalized},y={setCursor(e){p&&(p.style.cursor=e)},onToggleScopeSource(){h=h===`master`?`stem`:`master`,r.textContent=h===`master`?`SRC: MASTER`:`SRC: STEM`,e.dataset.scopeSource=h},onToggleStep(e){t.onToggleStep(e)},onCycleFmAlgorithm(){t.onCycleFmAlgorithm()},onAdjustFmOperator(e,n,r,i){t.onAdjustFmOperator(e,n,r,i)}},b=e=>{c.textContent=e,s.classList.remove(`hidden`)};e.querySelector(`[data-fault-dismiss]`).addEventListener(`click`,()=>{s.classList.add(`hidden`)});let x=()=>{n.innerHTML=``;for(let e of l.values()){let t=document.createElement(`option`);t.value=e.id,t.textContent=e.name,n.appendChild(t)}n.value=f.id},S=()=>{if(!p)return;let e=window.devicePixelRatio||1,t=Math.max(1,o.clientWidth),n=Math.max(1,o.clientHeight),r=Math.floor(t*e),i=Math.floor(n*e);if(p.width!==r||p.height!==i){p.width=r,p.height=i;try{f.resize?.(r,i,e)}catch(e){T(e instanceof Error?e.message:String(e))}}},C=e=>{let t=(t,n)=>{let r=e.getBoundingClientRect();if(!(r.width<=0||r.height<=0))try{f.onPointer?.({type:t,x:n.clientX-r.left,y:n.clientY-r.top,width:r.width,height:r.height,shiftKey:n.shiftKey,button:n.button})}catch(e){T(e instanceof Error?e.message:String(e))}};e.addEventListener(`pointerdown`,n=>{n.button===0&&e.setPointerCapture?.(n.pointerId),t(`down`,n)}),e.addEventListener(`pointermove`,e=>t(`move`,e)),e.addEventListener(`pointerup`,n=>{e.releasePointerCapture?.(n.pointerId),t(`up`,n)}),e.addEventListener(`pointercancel`,n=>{e.releasePointerCapture?.(n.pointerId),t(`cancel`,n)})},w=r=>{try{f.unmount()}catch{}if(!p||m!==r.renderer){p?.remove(),p=document.createElement(`canvas`),p.dataset.tftCanvas=`true`,p.className=`w-full h-full max-w-full block touch-none select-none`;let e=document.createElement(`div`);e.setAttribute(`role`,`group`),e.setAttribute(`aria-label`,`Secuenciador TFT de 16 pasos`);for(let n=0;n<16;n++){let r=document.createElement(`button`);r.type=`button`,r.dataset.tftStep=String(n),r.setAttribute(`aria-label`,`Alternar paso ${n+1} del secuenciador`),r.addEventListener(`click`,()=>t.onToggleStep(n)),e.appendChild(r)}p.appendChild(e),C(p),o.appendChild(p),m=r.renderer}f=r,g=0,e.dataset.activeCartridge=r.id,n.value=r.id,S();try{f.mount(p,y),f.resize?.(p.width,p.height,window.devicePixelRatio||1)}catch(e){r.id!==`builtin:tft-groovebox`&&T(e instanceof Error?e.message:String(e))}},T=e=>{b(`${e} — Restaurado GROOVEBOX TFT.`),f.id!==`builtin:tft-groovebox`&&w(u)},E=new ResizeObserver(()=>{S()});E.observe(o),n.addEventListener(`change`,()=>{let e=l.get(n.value);e&&w(e)}),r.addEventListener(`click`,()=>{y.onToggleScopeSource()}),i.addEventListener(`click`,()=>{t.onCycleFmAlgorithm()});let D=P.activeStemId.subscribe(e=>{a.textContent=`FOCUS: ${(e??`NONE`).toUpperCase()}`},!0);return x(),e.dataset.scopeSource=h,w(u),{get scopeSource(){return h},renderFrame(e){S();let t=P.stems.value;_.length=t.length;let n=null,r=P.activeStemId.value;for(let i=0;i<t.length;i++){let a=t[i],o=_[i]??{id:a.id,label:a.label,orbit:a.orbit,color:a.color,rms:0,muted:a.muted,solo:a.solo};o.id=a.id,o.label=a.label,o.orbit=a.orbit,o.color=a.color,o.rms=e.stemRmsByOrbit(a.orbit),o.muted=a.muted,o.solo=a.solo,_[i]=o,a.id===r&&(n=o)}!n&&_.length>0&&(n=_[0]);let i=P.transport.value===`playing`;v.time=e.time,v.dt=e.dt,v.bpm=P.bpm.value,v.cycle=e.cycle,v.isPlaying=i,v.step16=i?Math.floor((e.cycle%1+1)%1*16):-1,v.scopeSource=h,v.timeDomain=h===`stem`?e.stemTimeDomain:e.masterTimeDomain,v.frequency=h===`stem`?e.stemFrequency:e.masterFrequency,v.masterPeak=e.masterPeak,v.activeStem=n,v.stepMask16=e.stepMask16,v.fmAlgorithmId=e.fmAlgorithmId,v.fmAlgorithmLabel=e.fmAlgorithmLabel,v.fmOperators=e.fmOperators,v.fmEdges=e.fmEdges;let a=performance.now(),o=!1,s;try{f.render(v)}catch(e){o=!0,s=e instanceof Error?e.message:String(e)}let c=performance.now()-a;if(o||f.id!==`builtin:tft-groovebox`){let e=Cn(g,c,o,s);g=e.nextSlowFrames,e.tripped&&e.reason&&T(e.reason)}},registerCartridge(e){l.set(e.id,e),x()},unregisterCartridge(e){e!==`builtin:tft-groovebox`&&(f.id===e&&w(u),l.delete(e),x())},selectCartridge(e){let t=l.get(e);t&&w(t)},getActiveCartridgeId(){return f.id},destroy(){E.disconnect(),D();try{f.unmount()}catch{}}}}var Tn=[{id:`example:supersaw`,filename:`supersaw-unison.js`,subfolder:`dsp`,title:`JP-8000 SuperSaw Unison (DSP Synth)`,description:`Sintetizador de 5 osciladores sawtooth desafinados en estéreo + sub-oscilador y filtro resonante. Invocable con .s("supersaw").detune(0.4).spread(0.8)`,sourceCode:`/**
 * Zero-Build Dynamic DSP Synth Plugin Example — JP-8000 SuperSaw Unison
 * Drop into \`workspace/plugins/dsp/supersaw-unison.js\` or import directly in STRUDEL AI.
 * Usage in Strudel live code:
 *   $lead: note("f3 ab3 c4 eb4").s("supersaw").detune(0.45).spread(0.8).subosc(0.35).lpf(3800)
 */

function parseNoteFreq(value) {
  if (typeof value.freq === 'number' && Number.isFinite(value.freq)) return value.freq;
  if (typeof value.note === 'number' && Number.isFinite(value.note)) {
    return 440 * Math.pow(2, (value.note - 69) / 12);
  }
  if (typeof value.note === 'string') {
    const m = /^([a-gA-G])([#b]?)(-?\\d)$/.exec(value.note.trim());
    if (m) {
      const map = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
      const semi = map[m[1].toLowerCase()] ?? 0;
      const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
      const midi = (Number(m[3]) + 1) * 12 + semi + acc;
      return 440 * Math.pow(2, (midi - 69) / 12);
    }
  }
  return 220;
}

export default {
  id: 'example:supersaw',
  type: 'dsp-synth',
  soundName: 'supersaw',
  name: 'JP-8000 SuperSaw Unison',
  version: '1.0.0',
  author: 'Strudel AI Community',
  params: [
    { id: 'detune', label: 'DETUNE', min: 0.02, max: 1.0, defaultValue: 0.38, curve: 'linear', unit: '' },
    { id: 'spread', label: 'SPREAD', min: 0.0, max: 1.0, defaultValue: 0.78, curve: 'linear', unit: '' },
    { id: 'subosc', label: 'SUB OSC', min: 0.0, max: 1.0, defaultValue: 0.32, curve: 'linear', unit: '' },
    { id: 'lpf', label: 'LPF CUT', min: 140, max: 14000, defaultValue: 4200, curve: 'log', unit: 'Hz' },
    { id: 'resonance', label: 'RESO Q', min: 0.5, max: 18, defaultValue: 3.2, curve: 'linear', unit: 'Q' },
    { id: 'decay', label: 'ENV DEC', min: 0.05, max: 2.0, defaultValue: 0.42, curve: 'log', unit: 's' },
  ],

  trigger(time, value, onended, { audioContext: ac }) {
    const freq = parseNoteFreq(value);
    const dur = typeof value.duration === 'number' ? Math.max(0.05, value.duration) : 0.3;
    const detuneAmt = typeof value.detune === 'number' ? Math.max(0, Math.min(1.5, value.detune)) : 0.38;
    const spreadAmt = typeof value.spread === 'number' ? Math.max(0, Math.min(1, value.spread)) : 0.78;
    const subAmt = typeof value.subosc === 'number' ? Math.max(0, Math.min(1, value.subosc)) : 0.32;
    const cutoff = typeof value.lpf === 'number' ? Math.max(80, Math.min(16000, value.lpf)) : 4200;
    const reso = typeof value.resonance === 'number' ? Math.max(0.5, Math.min(20, value.resonance)) : 3.2;
    const decay = typeof value.decay === 'number' ? Math.max(0.04, value.decay) : 0.42;

    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(reso * 0.65, time);
    filter.frequency.setValueAtTime(Math.min(17000, cutoff * 2.3), time);
    filter.frequency.exponentialRampToValueAtTime(cutoff, time + decay);

    const amp = ac.createGain();
    const release = 0.08;
    const stopAt = time + dur + release;
    amp.gain.setValueAtTime(0.0001, time);
    amp.gain.linearRampToValueAtTime(0.28, time + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.16, time + Math.min(dur, decay));
    amp.gain.exponentialRampToValueAtTime(0.0001, stopAt);

    filter.connect(amp);

    const offsetsCents = [-31, -13, 0, 14, 32];
    const pans = [-0.85, -0.4, 0, 0.4, 0.85];
    const oscs = [];
    const panners = [];

    for (let i = 0; i < offsetsCents.length; i++) {
      const osc = ac.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.setValueAtTime(offsetsCents[i] * detuneAmt * 1.8, time);

      const panner = ac.createStereoPanner();
      panner.pan.setValueAtTime(pans[i] * spreadAmt, time);

      osc.connect(panner);
      panner.connect(filter);
      osc.start(time);
      osc.stop(stopAt + 0.02);

      oscs.push(osc);
      panners.push(panner);
    }

    let subOsc = null;
    let subGain = null;
    if (subAmt > 0.01) {
      subOsc = ac.createOscillator();
      subOsc.type = 'triangle';
      subOsc.frequency.setValueAtTime(freq * 0.5, time);
      subGain = ac.createGain();
      subGain.gain.setValueAtTime(subAmt * 0.45, time);
      subOsc.connect(subGain);
      subGain.connect(filter);
      subOsc.start(time);
      subOsc.stop(stopAt + 0.02);
      oscs.push(subOsc);
    }

    let cleaned = false;
    oscs[0].addEventListener('ended', () => {
      if (cleaned) return;
      cleaned = true;
      for (const o of oscs) o.disconnect();
      for (const p of panners) p.disconnect();
      if (subGain) subGain.disconnect();
      filter.disconnect();
      amp.disconnect();
      onended();
    });

    return {
      node: amp,
      stop(t) {
        for (const o of oscs) {
          try {
            o.stop(t);
          } catch {
            // already stopped
          }
        }
      },
    };
  },
};
`},{id:`example:cyber-vectorscope`,filename:`cyber-vectorscope.js`,subfolder:`visuals`,title:`Cyber Vectorscope + Polar Radar (TFT Canvas2D)`,description:`Cartucho visual de fase X/Y Lissajous modulado por K1 + radar polar de 16 pasos y anillos de energía por Orbit.`,sourceCode:`/**
 * Zero-Build Dynamic Visual Cartridge Example — Cyber Vectorscope & Polar Beat Radar
 * Drop into \`workspace/plugins/visuals/cyber-vectorscope.js\` or import directly in STRUDEL AI.
 * Hot-swappable at 60fps in the Zone 2 TFT Display with zero allocations per frame.
 */

export default function createCyberVectorscopeCartridge() {
  let canvas = null;
  let ctx = null;
  let host = null;
  let dpr = 1;

  return {
    id: 'example:cyber-vectorscope',
    type: 'visual-cartridge',
    name: 'CYBER VECTORSCOPE + RADAR',
    version: '1.0.0',
    author: 'Strudel AI Community',
    renderer: 'canvas2d',

    mount(targetCanvas, hostCtx) {
      canvas = targetCanvas;
      ctx = targetCanvas.getContext('2d');
      host = hostCtx;
      dpr = window.devicePixelRatio || 1;
    },

    resize(_w, _h, nextDpr) {
      dpr = nextDpr;
    },

    render(frame) {
      if (!ctx || !canvas) return;
      const w = canvas.width;
      const h = canvas.height;

      ctx.fillStyle = '#060a11';
      ctx.fillRect(0, 0, w, h);

      const halfW = w * 0.5;

      // --- LEFT: Lissajous X/Y Phase Vectorscope ---
      const vCx = halfW * 0.5;
      const vCy = h * 0.52;
      const radius = Math.min(halfW, h) * 0.39;

      ctx.strokeStyle = '#182334';
      ctx.lineWidth = dpr;
      ctx.beginPath();
      ctx.arc(vCx, vCy, radius, 0, Math.PI * 2);
      ctx.moveTo(vCx - radius, vCy);
      ctx.lineTo(vCx + radius, vCy);
      ctx.moveTo(vCx, vCy - radius);
      ctx.lineTo(vCx, vCy + radius);
      ctx.stroke();

      const samples = frame.timeDomain;
      const len = samples.length;
      const phaseOffset = Math.max(8, Math.floor((0.12 + frame.knobsNormalized[0] * 0.25) * len));

      ctx.save();
      ctx.strokeStyle = '#22d3ee';
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 8 * dpr;
      ctx.lineWidth = 1.6 * dpr;
      ctx.beginPath();
      for (let i = 0; i < len; i += 2) {
        const sX = samples[i];
        const sY = samples[(i + phaseOffset) % len];
        const px = vCx + sX * radius * 1.15;
        const py = vCy - sY * radius * 1.15;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // --- RIGHT: 16-Sector Polar Beat Radar + Stem Rings ---
      const rCx = halfW + halfW * 0.5;
      const rCy = h * 0.52;

      for (let ring = 1; ring <= 3; ring++) {
        ctx.strokeStyle = '#162030';
        ctx.beginPath();
        ctx.arc(rCx, rCy, (radius * ring) / 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 16 step spokes + active step amber nodes
      for (let s = 0; s < 16; s++) {
        const ang = (s / 16) * Math.PI * 2 - Math.PI * 0.5;
        const x2 = rCx + Math.cos(ang) * radius;
        const y2 = rCy + Math.sin(ang) * radius;
        ctx.strokeStyle = s % 4 === 0 ? '#243247' : '#141d2b';
        ctx.beginPath();
        ctx.moveTo(rCx, rCy);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        if (frame.stepMask16[s] === 1) {
          const isHead = frame.isPlaying && frame.step16 === s;
          ctx.fillStyle = isHead ? '#22d3ee' : '#f59e0b';
          ctx.beginPath();
          ctx.arc(
            rCx + Math.cos(ang) * radius * 0.88,
            rCy + Math.sin(ang) * radius * 0.88,
            (isHead ? 5 : 3.5) * dpr,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      }

      // Stem orbit RMS concentric glow arcs
      for (let i = 0; i < frame.stems.length; i++) {
        const stem = frame.stems[i];
        const r = radius * (0.28 + i * 0.14);
        const sweep = Math.max(0.15, Math.min(1, stem.rms * 3.2)) * Math.PI * 1.8;
        ctx.strokeStyle = stem.muted ? '#334155' : stem.color;
        ctx.lineWidth = 3 * dpr;
        ctx.beginPath();
        ctx.arc(rCx, rCy, r, -Math.PI * 0.5, -Math.PI * 0.5 + sweep);
        ctx.stroke();
      }

      // Rotating cycle sweep beam
      if (frame.isPlaying) {
        const sweepAng = ((frame.cycle % 1) * Math.PI * 2) - Math.PI * 0.5;
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 2 * dpr;
        ctx.beginPath();
        ctx.moveTo(rCx, rCy);
        ctx.lineTo(rCx + Math.cos(sweepAng) * radius, rCy + Math.sin(sweepAng) * radius);
        ctx.stroke();
      }

      // Header telemetry overlay
      ctx.fillStyle = '#94a3b8';
      ctx.font = \`bold \${Math.round(9.5 * dpr)}px monospace\`;
      ctx.fillText(\`LISSAJOUS X/Y · SRC: \${frame.scopeSource.toUpperCase()}\`, 10 * dpr, 15 * dpr);
      ctx.fillText(\`POLAR RADAR · \${frame.stems.length} ORBITS\`, halfW + 10 * dpr, 15 * dpr);
    },

    onPointer(ev) {
      if (ev.type === 'down' && ev.button === 0 && host) {
        host.onToggleScopeSource();
      }
    },

    unmount() {
      canvas = null;
      ctx = null;
      host = null;
    },
  };
}
`},{id:`example:plasma-webgl2`,filename:`plasma-shader.webgl2.js`,subfolder:`visuals`,title:`Harmonic Cyber Plasma (TFT WebGL2 Shader)`,description:'Cartucho GLSL ES 3.0 acelerado por GPU (`renderer: "webgl2"`) reactivo al pico de audio, ciclo y K1 Morph.',sourceCode:`/**
 * Zero-Build WebGL2 Shader Visual Cartridge Example — Harmonic Cyber Plasma
 * Demonstrates hardware-accelerated \`renderer: 'webgl2'\` context hot-swapping in STRUDEL AI.
 * Modulated in real time by Master/Stem Audio Peak, Strudel \`cycle\`, and Knobs K1..K4!
 */

const VERT_SRC = \`#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}\`;

const FRAG_SRC = \`#version 300 es
precision highp float;
in vec2 v_uv;
uniform float u_time;
uniform float u_peak;
uniform float u_morph;
uniform vec2 u_res;
out vec4 outColor;

void main() {
  vec2 uv = (v_uv - 0.5) * vec2(u_res.x / max(1.0, u_res.y), 1.0);
  float r = length(uv);
  float a = atan(uv.y, uv.x);
  float wave = sin(r * (10.0 + u_morph * 14.0) - u_time * 3.2 + sin(a * 4.0 + u_time));
  float ring = smoothstep(0.06, 0.0, abs(fract(r * 4.0 - u_time * 0.5) - 0.5) - u_peak * 0.18);
  vec3 cyan = vec3(0.08, 0.78, 0.92);
  vec3 amber = vec3(0.96, 0.62, 0.05);
  vec3 bg = vec3(0.025, 0.04, 0.07);
  vec3 col = bg + cyan * max(0.0, wave) * (0.35 + u_peak * 0.9) + amber * ring * 0.65;
  outColor = vec4(col, 1.0);
}\`;

export default function createWebGl2PlasmaCartridge() {
  let gl = null;
  let program = null;
  let vao = null;
  let uTime = null;
  let uPeak = null;
  let uMorph = null;
  let uRes = null;

  const compile = (context, type, src) => {
    const shader = context.createShader(type);
    context.shaderSource(shader, src);
    context.compileShader(shader);
    if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) {
      const info = context.getShaderInfoLog(shader);
      context.deleteShader(shader);
      throw new Error(\`Shader error: \${info}\`);
    }
    return shader;
  };

  return {
    id: 'example:plasma-webgl2',
    type: 'visual-cartridge',
    name: 'HARMONIC PLASMA (WEBGL2)',
    version: '1.0.0',
    author: 'Strudel AI Community',
    renderer: 'webgl2',

    mount(canvas) {
      gl = canvas.getContext('webgl2', { antialias: true });
      if (!gl) {
        throw new Error('WebGL2 no disponible en este dispositivo.');
      }

      const vs = compile(gl, gl.VERTEX_SHADER, VERT_SRC);
      const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
      program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(\`Program link error: \${gl.getProgramInfoLog(program)}\`);
      }

      vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        gl.STATIC_DRAW,
      );
      const loc = gl.getAttribLocation(program, 'a_pos');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      uTime = gl.getUniformLocation(program, 'u_time');
      uPeak = gl.getUniformLocation(program, 'u_peak');
      uMorph = gl.getUniformLocation(program, 'u_morph');
      uRes = gl.getUniformLocation(program, 'u_res');
    },

    resize(w, h) {
      if (gl) gl.viewport(0, 0, w, h);
    },

    render(frame) {
      if (!gl || !program) return;
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform1f(uTime, frame.isPlaying ? frame.cycle * 1.5 : frame.time * 0.6);
      gl.uniform1f(uPeak, frame.masterPeak);
      gl.uniform1f(uMorph, frame.knobsNormalized[0] ?? 0.5);
      gl.uniform2f(uRes, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },

    unmount() {
      if (gl && program) {
        gl.deleteProgram(program);
      }
      gl = null;
      program = null;
      vao = null;
    },
  };
}
`}],En=new Set([`cc`,`cc14`,`note`,`pitchbend`]),Dn=new Set([`absolute`,`rel-twos-comp`,`rel-binary-offset`,`rel-sign-bit`,`toggle`,`momentary`]),On=new Set([`linear`,`log`,`exp`]);function kn(e){return e===`any`||typeof e==`number`&&Number.isInteger(e)&&e>=1&&e<=16}function An(e){let t=[];if(!e||typeof e!=`object`||Array.isArray(e))return{valid:!1,errors:[`El perfil MIDI debe ser un objeto JSON válido.`]};let n=e;n.schemaVersion!==1&&t.push(`schemaVersion debe ser exactamente 1.`),typeof n.id==`string`&&/^[a-z0-9][a-z0-9._-]{1,63}$/.test(n.id)||t.push(`id debe ser un identificador lowercase válido (ej. "m-vave-smk-25").`),typeof n.manufacturer==`string`&&n.manufacturer.trim()||t.push(`manufacturer es obligatorio.`),typeof n.model==`string`&&n.model.trim()||t.push(`model es obligatorio.`),typeof n.version==`string`&&/^\d+\.\d+\.\d+$/.test(n.version)||t.push(`version debe seguir semver (ej. "1.0.0").`);let r=n.matchers;return r&&typeof r==`object`&&Array.isArray(r.deviceNamePatterns)&&r.deviceNamePatterns.length!==0&&r.deviceNamePatterns.every(e=>typeof e==`string`&&e.trim().length>0)||t.push(`matchers.deviceNamePatterns debe contener al menos 1 patrón de nombre de dispositivo.`),Array.isArray(n.mappings)?n.mappings.forEach((e,n)=>{if(!e||typeof e!=`object`){t.push(`mappings[${n}] debe ser un objeto.`);return}let r=e;typeof r.id==`string`&&r.id.trim()||t.push(`mappings[${n}].id es obligatorio.`),typeof r.label==`string`&&r.label.trim()||t.push(`mappings[${n}].label es obligatorio.`),(typeof r.targetId!=`string`||r.targetId.trim().length<2)&&t.push(`mappings[${n}].targetId es obligatorio.`);let i=r.input;if(!i||typeof i!=`object`?t.push(`mappings[${n}].input es obligatorio.`):(En.has(i.type)||t.push(`mappings[${n}].input.type inválido (${String(i.type)}).`),kn(i.channel)||t.push(`mappings[${n}].input.channel debe ser "any" o entero 1..16.`),i.type!==`pitchbend`&&(typeof i.number!=`number`||!Number.isInteger(i.number)||i.number<0||i.number>127)&&t.push(`mappings[${n}].input.number debe ser entero 0..127.`),i.mode!==void 0&&!Dn.has(i.mode)&&t.push(`mappings[${n}].input.mode inválido (${String(i.mode)}).`)),r.transform!==void 0){let e=r.transform;!e||typeof e!=`object`?t.push(`mappings[${n}].transform debe ser un objeto.`):(e.curve!==void 0&&!On.has(e.curve)&&t.push(`mappings[${n}].transform.curve inválido.`),e.min!==void 0&&(typeof e.min!=`number`||e.min<0||e.min>1)&&t.push(`mappings[${n}].transform.min debe estar entre 0 y 1.`),e.max!==void 0&&(typeof e.max!=`number`||e.max<0||e.max>1)&&t.push(`mappings[${n}].transform.max debe estar entre 0 y 1.`))}}):t.push(`mappings debe ser un array de reglas MIDI.`),t.length>0?{valid:!1,errors:t}:{valid:!0,errors:[],profile:e}}function jn(e,t,n){let r=e.trim(),i=(t??``).trim(),a=null;for(let e of n){let t=e.matchers.deviceNamePatterns;if(t.some(e=>e===`*`||e===`.*`))a||=e;else if(t.some(e=>{try{return new RegExp(e,`i`).test(r)}catch{return r.toLowerCase().includes(e.toLowerCase())}})&&!(e.matchers.manufacturerPatterns?.length&&i&&!e.matchers.manufacturerPatterns.some(e=>{try{return new RegExp(e,`i`).test(i)}catch{return i.toLowerCase().includes(e.toLowerCase())}})))return e}return a}var Mn=`/midi-profiles/index.json`,J=new class{entries=N([]);communityBase=new Map;userOverrides=new Map;workspaceProfiles=new Map;initialized=!1;async init(){this.initialized||(this.initialized=!0,await Promise.all([this.loadCommunityCatalog(),this.loadFromDexie()]),this.emitCatalog())}async loadCommunityCatalog(){if(typeof fetch==`function`)try{let e=await fetch(Mn);if(!e.ok)return;let t=await e.json(),n=Array.isArray(t.profiles)?t.profiles:[];await Promise.all(n.map(async e=>{try{let t=await fetch(`/midi-profiles/${e}`);if(!t.ok)return;let n=An(await t.json());n.valid&&n.profile&&this.communityBase.set(n.profile.id,n.profile)}catch{}}))}catch{}}async loadFromDexie(){try{let e=await B.midiProfiles.toArray();this.userOverrides.clear(),this.workspaceProfiles.clear();for(let t of e)try{let e=An(JSON.parse(t.profileJson));if(!e.valid||!e.profile)continue;t.source===`workspace`?this.workspaceProfiles.set(e.profile.id,e.profile):t.source===`user-override`?this.userOverrides.set(e.profile.id,e.profile):this.communityBase.set(e.profile.id,e.profile)}catch{}}catch{}}resolveForDevice(e,t){let n=this.getEffectiveProfiles(),r=jn(e,t,n.map(e=>e.profile));return r?n.find(e=>e.profile.id===r.id)??{profile:r,source:`community`,hasCommunityBase:this.communityBase.has(r.id)}:null}getEffectiveById(e){let t=this.workspaceProfiles.get(e);if(t)return{profile:t,source:`workspace`,hasCommunityBase:this.communityBase.has(e)};let n=this.userOverrides.get(e);if(n)return{profile:n,source:`user-override`,hasCommunityBase:this.communityBase.has(e)};let r=this.communityBase.get(e);return r?{profile:r,source:`community`,hasCommunityBase:!0}:null}getEffectiveProfiles(){let e=new Set([...this.workspaceProfiles.keys(),...this.userOverrides.keys(),...this.communityBase.keys()]),t=[];for(let n of e){let e=this.getEffectiveById(n);e&&t.push(e)}return t.sort((e,t)=>e.profile.id===`generic-8knob-4fader`?1:t.profile.id===`generic-8knob-4fader`?-1:`${e.profile.manufacturer} ${e.profile.model}`.localeCompare(`${t.profile.manufacturer} ${t.profile.model}`)),t}async saveUserOverride(e){let t=An(e);if(!t.valid||!t.profile)throw Error(`Perfil MIDI inválido:\n${t.errors.join(`
`)}`);let n={id:t.profile.id,deviceName:t.profile.model,manufacturer:t.profile.manufacturer,source:`user-override`,schemaVersion:t.profile.schemaVersion,profileJson:JSON.stringify(t.profile,null,2),updatedAt:Date.now()};return await B.midiProfiles.put(n),this.userOverrides.set(t.profile.id,t.profile),this.emitCatalog(),t.profile}async importProfileJson(e,t=`user-override`){let n;try{n=JSON.parse(e)}catch{throw Error(`El archivo no contiene JSON válido.`)}let r=An(n);if(!r.valid||!r.profile)throw Error(`Errores de esquema en .midi-profile.json:\n${r.errors.join(`
`)}`);let i={id:r.profile.id,deviceName:r.profile.model,manufacturer:r.profile.manufacturer,source:t,schemaVersion:r.profile.schemaVersion,profileJson:JSON.stringify(r.profile,null,2),updatedAt:Date.now()};return await B.midiProfiles.put(i),t===`workspace`?this.workspaceProfiles.set(r.profile.id,r.profile):this.userOverrides.set(r.profile.id,r.profile),this.emitCatalog(),r.profile}async restoreCommunityBase(e){let t=this.communityBase.get(e);return t?(await B.midiProfiles.delete(e),this.userOverrides.delete(e),this.workspaceProfiles.delete(e),this.emitCatalog(),structuredClone(t)):null}exportValidatedCommunityJson(e){let t=An(e);if(!t.valid||!t.profile)throw Error(`No se puede exportar: el perfil tiene errores de esquema:\n${t.errors.join(`
`)}`);return`${JSON.stringify(t.profile,null,2)}\n`}emitCatalog(){this.entries.set(this.getEffectiveProfiles())}},Nn=`primary`;function Pn(e){let t=/@bpm\s+(\d{2,3})/i.exec(e),n=/@key\s+([A-Ga-g][#b]?:[a-zA-Z]+)/.exec(e),r=/@swing\s+(\d{1,2})/i.exec(e);return{code:e.trim(),bpm:t?Number(t[1]):void 0,key:n?n[1]:void 0,swing:r?Number(r[1]):void 0}}function Fn(e){let t=e.code.replace(/^\/\/\s*STRUDEL AI SESSION[^\n]*\n?/i,``).trim();return`// STRUDEL AI SESSION: ${e.name} | @bpm ${e.bpm} @key ${e.key} @swing ${e.swing}\n${t}\n`}async function In(e,t=``){let n=[];for await(let[r,i]of e.entries()){if(r.startsWith(`.`))continue;let e=t?`${t}/${r}`:r;if(i.kind===`file`)n.push({relativePath:e,fileHandle:i});else if(i.kind===`directory`){let t=await In(i,e);n.push(...t)}}return n}var Y=new class{state=N({mode:`disconnected`,folderName:null,supportsFileSystemAccess:typeof window<`u`&&typeof window.showDirectoryPicker==`function`,observerActive:!1,banksLoaded:[],pluginsLoaded:[],presets:[],lastScanAt:null,message:`Ninguna carpeta local vinculada.`});activeHandle=null;observer=null;observerTimer;async checkSavedHandleOnBoot(){try{let e=await B.workspaceHandles.get(Nn);if(!e||!e.handle)return;let t=e.handle;this.activeHandle=t,(await t.queryPermission?.({mode:`readwrite`})??`prompt`)===`granted`?(await this.scanDirectoryHandle(t),this.startObserverIfSupported(e.handle)):(P.workspaceName.set(`${e.name} (RECONECTAR)`),this.state.update(t=>({...t,mode:`needs-permission`,folderName:e.name,message:`Carpeta guardada "${e.name}" lista para reconectar en 1 clic.`})))}catch{}}async openFolderPicker(){if(typeof window>`u`||typeof window.showDirectoryPicker!=`function`)throw Error(`Este navegador no soporta File System Access API directa. Usa el botón de carpeta Fallback (webkitdirectory).`);let e=await window.showDirectoryPicker({id:`strudel-ai-workspace`,mode:`readwrite`});return await B.workspaceHandles.put({id:Nn,name:e.name,handle:e,lastOpenedAt:Date.now()}),this.activeHandle=e,await this.scanDirectoryHandle(this.activeHandle),this.startObserverIfSupported(e),!0}async reconnectSavedFolder(){if(!this.activeHandle){let e=await B.workspaceHandles.get(Nn);if(!e?.handle)return!1;this.activeHandle=e.handle}return(await this.activeHandle.requestPermission?.({mode:`readwrite`})??`granted`)===`granted`?(await this.scanDirectoryHandle(this.activeHandle),this.startObserverIfSupported(this.activeHandle),!0):(this.state.update(e=>({...e,message:`Permiso denegado por el usuario para acceder al workspace.`})),!1)}async rescan(){if(!this.activeHandle)throw Error(`No hay ninguna carpeta workspace activa para re-escanear.`);return this.scanDirectoryHandle(this.activeHandle)}async scanDirectoryHandle(e){this.activeHandle=e,this.state.update(t=>({...t,mode:`scanning`,folderName:e.name,message:`Escaneando workspace "${e.name}"...`}));let t=new Map;for await(let[n,r]of e.entries())t.set(n.toLowerCase(),r);let n=[],r=[],i=[],a=t.get(`samples`);if(a&&a.kind===`directory`)for await(let[e,t]of a.entries()){if(e.startsWith(`.`)||t.kind!==`directory`)continue;let r=await In(t),i=[];for(let e of r){if(!Ze(e.relativePath))continue;let t=await e.fileHandle.getFile();i.push({soundName:Qe(e.relativePath),blob:t,mimeType:t.type||Xe(t.name)})}if(i.length>0){let t=await U.saveAndMountBank({bankId:H(e),name:`${e} (Workspace)`,source:`workspace`,items:i});n.push(t.id)}}let o=t.get(`plugins`);if(o&&o.kind===`directory`)for await(let[e,t]of o.entries()){let n=e.toLowerCase();if(!(n!==`dsp`&&n!==`visuals`||t.kind!==`directory`)){for await(let[e,n]of t.entries())if(!e.startsWith(`.`)){if(n.kind===`file`&&/\.(m?js)$/i.test(e)&&!/\.worklet\.m?js$/i.test(e)){let e=await(await n.getFile()).text(),t=await W.installOrUpdateFromSource({entryCode:e,source:`workspace`,enabled:!0});r.push(t.id)}else if(n.kind===`directory`){let e=await In(n),t=e.find(e=>/^index\.m?js$/i.test(e.relativePath))??e.find(e=>/\.(m?js)$/i.test(e.relativePath)&&!/\.worklet\.m?js$/i.test(e.relativePath));if(!t)continue;let i=await(await t.fileHandle.getFile()).text(),a=e.find(e=>/\.worklet\.m?js$/i.test(e.relativePath)),o=e.find(e=>/\.wasm$/i.test(e.relativePath)),s=a?await(await a.fileHandle.getFile()).text():void 0,c=o?await(await o.fileHandle.getFile()).arrayBuffer():void 0,l=await W.installOrUpdateFromSource({entryCode:i,workletCode:s,wasmBinary:c,source:`workspace`,enabled:!0});r.push(l.id)}}}}let s=t.get(`presets`);if(s&&s.kind===`directory`)for await(let[e,t]of s.entries()){if(e.startsWith(`.`)||t.kind!==`file`||!/\.(strudel\.js|strudel|js|txt)$/i.test(e))continue;let n=Pn(await(await t.getFile()).text());i.push({name:e.replace(/\.(strudel\.js|strudel|js|txt)$/i,``),filename:e,...n})}let c=t.get(`midi-profiles`);if(c&&c.kind===`directory`){for await(let[e,t]of c.entries())if(!(e.startsWith(`.`)||t.kind!==`file`)&&/\.json$/i.test(e))try{let e=await(await t.getFile()).text();await J.importProfileJson(e,`workspace`)}catch{}}P.workspaceName.set(e.name);let l={mode:`connected`,folderName:e.name,supportsFileSystemAccess:this.state.value.supportsFileSystemAccess,observerActive:this.observer!==null,banksLoaded:n,pluginsLoaded:r,presets:i,lastScanAt:Date.now(),message:`Workspace "${e.name}" sincronizado (${n.length} bancos, ${r.length} plugins, ${i.length} presets).`};return this.state.set(l),l}async scaffoldWorkspaceWithExamples(e){if(!this.activeHandle?.getDirectoryHandle)throw Error(`Conecta primero una carpeta local con permisos de escritura.`);let t=this.activeHandle;await t.getDirectoryHandle(`samples`,{create:!0}),await t.getDirectoryHandle(`midi-profiles`,{create:!0});let n=await t.getDirectoryHandle(`presets`,{create:!0}),r=await t.getDirectoryHandle(`plugins`,{create:!0}),i=await r.getDirectoryHandle(`dsp`,{create:!0}),a=await r.getDirectoryHandle(`visuals`,{create:!0});for(let e of Tn){let t=await(await(e.subfolder===`dsp`?i:a).getFileHandle(e.filename,{create:!0})).createWritable();await t.write(e.sourceCode),await t.close()}let o=await(await n.getFileHandle(`groovebox-starter.strudel.js`,{create:!0})).createWritable();return await o.write(Fn({name:`groovebox-starter`,...e})),await o.close(),this.scanDirectoryHandle(t)}async savePreset(e){let t=e.name.trim().toLowerCase().replace(/[^a-z0-9-_]+/g,`-`).replace(/^-|-$/g,``)||`session`,n=`${t}.strudel.js`,r=Fn({...e,name:t});if(this.activeHandle?.getDirectoryHandle){let e=await(await(await this.activeHandle.getDirectoryHandle(`presets`,{create:!0})).getFileHandle(n,{create:!0})).createWritable();return await e.write(r),await e.close(),await this.scanDirectoryHandle(this.activeHandle),`Guardado en workspace/presets/${n}`}let i=new Blob([r],{type:`text/javascript`}),a=URL.createObjectURL(i),o=document.createElement(`a`);return o.href=a,o.download=n,o.click(),URL.revokeObjectURL(a),`Descargado como ${n}`}async importFallbackDirectoryFiles(e){let t=Array.from(e);if(!t.length)throw Error(`No se seleccionaron archivos de la carpeta.`);let n=(t[0].webkitRelativePath||``).split(`/`)[0]||`local-folder`,r=new Map,i=[],a=[];for(let e of t){let t=(e.webkitRelativePath||e.name).replace(/\\/g,`/`).split(`/`).filter(Boolean),o=t[0]===n?t.slice(1):t;if(!o.length)continue;let s=o[0].toLowerCase();if(s===`samples`&&o.length>=3&&Ze(e.name)){let t=o[1],n=o.slice(2).join(`/`),i=r.get(t)??[];i.push({soundName:Qe(n),blob:e,mimeType:e.type||Xe(e.name)}),r.set(t,i)}else if(s===`plugins`&&o.length>=3&&/\.(m?js)$/i.test(e.name)&&!/\.worklet\.m?js$/i.test(e.name))i.push(e);else if(s===`presets`&&/\.(strudel\.js|strudel|js|txt)$/i.test(e.name)){let t=await e.text();a.push({name:e.name.replace(/\.(strudel\.js|strudel|js|txt)$/i,``),filename:e.name,...Pn(t)})}else if(s===`midi-profiles`&&/\.json$/i.test(e.name))try{let t=await e.text();await J.importProfileJson(t,`workspace`)}catch{}}let o=[];for(let[e,t]of r.entries()){let n=await U.saveAndMountBank({bankId:H(e),name:`${e} (Folder Import)`,source:`workspace`,items:t});o.push(n.id)}let s=[];for(let e of i){let t=await e.text(),n=await W.installOrUpdateFromSource({entryCode:t,source:`workspace`,enabled:!0});s.push(n.id)}P.workspaceName.set(n);let c={mode:`fallback`,folderName:n,supportsFileSystemAccess:this.state.value.supportsFileSystemAccess,observerActive:!1,banksLoaded:o,pluginsLoaded:s,presets:a,lastScanAt:Date.now(),message:`Carpeta "${n}" importada en Dexie (${o.length} bancos, ${s.length} plugins, ${a.length} presets).`};return this.state.set(c),c}async buildWorkspaceZipBytes(e){let t={};t[`presets/current-session.strudel.js`]=A(Fn({name:`current-session`,...e}));for(let e of this.state.value.presets)t[`presets/${e.filename}`]=A(e.code);let n=await B.plugins.toArray();for(let e of n){let n=e.type===`dsp-synth`?`plugins/dsp`:`plugins/visuals`,r=e.id.replace(/[^a-z0-9-_]+/gi,`-`).toLowerCase();t[`${n}/${r}.js`]=A(e.entryCode)}if(n.length===0)for(let e of Tn)t[`plugins/${e.subfolder}/${e.filename}`]=A(e.sourceCode);return k(t,{level:6})}disconnect(){this.observer?.disconnect(),this.observer=null,this.activeHandle=null,P.workspaceName.set(null),this.state.update(e=>({...e,mode:`disconnected`,folderName:null,observerActive:!1,message:`Workspace desconectado (los bancos y plugins ya importados permanecen en Dexie).`}))}startObserverIfSupported(e){if(this.observer?.disconnect(),this.observer=null,typeof window<`u`&&typeof window.FileSystemObserver==`function`)try{let t=new window.FileSystemObserver(()=>{window.clearTimeout(this.observerTimer),this.observerTimer=window.setTimeout(()=>{this.activeHandle&&this.scanDirectoryHandle(this.activeHandle)},350)});t.observe(e,{recursive:!0}).then(()=>{this.observer=t,this.state.update(e=>({...e,observerActive:!0}))}).catch(()=>{})}catch{}}},Ln=`__autosave__`,X=new class{projects=N([]);async refresh(){let e=(await B.projects.orderBy(`updatedAt`).reverse().toArray()).filter(e=>e.id!==Ln);return this.projects.set(e),e}captureKnobsSnapshot(){let e={};for(let[t,n]of L.entries())e[t]=n;return e}async saveProject(e,t,n){let r=e.trim()||`Sesión ${new Date().toLocaleTimeString()}`,i={id:n||`proj-${r.toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-|-$/g,``)||`session`}-${Date.now().toString(36).slice(-4)}`,name:r,code:t,bpm:P.bpm.value,swing:P.swing.value,key:P.key.value,knobs:this.captureKnobsSnapshot(),updatedAt:Date.now()};return await B.projects.put(i),await this.refresh(),i}async saveToWorkspacePreset(e,t){return Y.savePreset({name:e,code:t,bpm:P.bpm.value,key:P.key.value,swing:P.swing.value})}async deleteProject(e){await B.projects.delete(e),await this.refresh()}applyProjectKnobs(e){for(let[t,n]of Object.entries(e.knobs??{}))typeof n==`number`&&Number.isFinite(n)&&L.setScaled(t,n)}async saveAutosave(e){try{await B.projects.put({id:Ln,name:`Borrador automático`,code:e,bpm:P.bpm.value,swing:P.swing.value,key:P.key.value,knobs:this.captureKnobsSnapshot(),updatedAt:Date.now()})}catch{}}async getAutosave(){return B.projects.get(Ln)}},Rn=`strudel-master-recorder`,zn=`
class StrudelMasterRecorderProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.active = false;
    this.port.onmessage = (ev) => {
      if (ev.data && typeof ev.data.active === 'boolean') {
        this.active = ev.data.active;
      }
    };
  }
  process(inputs) {
    if (!this.active) return true;
    const input = inputs[0];
    if (!input || input.length === 0) return true;
    const chL = input[0];
    const chR = input[1] || input[0];
    if (chL && chL.length > 0) {
      const left = new Float32Array(chL.length);
      left.set(chL);
      const right = new Float32Array(chR.length);
      right.set(chR);
      this.port.postMessage({ left, right }, [left.buffer, right.buffer]);
    }
    return true;
  }
}
registerProcessor('${Rn}', StrudelMasterRecorderProcessor);
`;function Bn(e,t,n){let r=e.reduce((e,t)=>e+t.length,0),i=n*4,a=r*4,o=new ArrayBuffer(44+a),s=new DataView(o),c=(e,t)=>{for(let n=0;n<t.length;n++)s.setUint8(e+n,t.charCodeAt(n))};c(0,`RIFF`),s.setUint32(4,36+a,!0),c(8,`WAVE`),c(12,`fmt `),s.setUint32(16,16,!0),s.setUint16(20,1,!0),s.setUint16(22,2,!0),s.setUint32(24,n,!0),s.setUint32(28,i,!0),s.setUint16(32,4,!0),s.setUint16(34,16,!0),c(36,`data`),s.setUint32(40,a,!0);let l=44;for(let n=0;n<e.length;n++){let r=e[n],i=t[n]??r;for(let e=0;e<r.length;e++){let t=Math.max(-1,Math.min(1,r[e])),n=Math.max(-1,Math.min(1,i[e]??t));s.setInt16(l,t<0?t*32768:t*32767,!0),s.setInt16(l+2,n<0?n*32768:n*32767,!0),l+=4}}return new Blob([o],{type:`audio/wav`})}var Z=new class{state=N({recording:!1,format:`wav`,elapsedSec:0,lastRecording:null,message:`Listo para grabar la salida Master en .WAV (16-bit PCM) o .WEBM (Opus).`});workletNode=null;workletLoadedContexts=new WeakSet;mediaRecorder=null;mediaDest=null;webmChunks=[];wavLeft=[];wavRight=[];startedAt=0;tickTimer;activeFormat=`wav`;setFormat(e){this.state.value.recording||(this.activeFormat=e,this.state.update(t=>({...t,format:e})))}async start(e=this.activeFormat){if(this.state.value.recording)return;this.activeFormat=e,await v();let t=s();t.state===`suspended`&&await t.resume();let n=f().output.destinationGain;if(e===`wav`)await this.ensureWorkletTap(t,n),this.wavLeft=[],this.wavRight=[],this.workletNode?.port.postMessage({active:!0});else{if(typeof MediaRecorder>`u`)throw Error(`MediaRecorder no disponible en este navegador. Usa formato .WAV.`);this.mediaDest=t.createMediaStreamDestination(),n.connect(this.mediaDest),this.webmChunks=[];let e=MediaRecorder.isTypeSupported(`audio/webm;codecs=opus`)?`audio/webm;codecs=opus`:`audio/webm`;this.mediaRecorder=new MediaRecorder(this.mediaDest.stream,{mimeType:e}),this.mediaRecorder.ondataavailable=e=>{e.data.size>0&&this.webmChunks.push(e.data)},this.mediaRecorder.start(250)}this.startedAt=performance.now(),this.state.update(t=>({...t,recording:!0,format:e,elapsedSec:0,message:`Grabando Master (${e.toUpperCase()})...`})),this.tickTimer=window.setInterval(()=>{let e=Math.floor((performance.now()-this.startedAt)/1e3);this.state.update(t=>({...t,elapsedSec:e}))},250)}async stop(){if(!this.state.value.recording)return null;window.clearInterval(this.tickTimer);let e=Math.max(.1,(performance.now()-this.startedAt)/1e3),t=s(),n;if(this.activeFormat===`wav`)this.workletNode?.port.postMessage({active:!1}),n=Bn(this.wavLeft,this.wavRight,t.sampleRate),this.wavLeft=[],this.wavRight=[];else{if(n=await new Promise(e=>{let t=this.mediaRecorder;t?(t.onstop=()=>{e(new Blob(this.webmChunks,{type:t.mimeType||`audio/webm`}))},t.stop()):e(new Blob([],{type:`audio/webm`}))}),this.mediaDest){try{f().output.destinationGain.disconnect(this.mediaDest)}catch{}this.mediaDest=null}this.mediaRecorder=null}let r=this.state.value.lastRecording?.url;r&&URL.revokeObjectURL(r);let i=`strudel-ai-master-${new Date().toISOString().replace(/[:.]/g,`-`).slice(0,19)}.${this.activeFormat}`,a=URL.createObjectURL(n),o={blob:n,url:a,filename:i,format:this.activeFormat,bytes:n.size,durationSec:e};return this.state.set({recording:!1,format:this.activeFormat,elapsedSec:Math.round(e),lastRecording:o,message:`Grabación lista: ${i} (${(n.size/1024).toFixed(1)} KB, ${e.toFixed(1)}s).`}),o}downloadLast(){let e=this.state.value.lastRecording;if(!e)return!1;let t=document.createElement(`a`);return t.href=e.url,t.download=e.filename,t.click(),!0}async ensureWorkletTap(e,t){if(this.workletNode&&this.workletLoadedContexts.has(e))return;if(!this.workletLoadedContexts.has(e)){let t=new Blob([zn],{type:`application/javascript`}),n=URL.createObjectURL(t);try{await e.audioWorklet.addModule(n),this.workletLoadedContexts.add(e)}finally{URL.revokeObjectURL(n)}}this.workletNode=new AudioWorkletNode(e,Rn,{numberOfInputs:1,numberOfOutputs:1,channelCount:2,channelCountMode:`explicit`}),this.workletNode.port.onmessage=e=>{this.state.value.recording&&e.data?.left&&(this.wavLeft.push(e.data.left),this.wavRight.push(e.data.right))};let n=e.createGain();n.gain.value=0,t.connect(this.workletNode),this.workletNode.connect(n),n.connect(e.destination)}},Vn={minor:[0,2,3,5,7,8,10],major:[0,2,4,5,7,9,11],dorian:[0,2,3,5,7,9,10],phrygian:[0,1,3,5,7,8,10],pentatonic:[0,2,4,7,9]},Hn={c:0,"c#":1,db:1,d:2,"d#":3,eb:3,e:4,f:5,"f#":6,gb:6,g:7,"g#":8,ab:8,a:9,"a#":10,bb:10,b:11};function Un(e,t){let[n=`f`,r=`minor`]=t.toLowerCase().split(`:`),i=Hn[n.trim()]??5,a=Vn[r.trim()]??Vn.minor,o=((e-i)%12+12)%12,s=12;for(let e of a){let t=e-o,n=t>6?t-12:t<-6?t+12:t;Math.abs(n)<Math.abs(s)&&(s=n)}return Math.max(0,Math.min(127,e+s))}function Wn(e,t,n=!0){let r=n?Un(e,P.key.value):e;try{let e=s();e.state===`suspended`&&e.resume();let n=e.currentTime,i=440*2**((r-69)/12),a=e.createOscillator();a.type=`sawtooth`,a.frequency.setValueAtTime(i,n);let o=e.createBiquadFilter();o.type=`lowpass`,o.frequency.setValueAtTime(Math.max(250,Math.min(9e3,L.getScaled(`k5`,1800)*(.6+t))),n),o.Q.setValueAtTime(Math.min(14,L.getScaled(`k6`,4)),n);let c=e.createGain(),l=Math.max(.05,Math.min(.32,t*.28));c.gain.setValueAtTime(1e-4,n),c.gain.linearRampToValueAtTime(l,n+.008),c.gain.exponentialRampToValueAtTime(1e-4,n+.34),a.connect(o),o.connect(c),c.connect(e.destination),a.start(n),a.stop(n+.36),a.addEventListener(`ended`,()=>{a.disconnect(),o.disconnect(),c.disconnect()})}catch{}return r}var Gn=new class{targets=new Map;hostActions={onPlay:()=>{},onStop:()=>{},onPause:()=>{},onTapTempo:()=>{},onSetBpm:e=>P.bpm.set(e),onAiMutate:()=>{},onAiGenerate:()=>{}};constructor(){this.registerCoreTargets(),W.plugins.subscribe(()=>{this.syncDynamicDspTargets()},!0)}bindHostActions(e){this.hostActions=e}get(e){return this.targets.get(e)}listAll(){return Array.from(this.targets.values())}registerCoreTargets(){for(let e of F){let t=`knob.${e.id}`;this.targets.set(t,{id:t,category:`macro`,label:`${e.id.toUpperCase()} · ${e.label}`,kind:`continuous`,getNormalized:()=>L.getNormalized(e.id),apply:t=>{L.setNormalized(e.id,t)}})}for(let e=1;e<=8;e++)this.targets.set(`stem.${e}.gain`,{id:`stem.${e}.gain`,category:`mixer`,label:`Orbit ${e} · Fader Gain`,kind:`continuous`,getNormalized:()=>{let t=P.stems.value.find(t=>t.orbit===e);return t?Math.min(1,Math.max(0,t.gain/1.25)):.8},apply:t=>{let n=Math.max(0,Math.min(1.25,t*1.25));z.setGain(e,n),P.stems.update(t=>t.map(t=>t.orbit===e?{...t,gain:n}:t))}}),this.targets.set(`stem.${e}.mute`,{id:`stem.${e}.mute`,category:`mixer`,label:`Orbit ${e} · Mute Toggle`,kind:`trigger`,apply:(t,n)=>{if(n===!1)return;let r=P.stems.value.find(t=>t.orbit===e),i=!r||!r.muted;z.setMuted(e,i),P.stems.update(t=>t.map(t=>t.orbit===e?{...t,muted:i}:t))}}),this.targets.set(`stem.${e}.solo`,{id:`stem.${e}.solo`,category:`mixer`,label:`Orbit ${e} · Solo Toggle`,kind:`trigger`,apply:(t,n)=>{if(n===!1)return;let r=P.stems.value.find(t=>t.orbit===e),i=!r||!r.solo;z.setSolo(e,i),P.stems.update(t=>t.map(t=>t.orbit===e?{...t,solo:i}:t))}});this.targets.set(`transport.play`,{id:`transport.play`,category:`transport`,label:`Transport · Play / Eval`,kind:`trigger`,apply:(e,t)=>{t!==!1&&this.hostActions.onPlay()}}),this.targets.set(`transport.stop`,{id:`transport.stop`,category:`transport`,label:`Transport · Stop`,kind:`trigger`,apply:(e,t)=>{t!==!1&&this.hostActions.onStop()}}),this.targets.set(`transport.pause`,{id:`transport.pause`,category:`transport`,label:`Transport · Pause`,kind:`trigger`,apply:(e,t)=>{t!==!1&&this.hostActions.onPause()}}),this.targets.set(`transport.tap`,{id:`transport.tap`,category:`transport`,label:`Transport · Tap Tempo`,kind:`trigger`,apply:(e,t)=>{t!==!1&&this.hostActions.onTapTempo()}}),this.targets.set(`transport.bpm`,{id:`transport.bpm`,category:`transport`,label:`Transport · BPM (40..240)`,kind:`continuous`,getNormalized:()=>(P.bpm.value-40)/200,apply:e=>{this.hostActions.onSetBpm(Math.round(40+e*200))}});for(let e of[{id:`fx.roll-16`,fx:`roll-16`,label:`FX Pad · ROLL 1/16`},{id:`fx.roll-8`,fx:`roll-8`,label:`FX Pad · ROLL 1/8`},{id:`fx.stutter-32`,fx:`stutter-32`,label:`FX Pad · STUTTER 1/32`},{id:`fx.stutter-24`,fx:`stutter-24`,label:`FX Pad · TRIP 1/24`}])this.targets.set(e.id,{id:e.id,category:`fx`,label:e.label,kind:`momentary`,apply:(t,n)=>{n?V.engage(e.fx,P.bpm.value):V.release(e.fx)}});this.targets.set(`ai.mutate`,{id:`ai.mutate`,category:`ai`,label:`AI · Mutate Active Stem`,kind:`trigger`,apply:(e,t)=>{t!==!1&&this.hostActions.onAiMutate()}}),this.targets.set(`ai.generate`,{id:`ai.generate`,category:`ai`,label:`AI · Generate Block`,kind:`trigger`,apply:(e,t)=>{t!==!1&&this.hostActions.onAiGenerate()}})}syncDynamicDspTargets(){for(let e of Array.from(this.targets.keys()))e.startsWith(`dsp.`)&&this.targets.delete(e);let e=W.getActiveDspSynthSummaries();for(let t of e)for(let e of t.params){let n=`dsp.${t.soundName}.${e.id}`;this.targets.set(n,{id:n,category:`dsp`,label:`DSP ${t.soundName.toUpperCase()} · ${e.label}`,kind:`continuous`,getNormalized:()=>{let n=`${(P.activeStemId.value??t.soundName).replace(/^\$/,``)}.${e.id}`,r=L.getScaled(n,e.defaultValue);return e.curve===`log`&&e.min>0?Math.log(Math.max(e.min,r)/e.min)/Math.log(e.max/e.min):(r-e.min)/(e.max-e.min)},apply:n=>{let r=Math.max(0,Math.min(1,n)),i=e.curve===`log`&&e.min>0?e.min*(e.max/e.min)**+r:e.min+r*(e.max-e.min),a=(P.activeStemId.value??t.soundName).replace(/^\$/,``);L.setScaled(`${a}.${e.id}`,i),L.setScaled(`${t.soundName}.${e.id}`,i)}})}}};function Kn(e){if(e.length<2)return{type:`other`,channel:1,number:0,value:0};let t=e[0]&240,n=(e[0]&15)+1,r=e[1]&127,i=e.length>2?e[2]&127:0;return t===144?{type:i>0?`noteon`:`noteoff`,channel:n,number:r,value:i}:t===128?{type:`noteoff`,channel:n,number:r,value:i}:t===176?{type:`cc`,channel:n,number:r,value:i}:t===224?{type:`pitchbend`,channel:n,number:0,value:r|i<<7}:{type:`other`,channel:n,number:r,value:i}}function qn(e,t){return t===`rel-twos-comp`?e<=63?e:e-128:t===`rel-binary-offset`?e-64:e>=64?-(e-64):e}function Jn(e,t){let n=Math.max(0,Math.min(1,e));t?.invert&&(n=1-n),t?.curve===`exp`?n*=n:t?.curve===`log`&&(n=Math.sqrt(n));let r=t?.min??0,i=t?.max??1;return r+n*(i-r)}var Q=new class{state=N({supported:typeof navigator<`u`&&typeof navigator.requestMIDIAccess==`function`,connected:!1,inputs:[],outputs:[],activeProfile:null,activeProfileSource:null,hasCommunityBase:!1,learnTargetId:null,lastActivity:null,statusMessage:`Web MIDI listo (conecta un controlador o usa el simulador virtual).`});access=null;cc14MsbCache=new Map;async initCatalog(){if(await J.init(),!this.state.value.activeProfile){let e=J.getEffectiveById(`generic-8knob-4fader`)??J.getEffectiveProfiles()[0];e&&this.state.update(t=>({...t,activeProfile:structuredClone(e.profile),activeProfileSource:e.source,hasCommunityBase:e.hasCommunityBase}))}}async connect(){if(await this.initCatalog(),typeof navigator>`u`||typeof navigator.requestMIDIAccess!=`function`)return this.state.update(e=>({...e,supported:!1,statusMessage:`Web MIDI API no soportada en este navegador (usa Chrome/Edge/Firefox).`})),!1;try{return this.access=await navigator.requestMIDIAccess({sysex:!1}),this.access.onstatechange=()=>this.refreshPorts(),this.refreshPorts(),!0}catch(e){return this.state.update(t=>({...t,statusMessage:`Permiso Web MIDI rechazado: ${e instanceof Error?e.message:String(e)}`})),!1}}selectProfileById(e){let t=J.getEffectiveById(e);return t?(this.state.update(e=>({...e,activeProfile:structuredClone(t.profile),activeProfileSource:t.source,hasCommunityBase:t.hasCommunityBase,statusMessage:`Perfil activo: ${t.profile.manufacturer} ${t.profile.model} [${t.source}].`})),!0):!1}async restoreActiveProfileToBase(){let e=this.state.value.activeProfile;if(!e)return!1;let t=await J.restoreCommunityBase(e.id);return t?(this.state.update(e=>({...e,activeProfile:t,activeProfileSource:`community`,hasCommunityBase:!0,statusMessage:`Perfil "${t.model}" restaurado a la versión base comunitaria.`})),!0):!1}startLearn(e){this.state.update(t=>({...t,learnTargetId:e,statusMessage:`MIDI LEARN activo: mueve un knob/fader o pulsa un pad para asignar -> ${e}`}))}cancelLearn(){this.state.update(e=>({...e,learnTargetId:null,statusMessage:`MIDI Learn desactivado.`}))}async updateActiveProfileMappings(e){let t=this.state.value.activeProfile;if(!t)return;let n={...structuredClone(t),mappings:e(structuredClone(t.mappings))},r=await J.saveUserOverride(n);this.state.update(e=>({...e,activeProfile:r,activeProfileSource:`user-override`,statusMessage:`Override guardado en Dexie para "${r.model}" (${r.mappings.length} mapeos).`}))}simulateDeviceConnect(e,t=``){let n=J.resolveForDevice(e,t);return n?(this.state.update(t=>({...t,activeProfile:structuredClone(n.profile),activeProfileSource:n.source,hasCommunityBase:n.hasCommunityBase,statusMessage:`Autodetectado "${e}" -> ${n.profile.manufacturer} ${n.profile.model} [${n.source}].`})),n.profile):null}simulateMidiBytes(e,t=`Virtual MIDI`){let n=e instanceof Uint8Array?e:new Uint8Array(e);this.handleIncomingBytes(n,t)}sendLedFeedback(e,t){if(!e.ledFeedback?.enabled||!this.access)return;let n=e.ledFeedback,r=Math.max(1,Math.min(16,n.channel??(typeof e.input.channel==`number`?e.input.channel:1)))-1,i=n.number??e.input.number??0,a=t?n.onValue??127:n.offValue??0,o=(n.type??(e.input.type===`note`?`note`:`cc`))===`note`?144|r:176|r;for(let e of this.access.outputs.values())try{e.send([o,i&127,a&127])}catch{}}refreshPorts(){if(!this.access)return;let e=[],t=[];for(let t of this.access.inputs.values()){let n=t.name??`MIDI Input`,r=t.manufacturer??``;e.push({id:t.id,name:n,manufacturer:r}),t.onmidimessage=e=>{e.data&&this.handleIncomingBytes(e.data,n)}}for(let e of this.access.outputs.values())t.push({id:e.id,name:e.name??`MIDI Output`});let n=this.state.value.activeProfile,r=this.state.value.activeProfileSource,i=this.state.value.hasCommunityBase;if(e.length>0){let t=J.resolveForDevice(e[0].name,e[0].manufacturer);t&&(n=structuredClone(t.profile),r=t.source,i=t.hasCommunityBase)}this.state.update(a=>({...a,connected:!0,inputs:e,outputs:t,activeProfile:n,activeProfileSource:r,hasCommunityBase:i,statusMessage:e.length?`Web MIDI activo (${e.length} entrada(s)) — ${e[0].name}`:`Web MIDI conectado. Esperando controlador USB/BLE MIDI...`}))}handleIncomingBytes(e,t){let n=Kn(e);if(n.type===`other`)return;let r=this.state.value.learnTargetId;if(r){if(n.type===`noteoff`)return;this.captureLearnMapping(r,n,t);return}let i=this.state.value.activeProfile;if(!i)return;let a;for(let e of i.mappings)if(e.input.channel===`any`||e.input.channel===n.channel){if(e.input.type===`cc14`&&n.type===`cc`){let t=e.input.number??0,r=e.input.ccLsb??t+32,i=`${n.channel}:${t}`;if(n.number===t){this.cc14MsbCache.set(i,n.value);let t=Jn(n.value/127,e.transform);Gn.get(e.targetId)?.apply(t,n.value>0),a=e.targetId}else if(n.number===r){let t=(this.cc14MsbCache.get(i)??0)<<7|n.value,r=Jn(t/16383,e.transform);Gn.get(e.targetId)?.apply(r,t>0),a=e.targetId}}else if(e.input.type===`cc`&&n.type===`cc`&&e.input.number===n.number){let t=Gn.get(e.targetId);if(!t)continue;let r=e.input.mode??`absolute`;if(r===`rel-twos-comp`||r===`rel-binary-offset`||r===`rel-sign-bit`){let i=qn(n.value,r),a=e.input.sensitivity??.015,o=t.getNormalized?.()??.5,s=Math.max(0,Math.min(1,o+i*a));t.apply(Jn(s,e.transform),!0)}else if(r===`toggle`)n.value>=64&&(t.apply(1,!0),this.sendLedFeedback(e,!0));else if(r===`momentary`){let r=n.value>=64;t.apply(+!!r,r),this.sendLedFeedback(e,r)}else{let r=Jn(n.value/127,e.transform);t.apply(r,n.value>0)}a=e.targetId}else if(e.input.type===`note`&&(n.type===`noteon`||n.type===`noteoff`)&&e.input.number===n.number){let t=Gn.get(e.targetId);if(!t)continue;if((e.input.mode??(t.kind===`momentary`?`momentary`:`toggle`))===`momentary`){let r=n.type===`noteon`;t.apply(r?n.value/127:0,r),this.sendLedFeedback(e,r)}else n.type===`noteon`&&(t.apply(n.value/127,!0),this.sendLedFeedback(e,!0));a=e.targetId}else if(e.input.type===`pitchbend`&&n.type===`pitchbend`){let t=Gn.get(e.targetId);if(!t)continue;let r=Jn(n.value/16383,e.transform);t.apply(r,!0),a=e.targetId}}!a&&n.type===`noteon`&&i.noteInput?.enabled&&(i.noteInput.channel===void 0||i.noteInput.channel===`any`||i.noteInput.channel===n.channel)&&(a=`note-in:${Wn(n.number,n.value/127,i.noteInput.quantizeToKey!==!1)}`);let o=n.type===`cc`?`CH ${n.channel} · CC ${n.number} = ${n.value}`:n.type===`pitchbend`?`CH ${n.channel} · PITCHBEND = ${n.value}`:`CH ${n.channel} · ${n.type.toUpperCase()} #${n.number} (vel ${n.value})`;this.state.update(e=>({...e,lastActivity:{timestamp:Date.now(),deviceName:t,summary:o,targetId:a}}))}async captureLearnMapping(e,t,n){let r=Gn.get(e),i=t.type===`cc`?`cc`:t.type===`pitchbend`?`pitchbend`:`note`,a=i===`note`?r?.kind===`momentary`?`momentary`:`toggle`:`absolute`,o={id:`learn-${e.replace(/[^a-z0-9]+/gi,`-`)}-${Date.now()%1e4}`,label:`${i.toUpperCase()}${i===`pitchbend`?``:` ${t.number}`} -> ${r?.label??e}`,input:{type:i,channel:t.channel,...i===`pitchbend`?{}:{number:t.number},mode:a},targetId:e,transform:{min:0,max:1,curve:`linear`,invert:!1}};await this.updateActiveProfileMappings(t=>[...t.filter(t=>t.targetId!==e),o]),this.state.update(t=>({...t,learnTargetId:null,lastActivity:{timestamp:Date.now(),deviceName:n,summary:`LEARNED: ${o.label}`,targetId:e},statusMessage:`MIDI Learn asignado: ${o.label} (guardado como override en Dexie).`}))}},Yn=[{suffix:`.every(4, x => x.rev())`,desc:`Añade inversión rítmica cada 4 ciclos.`},{suffix:`.jux(x => x.fast(2))`,desc:`Desdobla el estéreo a doble velocidad en un canal.`},{suffix:`.every(3, x => x.degradeBy(0.25))`,desc:`Introduce micro-variaciones probabilísticas cada 3 ciclos.`},{suffix:`.sometimesBy(0.2, x => x.fast(2))`,desc:`Dispara redobles ocasionales sincronizados al ciclo.`},{suffix:`.off(0.125, x => x.gain(0.45))`,desc:`Crea eco rítmico desplazado a semicorchea.`}],Xn=0;function Zn(e,t,n){let r=e.startsWith(`$`)?e:`$${e}`;if(n||!t.has(r))return r;for(let e=2;e<=9;e++){let n=`${r}${e}`;if(!t.has(n))return n}return`${r}_${Date.now()%100}`}function Qn(e){let t=R(e.existingCode),n=t.find(t=>t.id===e.activeStemId)??t[0],r=e.prompt.toLowerCase();if(e.action===`mutate`&&n){let t=e.existingCode.split(`
`).slice(n.lineStart-1,n.lineEnd).join(`
`).trim(),i=Yn[Xn%Yn.length];/doble|fast|r[áa]pid/i.test(r)?i={suffix:`.every(2, x => x.fast(2))`,desc:`Acelera al doble de velocidad cada 2 ciclos.`}:/eco|delay|espacio|reverb/i.test(r)?i={suffix:`.delay(k8)
  .delayfeedback(0.55)
  .room(k7)`,desc:`Añade profundidad espacial con delay y reverb.`}:/rev|invert|al rev/i.test(r)?i=Yn[0]:Xn++;let a=t.includes(i.suffix)?t.replace(i.suffix,`.every(2, x => x.gain(0.85))`):`${t}\n  ${i.suffix}`;return{action:`mutate`,label:n.id,code:a,explanation:`Mutación algorítmica local (0 MB): ${i.desc}`,provider:`algo-fallback`}}let i=new Set(t.map(e=>e.id)),a=e.action!==`append`,o=e.customSynths.find(e=>e.soundName!==`acid303`&&r.includes(e.soundName.toLowerCase()));if(o){let t=Zn(`$${o.soundName.replace(/[^a-z0-9]/gi,``)}`,i,a),n=o.params.slice(0,3).map(e=>e===`lpf`?`  .lpf(k5)`:e===`resonance`?`  .resonance(k6)`:e===`decay`?`  .decay(k4)`:`  .${e}(0.55)`).join(`
`);return{action:e.action,label:t,code:`${t}: n("0 3 7 [10 7] 5 3")\n  .scale("${e.key}")\n  .s("${o.soundName}")${n?`\n${n}`:``}\n  .room(k7)\n  .gain(0.62)`,explanation:`Generador local: melodía en ${e.key} usando el plugin DSP dinámico "${o.soundName}".`,provider:`algo-fallback`}}let s=e.bankDetails??[],c=s.find(e=>r.includes(e.id.toLowerCase()))??(r.includes(`808`)?s.find(e=>e.id.includes(`808`)):void 0);if(c){let t=Zn(`$${c.id.replace(/[^a-z0-9]/gi,``)}`,i,a),n=new Set(c.sounds),r=n.has(`cb`),o=n.has(`bd`)&&n.has(`sd`)?r?`bd ~ [~ bd] ~, ~ sd ~ sd, ~ cb ~ [cb ~], hh*8`:`bd ~ [~ bd] ~, ~ sd ~ [~ sd], hh*8`:c.sounds.slice(0,4).join(` `);return{action:e.action,label:t,code:`${t}: s("${o}")\n  .bank("${c.id}")\n  .room(k7)\n  .gain(0.84)`,explanation:`Generador local: ritmo sobre el banco Dexie "${c.id}" (${c.sounds.slice(0,6).join(`, `)}).`,provider:`algo-fallback`}}if(r.includes(`acid`)||r.includes(`bajo`)||r.includes(`bass`)){let t=Zn(`$bass`,i,a);return{action:e.action,label:t,code:`${t}: n("0 0 [3 5] ~ 7 [10 7] 5 3")\n  .scale("${e.key}")\n  .s("acid303")\n  .lpf(k5)\n  .resonance(k6)\n  .decay(k4)\n  .delay(k8)\n  .delayfeedback(0.4)\n  .gain(0.76)`,explanation:`Generador local: línea ácida en ${e.key} con motor acid303 vinculada a k4/k5/k6/k8.`,provider:`algo-fallback`}}if(r.includes(`break`)||r.includes(`drum`)||r.includes(`ritmo`)||r.includes(`jungle`)){let t=s.find(e=>e.id===`core909`)?.id??e.availableBanks[0]??`core909`,n=Zn(`$break`,i,a);return{action:e.action,label:n,code:`${n}: s("bd ~ [~ bd] ~, ~ sd ~ [~ sd], hh*8")\n  .bank("${t}")\n  .every(4, x => x.fast(2))\n  .room(k7)\n  .gain(0.86)`,explanation:`Generador local: patrón breakbeat sincopado sobre el banco "${t}".`,provider:`algo-fallback`}}let l=Zn(i.has(`$lead`)?`$pad`:`$lead`,i,a),u=e.customSynths.find(e=>e.soundName!==`acid303`);return u?{action:e.action,label:l,code:`${l}: n("0 4 7 [11 9] 7 4")\n  .scale("${e.key}")\n  .s("${u.soundName}")\n  .lpf(k5)\n  .delay(k8)\n  .delayfeedback(0.45)\n  .room(k7)\n  .gain(0.55)`,explanation:`Generador local: capa melódica en ${e.key} usando tu plugin DSP "${u.soundName}".`,provider:`algo-fallback`}:{action:e.action,label:l,code:`${l}: n("0 4 7 [11 9] 7 4")\n  .scale("${e.key}")\n  .s("sine")\n  .fm(k3)\n  .fmh(k2)\n  .delay(k8)\n  .delayfeedback(0.48)\n  .room(k7)\n  .gain(0.46)`,explanation:`Generador local: capa melódica FM en ${e.key} vinculada a k2/k3/k7/k8.`,provider:`algo-fallback`}}var $=``,$n=new Set;function er(){let e=$.length>0;for(let t of $n)t(e)}function tr(e){$=e.trim(),er()}function nr(){$=``,er()}function rr(){return $.length>0}function ir(){return $?$.length<=8?`••••••••`:`${$.slice(0,4)}••••${$.slice(-4)}`:``}function ar(){return $?{Authorization:`Bearer ${$}`}:{}}function or(e){let t=e;return $&&(t=t.split($).join(`[REDACTED_KEY]`)),t=t.replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]{8,}/gi,`$1[REDACTED]`),t=t.replace(/\b(sk|gsk|or)-[A-Za-z0-9_-]{10,}\b/g,`$1-[REDACTED]`),t}function sr(e){return $n.add(e),e(rr()),()=>{$n.delete(e)}}typeof window<`u`&&(window.addEventListener(`pagehide`,nr),window.addEventListener(`beforeunload`,nr));var cr={name:`strudel_block_response`,strict:!0,schema:{type:`object`,properties:{label:{type:`string`,description:`Labeled stem name starting with $, e.g. $bass, $drums, $arp, $lead, $perc`},code:{type:`string`,description:`Valid Strudel JavaScript labeled track starting with "$name: ..." with NO markdown fences.`},explanation:{type:`string`,description:`Brief 1-sentence musical explanation in Spanish.`}},required:[`label`,`code`,`explanation`],additionalProperties:!1}};function lr(e){let t=e.bankDetails?.length?e.bankDetails.map(e=>`- "${e.id}" [${e.source}] -> sonidos: ${e.sounds.slice(0,16).join(`, `)||`bd, sd, hh`}`).join(`
`):(e.availableBanks.length?e.availableBanks:[`core909`]).map(e=>e===`core909`?`- "core909" [core] -> sonidos: bd, sd, hh, oh, cp`:`- "${e}" -> usa .bank("${e}")`).join(`
`),n=e.customSynths.length?e.customSynths.map(e=>`- "${e.soundName}"${e.name?` (${e.name})`:``} -> invoca con .s("${e.soundName}") | parámetros: ${e.params.join(`, `)}`).join(`
`):`- "acid303" -> invoca con .s("acid303") | parámetros: lpf, resonance, decay, accent`,r=e.customSynths.find(e=>e.soundName!==`acid303`),i=r?`\nEjemplo 4 (Plugin DSP dinámico activo "${r.soundName}"):\n{"label":"$${r.soundName}","code":"$${r.soundName}: n(\\"0 3 7 10\\")\\n  .scale(\\"${e.key}\\")\\n  .s(\\"${r.soundName}\\")${r.params.slice(0,2).map(e=>`\\n  .${e}(0.5)`).join(``)}\\n  .gain(0.65)","explanation":"Capa melódica usando el motor DSP dinámico ${r.soundName}."}`:``;return`Eres un experto live-coder de Strudel (JavaScript). Generas EXCLUSIVAMENTE bloques de código Strudel válidos y musicales en formato JSON.

REGLAS ESTRICTAS DE SINTAXIS STRUDEL (OBLIGATORIAS):
1. SIEMPRE usa sintaxis de pista etiquetada con DOS PUNTOS: \`$nombre: ...\` (NUNCA \`$nombre = ...\`, NUNCA sintaxis Haskell/Tidal \`d1 $\`), y formatea cada método encadenado en una nueva línea con 2 espacios e inicio en punto (\`\\n  .metodo(...)\`).
2. Silencios en mini-notación: usa \`~\` (NUNCA \`.\` como silencio).
3. Funciones válidas: \`s()\`, \`note()\`, \`n()\`, \`.scale()\`, \`.bank()\`, \`.lpf()\`, \`.hpf()\`, \`.resonance()\`, \`.decay()\`, \`.gain()\`, \`.pan()\`, \`.room()\`, \`.delay()\`, \`.delayfeedback()\`, \`.fm()\`, \`.fm2()\`, \`.fm3()\`, \`.fm4()\`, \`.fmh()\`, \`.fmh2()\`, \`.fmh3()\`, \`.fmh4()\`, \`.fmdecay()\`, \`.jux(rev)\`, \`.every()\`, \`.fast()\`, \`.slow()\`, \`.euclid()\`, \`.struct()\`, \`.degradeBy()\`.
4. NUNCA uses \`.feedback()\` (usa \`.delayfeedback()\`), NUNCA uses \`.s("fm:synth")\` (usa \`.s("sine").fm(3).fmh(2)\`), NUNCA uses \`hc\`/\`ho\` (usa \`hh\`/\`oh\`).
5. Controles táctiles en vivo disponibles como variables globales: \`k1\` (MORPH), \`k2\` (TIMBRE/FMH), \`k3\` (FM DEPTH), \`k4\` (DECAY), \`k5\` (CUTOFF), \`k6\` (RESO), \`k7\` (REVERB), \`k8\` (DELAY).
6. Bancos de samples locales/Dexie instalados ahora (úsalos con \`.bank("<id>")\`):
${t}
7. Sintetizadores integrados: sawtooth, square, triangle, sine.
8. Catálogo completo General MIDI (@strudel/soundfonts, 125 instrumentos con prefijo \`gm_\`, variaciones con \`.n(0..N)\`):
   - Teclados/Órganos: gm_piano, gm_epiano1, gm_epiano2, gm_clavinet, gm_harpsichord, gm_drawbar_organ, gm_rock_organ, gm_vibraphone, gm_marimba, gm_celesta
   - Bajos: gm_acoustic_bass, gm_electric_bass_finger, gm_electric_bass_pick, gm_fretless_bass, gm_slap_bass_1, gm_synth_bass_1, gm_synth_bass_2
   - Cuerdas/Coros: gm_violin, gm_cello, gm_pizzicato_strings, gm_string_ensemble_1, gm_synth_strings_1, gm_choir_aahs, gm_orchestral_harp
   - Guitarras/Vientos/Metales: gm_acoustic_guitar_nylon, gm_electric_guitar_jazz, gm_electric_guitar_clean, gm_overdriven_guitar, gm_trumpet, gm_brass_section, gm_alto_sax, gm_tenor_sax, gm_flute, gm_sitar, gm_kalimba
   - Leads/Pads/FX: gm_lead_1_square, gm_lead_2_sawtooth, gm_lead_8_bass_lead, gm_pad_warm, gm_pad_poly, gm_pad_choir, gm_pad_sweep, gm_fx_crystal, gm_fx_atmosphere, gm_steel_drums, gm_taiko_drum
9. Motores DSP personalizados activos ahora:
${n}

EJEMPLOS FEW-SHOT VÁLIDOS:
Ejemplo 1 (Bajo ácido):
{"label":"$bass","code":"$bass: n(\\"0 0 3 [5 7] 0 10 7 3\\")\\n  .scale(\\"${e.key}\\")\\n  .s(\\"acid303\\")\\n  .lpf(k5)\\n  .resonance(k6)\\n  .decay(k4)\\n  .gain(0.75)","explanation":"Bajo ácido sincopado en ${e.key} usando el motor acid303."}

Ejemplo 2 (Percusión breakbeat):
{"label":"$drums","code":"$drums: s(\\"bd ~ [~ bd] ~, ~ sd ~ [sd ~], hh*8\\")\\n  .bank(\\"core909\\")\\n  .gain(0.85)","explanation":"Ritmo breakbeat sincopado con el kit core909."}

Ejemplo 3 (Arpegio FM):
{"label":"$arp","code":"$arp: n(\\"0 2 4 7 9 7 4 2\\")\\n  .scale(\\"${e.key}\\")\\n  .s(\\"sine\\")\\n  .fm(k3)\\n  .fmh(k2)\\n  .delay(k8)\\n  .delayfeedback(0.45)\\n  .room(k7)\\n  .gain(0.45)","explanation":"Arpegio cristalino FM mapeado a los encoders de timbre y espacio."}${i}

Devuelve SOLO un objeto JSON válido con las claves exactas: "label", "code", "explanation".`}function ur(e){let t=R(e.existingCode),n=t.length?t.map(e=>`${e.id} (orbit ${e.orbit})`).join(`, `):`ninguna todavía`,r={generate:`Genera o reemplaza un bloque etiquetado que cumpla exactamente la petición del usuario.`,mutate:`Muta y evoluciona SOLO la pista enfocada (${e.activeStemId??`$bass`}) manteniendo la escala ${e.key}, su rol musical y el tempo global.`,append:`Crea una NUEVA capa complementaria con un nombre de pista que NO exista todavía en [${t.map(e=>e.id).join(`, `)}].`};return`CONTEXTO MUSICAL GLOBAL:
- Tempo: ${e.bpm} BPM | Swing: ${e.swing}% | Tonalidad/Escala: ${e.key}
- Pistas existentes: ${n}
- Acción solicitada: ${e.action.toUpperCase()} — ${r[e.action]}
- Pista enfocada actualmente: ${e.activeStemId??`ninguna`}

CÓDIGO ACTUAL DE LA SESIÓN:
${e.existingCode}

PETICIÓN DEL USUARIO:
${e.prompt}`}function dr(e){return e.trim().replace(/\/+$/,``)}function fr(e,t){let n=or(t instanceof Error?t.message:String(t));return/^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)/i.test(e)&&/failed to fetch|networkerror|load failed/i.test(n)?`No se pudo conectar con ${e}. Si usas Ollama en local, asegúrate de habilitar CORS:\nPowerShell: $env:OLLAMA_ORIGINS="*"; ollama serve\nLM Studio: activa "Enable CORS" en Local Server.`:n}async function pr(e){let t=`${dr(e)}/models`,n=await fetch(t,{method:`GET`,headers:{...ar()}});if(!n.ok)throw Error(`HTTP ${n.status} al consultar ${t}`);return((await n.json()).data??[]).map(e=>e.id).filter(e=>!!e)}function mr(e,t){let n=Kt(e.replace(/<thought>[\s\S]*?<\/thought>/gi,``).replace(/<think>[\s\S]*?<\/think>/gi,``).trim());try{let e=JSON.parse(n);if(e&&typeof e.code==`string`)return e}catch{let e=/\{[\s\S]*\}/.exec(n);if(e)try{let t=JSON.parse(e[0]);if(t&&typeof t.code==`string`)return t}catch{}}return{label:/^\s*(\$[a-zA-Z0-9_]+)\s*:/m.exec(n)?.[1]??t,code:n,explanation:`Bloque generado por API OpenAI-compatible.`}}async function hr(e,t){let n=`${dr(e.baseUrl)}/chat/completions`,r={"Content-Type":`application/json`,...ar()},i=[{type:`json_schema`,json_schema:cr},{type:`json_object`},void 0],a=`Sin respuesta del endpoint OpenAI-compatible.`;for(let o of i){let i={model:e.model,messages:t,temperature:e.temperature??.25};o&&(i.response_format=o);let s=await fetch(n,{method:`POST`,headers:r,body:JSON.stringify(i),signal:e.signal});if(s.ok){let e=(await s.json()).choices?.[0]?.message?.content;if(!e)throw Error(`El modelo devolvió una respuesta vacía.`);return e}if(s.status===401||s.status===403)throw Error(`Autenticación rechazada (HTTP ${s.status}). Verifica tu API Key BYOK temporal en Ajustes.`);let c=or(await s.text().catch(()=>``));if(a=`HTTP ${s.status}: ${c.slice(0,240)}`,s.status!==400&&s.status!==422)throw Error(a)}throw Error(a)}async function gr(e,t,n){let r=lr(e),i=ur(e),a=e.activeStemId??`$ai`,o=[{role:`system`,content:r},{role:`user`,content:i}],s=await hr(t,o),c=mr(s,a),l=await qt(c.code??``,n);if(l.valid)return{action:e.action,label:c.label??a,code:l.sanitizedCode,explanation:c.explanation??`Bloque validado y listo.`,repaired:!1,provider:`openai-compat`};o.push({role:`assistant`,content:s},{role:`user`,content:`El código generado falló la validación de Strudel con estos errores exactos:\n${l.errors.join(`
`)}\nCorrige el bloque y devuelve SOLO el JSON válido con "label", "code" y "explanation".`});let u=mr(await hr(t,o),a),d=await qt(u.code??``,n);if(!d.valid)throw Error(`El código falló incluso tras auto-reparación:\n${d.errors.join(`
`)}`);return{action:e.action,label:u.label??a,code:d.sanitizedCode,explanation:u.explanation??`Bloque auto-reparado y validado.`,repaired:!0,provider:`openai-compat`}}var _r=[{id:`Qwen2.5-Coder-1.5B-Instruct-q4f16_1-MLC`,label:`Qwen2.5 Coder 1.5B (~1.1 GB VRAM · Rápido)`},{id:`Qwen2.5-Coder-3B-Instruct-q4f16_1-MLC`,label:`Qwen2.5 Coder 3B (~2.1 GB VRAM · Mayor precisión)`},{id:`Llama-3.2-3B-Instruct-q4f16_1-MLC`,label:`Llama 3.2 3B (~2.0 GB VRAM · General)`}];function vr(){return typeof navigator<`u`&&`gpu`in navigator}var yr=`https://esm.run/@mlc-ai/web-llm`,br=new class{state=N({status:`idle`,progress:0,modelId:null,message:vr()?`WebGPU detectado. Pulsa "Cargar modelo en GPU" para usar IA local 100% en navegador.`:`WebGPU no está disponible en este navegador/dispositivo.`,webGpuAvailable:vr()});engine=null;isReady(){return this.engine!==null&&this.state.value.status===`ready`}async loadModel(e){if(!vr()){let e=`WebGPU no disponible. Usa Ollama/LM Studio o el modo algorítmico 0 MB.`;throw this.state.update(t=>({...t,status:`error`,message:e})),Error(e)}let t=e.trim()||_r[0].id;this.state.update(e=>({...e,status:`loading`,progress:0,modelId:t,message:`Cargando runtime WebLLM y pesos de ${t}...`}));try{this.engine?.unload&&(await this.engine.unload(),this.engine=null);let e=await import(yr);if(typeof e.CreateMLCEngine!=`function`)throw Error(`No se pudo inicializar CreateMLCEngine desde @mlc-ai/web-llm.`);this.engine=await e.CreateMLCEngine(t,{initProgressCallback:e=>{let t=Math.max(0,Math.min(1,e.progress??0));this.state.update(n=>({...n,progress:t,message:e.text||`Inicializando GPU (${Math.round(t*100)}%)...`}))}}),this.state.update(e=>({...e,status:`ready`,progress:1,modelId:t,message:`WebGPU listo: ${t}`}))}catch(e){let t=e instanceof Error?e.message:String(e);throw this.state.update(e=>({...e,status:`error`,progress:0,message:`Error cargando WebLLM: ${t}`})),e}}async unload(){this.engine?.unload&&await this.engine.unload(),this.engine=null,this.state.update(e=>({...e,status:`idle`,progress:0,modelId:null,message:`Modelo WebGPU descargado de la VRAM.`}))}async generateValidatedBlock(e,t,n=.25){if(!this.engine)throw Error(`Modelo WebLLM no cargado todavía. Cárgalo primero desde Ajustes → WebLLM (WebGPU).`);let r=e.activeStemId??`$ai`,i=[{role:`system`,content:lr(e)},{role:`user`,content:ur(e)}],a=(await this.engine.chat.completions.create({messages:i,temperature:n})).choices?.[0]?.message?.content??``,o=mr(a,r),s=await qt(o.code??``,t);if(s.valid)return{action:e.action,label:o.label??r,code:s.sanitizedCode,explanation:o.explanation??`Generado localmente en WebGPU.`,repaired:!1,provider:`webllm`};i.push({role:`assistant`,content:a},{role:`user`,content:`El código falló la validación de Strudel:\n${s.errors.join(`
`)}\nDevuelve SOLO JSON válido con "label", "code" y "explanation".`});let c=mr((await this.engine.chat.completions.create({messages:i,temperature:n})).choices?.[0]?.message?.content??``,r),l=await qt(c.code??``,t);if(!l.valid)throw Error(`WebLLM falló tras auto-reparación:\n${l.errors.join(`
`)}`);return{action:e.action,label:c.label??r,code:l.sanitizedCode,explanation:c.explanation??`Auto-reparado localmente en WebGPU.`,repaired:!0,provider:`webllm`}}},xr=[{value:`F:minor`,label:`F min`},{value:`C:minor`,label:`C min`},{value:`G:minor`,label:`G min`},{value:`D:minor`,label:`D min`},{value:`A:minor`,label:`A min`},{value:`E:minor`,label:`E min`},{value:`C:major`,label:`C maj`},{value:`F:major`,label:`F maj`},{value:`G:major`,label:`G maj`},{value:`D:dorian`,label:`D dor`},{value:`E:phrygian`,label:`E phr`}];function Sr(e,t){e.className=`zone-transport hw-panel rounded-lg px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-1.5 min-w-0`,e.innerHTML=`
    <!-- Order 1: Brand + Transport -->
    <div class="order-1 flex items-center gap-1.5 sm:gap-2 shrink-0">
      <div class="flex items-center gap-1.5 shrink-0">
        <img src="/icons/icon.svg" alt="Strudel AI" class="w-6 h-6 sm:w-7 sm:h-7 rounded border border-chassis-700" />
        <div class="leading-none">
          <div class="font-mono font-bold text-[11px] sm:text-xs tracking-wider text-cyan-300">STRUDEL</div>
          <div class="font-mono text-[9px] tracking-widest text-slate-400 hidden sm:block">AI // HYBRID GROOVEBOX</div>
        </div>
      </div>

      <div class="flex items-center gap-1 shrink-0">
        <button type="button" data-play class="hw-btn w-7 h-7 sm:w-8 rounded flex items-center justify-center text-xs text-emerald-400 border-emerald-500/40" title="Play / Evaluar (Ctrl+Enter)" aria-label="Reproducir">▶</button>
        <button type="button" data-stop class="hw-btn w-6 h-7 sm:w-7 rounded flex items-center justify-center text-xs text-slate-300" title="Stop (Ctrl+.)" aria-label="Detener">■</button>
        <button type="button" data-pause class="hw-btn w-6 h-7 sm:w-7 rounded flex items-center justify-center text-xs text-slate-300" title="Pause" aria-label="Pausar">⏸</button>
      </div>
    </div>

    <!-- Order 2: Core Clock & Key (stays on Row 1 at 500px) -->
    <div class="order-2 hw-bezel rounded px-1.5 sm:px-2 py-1 flex items-center gap-x-1.5 font-mono text-[10px] sm:text-[11px] min-w-0">
      <label for="transport-bpm" class="flex items-center gap-0.5 shrink-0">
        <input id="transport-bpm" name="bpm" data-bpm type="number" min="40" max="240" step="1" value="${P.bpm.value}" class="hw-num-input w-7 sm:w-9 bg-transparent text-right text-cyan-200 font-bold tabular-nums focus:outline-none" aria-label="BPM" />
        <span class="text-[8px] sm:text-[9px] text-slate-400">BPM</span>
      </label>

      <span class="text-slate-700">|</span>
      <span class="text-slate-400 text-[9px] sm:text-[10px] shrink-0"><span class="hidden sm:inline">CYCLE: </span><strong data-cycle class="text-cyan-300 tabular-nums">00.0 / 16</strong></span>

      <span class="text-slate-700">|</span>
      <label for="transport-key" class="flex items-center gap-1 text-[9px] sm:text-[10px] text-slate-400 shrink-0">
        <span class="hidden sm:inline">KEY:</span>
        <select id="transport-key" name="key" data-key aria-label="Tonalidad global" class="bg-chassis-900 border border-chassis-700 rounded px-1 py-0.5 text-[9px] sm:text-[10px] font-bold text-amber-300 focus:outline-none focus:border-amber-400 cursor-pointer">
          ${xr.map(e=>`<option value="${e.value}">${e.label}</option>`).join(``)}
        </select>
      </label>
    </div>

    <!-- Order 4 on <lg (Row 2), Order 3 on lg+ (Row 1) -->
    <div class="order-4 lg:order-3 hw-bezel rounded px-1.5 py-1 flex items-center gap-1.5 font-mono text-[9px] sm:text-[10px] shrink-0">
      <button type="button" data-tap class="hw-btn px-1.5 py-0.5 rounded text-[9px] text-amber-300 shrink-0" title="Tap Tempo">TAP</button>
      <span class="text-slate-700">|</span>
      <label for="transport-swing" class="flex items-center gap-0.5 text-slate-400 shrink-0">
        <span class="hidden sm:inline">SWING:</span>
        <span class="sm:hidden">SW:</span>
        <input id="transport-swing" name="swing" data-swing type="number" min="0" max="75" step="1" value="${P.swing.value}" class="hw-num-input w-5 sm:w-6 bg-transparent text-right text-slate-100 font-semibold tabular-nums focus:outline-none" aria-label="Swing porcentaje" />
        <span>%</span>
      </label>
    </div>

    <!-- Order 5 on <lg (Row 2), Order 4 on lg+ (Row 1, pushed right with ml-auto) -->
    <div class="order-5 lg:order-4 lg:ml-auto flex items-center gap-1.5 font-mono text-[10px] min-w-0">
      <div class="hw-bezel rounded px-1.5 sm:px-2 py-1 flex items-center gap-1.5 min-w-0">
        <div class="flex items-center gap-1" title="Carga de audio AudioWorklet DSP">
          <span class="text-slate-400">CPU:</span>
          <strong data-cpu-text class="text-emerald-300 tabular-nums w-6 text-right">0%</strong>
          <div class="w-8 sm:w-10 h-1.5 rounded-sm bg-chassis-850 overflow-clip border border-chassis-700/60 hidden sm:block">
            <div data-cpu-bar class="h-full w-0 bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 transition-[width] duration-150"></div>
          </div>
        </div>

        <span class="text-slate-700">|</span>

        <div class="flex items-center gap-1" title="Memoria JS / Cache Audio">
          <span class="text-slate-400">RAM:</span>
          <strong data-ram-text class="text-cyan-200 tabular-nums">--</strong>
          <div class="w-8 h-1.5 rounded-sm bg-chassis-850 overflow-clip border border-chassis-700/60 hidden xl:block">
            <div data-ram-bar class="h-full w-1/5 bg-cyan-400/80 transition-[width] duration-300"></div>
          </div>
        </div>

        <span class="text-slate-700 hidden sm:inline">|</span>

        <div class="hidden sm:flex items-center gap-1" title="Nivel Master estéreo">
          <span class="text-slate-400">OUT</span>
          <div class="w-12 h-2 rounded-sm bg-chassis-850 overflow-clip border border-chassis-700/60">
            <div data-master-meter class="h-full w-0 bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 transition-[width] duration-75"></div>
          </div>
        </div>
      </div>

      <button
        type="button"
        data-open-library
        class="hw-btn px-1.5 sm:px-2 py-0.5 rounded text-cyan-300 border-cyan-500/35 shrink-0"
        title="Abrir Librería Dexie, Workspace Local y Plugins Dinámicos"
      >
        <span class="sm:hidden">LIB</span>
        <span class="hidden sm:inline" data-lib-count>LIB: 1B · 3P</span>
      </button>
      <button
        type="button"
        data-open-midi
        class="hw-btn px-1.5 sm:px-2 py-0.5 rounded text-amber-300 border-amber-500/35 shrink-0"
        title="Web MIDI Universal, Perfiles Comunitarios y MIDI Learn"
      >MIDI</button>
      <button
        type="button"
        data-rec-btn
        class="hidden md:inline-flex items-center gap-1 hw-btn px-2 py-0.5 rounded text-rose-300 border-rose-500/35 shrink-0"
        title="Grabar salida Master (.WAV / .WEBM)"
      >● REC</button>
      <button
        type="button"
        data-open-projects
        class="hidden xl:inline-flex hw-btn px-2 py-0.5 rounded text-slate-200 shrink-0"
        title="Proyectos locales (Dexie) y Exportación Audio"
      >PROJ</button>
      <button
        type="button"
        data-ws-badge
        class="hidden hw-btn px-1.5 py-0.5 rounded bg-indigo-500/15 border-indigo-400/40 text-indigo-200 truncate max-w-[9rem]"
        title="Gestionar o reconectar Workspace local"
      >WS: LOCAL</button>
      <span data-ai-pill class="px-1.5 sm:px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 truncate max-w-[6.5rem] sm:max-w-[13rem]">OPENAI-COMPAT READY</span>
    </div>

    <!-- Order 3 on <lg (Row 1 right), Order 5 on lg+ (Row 1 far right) -->
    <div class="order-3 lg:order-5 flex items-center gap-1 shrink-0">
      <button type="button" data-fullscreen class="hw-btn w-6 h-7 sm:w-7 rounded flex items-center justify-center text-slate-300" title="Pantalla completa" aria-label="Pantalla completa">⛶</button>
      <button type="button" data-settings class="hw-btn w-6 h-7 sm:w-7 rounded flex items-center justify-center text-slate-200" title="Ajustes IA, Dexie y Créditos" aria-label="Ajustes">⚙</button>
    </div>
  `;let n=e.querySelector(`[data-play]`),r=e.querySelector(`[data-stop]`),i=e.querySelector(`[data-pause]`),a=e.querySelector(`[data-bpm]`),o=e.querySelector(`[data-swing]`),s=e.querySelector(`[data-key]`),c=e.querySelector(`[data-cycle]`),l=e.querySelector(`[data-cpu-text]`),u=e.querySelector(`[data-cpu-bar]`),d=e.querySelector(`[data-ram-text]`),f=e.querySelector(`[data-ram-bar]`),p=e.querySelector(`[data-master-meter]`),m=e.querySelector(`[data-open-library]`),h=e.querySelector(`[data-open-midi]`),g=e.querySelector(`[data-rec-btn]`),_=e.querySelector(`[data-open-projects]`),v=e.querySelector(`[data-lib-count]`),y=e.querySelector(`[data-ws-badge]`),b=e.querySelector(`[data-ai-pill]`);n.addEventListener(`click`,t.onPlay),r.addEventListener(`click`,t.onStop),i.addEventListener(`click`,t.onPause),m.addEventListener(`click`,()=>t.onOpenLibrary(`samples`)),h.addEventListener(`click`,t.onOpenMidi),g.addEventListener(`click`,t.onToggleRec),_.addEventListener(`click`,t.onOpenProjectsRec),y.addEventListener(`click`,t.onWorkspaceBadgeClick),Q.state.subscribe(e=>{e.learnTargetId?(h.textContent=`LEARN...`,h.className=`hw-btn px-1.5 sm:px-2 py-0.5 rounded bg-amber-500/25 border-amber-400 text-amber-200 font-bold animate-pulse shrink-0`):e.inputs.length>0?(h.textContent=`MIDI (${e.inputs.length})`,h.className=`hw-btn px-1.5 sm:px-2 py-0.5 rounded bg-emerald-500/20 border-emerald-400/60 text-emerald-300 shrink-0`):(h.textContent=`MIDI`,h.className=`hw-btn px-1.5 sm:px-2 py-0.5 rounded text-amber-300 border-amber-500/35 shrink-0`)},!0),Z.state.subscribe(e=>{e.recording?(g.textContent=`■ ${String(Math.floor(e.elapsedSec/60)).padStart(2,`0`)}:${String(e.elapsedSec%60).padStart(2,`0`)}`,g.className=`hidden md:inline-flex items-center gap-1 hw-btn px-2 py-0.5 rounded bg-rose-500/25 border-rose-400 text-rose-200 font-bold animate-pulse shrink-0`):(g.textContent=`● REC`,g.className=`hidden md:inline-flex items-center gap-1 hw-btn px-2 py-0.5 rounded text-rose-300 border-rose-500/35 shrink-0`)},!0);let x=()=>{let e=Math.max(1,U.banks.value.length),t=W.plugins.value.filter(e=>e.enabled).length||3;v.textContent=`LIB: ${e}B · ${t}P`};U.banks.subscribe(x,!0),W.plugins.subscribe(x,!0),e.querySelector(`[data-fullscreen]`).addEventListener(`click`,()=>{document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.()}),e.querySelector(`[data-settings]`).addEventListener(`click`,t.onOpenSettings),a.addEventListener(`change`,()=>{let e=Number(a.value);Number.isFinite(e)&&K.setBpm(e)}),a.addEventListener(`wheel`,e=>{e.preventDefault();let t=e.deltaY<0?1:-1;K.setBpm(P.bpm.value+t)},{passive:!1});let S=[];return e.querySelector(`[data-tap]`).addEventListener(`click`,()=>{let e=performance.now();if(S.length&&e-S[S.length-1]>2e3&&(S.length=0),S.push(e),S.length>4&&S.shift(),S.length>=2){let e=(S[S.length-1]-S[0])/(S.length-1);K.setBpm(Math.round(6e4/e))}}),o.addEventListener(`change`,()=>{let e=Math.max(0,Math.min(75,Math.round(Number(o.value)||0)));o.value=String(e),P.swing.set(e)}),s.addEventListener(`change`,()=>{P.key.set(s.value)}),P.bpm.subscribe(e=>{a.value=String(e)},!0),P.swing.subscribe(e=>{o.value=String(e)},!0),P.key.subscribe(e=>{if(!xr.some(t=>t.value===e)){let t=document.createElement(`option`);t.value=e,t.textContent=e.replace(`:`,` `),s.appendChild(t)}s.value=e},!0),P.transport.subscribe(e=>{n.className=e===`playing`?`hw-btn w-8 h-7 rounded flex items-center justify-center text-xs bg-emerald-500/25 text-emerald-300 border-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.45)]`:`hw-btn w-8 h-7 rounded flex items-center justify-center text-xs text-emerald-400 border-emerald-500/40`,i.className=e===`paused`?`hw-btn w-7 h-7 rounded flex items-center justify-center text-xs bg-amber-500/20 text-amber-300 border-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.4)]`:`hw-btn w-7 h-7 rounded flex items-center justify-center text-xs text-slate-300`},!0),P.workspaceName.subscribe(e=>{e?(y.textContent=`WS: ${e.toUpperCase()}`,y.classList.remove(`hidden`)):y.classList.add(`hidden`)},!0),P.aiConfig.subscribe(e=>{b.textContent=e.statusMessage;let t=e.statusMessage.includes(`FALLBACK`),n=e.status===`error`,r=e.status===`generating`;b.className=n?`px-1.5 sm:px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/40 text-rose-300 truncate max-w-[6.5rem] sm:max-w-[13rem]`:r?`px-1.5 sm:px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 truncate max-w-[6.5rem] sm:max-w-[13rem] animate-pulse`:t?`px-1.5 sm:px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 truncate max-w-[6.5rem] sm:max-w-[13rem]`:`px-1.5 sm:px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 truncate max-w-[6.5rem] sm:max-w-[13rem]`},!0),P.telemetry.subscribe(e=>{let t=Math.max(0,Math.min(100,e.dspLoadPercent));if(l.textContent=`${t}%`,u.style.width=`${t}%`,l.className=t>75?`text-rose-400 tabular-nums w-7 text-right`:t>45?`text-amber-300 tabular-nums w-7 text-right`:`text-emerald-300 tabular-nums w-7 text-right`,e.heapMb!==null)d.textContent=`${e.heapMb}MB`,f.style.width=`${Math.min(100,Math.round(e.heapMb/512*100))}%`;else{let e=Math.round(ke.sizeBytes/1024);d.textContent=e>0?`${e}KB`:`--`,f.style.width=e>0?`${Math.min(100,Math.max(8,Math.round(e/2048)))}%`:`10%`}},!0),{updateFrame(e,t){let n=(e%16+16)%16;c.textContent=`${n.toFixed(1).padStart(4,`0`)} / 16`,p.style.width=`${Math.round(t*100)}%`}}}var Cr=[{label:`LM Studio (Gemma 4)`,baseUrl:`http://localhost:1234/v1`,model:`gemma4-26b-e4b-it-qat@q4_k_xl`,mode:`openai-compat`},{label:`Ollama (Local)`,baseUrl:`http://localhost:11434/v1`,model:`qwen2.5-coder:3b`,mode:`openai-compat`},{label:`llama.cpp (Local)`,baseUrl:`http://localhost:8080/v1`,model:`qwen2.5-coder`,mode:`openai-compat`},{label:`OpenAI (BYOK)`,baseUrl:`https://api.openai.com/v1`,model:`gpt-4o-mini`,mode:`openai-compat`},{label:`OpenRouter (BYOK)`,baseUrl:`https://openrouter.ai/api/v1`,model:`qwen/qwen-2.5-coder-32b-instruct`,mode:`openai-compat`},{label:`WebLLM (WebGPU)`,baseUrl:``,model:_r[0].id,mode:`webllm`},{label:`Solo Algorítmico (0 MB)`,baseUrl:``,model:`algo-local`,mode:`algo-only`}];function wr(e){let t=document.createElement(`dialog`);if(t.id=`settings-dialog`,t.setAttribute(`closedby`,`any`),t.setAttribute(`aria-labelledby`,`settings-dialog-title`),t.innerHTML=`
    <div class="hw-panel rounded-xl overflow-clip text-slate-100 w-[min(46rem,94dvw)] flex flex-col max-h-[88dvh]">
      <header class="flex items-center justify-between px-4 py-3 border-b border-chassis-700 bg-chassis-900/90">
        <div>
          <h1 id="settings-dialog-title" class="text-sm font-bold tracking-wider uppercase text-cyan-300">
            Ajustes del Sistema // IA, WebGPU, Dexie &amp; Créditos
          </h1>
          <p class="text-[11px] text-slate-400">API OpenAI-compatible con clave efímera exclusivamente en RAM + WebLLM opcional</p>
        </div>
        <form method="dialog">
          <button type="submit" value="close" class="hw-btn px-2.5 py-1 rounded text-xs font-mono text-slate-300 hover:text-white">
            ESC / CERRAR
          </button>
        </form>
      </header>

      <div class="p-4 space-y-4 overflow-y-auto hw-scroll text-xs">
        <section class="space-y-2.5">
          <h2 class="font-mono text-[11px] uppercase tracking-widest text-amber-400">1. Proveedor IA (OpenAI-Compatible / WebGPU / 0 MB)</h2>
          <div class="flex flex-wrap gap-1.5" data-presets></div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label for="ai-base-url" class="flex flex-col gap-1">
              <span class="text-slate-400 font-mono text-[11px]">Base URL (/v1)</span>
              <input id="ai-base-url" name="ai-base-url" data-base-url type="url" class="hw-bezel rounded px-2.5 py-1.5 font-mono text-xs text-cyan-200 focus:outline-none focus:border-cyan-400" placeholder="http://localhost:1234/v1" />
            </label>
            <label for="ai-model-name" class="flex flex-col gap-1">
              <span class="text-slate-400 font-mono text-[11px]">Modelo</span>
              <input id="ai-model-name" name="ai-model-name" data-model type="text" list="ai-detected-models" class="hw-bezel rounded px-2.5 py-1.5 font-mono text-xs text-cyan-200 focus:outline-none focus:border-cyan-400" placeholder="gemma4-26b-e4b-it-qat@q4_k_xl" />
              <datalist id="ai-detected-models"></datalist>
            </label>
          </div>

          <label for="ai-temperature" class="flex items-center justify-between gap-3 font-mono text-[11px] text-slate-300">
            <span class="shrink-0">Creatividad (Temperatura): <strong data-temp-val class="text-cyan-300">0.25</strong></span>
            <input id="ai-temperature" name="ai-temperature" data-temp-slider type="range" min="0" max="1" step="0.05" value="0.25" class="hw-slider max-w-[14rem]" />
          </label>

          <form data-key-form autocomplete="off" class="p-2.5 rounded-lg bg-chassis-950/80 border border-chassis-700 space-y-2">
            <input type="text" name="username" autocomplete="username" aria-hidden="true" tabindex="-1" class="hidden" value="strudel-session" readOnly />
            <div class="flex items-center justify-between gap-2">
              <label for="ai-session-key" class="font-mono text-[11px] text-emerald-400">API Key BYOK (Solo RAM de sesión — 0 persistencia)</label>
              <span data-key-status class="font-mono text-[10px] px-1.5 py-0.5 rounded bg-chassis-800 text-slate-300">SIN CLAVE</span>
            </div>
            <div class="flex gap-2">
              <input id="ai-session-key" name="ai-session-key" data-api-key type="password" autocomplete="new-password" spellcheck="false" class="hw-bezel flex-1 rounded px-2.5 py-1.5 font-mono text-xs text-amber-200 focus:outline-none focus:border-amber-400" placeholder="Opcional para local; pega aquí tu clave temporal de sesión..." />
              <button type="submit" data-save-key class="hw-btn px-3 py-1.5 rounded font-mono text-[11px] text-emerald-300">APLICAR</button>
              <button type="button" data-clear-key class="hw-btn px-2.5 py-1.5 rounded font-mono text-[11px] text-rose-300">BORRAR</button>
            </div>
            <p class="text-[11px] text-slate-400">
              Nunca se guarda en localStorage, sessionStorage ni IndexedDB. Se purga automáticamente al recargar/cerrar y se redacta de todos los logs.
            </p>
          </form>

          <div class="flex flex-wrap items-center gap-2">
            <button type="button" data-test-conn class="hw-btn px-3 py-1.5 rounded font-mono text-[11px] text-cyan-300">
              PROBAR CONEXIÓN &amp; DETECTAR MODELOS
            </button>
            <button type="button" data-save-config class="hw-btn px-3 py-1.5 rounded font-mono text-[11px] text-amber-300">
              GUARDAR ENDPOINT
            </button>
          </div>
          <pre data-conn-output class="hidden hw-bezel rounded p-2 font-mono text-[11px] whitespace-pre-wrap text-slate-300"></pre>

          <!-- Optional On-Device WebLLM (WebGPU) Panel -->
          <details data-webllm-details class="rounded-lg bg-chassis-950/70 border border-chassis-700 p-2.5 space-y-2">
            <summary class="cursor-pointer font-mono text-[11px] text-cyan-300 select-none">
              Motor Opcional WebLLM 100% en Navegador (WebGPU: ${vr()?`DISPONIBLE`:`NO DETECTADO`})
            </summary>
            <div class="pt-2 space-y-2">
              <div class="flex flex-wrap items-center gap-2">
                <select id="webllm-model-select" name="webllm-model" data-webllm-select aria-label="Modelo WebLLM WebGPU" class="hw-bezel flex-1 rounded px-2 py-1 font-mono text-[11px] text-cyan-200">
                  ${_r.map(e=>`<option value="${e.id}">${e.label}</option>`).join(``)}
                </select>
                <button type="button" data-webllm-load class="hw-btn px-2.5 py-1 rounded font-mono text-[10px] text-emerald-300">
                  CARGAR EN GPU
                </button>
                <button type="button" data-webllm-unload class="hw-btn px-2 py-1 rounded font-mono text-[10px] text-rose-300">
                  LIBERAR VRAM
                </button>
              </div>
              <progress data-webllm-progress class="hidden hw-progress" max="100" aria-label="Descarga e inicialización de modelo WebGPU"></progress>
              <div data-webllm-status role="status" aria-live="polite" class="font-mono text-[10px] text-slate-400"></div>
            </div>
          </details>

          <!-- Local CORS Assistant -->
          <details class="rounded-lg bg-chassis-950/60 border border-chassis-700/80 p-2.5">
            <summary class="cursor-pointer font-mono text-[11px] text-slate-300 select-none">
              Asistente rápido de CORS para servidores locales (Ollama / LM Studio / llama.cpp)
            </summary>
            <div class="pt-2 space-y-1.5 font-mono text-[10px] text-slate-300">
              <div><strong class="text-amber-300">LM Studio:</strong> Local Server → Settings → activa <code>Enable CORS</code> en <code>http://localhost:1234/v1</code>.</div>
              <div><strong class="text-cyan-300">Ollama (Windows PowerShell):</strong> <code>$env:OLLAMA_ORIGINS="*"; ollama serve</code></div>
              <div><strong class="text-cyan-300">Ollama (macOS / Linux):</strong> <code>OLLAMA_ORIGINS="*" ollama serve</code></div>
              <div><strong class="text-emerald-300">llama.cpp server:</strong> <code>llama-server -m modelo.gguf --port 8080 --cors-allow-origin "*"</code></div>
            </div>
          </details>
        </section>

        <section class="space-y-2 pt-2 border-t border-chassis-700">
          <div class="flex items-center justify-between">
            <h2 class="font-mono text-[11px] uppercase tracking-widest text-amber-400">2. Almacenamiento IndexedDB (Dexie.js)</h2>
            <button type="button" data-persist-btn class="hw-btn px-2.5 py-1 rounded font-mono text-[10px] text-cyan-300">
              SOLICITAR PERSISTENCIA
            </button>
          </div>
          <div data-dexie-stats class="hw-bezel rounded p-2.5 font-mono text-[11px] text-slate-300">
            Consultando Dexie...
          </div>
        </section>

        <section class="space-y-1.5 pt-2 border-t border-chassis-700">
          <h2 class="font-mono text-[11px] uppercase tracking-widest text-amber-400">3. Licencia AGPL-3.0 y Créditos</h2>
          <p class="text-slate-300 leading-relaxed">
            <strong>STRUDEL AI // Hybrid Groovebox</strong> es software libre bajo licencia
            <span class="font-mono text-cyan-300">GNU AGPL-3.0-or-later</span>. Construido sobre los proyectos abiertos:
          </p>
          <ul class="list-disc pl-5 space-y-0.5 text-slate-300">
            <li><strong>Strudel</strong> (<code>@strudel/*</code>) y <strong>Superdough</strong> — Felix Roos y contribuidores de Strudel (AGPL-3.0-or-later).</li>
            <li><strong>TidalCycles</strong> — Alex McLean y la comunidad TidalCycles.</li>
            <li><strong>CodeMirror 6</strong> (Marijn Haverbeke), <strong>Dexie.js</strong>, <strong>fflate</strong> y <strong>Tailwind CSS</strong>.</li>
          </ul>
        </section>
      </div>
    </div>
  `,!(`closedBy`in HTMLDialogElement.prototype)){let e=!1,n=e=>{let n=t.getBoundingClientRect();return e.clientX<n.left||e.clientX>n.right||e.clientY<n.top||e.clientY>n.bottom};t.addEventListener(`pointerdown`,t=>{e=n(t)}),t.addEventListener(`pointerup`,r=>{e&&n(r)&&t.close()})}let n=t.querySelector(`[data-presets]`),r=t.querySelector(`[data-base-url]`),i=t.querySelector(`[data-model]`),a=t.querySelector(`[data-temp-slider]`),o=t.querySelector(`[data-temp-val]`),s=t.querySelector(`#ai-detected-models`),c=t.querySelector(`[data-api-key]`),l=t.querySelector(`[data-key-status]`),u=t.querySelector(`[data-conn-output]`),d=t.querySelector(`[data-webllm-details]`),f=t.querySelector(`[data-webllm-select]`),p=t.querySelector(`[data-webllm-load]`),m=t.querySelector(`[data-webllm-unload]`),h=t.querySelector(`[data-webllm-progress]`),g=t.querySelector(`[data-webllm-status]`),_=t.querySelector(`[data-dexie-stats]`),v=P.aiConfig.value.mode,y=()=>{let e=P.aiConfig.value;v=e.mode,r.value=e.baseUrl,i.value=e.model,a.value=String(e.temperature),a.style.setProperty(`--control-value`,String(e.temperature)),o.textContent=e.temperature.toFixed(2)};a.addEventListener(`input`,()=>{let e=Number(a.value);a.style.setProperty(`--control-value`,String(e)),o.textContent=e.toFixed(2),P.aiConfig.update(t=>({...t,temperature:e}))});for(let e of Cr){let t=document.createElement(`button`);t.type=`button`,t.className=`hw-btn px-2.5 py-1 rounded font-mono text-[11px] text-slate-200 hover:text-cyan-300`,t.textContent=e.label,t.addEventListener(`click`,()=>{v=e.mode,r.value=e.baseUrl,i.value=e.model,e.mode===`webllm`&&(d.open=!0),P.aiConfig.update(t=>({...t,mode:e.mode,baseUrl:e.baseUrl,model:e.model,status:`ready`,statusMessage:e.mode===`algo-only`?`ALGO LOCAL (0 MB)`:e.mode===`webllm`?`WEBGPU // CARGA PENDIENTE`:`${e.label.toUpperCase()} (${e.model})`}))}),n.appendChild(t)}sr(e=>{l.textContent=e?`EN RAM (${ir()})`:`SIN CLAVE`,l.className=e?`font-mono text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40`:`font-mono text-[10px] px-1.5 py-0.5 rounded bg-chassis-800 text-slate-300`}),t.querySelector(`[data-key-form]`).addEventListener(`submit`,e=>{e.preventDefault(),tr(c.value),c.value=``}),t.querySelector(`[data-clear-key]`).addEventListener(`click`,()=>{nr(),c.value=``}),t.querySelector(`[data-save-config]`).addEventListener(`click`,()=>{let e=r.value.trim(),t=i.value.trim()||`qwen2.5-coder:3b`,n=v===`webllm`?`webllm`:e?`openai-compat`:`algo-only`;P.aiConfig.update(r=>({...r,mode:n,baseUrl:e,model:t,status:`ready`,statusMessage:n===`algo-only`?`ALGO LOCAL (0 MB)`:n===`webllm`?br.isReady()?`WEBGPU READY // ${t}`:`WEBGPU // CARGA PENDIENTE`:`API READY // ${t.toUpperCase()}`})),u.classList.remove(`hidden`),u.textContent=`Configuración aplicada (${n}${rr()?`, clave en RAM activa`:``}).`}),t.querySelector(`[data-test-conn]`).addEventListener(`click`,async()=>{let e=r.value.trim();if(u.classList.remove(`hidden`),v===`webllm`)u.textContent=br.state.value.message;else if(!e)u.textContent=`Modo algorítmico local activo (0 MB, no requiere servidor).`;else{u.textContent=`Consultando ${e}/models ...`;try{let t=await pr(e);s.replaceChildren();for(let e of t){let t=document.createElement(`option`);t.value=e,s.appendChild(t)}t.length&&!i.value.trim()&&(i.value=t[0]),u.textContent=t.length?`Conexión OK. Modelos detectados (${t.length}):\n${t.slice(0,12).join(`, `)}`:`Conexión OK (el endpoint no devolvió listado de modelos; escribe el nombre del modelo manualmente).`}catch(t){u.textContent=fr(e,t)}}}),br.state.subscribe(e=>{g.textContent=e.message,h.classList.toggle(`hidden`,e.status!==`loading`),e.status===`loading`&&(e.progress>0?h.value=Math.round(e.progress*100):h.removeAttribute(`value`)),p.disabled=e.status===`loading`||!e.webGpuAvailable},!0),p.addEventListener(`click`,()=>{let e=f.value;br.loadModel(e).then(()=>{v=`webllm`,i.value=e,P.aiConfig.update(t=>({...t,mode:`webllm`,model:e,status:`ready`,statusMessage:`WEBGPU READY // ${e.split(`-`)[0].toUpperCase()}`}))}).catch(()=>{})}),m.addEventListener(`click`,()=>{br.unload()});let b=async()=>{let e=await De(),t=(e.usageBytes/1024).toFixed(1),n=(e.quotaBytes/1048576).toFixed(0);_.textContent=`Bancos en Dexie: ${e.bankCount} | Blobs de audio: ${e.blobCount} | Uso navegador: ${t} KB / ${n} MB | Persistente: ${e.persisted?`SÍ`:`NO`}`};t.querySelector(`[data-persist-btn]`).addEventListener(`click`,async()=>{await Oe(),await b()}),t.addEventListener(`close`,()=>{t.returnValue=``});let x=t.showModal.bind(t);return t.showModal=()=>{y(),b(),x()},e.appendChild(t),t}function Tr(e){return!Number.isFinite(e)||e<=0?`0 B`:e<1024?`${e} B`:e<1048576?`${(e/1024).toFixed(1)} KB`:`${(e/1048576).toFixed(2)} MB`}function Er(e,t){let n=document.createElement(`dialog`);n.id=`studio-library-dialog`,n.className=`w-full !max-w-[min(56rem,95dvw)]`,n.setAttribute(`aria-labelledby`,`studio-library-title`),n.innerHTML=`
    <div class="hw-panel rounded-xl text-slate-100 flex flex-col max-h-[88dvh] overflow-hidden">
      <header class="flex items-center justify-between px-4 py-3 border-b border-chassis-700 bg-chassis-900/90 gap-3">
        <div class="min-w-0">
          <h1 id="studio-library-title" class="font-mono text-sm font-bold tracking-wider text-cyan-300 uppercase truncate">
            Librería, Workspace Local &amp; Plugins Dinámicos (Zero-Build)
          </h1>
          <p class="text-[11px] text-slate-400">
            IndexedDB (Dexie.js) · File System Access API · Motores DSP y Cartuchos Visuales sin compilación
          </p>
        </div>
        <form method="dialog">
          <button type="submit" value="close" class="hw-btn px-2.5 py-1 rounded text-xs font-mono text-slate-300 hover:text-white shrink-0">
            ESC / CERRAR
          </button>
        </form>
      </header>

      <div class="flex flex-wrap items-center gap-1.5 px-4 py-2 border-b border-chassis-700 bg-chassis-950/70 font-mono text-[11px]" role="tablist" aria-label="Secciones de la librería">
        <button type="button" role="tab" data-lib-tab="samples" class="hw-btn px-3 py-1 rounded">SAMPLES (DEXIE)</button>
        <button type="button" role="tab" data-lib-tab="soundfonts" class="hw-btn px-3 py-1 rounded">SOUNDFONTS (GM · 125)</button>
        <button type="button" role="tab" data-lib-tab="workspace" class="hw-btn px-3 py-1 rounded">WORKSPACE LOCAL</button>
        <button type="button" role="tab" data-lib-tab="plugins" class="hw-btn px-3 py-1 rounded">PLUGINS (ZERO-BUILD)</button>
      </div>

      <div class="p-4 overflow-y-auto hw-scroll text-xs space-y-4">
        <!-- TAB 1: SAMPLES (DEXIE) -->
        <section data-lib-panel="samples" class="space-y-4">
          <div class="hw-bezel rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
            <div data-storage-summary class="text-slate-300">Cargando estadísticas de IndexedDB...</div>
            <div class="flex items-center gap-2">
              <button type="button" data-install-808 class="hw-btn px-2.5 py-1 rounded text-[10px] text-amber-300">
                + INSTALAR CORE-808 OFFLINE
              </button>
              <button type="button" data-persist-storage class="hw-btn px-2.5 py-1 rounded text-[10px] text-cyan-300">
                SOLICITAR PERSISTENCIA
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <!-- Remote URL / strudel.json / GitHub / .zip -->
            <form data-remote-bank-form class="p-3 rounded-lg bg-chassis-950/70 border border-chassis-700 space-y-2">
              <h2 class="font-mono text-[11px] uppercase tracking-wider text-cyan-300">Descargar desde Internet (strudel.json / GitHub / .zip)</h2>
              <label for="remote-bank-url" class="block space-y-1">
                <span class="text-[10px] font-mono text-slate-400">URL o atajo github:usuario/repo</span>
                <input id="remote-bank-url" name="remote-url" data-remote-url type="text" class="hw-bezel w-full rounded px-2.5 py-1.5 font-mono text-xs text-cyan-200 focus:outline-none focus:border-cyan-400" placeholder="github:tidalcycles/Dirt-Samples o https://.../strudel.json" />
              </label>
              <div class="flex gap-2">
                <input id="remote-bank-id" name="remote-bank-id" data-remote-bank-id type="text" aria-label="ID opcional del banco" class="hw-bezel flex-1 rounded px-2.5 py-1 font-mono text-xs text-slate-200 focus:outline-none focus:border-cyan-400" placeholder="Nombre del banco (opcional, ej. dirt)" />
                <button type="submit" data-remote-submit class="hw-btn px-3 py-1 rounded font-mono text-[11px] text-emerald-300">
                  DESCARGAR
                </button>
              </div>
              <p class="text-[10px] text-slate-400">
                Almacena los blobs comprimidos en Dexie para uso 100% offline. Requiere CORS habilitado en el servidor origen.
              </p>
            </form>

            <!-- Local Drag & Drop / Files / .zip -->
            <div data-dropzone class="p-3 rounded-lg bg-chassis-950/70 border border-dashed border-chassis-700 hover:border-cyan-400/60 transition-colors space-y-2">
              <h2 class="font-mono text-[11px] uppercase tracking-wider text-amber-300">Importación Local (Drag &amp; Drop, WAV/MP3/OGG o .ZIP)</h2>
              <div class="flex gap-2">
                <input id="local-bank-name" name="local-bank-name" data-local-bank-name type="text" aria-label="Nombre del banco local" class="hw-bezel flex-1 rounded px-2.5 py-1 font-mono text-xs text-slate-200 focus:outline-none focus:border-amber-400" placeholder="Nombre del banco (ej. mi-kit)" />
                <label class="hw-btn px-3 py-1 rounded font-mono text-[11px] text-amber-200 cursor-pointer shrink-0">
                  ELEGIR ARCHIVOS
                  <input type="file" data-local-files-input multiple accept="audio/*,.wav,.mp3,.ogg,.flac,.webm,.zip" class="sr-only" />
                </label>
              </div>
              <p class="text-[10px] text-slate-400">
                Arrastra aquí uno o varios archivos de audio o un paquete <code>.zip</code> estructurado en carpetas (<code>bd/</code>, <code>sd/</code>, <code>hh/</code>).
              </p>
            </div>
          </div>

          <div data-sample-progress-wrap class="hidden hw-bezel rounded-lg p-2.5 space-y-1.5">
            <div class="flex items-center justify-between font-mono text-[10px]">
              <span data-sample-progress-label role="status" aria-live="polite" class="text-cyan-200"></span>
              <span data-sample-progress-pct class="text-emerald-300 tabular-nums"></span>
            </div>
            <progress data-sample-progress class="hw-progress" max="100" aria-label="Progreso de importación de banco de samples"></progress>
          </div>

          <div class="space-y-2">
            <h2 class="font-mono text-[11px] uppercase tracking-wider text-slate-300">Bancos Instalados en Dexie</h2>
            <div data-banks-list class="space-y-2"></div>
          </div>
        </section>

        <!-- TAB 1B: SOUNDFONTS (GENERAL MIDI — @strudel/soundfonts) -->
        <section data-lib-panel="soundfonts" class="hidden space-y-3">
          <div class="hw-bezel rounded-lg p-3 space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 class="font-mono text-[11px] uppercase tracking-wider text-cyan-300 font-bold">
                  Catálogo General MIDI (@strudel/soundfonts)
                </h2>
                <p class="text-[10px] text-slate-400">
                  Los 125 instrumentos <code>gm_*</code> se cargan bajo demanda y se cachean automáticamente en la PWA (CacheFirst) para uso offline tras su primera reproducción.
                </p>
              </div>
              <span data-sf-count class="font-mono text-[10px] px-2 py-0.5 rounded bg-chassis-900 border border-chassis-700 text-emerald-300 shrink-0">
                125 INSTRUMENTOS
              </span>
            </div>

            <div class="flex flex-col sm:flex-row gap-2">
              <input
                id="soundfont-search"
                name="soundfont-search"
                data-sf-search
                type="search"
                aria-label="Buscar instrumento SoundFont GM"
                class="hw-bezel flex-1 rounded px-2.5 py-1.5 font-mono text-xs text-cyan-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                placeholder="Buscar instrumento (ej. piano, epiano, bass, strings, sax, pad, lead, sitar)..."
              />
            </div>

            <div data-sf-families class="flex flex-wrap gap-1 font-mono text-[10px]"></div>
            <div data-sf-status role="status" aria-live="polite" class="hidden font-mono text-[10px] text-cyan-200"></div>
          </div>

          <div data-sf-grid class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2"></div>
        </section>

        <!-- TAB 2: WORKSPACE LOCAL -->
        <section data-lib-panel="workspace" class="hidden space-y-4">
          <div class="hw-bezel rounded-lg p-3 space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div class="font-mono text-[11px] text-cyan-300 font-bold" data-ws-title>WORKSPACE DESCONECTADO</div>
                <div class="font-mono text-[10px] text-slate-400" data-ws-msg role="status" aria-live="polite">
                  Conecta una carpeta local para auto-indexar samples/, presets/, midi-profiles/ y plugins/.
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                <button type="button" data-ws-open class="hw-btn px-2.5 py-1 rounded text-cyan-300 font-bold">ABRIR CARPETA</button>
                <button type="button" data-ws-reconnect class="hidden hw-btn px-2.5 py-1 rounded text-emerald-300 font-bold">RECONECTAR (1 CLIC)</button>
                <button type="button" data-ws-rescan class="hidden hw-btn px-2.5 py-1 rounded text-amber-300">↻ HOT-RELOAD / RESCAN</button>
                <button type="button" data-ws-scaffold class="hidden hw-btn px-2.5 py-1 rounded text-indigo-300">INICIALIZAR + EJEMPLOS</button>
                <button type="button" data-ws-disconnect class="hidden hw-btn px-2 py-1 rounded text-rose-300">DESCONECTAR</button>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2 pt-2 border-t border-chassis-700/70 font-mono text-[10px]">
              <label class="hw-btn px-2.5 py-1 rounded text-slate-200 cursor-pointer">
                IMPORTAR CARPETA (FALLBACK WEBKITDIRECTORY)
                <input type="file" data-ws-fallback-input webkitdirectory multiple class="sr-only" />
              </label>
              <button type="button" data-ws-export-zip class="hw-btn px-2.5 py-1 rounded text-cyan-200">
                EXPORTAR WORKSPACE (.ZIP)
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div class="p-3 rounded-lg bg-chassis-950/70 border border-chassis-700 space-y-2">
              <h2 class="font-mono text-[11px] uppercase tracking-wider text-amber-300">Estructura Estándar de Carpeta</h2>
              <pre class="font-mono text-[10px] text-slate-300 leading-relaxed whitespace-pre">mi-workspace/
├── samples/
│   └── analog-kit/ (bd/, sd/, hh/)
├── presets/
│   └── groovebox-starter.strudel.js
├── midi-profiles/
└── plugins/
    ├── dsp/     (.js o carpeta/index.js + .worklet.js + .wasm)
    └── visuals/ (.js Canvas2D / WebGL2)</pre>
            </div>

            <div class="p-3 rounded-lg bg-chassis-950/70 border border-chassis-700 space-y-2">
              <h2 class="font-mono text-[11px] uppercase tracking-wider text-cyan-300">Guardar Sesión Actual en Presets</h2>
              <form data-ws-save-preset-form class="flex gap-2">
                <input id="ws-preset-name" name="preset-name" data-ws-preset-name type="text" aria-label="Nombre del preset" class="hw-bezel flex-1 rounded px-2.5 py-1 font-mono text-xs text-slate-100 focus:outline-none focus:border-cyan-400" placeholder="ej. acid-jam-128" />
                <button type="submit" class="hw-btn px-3 py-1 rounded font-mono text-[11px] text-emerald-300">GUARDAR .STRUDEL.JS</button>
              </form>
              <div class="space-y-1.5 pt-1">
                <div class="font-mono text-[10px] text-slate-400 uppercase">Presets detectados en Workspace</div>
                <div data-ws-presets-list class="space-y-1"></div>
              </div>
            </div>
          </div>
        </section>

        <!-- TAB 3: PLUGINS (ZERO-BUILD) -->
        <section data-lib-panel="plugins" class="hidden space-y-4">
          <div class="space-y-2">
            <h2 class="font-mono text-[11px] uppercase tracking-wider text-cyan-300">Plugins de Ejemplo Listos para Probar (Zero-Build ESM)</h2>
            <div data-plugin-examples class="grid grid-cols-1 md:grid-cols-3 gap-2.5"></div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <!-- Upload .js + optional .worklet.js + optional .wasm -->
            <form data-plugin-upload-form class="p-3 rounded-lg bg-chassis-950/70 border border-chassis-700 space-y-2">
              <h2 class="font-mono text-[11px] uppercase tracking-wider text-amber-300">Cargar Plugin Local (.js + opcional .worklet.js / .wasm)</h2>
              <label class="block text-[10px] font-mono text-slate-400">
                Archivo principal ES Module (.js / .mjs)
                <input type="file" data-plugin-entry-file accept=".js,.mjs,text/javascript" class="mt-1 block w-full text-[10px] text-slate-300 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:bg-chassis-800 file:text-cyan-300" />
              </label>
              <div class="grid grid-cols-2 gap-2">
                <label class="block text-[10px] font-mono text-slate-400">
                  Worklet opcional
                  <input type="file" data-plugin-worklet-file accept=".js,.mjs" class="mt-1 block w-full text-[10px] text-slate-300" />
                </label>
                <label class="block text-[10px] font-mono text-slate-400">
                  Binario .wasm opcional
                  <input type="file" data-plugin-wasm-file accept=".wasm" class="mt-1 block w-full text-[10px] text-slate-300" />
                </label>
              </div>
              <button type="submit" class="hw-btn px-3 py-1 rounded font-mono text-[11px] text-emerald-300">INYECTAR PLUGIN</button>
            </form>

            <!-- Live Zero-Build Sandbox -->
            <div class="p-3 rounded-lg bg-chassis-950/70 border border-chassis-700 space-y-2">
              <div class="flex items-center justify-between">
                <h2 class="font-mono text-[11px] uppercase tracking-wider text-emerald-300">Inyección Rápida en Vivo (Sandbox ESM)</h2>
                <button type="button" data-plugin-sandbox-run class="hw-btn px-2.5 py-1 rounded font-mono text-[10px] text-emerald-300">
                  CARGAR CÓDIGO
                </button>
              </div>
              <textarea
                id="plugin-sandbox-code"
                name="plugin-sandbox"
                data-plugin-sandbox
                rows="6"
                spellcheck="false"
                aria-label="Código fuente ES Module del plugin"
                class="hw-bezel w-full rounded p-2 font-mono text-[10px] text-cyan-200 focus:outline-none focus:border-emerald-400"
              ></textarea>
            </div>
          </div>

          <div data-plugin-feedback role="status" aria-live="polite" class="hidden hw-bezel rounded px-3 py-2 font-mono text-[11px] text-cyan-200"></div>

          <div class="space-y-2">
            <h2 class="font-mono text-[11px] uppercase tracking-wider text-slate-300">Plugins Registrados (Integrados + Dinámicos)</h2>
            <div data-plugins-list class="space-y-1.5"></div>
          </div>
        </section>
      </div>
    </div>
  `,e.appendChild(n),n.addEventListener(`click`,e=>{e.target===n&&n.close()});let r=Array.from(n.querySelectorAll(`[data-lib-tab]`)),i=Array.from(n.querySelectorAll(`[data-lib-panel]`)),a=`samples`,o=e=>{a=e;for(let t of r){let n=t.dataset.libTab===e;t.setAttribute(`aria-selected`,String(n)),t.className=n?`hw-btn px-3 py-1 rounded border-cyan-400 bg-cyan-500/20 text-cyan-200 font-bold`:`hw-btn px-3 py-1 rounded text-slate-400 hover:text-slate-200`}for(let t of i)t.classList.toggle(`hidden`,t.dataset.libPanel!==e)};for(let e of r)e.addEventListener(`click`,()=>o(e.dataset.libTab));o(`samples`);let s=n.querySelector(`[data-storage-summary]`),c=n.querySelector(`[data-banks-list]`),l=n.querySelector(`[data-sample-progress-wrap]`),u=n.querySelector(`[data-sample-progress-label]`),d=n.querySelector(`[data-sample-progress-pct]`),f=n.querySelector(`[data-sample-progress]`),p=n.querySelector(`[data-remote-bank-form]`),m=n.querySelector(`[data-remote-url]`),h=n.querySelector(`[data-remote-bank-id]`),g=n.querySelector(`[data-local-bank-name]`),_=n.querySelector(`[data-local-files-input]`),v=n.querySelector(`[data-dropzone]`),y=(e,t)=>{if(!e&&!t)l.classList.add(`hidden`);else if(l.classList.remove(`hidden`),t)u.textContent=t,u.className=`text-rose-300`,d.textContent=`ERROR`,f.value=0;else if(e){if(u.textContent=e.label,u.className=e.phase===`done`?`text-emerald-300`:`text-cyan-200`,e.total<=1&&e.phase!==`done`)f.removeAttribute(`value`),d.textContent=e.bytes>0?Tr(e.bytes):`...`;else{let t=Math.min(100,Math.round(e.current/Math.max(1,e.total)*100));f.value=t,d.textContent=`${t}% (${Tr(e.bytes)})`}}},b=async()=>{let e=await De();s.textContent=`Dexie: ${e.bankCount} bancos · ${e.blobCount} samples · Uso ${Tr(e.usageBytes)} / ${Tr(e.quotaBytes)} · Persistente: ${e.persisted?`SÍ`:`NO`}`},x=()=>{let e=U.banks.value;if(c.replaceChildren(),!e.length){let e=document.createElement(`div`);e.className=`text-slate-400 font-mono text-[11px]`,e.textContent=`Aún no hay bancos cargados en Dexie.`,c.appendChild(e)}else for(let r of e){let e=document.createElement(`div`);e.className=`p-2.5 rounded-lg bg-chassis-950/80 border border-chassis-700 space-y-2`;let i=document.createElement(`div`);i.className=`flex flex-wrap items-center justify-between gap-2`;let a=document.createElement(`div`),o=document.createElement(`span`);o.className=`font-mono text-xs font-bold text-cyan-300`,o.textContent=r.id;let s=document.createElement(`span`);s.className=`ml-2 font-mono text-[10px] text-slate-400`,s.textContent=`${r.name} · ${r.sampleCount} samples · ${Tr(r.totalBytes)} · [${r.source}]`,a.append(o,s);let l=document.createElement(`div`);l.className=`flex items-center gap-1.5 font-mono text-[10px]`;let u=document.createElement(`button`);if(u.type=`button`,u.className=`hw-btn px-2 py-0.5 rounded text-emerald-300`,u.textContent=`USAR .bank("${r.id}")`,u.addEventListener(`click`,()=>{let e=r.sounds.slice(0,4).join(` `)||`bd sd hh`,i=`$kit_${r.id.replace(/[^a-z0-9]/g,``)}: s("${e}")\n  .bank("${r.id}")\n  .gain(0.85)`;t.onInsertSnippet(i,`$kit_${r.id.replace(/[^a-z0-9]/g,``)}`),t.onStatusNotice(`Pista creada con banco Dexie "${r.id}".`),n.close()}),l.appendChild(u),r.id!==`core909`){let e=document.createElement(`button`);e.type=`button`,e.className=`hw-btn px-2 py-0.5 rounded text-rose-300`,e.textContent=`BORRAR`,e.addEventListener(`click`,()=>{U.deleteBank(r.id).then(()=>b())}),l.appendChild(e)}i.append(a,l);let d=document.createElement(`div`);d.className=`flex flex-wrap gap-1`;for(let e of r.sounds.slice(0,18)){let t=document.createElement(`button`);t.type=`button`,t.className=`px-1.5 py-0.5 rounded bg-chassis-850 border border-chassis-700 hover:border-cyan-400 font-mono text-[10px] text-slate-200`,t.textContent=`▶ ${e}`,t.title=`Preescuchar ${r.id}/${e}`,t.addEventListener(`click`,()=>{Ke(r.id,e)}),d.appendChild(t)}if(r.sounds.length>18){let e=document.createElement(`span`);e.className=`font-mono text-[10px] text-slate-500 px-1 py-0.5`,e.textContent=`+${r.sounds.length-18} más`,d.appendChild(e)}e.append(i,d),c.appendChild(e)}};n.querySelector(`[data-install-808]`).addEventListener(`click`,()=>{U.installOffline808Bank(e=>y(e)).then(()=>{b(),t.onStatusNotice(`Banco analógico offline "core808" instalado en Dexie y montado en Superdough.`)}).catch(e=>y(null,e instanceof Error?e.message:String(e)))}),n.querySelector(`[data-persist-storage]`).addEventListener(`click`,()=>{Oe().then(e=>{b(),y({phase:`done`,current:1,total:1,bytes:0,label:e?`Persistencia concedida por el navegador (IndexedDB protegido contra purga).`:`El navegador no concedió persistencia automática todavía.`})})}),p.addEventListener(`submit`,e=>{e.preventDefault();let n=m.value.trim(),r=h.value.trim()||void 0;U.importFromUrl(n,{bankId:r,onProgress:e=>y(e)}).then(e=>{m.value=``,h.value=``,b(),t.onStatusNotice(`Banco remoto "${e.id}" descargado en Dexie (${e.sampleCount} samples).`)}).catch(e=>y(null,e instanceof Error?e.message:String(e)))});let S=e=>{U.importFromFiles(e,g.value,`local-import`,e=>y(e)).then(e=>{g.value=``,b(),t.onStatusNotice(`Banco local "${e.id}" importado en Dexie (${e.sampleCount} samples).`)}).catch(e=>y(null,e instanceof Error?e.message:String(e)))};_.addEventListener(`change`,()=>{_.files?.length&&(S(_.files),_.value=``)}),v.addEventListener(`dragover`,e=>{e.preventDefault(),v.classList.add(`border-cyan-400`,`bg-cyan-500/10`)}),v.addEventListener(`dragleave`,()=>{v.classList.remove(`border-cyan-400`,`bg-cyan-500/10`)}),v.addEventListener(`drop`,e=>{e.preventDefault(),v.classList.remove(`border-cyan-400`,`bg-cyan-500/10`),e.dataTransfer?.files?.length&&S(e.dataTransfer.files)});let C=n.querySelector(`[data-sf-search]`),w=n.querySelector(`[data-sf-families]`),T=n.querySelector(`[data-sf-grid]`),E=n.querySelector(`[data-sf-count]`),D=n.querySelector(`[data-sf-status]`),O=`all`,k=[],A=[{id:`all`,label:`TODOS`},...Object.entries(xt).map(([e,t])=>({id:e,label:t}))],ee=()=>{for(let e of k){let t=e.id===O;e.btn.className=t?`hw-btn px-2 py-0.5 rounded border-cyan-400 bg-cyan-500/20 text-cyan-200 font-bold`:`hw-btn px-2 py-0.5 rounded text-slate-400 hover:text-slate-200`}};for(let e of A){let t=document.createElement(`button`);t.type=`button`,t.textContent=e.label,t.addEventListener(`click`,()=>{O=e.id,ee(),te()}),k.push({id:e.id,btn:t}),w.appendChild(t)}ee();let te=()=>{let e=wt.value.length?wt.value:Et(),r=C.value.trim().toLowerCase(),i=e.filter(e=>!(O!==`all`&&e.family!==O||r&&!e.name.includes(r)&&!e.label.toLowerCase().includes(r)));if(E.textContent=`${i.length} / ${e.length} INSTRUMENTOS`,T.replaceChildren(),!i.length){let e=document.createElement(`div`);e.className=`col-span-full font-mono text-[11px] text-slate-500 py-4 text-center`,e.textContent=`Ningún instrumento SoundFont coincide con el filtro.`,T.appendChild(e)}else for(let e of i){let r=document.createElement(`div`);r.className=`p-2 rounded-lg bg-chassis-950/80 border border-chassis-700 flex items-center justify-between gap-2 font-mono text-[10px]`;let i=document.createElement(`div`);i.className=`min-w-0`;let a=document.createElement(`div`);a.className=`text-cyan-200 font-bold truncate`,a.textContent=e.name;let o=document.createElement(`div`);o.className=`text-[9px] text-slate-400 truncate`,o.textContent=`${e.label} · ${e.variations} var (.n)`,i.append(a,o);let s=document.createElement(`div`);s.className=`flex items-center gap-1 shrink-0`;let c=document.createElement(`button`);c.type=`button`,c.className=`hw-btn px-1.5 py-0.5 rounded text-amber-300`,c.textContent=`▶`,c.title=`Preescuchar y cachear offline ${e.name}`,c.addEventListener(`click`,()=>{D.classList.remove(`hidden`),D.textContent=`Cargando y preescuchando ${e.name}...`;let t=e.family===`bass`?`f2`:`f3`;Dt(e.name,t).then(()=>{D.textContent=`Preescucha OK: ${e.name} (cacheado en PWA para uso offline).`}).catch(t=>{D.textContent=`No se pudo descargar ${e.name} (verifica conexión para la primera descarga): ${t instanceof Error?t.message:String(t)}`})});let l=document.createElement(`button`);l.type=`button`,l.className=`hw-btn px-1.5 py-0.5 rounded text-emerald-300`,l.textContent=`USAR`,l.addEventListener(`click`,()=>{let r=`$${e.name.replace(/^gm_/,``).split(`_`)[0]||`gm`}`,i=`${r}: ${e.family===`bass`?`note("f2 ~ ab2 [c3 eb3]")`:`n("0 2 4 7").scale("${P.key.value}")`}\n  .s("${e.name}")\n  .room(k7)\n  .gain(0.65)`;t.onInsertSnippet(i,r),t.onStatusNotice(`Pista creada con SoundFont GM "${e.name}".`),n.close()}),s.append(c,l),r.append(i,s),T.appendChild(r)}};C.addEventListener(`input`,()=>te());let ne=n.querySelector(`[data-ws-title]`),j=n.querySelector(`[data-ws-msg]`),re=n.querySelector(`[data-ws-open]`),ie=n.querySelector(`[data-ws-reconnect]`),ae=n.querySelector(`[data-ws-rescan]`),oe=n.querySelector(`[data-ws-scaffold]`),se=n.querySelector(`[data-ws-disconnect]`),ce=n.querySelector(`[data-ws-fallback-input]`),M=n.querySelector(`[data-ws-export-zip]`),le=n.querySelector(`[data-ws-save-preset-form]`),ue=n.querySelector(`[data-ws-preset-name]`),de=n.querySelector(`[data-ws-presets-list]`),fe=()=>{let e=Y.state.value;if(ne.textContent=e.folderName?`WORKSPACE: ${e.folderName.toUpperCase()} (${e.mode.toUpperCase()}${e.observerActive?` · AUTO-WATCH`:``})`:`WORKSPACE DESCONECTADO`,j.textContent=e.message,ie.classList.toggle(`hidden`,e.mode!==`needs-permission`),ae.classList.toggle(`hidden`,e.mode!==`connected`),oe.classList.toggle(`hidden`,e.mode!==`connected`),se.classList.toggle(`hidden`,e.mode===`disconnected`),de.replaceChildren(),e.presets.length)for(let r of e.presets){let e=document.createElement(`div`);e.className=`flex items-center justify-between gap-2 px-2 py-1 rounded bg-chassis-900 border border-chassis-700 font-mono text-[10px]`;let i=document.createElement(`span`);i.className=`text-slate-200 truncate`,i.textContent=`${r.name}${r.bpm?` (${r.bpm} BPM)`:``}`;let a=document.createElement(`button`);a.type=`button`,a.className=`hw-btn px-2 py-0.5 rounded text-cyan-300 shrink-0`,a.textContent=`CARGAR`,a.addEventListener(`click`,()=>{t.onLoadPreset(r),n.close()}),e.append(i,a),de.appendChild(e)}else{let e=document.createElement(`div`);e.className=`font-mono text-[10px] text-slate-500`,e.textContent=`Sin presets .strudel.js en workspace/presets/.`,de.appendChild(e)}};re.addEventListener(`click`,()=>{Y.openFolderPicker().then(()=>void b()).catch(e=>{e?.name!==`AbortError`&&(j.textContent=e instanceof Error?e.message:String(e))})}),ie.addEventListener(`click`,()=>{Y.reconnectSavedFolder().then(()=>void b())}),ae.addEventListener(`click`,()=>{Y.rescan().then(()=>{b(),t.onStatusNotice(`Workspace re-escaneado y plugins recargados en caliente.`)}).catch(e=>{j.textContent=e instanceof Error?e.message:String(e)})}),oe.addEventListener(`click`,()=>{Y.scaffoldWorkspaceWithExamples({code:t.getCode(),bpm:P.bpm.value,key:P.key.value,swing:P.swing.value}).then(()=>{b(),t.onStatusNotice(`Carpetas workspace/ y 3 plugins de ejemplo creados en disco.`)}).catch(e=>{j.textContent=e instanceof Error?e.message:String(e)})}),se.addEventListener(`click`,()=>{Y.disconnect()}),ce.addEventListener(`change`,()=>{ce.files?.length&&(Y.importFallbackDirectoryFiles(ce.files).then(()=>void b()).catch(e=>{j.textContent=e instanceof Error?e.message:String(e)}),ce.value=``)}),M.addEventListener(`click`,()=>{Y.buildWorkspaceZipBytes({code:t.getCode(),bpm:P.bpm.value,key:P.key.value,swing:P.swing.value}).then(e=>{let t=new Uint8Array(e.byteLength);t.set(e);let n=new Blob([t.buffer],{type:`application/zip`}),r=URL.createObjectURL(n),i=document.createElement(`a`);i.href=r,i.download=`strudel-ai-workspace.zip`,i.click(),URL.revokeObjectURL(r),j.textContent=`Workspace exportado en strudel-ai-workspace.zip (${Tr(e.byteLength)}).`})}),le.addEventListener(`submit`,e=>{e.preventDefault(),Y.savePreset({name:ue.value||`groovebox-session`,code:t.getCode(),bpm:P.bpm.value,key:P.key.value,swing:P.swing.value}).then(e=>{ue.value=``,j.textContent=e})});let pe=n.querySelector(`[data-plugin-examples]`),me=n.querySelector(`[data-plugins-list]`),he=n.querySelector(`[data-plugin-feedback]`),ge=n.querySelector(`[data-plugin-upload-form]`),_e=n.querySelector(`[data-plugin-entry-file]`),N=n.querySelector(`[data-plugin-worklet-file]`),ve=n.querySelector(`[data-plugin-wasm-file]`),F=n.querySelector(`[data-plugin-sandbox]`),ye=n.querySelector(`[data-plugin-sandbox-run]`);F.value=Tn[0].sourceCode;let I=(e,t=!1)=>{he.classList.remove(`hidden`),he.textContent=e,he.className=t?`hw-bezel rounded px-3 py-2 font-mono text-[11px] text-rose-300 border-rose-500/40`:`hw-bezel rounded px-3 py-2 font-mono text-[11px] text-emerald-300 border-emerald-500/40`};for(let e of Tn){let n=document.createElement(`div`);n.className=`p-2.5 rounded-lg bg-chassis-950/80 border border-chassis-700 flex flex-col justify-between gap-2`;let r=document.createElement(`div`);r.className=`space-y-1`;let i=document.createElement(`div`);i.className=`font-mono text-[11px] font-bold text-cyan-200`,i.textContent=e.title;let a=document.createElement(`p`);a.className=`text-[10px] text-slate-400 leading-snug`,a.textContent=e.description,r.append(i,a);let o=document.createElement(`div`);o.className=`flex items-center gap-1.5 font-mono text-[10px]`;let s=document.createElement(`button`);s.type=`button`,s.dataset.installExample=e.id,s.className=`hw-btn px-2 py-1 rounded text-emerald-300 font-bold flex-1`,s.textContent=`INSTALAR Y ACTIVAR`,s.addEventListener(`click`,()=>{W.installOrUpdateFromSource({entryCode:e.sourceCode,source:`imported`,enabled:!0,autoSelectVisual:e.subfolder===`visuals`}).then(e=>{I(e.type===`dsp-synth`?`Plugin DSP "${e.name}" cargado sin compilación. Disponible como .s("${e.soundName}") y en el Rack Zona 3.`:`Cartucho visual "${e.name}" (${e.renderer}) activado en caliente en la pantalla TFT.`),t.onStatusNotice(`Plugin "${e.name}" activado.`)}).catch(e=>I(e instanceof Error?e.message:String(e),!0))});let c=document.createElement(`button`);c.type=`button`,c.className=`hw-btn px-2 py-1 rounded text-slate-300`,c.textContent=`VER JS`,c.addEventListener(`click`,()=>{F.value=e.sourceCode,F.focus()}),o.append(s,c),n.append(r,o),pe.appendChild(n)}ge.addEventListener(`submit`,e=>{e.preventDefault();let t=_e.files?.[0];t?(async()=>{let e=await t.text(),n=N.files?.[0]?await N.files[0].text():void 0,r=ve.files?.[0]?await ve.files[0].arrayBuffer():void 0,i=await W.installOrUpdateFromSource({entryCode:e,workletCode:n,wasmBinary:r,source:`imported`,enabled:!0,autoSelectVisual:!0});_e.value=``,N.value=``,ve.value=``,I(`Plugin "${i.name}" (${i.type}) inyectado dinámicamente.`)})().catch(e=>I(e instanceof Error?e.message:String(e),!0)):I(`Selecciona un archivo .js/.mjs principal para el plugin.`,!0)}),ye.addEventListener(`click`,()=>{W.installOrUpdateFromSource({entryCode:F.value,source:`imported`,enabled:!0,autoSelectVisual:!0}).then(e=>{I(`Sandbox ESM cargado: "${e.name}" (${e.id}).`)}).catch(e=>I(e instanceof Error?e.message:String(e),!0))});let L=()=>{let e=W.plugins.value;me.replaceChildren();for(let r of e){let e=document.createElement(`div`);e.className=`p-2 rounded-lg bg-chassis-950/80 border border-chassis-700 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]`;let i=document.createElement(`div`);i.className=`min-w-0`;let a=document.createElement(`span`);a.className=r.type===`dsp-synth`?`px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-300 mr-1.5`:`px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 mr-1.5`,a.textContent=r.type===`dsp-synth`?`DSP SYNTH`:`TFT ${(r.renderer??`canvas2d`).toUpperCase()}`;let o=document.createElement(`strong`);o.className=`text-slate-100`,o.textContent=`${r.name} v${r.version}`;let s=document.createElement(`span`);if(s.className=`ml-2 text-slate-400`,s.textContent=r.type===`dsp-synth`&&r.soundName?`.s("${r.soundName}") · [${r.source}]`:`id: ${r.id} · [${r.source}]`,i.append(a,o,s),r.error){let e=document.createElement(`div`);e.className=`text-rose-300 mt-1`,e.textContent=`Fault Guard: ${r.error}`,i.appendChild(e)}let c=document.createElement(`div`);if(c.className=`flex items-center gap-1.5 shrink-0`,r.type===`dsp-synth`&&r.soundName&&r.enabled){let e=r.soundName,i=document.createElement(`button`);i.type=`button`,i.className=`hw-btn px-2 py-0.5 rounded text-amber-300`,i.textContent=`PROBAR .s("${e}")`,i.addEventListener(`click`,()=>{let i=r.params.slice(0,3).map(e=>`  .${e.id}(${e.defaultValue})`).join(`
`),a=`$${e.replace(/[^a-z0-9]/g,``)}`,o=`${a}: note("f3 ab3 c4 eb4")\n  .s("${e}")${i?`\n${i}`:``}\n  .gain(0.65)`;t.onInsertSnippet(o,a),n.close()}),c.appendChild(i)}else if(r.type===`visual-cartridge`&&r.enabled){let e=document.createElement(`button`);e.type=`button`,e.className=`hw-btn px-2 py-0.5 rounded text-cyan-300`,e.textContent=`ACTIVAR EN TFT`,e.addEventListener(`click`,()=>{t.onSelectVisualCartridge(r.id),n.close()}),c.appendChild(e)}if(r.source!==`builtin`){let e=document.createElement(`button`);e.type=`button`,e.className=r.enabled?`hw-btn px-2 py-0.5 rounded text-emerald-300`:`hw-btn px-2 py-0.5 rounded text-slate-400`,e.textContent=r.enabled?`ACTIVO`:`INACTIVO`,e.addEventListener(`click`,()=>{W.setPluginEnabled(r.id,!r.enabled)});let t=document.createElement(`button`);t.type=`button`,t.className=`hw-btn px-2 py-0.5 rounded text-rose-300`,t.textContent=`ELIMINAR`,t.addEventListener(`click`,()=>{W.removePlugin(r.id)}),c.append(e,t)}e.append(i,c),me.appendChild(e)}};return U.banks.subscribe(()=>x(),!0),wt.subscribe(()=>te(),!0),Y.state.subscribe(()=>fe(),!0),W.plugins.subscribe(()=>L(),!0),{open(e){e&&o(e),Et(),b(),U.refresh(),W.emitSnapshot(),te(),fe(),n.open||n.showModal(),o(a)},close(){n.open&&n.close()}}}function Dr(e,t){e.className=`flex flex-col gap-1.5 min-w-0`,e.innerHTML=`
    <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0">
      <div class="hw-bezel flex-1 rounded flex items-center gap-2 px-2.5 py-1.5 border-cyan-500/30 min-w-0">
        <span class="font-mono text-cyan-400 text-xs select-none shrink-0">&gt;&gt;&gt;</span>
        <input
          id="ai-prompt-input"
          name="ai-prompt"
          data-ai-prompt
          type="text"
          class="bg-transparent flex-1 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none min-w-0"
          placeholder="Prompt: Añade un bajo ácido en F:minor con acid303 o un lead supersaw..."
        />
      </div>
      <div class="flex items-center gap-1.5 font-mono text-[11px] shrink-0">
        <button type="button" data-ai-action="generate" class="hw-btn px-3 py-1.5 rounded bg-cyan-500/20 border-cyan-400/60 text-cyan-200 font-bold">
          GENERATE BLOCK
        </button>
        <button type="button" data-ai-action="mutate" class="hw-btn px-3 py-1.5 rounded text-amber-300">MUTATE</button>
        <button type="button" data-ai-action="append" class="hw-btn px-3 py-1.5 rounded text-slate-200">APPEND</button>
        <button type="button" data-ai-cancel class="hidden hw-btn px-2.5 py-1.5 rounded bg-rose-500/20 border-rose-400/60 text-rose-200 font-bold">
          CANCELAR
        </button>
      </div>
    </div>

    <!-- Live Non-Destructive A/B Audition Bar -->
    <div
      data-ab-bar
      class="hidden hw-bezel rounded px-2.5 py-1 border-amber-400/40 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]"
    >
      <div class="flex items-center gap-2 min-w-0">
        <span class="text-amber-300 font-bold shrink-0">A/B AUDITION</span>
        <span data-ab-meta class="text-slate-300 truncate"></span>
      </div>
      <div class="flex items-center gap-1 shrink-0">
        <button type="button" data-ab-select="a" class="hw-btn px-2 py-0.5 rounded text-[10px]">A: ORIGINAL</button>
        <button type="button" data-ab-select="b" class="hw-btn px-2 py-0.5 rounded text-[10px]">B: IA</button>
        <span class="text-slate-700 px-0.5">|</span>
        <button type="button" data-ab-accept class="hw-btn px-2 py-0.5 rounded text-[10px] text-emerald-300 border-emerald-500/40">ACEPTAR B</button>
        <button type="button" data-ab-discard class="hw-btn px-2 py-0.5 rounded text-[10px] text-rose-300 border-rose-500/40">DESCARTAR (A)</button>
      </div>
    </div>

    <div class="flex items-center justify-between gap-2 font-mono text-[11px] min-w-0">
      <div data-ai-note role="status" aria-live="polite" class="text-slate-400 truncate min-w-0">
        Tip: Usa los 16 pasos LED en la TFT, el botón ✦ del margen o pide patrones con tus bancos Dexie y sintes DSP activos.
      </div>
      <span
        data-ai-ctx-pill
        class="hidden md:inline-block px-1.5 py-0.5 rounded bg-chassis-950 border border-chassis-700 text-[10px] text-cyan-300/90 shrink-0"
        title="Contexto inyectado automáticamente al prompt de la IA"
      >CTX: 1B · 1 DSP</span>
    </div>
  `;let n=e.querySelector(`[data-ai-prompt]`),r=e.querySelector(`[data-ai-cancel]`),i=Array.from(e.querySelectorAll(`[data-ai-action]`)),a=e.querySelector(`[data-ab-bar]`),o=e.querySelector(`[data-ab-meta]`),s=e.querySelector(`[data-ab-select="a"]`),c=e.querySelector(`[data-ab-select="b"]`),l=e.querySelector(`[data-ab-accept]`),u=e.querySelector(`[data-ab-discard]`),d=e.querySelector(`[data-ai-note]`),f=e.querySelector(`[data-ai-ctx-pill]`),p=[],m=-1,h=null,g=e=>{let t=e.trim();t&&(p[p.length-1]!==t&&(p.push(t),p.length>25&&p.shift()),m=p.length)},_=()=>{if(!h){a.classList.add(`hidden`);return}a.classList.remove(`hidden`),o.textContent=`${h.label} · ${h.providerLabel}${h.repaired?` · AUTO-REPARADO`:``}`;let e=h.active===`a`;s.setAttribute(`aria-pressed`,String(e)),c.setAttribute(`aria-pressed`,String(!e)),s.className=e?`hw-btn px-2 py-0.5 rounded text-[10px] bg-amber-500/25 border-amber-400 text-amber-200 font-bold`:`hw-btn px-2 py-0.5 rounded text-[10px] text-slate-400`,c.className=e?`hw-btn px-2 py-0.5 rounded text-[10px] text-slate-400`:`hw-btn px-2 py-0.5 rounded text-[10px] bg-cyan-500/25 border-cyan-400 text-cyan-200 font-bold`};for(let e of i)e.addEventListener(`click`,()=>{g(n.value),t.onAction(e.dataset.aiAction)});r.addEventListener(`click`,()=>{t.onCancel()}),n.addEventListener(`keydown`,e=>{e.key===`Enter`?(e.preventDefault(),g(n.value),t.onAction(`generate`)):e.key===`ArrowUp`&&p.length>0?(e.preventDefault(),m=Math.max(0,m-1),n.value=p[m]??``):e.key===`ArrowDown`&&p.length>0&&(e.preventDefault(),m=Math.min(p.length,m+1),n.value=m<p.length?p[m]:``)}),s.addEventListener(`click`,()=>{h&&h.active!==`a`&&(h.active=`a`,_(),t.onApplyComparisonCode(h.codeA),d.textContent=`Audición A/B: escuchando versión A (Original) antes de ${h.label}.`)}),c.addEventListener(`click`,()=>{h&&h.active!==`b`&&(h.active=`b`,_(),t.onApplyComparisonCode(h.codeB,h.label),d.textContent=`Audición A/B: escuchando versión B (IA) con ${h.label}.`)}),l.addEventListener(`click`,()=>{if(!h)return;let e=h;h=null,_(),e.active!==`b`&&t.onApplyComparisonCode(e.codeB,e.label),d.textContent=`Versión B (${e.label}) aceptada en la sesión.`}),u.addEventListener(`click`,()=>{if(!h)return;let e=h;h=null,_(),t.onApplyComparisonCode(e.codeA),d.textContent=`Cambios de IA descartados: restaurada versión A (Original).`}),P.aiConfig.subscribe(e=>{let t=e.status===`generating`;r.classList.toggle(`hidden`,!t);for(let e of i)e.disabled=t,e.classList.toggle(`opacity-50`,t)},!0);let v=()=>{let e=Math.max(1,U.banks.value.length),t=W.getActiveDspSynthSummaries().length;f.textContent=`CTX: ${e}B · ${t} DSP · ${P.key.value}`};return U.banks.subscribe(v,!0),W.plugins.subscribe(v,!0),P.key.subscribe(v,!0),{getPrompt(){return n.value.trim()},setNote(e){d.textContent=e},presentComparison(e){let t=e.provider===`openai-compat`?`OPENAI-COMPAT`:e.provider===`webllm`?`WEBGPU`:`ALGO 0MB`;h={label:e.label,codeA:e.codeA,codeB:e.codeB,active:`b`,providerLabel:t,repaired:!!e.repaired},_()},clearComparison(){h=null,_()},getComparisonState(){return h?{...h}:null}}}function Or(e,t){let n=document.createElement(`dialog`);n.id=`midi-dialog`,n.className=`w-full !max-w-[min(58rem,95dvw)]`,n.setAttribute(`aria-labelledby`,`midi-dialog-title`),n.innerHTML=`
    <div class="hw-panel rounded-xl text-slate-100 flex flex-col max-h-[88dvh] overflow-hidden">
      <header class="flex items-center justify-between px-4 py-3 border-b border-chassis-700 bg-chassis-900/90 gap-3">
        <div class="min-w-0">
          <h1 id="midi-dialog-title" class="font-mono text-sm font-bold tracking-wider text-amber-300 uppercase truncate">
            Web MIDI Universal // Perfiles Comunitarios &amp; MIDI Learn
          </h1>
          <p class="text-[11px] text-slate-400">
            Autodetección Plug &amp; Play · CC 7/14-bit · Encoders Relativos · Overrides Dexie · Exportación Comunitaria
          </p>
        </div>
        <form method="dialog">
          <button type="submit" value="close" class="hw-btn px-2.5 py-1 rounded text-xs font-mono text-slate-300 hover:text-white shrink-0">
            ESC / CERRAR
          </button>
        </form>
      </header>

      <div class="p-4 overflow-y-auto hw-scroll text-xs space-y-4">
        <!-- 1. Connection & Activity Bar -->
        <section class="hw-bezel rounded-lg p-3 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="min-w-0">
              <div data-midi-status role="status" aria-live="polite" class="font-mono text-[11px] text-cyan-200 font-bold">
                Web MIDI listo
              </div>
              <div data-midi-activity class="font-mono text-[10px] text-slate-400">
                Actividad MIDI: esperando mensajes...
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
              <button type="button" data-midi-connect class="hw-btn px-2.5 py-1 rounded text-emerald-300 font-bold">
                CONECTAR WEB MIDI
              </button>
              <button type="button" data-midi-overlay-btn class="hw-btn px-2.5 py-1 rounded text-amber-300 font-bold">
                OVERLAY MIDI MAP
              </button>
            </div>
          </div>

          <div data-midi-ports class="flex flex-wrap gap-1.5 font-mono text-[10px]"></div>

          <!-- Virtual Hardware Simulator for Testing Plug & Play / MIDI Learn -->
          <details class="pt-2 border-t border-chassis-700/70">
            <summary class="cursor-pointer font-mono text-[10px] text-slate-300 select-none">
              Simulador Virtual MIDI (probar autodetección Plug &amp; Play y MIDI Learn sin hardware USB)
            </summary>
            <div class="pt-2 flex flex-wrap items-center gap-2 font-mono text-[10px]">
              <select data-sim-device aria-label="Dispositivo virtual a simular" class="hw-bezel rounded px-2 py-1 text-cyan-200">
                <option value="M-VAVE SMK-25">M-VAVE SMK-25</option>
                <option value="M-VAVE SMC-Mixer">M-VAVE SMC-Mixer / FM-1</option>
                <option value="AKAI MPK mini 3">Akai MPK mini Mk3</option>
                <option value="Arturia Minilab3 MIDI">Arturia MiniLab 3 (Relativo)</option>
                <option value="Launch Control XL">Novation Launch Control XL</option>
                <option value="Generic USB Controller">Controlador Genérico</option>
              </select>
              <button type="button" data-sim-plug class="hw-btn px-2.5 py-1 rounded text-cyan-300">
                SIMULAR CONEXIÓN PLUG &amp; PLAY
              </button>
              <button type="button" data-sim-cc class="hw-btn px-2.5 py-1 rounded text-amber-300">
                ENVIAR CC 74 = 100
              </button>
              <button type="button" data-sim-note class="hw-btn px-2.5 py-1 rounded text-emerald-300">
                ENVIAR NOTE 43 (CH 10)
              </button>
            </div>
          </details>
        </section>

        <!-- 2. Community Profile Selector (3-Level Resolution) -->
        <section class="p-3 rounded-lg bg-chassis-950/75 border border-chassis-700 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <h2 class="font-mono text-[11px] uppercase tracking-wider text-cyan-300">Perfil MIDI Activo (3 Niveles)</h2>
              <span data-profile-source-badge class="px-1.5 py-0.5 rounded font-mono text-[9px] bg-chassis-800 text-slate-300">COMUNITARIO</span>
            </div>
            <div class="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
              <button type="button" data-restore-base class="hidden hw-btn px-2 py-1 rounded text-amber-300">
                RESTAURAR PERFIL BASE
              </button>
              <button type="button" data-export-community class="hw-btn px-2.5 py-1 rounded text-emerald-300">
                EXPORTAR PARA LA COMUNIDAD
              </button>
              <label class="hw-btn px-2.5 py-1 rounded text-cyan-200 cursor-pointer">
                IMPORTAR .JSON
                <input type="file" data-import-profile accept=".json,.midi-profile.json" class="sr-only" />
              </label>
            </div>
          </div>

          <div class="flex flex-col sm:flex-row gap-2">
            <select id="midi-profile-select" name="midi-profile" data-midi-profile-select aria-label="Selector de perfil MIDI comunitario" class="hw-bezel flex-1 rounded px-2.5 py-1.5 font-mono text-xs text-cyan-200 focus:outline-none focus:border-cyan-400"></select>
          </div>
          <p data-profile-notes class="text-[11px] text-slate-400 leading-relaxed"></p>
          <div data-profile-feedback role="status" aria-live="polite" class="hidden hw-bezel rounded px-2.5 py-1.5 font-mono text-[10px] text-emerald-300"></div>
        </section>

        <!-- 3. MIDI Learn & Mapping Inspector -->
        <section class="space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="font-mono text-[11px] uppercase tracking-wider text-amber-300">Inspector de Mapeos &amp; MIDI Learn</h2>
            <div class="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
              <select data-learn-target aria-label="Destino para MIDI Learn" class="hw-bezel rounded px-2 py-1 text-slate-200 max-w-[16rem]"></select>
              <button type="button" data-learn-btn class="hw-btn px-2.5 py-1 rounded text-amber-300 font-bold">
                MIDI LEARN
              </button>
            </div>
          </div>

          <div class="overflow-x-auto hw-bezel rounded-lg">
            <table class="w-full text-left font-mono text-[10px] border-collapse">
              <thead>
                <tr class="border-b border-chassis-700 text-slate-400 bg-chassis-900/60">
                  <th class="px-2.5 py-1.5">Control</th>
                  <th class="px-2.5 py-1.5">Entrada MIDI</th>
                  <th class="px-2.5 py-1.5">Destino</th>
                  <th class="px-2.5 py-1.5">Curva</th>
                  <th class="px-2.5 py-1.5">Inv</th>
                  <th class="px-2.5 py-1.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody data-mappings-tbody></tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  `,e.appendChild(n),n.addEventListener(`click`,e=>{e.target===n&&n.close()});let r=n.querySelector(`[data-midi-status]`),i=n.querySelector(`[data-midi-activity]`),a=n.querySelector(`[data-midi-ports]`),o=n.querySelector(`[data-midi-profile-select]`),s=n.querySelector(`[data-profile-source-badge]`),c=n.querySelector(`[data-restore-base]`),l=n.querySelector(`[data-profile-notes]`),u=n.querySelector(`[data-profile-feedback]`),d=n.querySelector(`[data-learn-target]`),f=n.querySelector(`[data-learn-btn]`),p=n.querySelector(`[data-mappings-tbody]`),m=n.querySelector(`[data-sim-device]`),h=(e,t=!1)=>{u.classList.remove(`hidden`),u.textContent=e,u.className=t?`hw-bezel rounded px-2.5 py-1.5 font-mono text-[10px] text-rose-300 border-rose-500/40`:`hw-bezel rounded px-2.5 py-1.5 font-mono text-[10px] text-emerald-300 border-emerald-500/40`},g=()=>{let e=d.value;d.replaceChildren();for(let e of Gn.listAll()){let t=document.createElement(`option`);t.value=e.id,t.textContent=`[${e.category.toUpperCase()}] ${e.label}`,d.appendChild(t)}e&&Array.from(d.options).some(t=>t.value===e)&&(d.value=e)},_=()=>{let e=J.entries.value,t=Q.state.value.activeProfile?.id??``;o.replaceChildren();for(let t of e){let e=document.createElement(`option`);e.value=t.profile.id;let n=t.source===`user-override`?` [OVERRIDE]`:t.source===`workspace`?` [WORKSPACE]`:``;e.textContent=`${t.profile.manufacturer} — ${t.profile.model} (v${t.profile.version})${n}`,o.appendChild(e)}t&&(o.value=t)},v=()=>{let e=Q.state.value;if(r.textContent=e.statusMessage,i.textContent=e.lastActivity?`Último evento (${e.lastActivity.deviceName}): ${e.lastActivity.summary}${e.lastActivity.targetId?` → ${e.lastActivity.targetId}`:``}`:`Actividad MIDI: esperando mensajes...`,a.replaceChildren(),e.inputs.length){for(let t of e.inputs){let e=document.createElement(`span`);e.className=`px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300`,e.textContent=`IN: ${t.name}`,a.appendChild(e)}for(let t of e.outputs){let e=document.createElement(`span`);e.className=`px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-200`,e.textContent=`OUT/LED: ${t.name}`,a.appendChild(e)}}else{let t=document.createElement(`span`);t.className=`px-2 py-0.5 rounded bg-chassis-900 border border-chassis-700 text-slate-400`,t.textContent=e.connected?`0 dispositivos USB/BLE MIDI conectados`:`Web MIDI sin conectar`,a.appendChild(t)}let t=!!e.learnTargetId;f.textContent=t?`CANCELAR LEARN`:`MIDI LEARN`,f.className=t?`hw-btn px-2.5 py-1 rounded bg-amber-500/25 border-amber-400 text-amber-200 font-bold animate-pulse`:`hw-btn px-2.5 py-1 rounded text-amber-300 font-bold`;let n=e.activeProfileSource??`community`;s.textContent=n===`user-override`?`OVERRIDE USUARIO`:n===`workspace`?`WORKSPACE`:`CATÁLOGO COMUNITARIO`,s.className=n===`user-override`?`px-1.5 py-0.5 rounded font-mono text-[9px] bg-amber-500/20 border border-amber-400/50 text-amber-300`:n===`workspace`?`px-1.5 py-0.5 rounded font-mono text-[9px] bg-indigo-500/20 border border-indigo-400/50 text-indigo-200`:`px-1.5 py-0.5 rounded font-mono text-[9px] bg-cyan-500/15 border border-cyan-500/40 text-cyan-300`,c.classList.toggle(`hidden`,!(n===`user-override`&&e.hasCommunityBase));let u=e.activeProfile;if(u?(o.value=u.id,l.textContent=u.notes||`${u.manufacturer} ${u.model} · Patrones: ${u.matchers.deviceNamePatterns.join(`, `)}`):l.textContent=``,p.replaceChildren(),!u||!u.mappings.length){let e=document.createElement(`tr`),t=document.createElement(`td`);t.colSpan=6,t.className=`px-2.5 py-3 text-slate-500 text-center`,t.textContent=`Sin mapeos en este perfil. Usa MIDI Learn para añadir controles.`,e.appendChild(t),p.appendChild(e)}else for(let e of u.mappings){let t=document.createElement(`tr`);t.className=`border-b border-chassis-800/80 hover:bg-chassis-900/50`;let n=document.createElement(`td`);n.className=`px-2.5 py-1.5 text-slate-200`,n.textContent=e.label;let r=document.createElement(`td`);r.className=`px-2.5 py-1.5 text-cyan-300`,r.textContent=`${e.input.channel===`any`?`ANY`:`CH${e.input.channel}`} · ${e.input.type===`pitchbend`?`PB`:`${e.input.type.toUpperCase()} ${e.input.number??0}`}${e.input.mode&&e.input.mode!==`absolute`?` (${e.input.mode})`:``}`;let i=document.createElement(`td`);i.className=`px-2.5 py-1.5 text-amber-300`,i.textContent=e.targetId;let a=document.createElement(`td`);a.className=`px-2.5 py-1`;let o=document.createElement(`select`);o.className=`bg-chassis-900 border border-chassis-700 rounded px-1 py-0.5 text-[10px] text-slate-200`,o.setAttribute(`aria-label`,`Curva para ${e.label}`);for(let e of[`linear`,`log`,`exp`]){let t=document.createElement(`option`);t.value=e,t.textContent=e.toUpperCase(),o.appendChild(t)}o.value=e.transform?.curve??`linear`,o.addEventListener(`change`,()=>{let t=o.value;Q.updateActiveProfileMappings(n=>n.map(n=>n.id===e.id?{...n,transform:{...n.transform,curve:t}}:n))}),a.appendChild(o);let s=document.createElement(`td`);s.className=`px-2.5 py-1`;let c=document.createElement(`input`);c.type=`checkbox`,c.checked=!!e.transform?.invert,c.setAttribute(`aria-label`,`Invertir ${e.label}`),c.addEventListener(`change`,()=>{Q.updateActiveProfileMappings(t=>t.map(t=>t.id===e.id?{...t,transform:{...t.transform,invert:c.checked}}:t))}),s.appendChild(c);let l=document.createElement(`td`);l.className=`px-2.5 py-1 text-right`;let u=document.createElement(`button`);u.type=`button`,u.className=`hw-btn px-1.5 py-0.5 rounded text-[9px] text-rose-300`,u.textContent=`✕`,u.title=`Eliminar mapeo`,u.addEventListener(`click`,()=>{Q.updateActiveProfileMappings(t=>t.filter(t=>t.id!==e.id))}),l.appendChild(u),t.append(n,r,i,a,s,l),p.appendChild(t)}};n.querySelector(`[data-midi-connect]`).addEventListener(`click`,()=>{Q.connect()}),n.querySelector(`[data-midi-overlay-btn]`).addEventListener(`click`,()=>{n.close(),t.onToggleMapOverlay(!0)}),n.querySelector(`[data-sim-plug]`).addEventListener(`click`,()=>{let e=m.value,n=Q.simulateDeviceConnect(e);n&&(h(`Plug & Play OK: "${e}" auto-mapeado a "${n.manufacturer} ${n.model}".`),t.onStatusNotice(`MIDI Plug & Play: ${n.manufacturer} ${n.model}`))}),n.querySelector(`[data-sim-cc]`).addEventListener(`click`,()=>{Q.simulateMidiBytes([176,74,100],m.value)}),n.querySelector(`[data-sim-note]`).addEventListener(`click`,()=>{Q.simulateMidiBytes([153,43,110],m.value)}),o.addEventListener(`change`,()=>{Q.selectProfileById(o.value)}),c.addEventListener(`click`,()=>{Q.restoreActiveProfileToBase().then(e=>{e&&h(`Perfil restaurado a la configuración comunitaria base.`)})}),f.addEventListener(`click`,()=>{Q.state.value.learnTargetId?Q.cancelLearn():Q.startLearn(d.value)}),n.querySelector(`[data-export-community]`).addEventListener(`click`,()=>{let e=Q.state.value.activeProfile;if(e)try{let t=J.exportValidatedCommunityJson(e),n=new Blob([t],{type:`application/json`}),r=URL.createObjectURL(n),i=document.createElement(`a`);i.href=r,i.download=`${e.id}.midi-profile.json`,i.click(),URL.revokeObjectURL(r),h(`Perfil "${e.id}.midi-profile.json" validado por JSON Schema y descargado (listo para compartir o PR).`)}catch(e){h(e instanceof Error?e.message:String(e),!0)}});let y=n.querySelector(`[data-import-profile]`);return y.addEventListener(`change`,()=>{let e=y.files?.[0];e&&e.text().then(e=>J.importProfileJson(e,`user-override`)).then(e=>{Q.selectProfileById(e.id),h(`Perfil "${e.manufacturer} ${e.model}" validado e importado en Dexie.`)}).catch(e=>h(e instanceof Error?e.message:String(e),!0)).finally(()=>{y.value=``})}),J.entries.subscribe(()=>_(),!0),Q.state.subscribe(()=>v(),!0),{open(){Q.initCatalog().then(()=>{g(),_(),v()}),g(),n.open||n.showModal()},close(){n.open&&n.close()}}}function kr(e){let t=Math.floor(e/60),n=e%60;return`${String(t).padStart(2,`0`)}:${String(n).padStart(2,`0`)}`}function Ar(e,t){let n=document.createElement(`dialog`);n.id=`project-recorder-dialog`,n.className=`w-full !max-w-[min(48rem,95dvw)]`,n.setAttribute(`aria-labelledby`,`project-recorder-title`),n.innerHTML=`
    <div class="hw-panel rounded-xl text-slate-100 flex flex-col max-h-[88dvh] overflow-hidden">
      <header class="flex items-center justify-between px-4 py-3 border-b border-chassis-700 bg-chassis-900/90 gap-3">
        <div>
          <h1 id="project-recorder-title" class="font-mono text-sm font-bold tracking-wider text-cyan-300 uppercase">
            Proyectos Locales &amp; Grabación Master (.WAV / .WEBM)
          </h1>
          <p class="text-[11px] text-slate-400">
            Persistencia offline en IndexedDB (Dexie), presets en Workspace y captura directa del bus Master
          </p>
        </div>
        <form method="dialog">
          <button type="submit" value="close" class="hw-btn px-2.5 py-1 rounded text-xs font-mono text-slate-300 hover:text-white">
            ESC / CERRAR
          </button>
        </form>
      </header>

      <div class="p-4 overflow-y-auto hw-scroll text-xs space-y-4">
        <!-- 1. Master Recorder -->
        <section class="p-3 rounded-lg bg-chassis-950/80 border border-chassis-700 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="font-mono text-[11px] uppercase tracking-wider text-rose-300">1. Grabador Master Audio</h2>
            <span data-rec-timer class="font-mono text-xs text-slate-300 tabular-nums">00:00</span>
          </div>

          <div class="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <select data-rec-format aria-label="Formato de grabación Master" class="hw-bezel rounded px-2.5 py-1 text-cyan-200">
              <option value="wav">WAV (Estéreo 16-bit PCM sin pérdida)</option>
              <option value="webm">WEBM (Opus comprimido)</option>
            </select>
            <button type="button" data-rec-action class="hw-btn px-3 py-1 rounded text-rose-300 border-rose-500/40 font-bold">
              ● GRABAR MASTER
            </button>
            <button type="button" data-rec-download class="hidden hw-btn px-3 py-1 rounded text-emerald-300 border-emerald-500/40 font-bold">
              DESCARGAR TOMA
            </button>
          </div>

          <div data-rec-status role="status" aria-live="polite" class="font-mono text-[10px] text-slate-400"></div>
          <audio data-rec-preview controls class="hidden w-full h-8"></audio>
        </section>

        <!-- 2. Dexie Projects + Workspace Presets -->
        <section class="space-y-2.5">
          <h2 class="font-mono text-[11px] uppercase tracking-wider text-amber-300">2. Guardar y Gestionar Sesiones (Dexie + Workspace)</h2>
          <form data-proj-save-form class="flex flex-wrap gap-2">
            <input
              id="project-name-input"
              name="project-name"
              data-proj-name
              type="text"
              aria-label="Nombre del proyecto"
              class="hw-bezel flex-1 min-w-[12rem] rounded px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
              placeholder="Nombre de la sesión (ej. acid-live-128)..."
            />
            <button type="submit" class="hw-btn px-3 py-1.5 rounded font-mono text-[11px] text-emerald-300 font-bold">
              GUARDAR EN DEXIE
            </button>
            <button type="button" data-proj-save-ws class="hw-btn px-3 py-1.5 rounded font-mono text-[11px] text-cyan-300">
              EXPORTAR .STRUDEL.JS
            </button>
          </form>
          <div data-proj-feedback role="status" aria-live="polite" class="hidden hw-bezel rounded px-2.5 py-1 font-mono text-[10px] text-emerald-300"></div>
          <div data-proj-list class="space-y-1.5"></div>
        </section>
      </div>
    </div>
  `,e.appendChild(n),n.addEventListener(`click`,e=>{e.target===n&&n.close()});let r=n.querySelector(`[data-rec-format]`),i=n.querySelector(`[data-rec-action]`),a=n.querySelector(`[data-rec-download]`),o=n.querySelector(`[data-rec-timer]`),s=n.querySelector(`[data-rec-status]`),c=n.querySelector(`[data-rec-preview]`),l=n.querySelector(`[data-proj-save-form]`),u=n.querySelector(`[data-proj-name]`),d=n.querySelector(`[data-proj-feedback]`),f=n.querySelector(`[data-proj-list]`),p=()=>{let e=Z.state.value;r.value=e.format,r.disabled=e.recording,o.textContent=kr(e.elapsedSec),o.className=e.recording?`font-mono text-xs text-rose-400 font-bold tabular-nums animate-pulse`:`font-mono text-xs text-slate-300 tabular-nums`,i.textContent=e.recording?`■ DETENER GRABACIÓN`:`● GRABAR MASTER`,i.className=e.recording?`hw-btn px-3 py-1 rounded bg-rose-500/25 border-rose-400 text-rose-200 font-bold animate-pulse`:`hw-btn px-3 py-1 rounded text-rose-300 border-rose-500/40 font-bold`,s.textContent=e.message,e.lastRecording&&!e.recording?(a.classList.remove(`hidden`),a.textContent=`DESCARGAR .${e.lastRecording.format.toUpperCase()}`,c.classList.remove(`hidden`),c.src!==e.lastRecording.url&&(c.src=e.lastRecording.url)):(a.classList.add(`hidden`),c.classList.add(`hidden`))};return r.addEventListener(`change`,()=>{Z.setFormat(r.value)}),i.addEventListener(`click`,()=>{Z.state.value.recording?Z.stop():Z.start(r.value).catch(e=>{s.textContent=e instanceof Error?e.message:String(e)})}),a.addEventListener(`click`,()=>{Z.downloadLast()}),l.addEventListener(`submit`,e=>{e.preventDefault(),X.saveProject(u.value,t.getCode()).then(e=>{u.value=``,d.classList.remove(`hidden`),d.textContent=`Proyecto "${e.name}" guardado en Dexie (código, tempo, escala y knobs).`,t.onStatusNotice(`Proyecto "${e.name}" guardado en Dexie.`)})}),n.querySelector(`[data-proj-save-ws]`).addEventListener(`click`,()=>{X.saveToWorkspacePreset(u.value||`groovebox-session`,t.getCode()).then(e=>{d.classList.remove(`hidden`),d.textContent=e,t.onStatusNotice(e)})}),Z.state.subscribe(p,!0),X.projects.subscribe(()=>{let e=X.projects.value;if(f.replaceChildren(),!e.length){let e=document.createElement(`div`);e.className=`font-mono text-[10px] text-slate-500`,e.textContent=`No hay proyectos guardados en Dexie todavía.`,f.appendChild(e)}else for(let r of e){let e=document.createElement(`div`);e.className=`p-2 rounded-lg bg-chassis-950/80 border border-chassis-700 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]`;let i=document.createElement(`div`),a=document.createElement(`strong`);a.className=`text-cyan-200`,a.textContent=r.name;let o=document.createElement(`span`);o.className=`ml-2 text-slate-400`,o.textContent=`${r.bpm} BPM · ${r.key} · Swing ${r.swing}% · ${new Date(r.updatedAt).toLocaleString()}`,i.append(a,o);let s=document.createElement(`div`);s.className=`flex items-center gap-1.5 shrink-0`;let c=document.createElement(`button`);c.type=`button`,c.className=`hw-btn px-2 py-0.5 rounded text-emerald-300`,c.textContent=`CARGAR`,c.addEventListener(`click`,()=>{t.onLoadProject(r),n.close()});let l=document.createElement(`button`);l.type=`button`,l.className=`hw-btn px-2 py-0.5 rounded text-rose-300`,l.textContent=`BORRAR`,l.addEventListener(`click`,()=>{X.deleteProject(r.id)}),s.append(c,l),e.append(i,s),f.appendChild(e)}},!0),{open(){X.refresh(),p(),n.open||n.showModal()},close(){n.open&&n.close()}}}function jr(){let e=document.getElementById(`app`);if(!e)return;Et(),Ie().then(()=>U.refresh()),W.restoreFromDexie(),Y.checkSavedHandleOnBoot(),Q.initCatalog(),X.refresh(),P.stems.set(R(P.code.value)),e.innerHTML=`
    <!-- ZONE 1: TRANSPORT & TELEMETRY -->
    <header data-transport-host></header>

    <!-- ZONE 2: VIRTUAL TFT CARTRIDGE HOST (Oscilloscope, FFT Peak, Clickable 16-Step, 4-Op FM) -->
    <section data-tft-host></section>

    <!-- ZONE 3: TACTILE CONTROL RACK (8 SVG Encoders + Contextual Tabs + 4 Faders + Performance Pads) -->
    <section data-rack-host></section>

    <!-- ZONE 4: CODEMIRROR 6 STEM-AWARE CONSOLE + AI PROMPT BAR & A/B COMPARATOR -->
    <section class="zone-console hw-panel rounded-lg p-2.5 flex flex-col gap-2 min-h-0">
      <div data-console-host class="flex-1 min-h-0 flex flex-col gap-2"></div>
      <div data-prompt-host></div>
    </section>

    <!-- VERTICAL-ONLY QUICK NAV BAR -->
    <nav class="zone-vnav hw-panel border-t border-chassis-700 grid-cols-5 text-center font-mono text-[11px]">
      <button type="button" data-jump=".zone-tft" class="py-2.5 text-cyan-300 border-r border-chassis-700">SYNTH</button>
      <button type="button" data-jump=".zone-console" class="py-2.5 text-slate-300 border-r border-chassis-700">CODE</button>
      <button type="button" data-jump="[data-ai-prompt]" class="py-2.5 text-slate-300 border-r border-chassis-700">AI</button>
      <button type="button" data-jump=".zone-rack" class="py-2.5 text-slate-300 border-r border-chassis-700">MIXER</button>
      <button type="button" data-open-midi-nav class="py-2.5 text-amber-300">MIDI</button>
    </nav>

    <!-- FLOATING MIDI MAP LEARN OVERLAY BANNER -->
    <div
      data-midi-map-overlay
      class="hidden fixed inset-x-4 top-3 z-50 hw-panel border-amber-400/80 rounded-lg px-4 py-2 flex flex-wrap items-center justify-between gap-2 font-mono text-xs shadow-2xl"
    >
      <div class="flex items-center gap-2 min-w-0">
        <span class="px-2 py-0.5 rounded bg-amber-500/25 border border-amber-400 text-amber-200 font-bold">MIDI MAP</span>
        <span data-midi-overlay-msg class="text-slate-200 truncate">
          Selecciona un control rápido para asignar por MIDI Learn y mueve tu controlador...
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5 text-[10px]">
        <button type="button" data-quick-learn="knob.k1" class="hw-btn px-2 py-1 rounded text-cyan-200">K1</button>
        <button type="button" data-quick-learn="knob.k5" class="hw-btn px-2 py-1 rounded text-amber-200">K5 CUTOFF</button>
        <button type="button" data-quick-learn="stem.1.gain" class="hw-btn px-2 py-1 rounded text-cyan-200">FADER 1</button>
        <button type="button" data-quick-learn="fx.roll-16" class="hw-btn px-2 py-1 rounded text-indigo-200">ROLL 1/16</button>
        <button type="button" data-quick-learn="ai.mutate" class="hw-btn px-2 py-1 rounded text-emerald-200">AI MUTATE</button>
        <button type="button" data-close-midi-overlay class="hw-btn px-2.5 py-1 rounded text-rose-300 font-bold">SALIR</button>
      </div>
    </div>
  `;let t=wr(document.body),n=e.querySelector(`[data-transport-host]`),r=e.querySelector(`[data-tft-host]`),i=e.querySelector(`[data-rack-host]`),a=e.querySelector(`[data-console-host]`),o=e.querySelector(`[data-prompt-host]`),s=()=>{let e=P.stems.value;return e.find(e=>e.id===P.activeStemId.value)??e[0]??null},c,l,u=null,d=Dr(o,{onAction:e=>void b(e),onCancel:()=>{u?.abort(),u=null,P.aiConfig.update(e=>({...e,status:`ready`,statusMessage:e.mode===`algo-only`?`ALGO LOCAL (0 MB)`:`API READY // ${e.model.toUpperCase()}`})),d.setNote(`Generación IA cancelada por el usuario.`)},onApplyComparisonCode:(e,t)=>{c.setCode(e,t),t&&P.activeStemId.set(t),P.transport.value===`playing`&&K.evaluate(e,!0)}}),f=async e=>{let t=await K.evaluate(e,!0);return t&&d.setNote(`Evaluado sin errores (${P.stems.value.length} stems aislados en orbits independientes).`),t},p=Er(document.body,{getCode:()=>c.getCode(),onInsertSnippet:(e,t)=>{let n=kt(c.getCode(),e,t,`append`);c.setCode(n,t),P.activeStemId.set(t),P.transport.value===`playing`&&K.evaluate(n,!0)},onLoadPreset:e=>{e.bpm&&K.setBpm(e.bpm),e.key&&P.key.set(e.key),typeof e.swing==`number`&&P.swing.set(e.swing),c.setCode(e.code),d.setNote(`Preset "${e.name}" cargado desde workspace.`),P.transport.value===`playing`&&K.evaluate(e.code,!0)},onSelectVisualCartridge:e=>{l.selectCartridge(e),d.setNote(`Cartucho visual "${e}" activado en pantalla TFT.`)},onStatusNotice:e=>{d.setNote(e)}}),m=e.querySelector(`[data-midi-map-overlay]`),h=e.querySelector(`[data-midi-overlay-msg]`),g=e=>{m.classList.toggle(`hidden`,!e),e||Q.cancelLearn()};for(let t of e.querySelectorAll(`[data-quick-learn]`))t.addEventListener(`click`,()=>{let e=t.dataset.quickLearn;Q.startLearn(e),h.textContent=`Esperando entrada MIDI para asignar → ${e}...`});e.querySelector(`[data-close-midi-overlay]`)?.addEventListener(`click`,()=>{g(!1)}),Q.state.subscribe(e=>{m.classList.contains(`hidden`)||(h.textContent=e.statusMessage)});let _=Or(document.body,{onToggleMapOverlay:e=>g(e),onStatusNotice:e=>d.setNote(e)}),v=Ar(document.body,{getCode:()=>c.getCode(),onLoadProject:e=>{K.setBpm(e.bpm),P.key.set(e.key),P.swing.set(e.swing),X.applyProjectKnobs(e),c.setCode(e.code),d.setNote(`Proyecto "${e.name}" restaurado desde Dexie.`),P.transport.value===`playing`&&K.evaluate(e.code,!0)},onStatusNotice:e=>d.setNote(e)}),y=Sr(n,{onPlay:()=>void f(c.getCode()),onStop:()=>K.stop(),onPause:()=>K.pause(),onOpenLibrary:e=>p.open(e),onOpenMidi:()=>_.open(),onOpenProjectsRec:()=>v.open(),onToggleRec:()=>{Z.state.value.recording?Z.stop().then(e=>{e&&(d.setNote(`Grabación Master lista: ${e.filename}.`),v.open())}):Z.start().then(()=>{d.setNote(`Grabando salida Master en .WAV (16-bit PCM)...`)})},onWorkspaceBadgeClick:()=>{Y.state.value.mode===`needs-permission`?Y.reconnectSavedFolder().then(e=>{e?d.setNote(Y.state.value.message):p.open(`workspace`)}):p.open(`workspace`)},onOpenSettings:()=>t.showModal()}),b=async(e,t)=>{let n=t??P.activeStemId.value,r=d.getPrompt()||(e===`mutate`?`Evoluciona ${n??`la pista activa`} con más groove`:`Crea un patrón electrónico energético`),i=P.aiConfig.value,a=c.getCode(),o={action:e,prompt:r,bpm:P.bpm.value,key:P.key.value,swing:P.swing.value,existingCode:a,activeStemId:n,availableBanks:K.getRegisteredBankNames(),bankDetails:K.getRegisteredBankDetails(),customSynths:K.getRegisteredCustomSynths()};u?.abort();let s=new AbortController;u=s,P.aiConfig.update(t=>({...t,status:`generating`,statusMessage:`GENERATING (${e.toUpperCase()})...`}));try{let e,t=!1;if(i.mode===`algo-only`)e=Qn(o);else if(i.mode===`webllm`)try{e=await br.generateValidatedBlock(o,()=>K.ensureScopeReady(),i.temperature)}catch(n){e=Qn(o),t=!0,d.setNote(`Fallback local usado (${e.explanation}) — WebLLM: ${n instanceof Error?n.message:String(n)}`)}else if(!i.baseUrl.trim())e=Qn(o);else try{e=await gr(o,{baseUrl:i.baseUrl,model:i.model,temperature:i.temperature,signal:s.signal},()=>K.ensureScopeReady())}catch(n){if(s.signal.aborted)return;let r=fr(i.baseUrl,n);e=Qn(o),t=!0,d.setNote(`Fallback local usado (${e.explanation}) — Endpoint: ${r.split(`
`)[0]}`)}if(s.signal.aborted)return;let n=kt(a,e.code,e.label,e.action);c.setCode(n,e.label),P.activeStemId.set(e.label),d.presentComparison({label:e.label,codeA:a,codeB:n,provider:e.provider,repaired:e.repaired}),await K.evaluate(n,P.transport.value===`playing`),e.provider===`openai-compat`||e.provider===`webllm`?d.setNote(`${e.explanation}${e.repaired?` (auto-reparado AST)`:``}`):t||d.setNote(e.explanation),P.aiConfig.update(e=>({...e,status:`ready`,statusMessage:t?`FALLBACK // ALGO LOCAL`:e.mode===`algo-only`?`ALGO LOCAL (0 MB)`:e.mode===`webllm`?`WEBGPU READY // ${e.model.split(`-`)[0].toUpperCase()}`:`API READY // ${e.model.toUpperCase()}`}))}catch(e){if(s.signal.aborted)return;P.evalError.set(e instanceof Error?e.message:String(e)),P.aiConfig.update(e=>({...e,status:`error`,statusMessage:`AI ERROR`}))}finally{u===s&&(u=null)}};c=rn(a,{onEvaluate:f,onStop:()=>K.stop(),onMutateStem:e=>void b(`mutate`,e),onMuteAllToggle:e=>{z.muteAll(e),P.stems.update(t=>t.map(t=>({...t,muted:e})))}});let x=new Uint8Array(16),S=0,C,w=Bt(P.code.value,P.activeStemId.value),T=()=>{let e=s();w=Bt(c.getCode(),e?.id??null)},E=()=>{window.clearTimeout(C),C=window.setTimeout(async()=>{let e=s(),t=c.getCode(),n=e?R(t).find(t=>t.id===e.id):void 0;if(!n){x=new Uint8Array(16);return}let r=++S,i=t.slice(n.stmtStart,n.stmtEnd),a=await K.computeStemStepMask16(i);r===S&&(x=a)},65)},D=null;l=wn(r,{onToggleStep:e=>{let t=s();if(!t||e<0||e>=16)return;let n=new Uint8Array(x);n[e]=+!n[e],x=n;let r=Pt(c.getCode(),t.id,n);c.setCode(r,void 0,!0),P.transport.value===`playing`&&K.evaluate(r,!0),d.setNote(`Paso ${e+1}/16 ${n[e]?`activado`:`silenciado`} en ${t.id}.`)},onCycleFmAlgorithm:()=>{let e=s();if(!e)return;let t=It[(It.indexOf(w.algorithmId)+1)%It.length],n=Ht(c.getCode(),e.id,t);c.setCode(n,void 0,!0),T(),P.transport.value===`playing`&&K.evaluate(n,!0),d.setNote(`Algoritmo FM aplicado a ${e.id}: ${w.algorithmLabel}`)},onAdjustFmOperator:(e,t,n,r)=>{let i=s();if(i){if(r===`start`){let n=zt(w.algorithmId,e,t),r=`${i.id.replace(/^\$/,``)}.${n}`,a=Te(c.getCode(),i.id).get(n);D={method:n,knobKey:r,macroId:a?.kind===`macro`?a.macroId:void 0,isBoundToKnob:a?.kind===`knob`,injected:!1}}else if(D){if(r===`change`){if(D.macroId){L.setScaled(D.macroId,n);return}if(L.setScaled(D.knobKey,n),!D.isBoundToKnob&&!D.injected){D.injected=!0;let e=Mt(c.getCode(),i.id,D.method,D.knobKey,n);e.injectedNewBinding&&(D.isBoundToKnob=!0,c.setCode(e.code,void 0,!0),P.transport.value===`playing`&&K.evaluate(e.code,!0))}T()}else if(r===`end`){if(!D.macroId&&D.isBoundToKnob){let e=c.getCode(),t=Mt(e,i.id,D.method,D.knobKey,n);t.code!==e&&c.setCode(t.code,void 0,!0)}D=null,T()}}}}}),W.attachTftHost(l),W.setFaultNoticeHandler(e=>{d.setNote(e)});let O=pn(i,{getCode:()=>c.getCode(),setCode:(e,t,n)=>c.setCode(e,t,n),onHotSwap:e=>K.evaluate(e,!0),onFocusStem:e=>P.activeStemId.set(e.id)});P.code.subscribe(()=>{T(),E()},!0),P.activeStemId.subscribe(()=>{T(),E()}),L.subscribe(()=>{T()});let k=[];Gn.bindHostActions({onPlay:()=>void f(c.getCode()),onStop:()=>K.stop(),onPause:()=>K.pause(),onTapTempo:()=>{let e=performance.now();if(k.length&&e-k[k.length-1]>2e3&&(k.length=0),k.push(e),k.length>4&&k.shift(),k.length>=2){let e=(k[k.length-1]-k[0])/(k.length-1);K.setBpm(Math.round(6e4/e))}},onSetBpm:e=>K.setBpm(e),onAiMutate:()=>void b(`mutate`),onAiGenerate:()=>void b(`generate`)});let A;P.code.subscribe(e=>{window.clearTimeout(A),A=window.setTimeout(()=>{X.saveAutosave(e)},1500)}),e.querySelector(`[data-open-midi-nav]`)?.addEventListener(`click`,()=>_.open());for(let t of e.querySelectorAll(`[data-jump]`))t.addEventListener(`click`,()=>{document.querySelector(t.dataset.jump)?.scrollIntoView({behavior:`smooth`,block:`start`})});let ee=performance.now(),te=e=>{requestAnimationFrame(te);let t=Math.min(.1,Math.max(.001,(e-ee)/1e3));ee=e;let n=K.getCycle(),r=z.readMasterAnalysis();y.updateFrame(n,r.peak);let i=s(),a=l.scopeSource===`stem`&&i?z.readOrbitAnalysis(i.orbit):null;l.renderFrame({time:e/1e3,dt:t,cycle:n,masterTimeDomain:r.timeDomain,masterFrequency:r.frequency,masterPeak:r.peak,stemTimeDomain:a?a.timeDomain:r.timeDomain,stemFrequency:a?a.frequency:r.frequency,stemRmsByOrbit:e=>z.readOrbitRms(e),stepMask16:x,fmAlgorithmId:w.algorithmId,fmAlgorithmLabel:w.algorithmLabel,fmOperators:w.operators,fmEdges:w.edges}),O.updateVuMeters(),c.updateVuMeters()};requestAnimationFrame(te)}jr();
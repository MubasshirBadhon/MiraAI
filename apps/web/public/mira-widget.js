"use strict";(()=>{(()=>{"use strict";let P=document.currentScript,d=(t,e="")=>(P?.getAttribute(t)??e).trim()||e,n={tenantId:window.MIRA_TENANT_ID||d("data-tenant")||window.MIRA_CONFIG?.tenantId||"",apiBase:(window.MIRA_API_URL||d("data-api","https://api.mira.app")||"").replace(/\/$/,""),storeUrl:(window.MIRA_STORE_URL||d("data-store-url",window.location.origin)).replace(/\/$/,""),customerId:window.MIRA_CUSTOMER_ID||d("data-customer-id"),name:d("data-name","Mira"),avatar:d("data-avatar","\u{1F916}"),primaryColor:d("data-color","#7C5CFC"),greeting:d("data-greeting","Hi! I'm Mira. What are you looking for today?"),position:d("data-position","bottom-right"),autoMinimize:d("data-auto-minimize","true")!=="false",requireConsent:d("data-consent","true")!=="false",currency:d("data-currency","USD"),voice:d("data-voice",window.MIRA_CONFIG?.voice?"true":"false")!=="false"};if(!n.tenantId){console.warn('[Mira] Missing tenant id. Add data-tenant="YOUR_TENANT_ID" to the script tag.');return}let u=t=>`mira_${t}_${n.tenantId}`,w=t=>{try{return localStorage.getItem(t)}catch{return null}},x=(t,e)=>{try{localStorage.setItem(t,e)}catch{}},Q=()=>typeof crypto<"u"&&"randomUUID"in crypto?crypto.randomUUID():`ses_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,10)}`,r={sessionId:w(u("session"))||Q(),turns:[],messages:[],recognition:null,pendingImage:null,speak:w(u("speak"))==="true",budget:{limit:Number(w(u("budget"))||0)||null,spent:0,remaining:null,currency:n.currency},consent:w(u("consent"))||"unknown",busy:!1,greeted:!1,open:!1,recommendedIds:[]};r.budget.limit!==null&&(r.budget.remaining=r.budget.limit-r.budget.spent),x(u("session"),r.sessionId);let $=document.createElement("div");$.id="mira-widget-host",document.body.appendChild($);let D=$.attachShadow({mode:"open"}),N=document.createElement("style");N.textContent=ut(),D.appendChild(N);let l=document.createElement("div");l.className=`mira-root mira-${n.position}`,l.innerHTML=pt(),D.appendChild(l);let s=t=>l.querySelector(t),k=s(".mira-panel"),A=s(".mira-fab"),c=s(".mira-messages"),R=s(".mira-form"),f=s(".mira-input"),Z=s(".mira-typing"),q=s(".mira-consent"),O=s(".mira-suggestions"),F=s(".mira-budget"),j=s(".mira-budget-fill"),tt=s(".mira-budget-text"),I=s(".mira-budget-editor"),Y=s(".mira-budget-input"),b=s(".mira-voice-btn"),M=s(".mira-speak-btn"),T=s(".mira-attach-btn"),L=s(".mira-attach-input"),W=()=>{l.style.setProperty("--mira-primary",n.primaryColor),l.style.setProperty("--mira-avatar",`"${n.avatar}"`),s(".mira-title-name").textContent=n.name,s(".mira-fab-avatar").textContent=n.avatar,s(".mira-header-avatar").textContent=n.avatar,s(".mira-greeting-name").textContent=n.name};async function E(t,e){let i=await fetch(`${n.apiBase}${t}`,{method:"POST",headers:{"Content-Type":"application/json","X-Mira-Tenant":n.tenantId},body:JSON.stringify({...e,tenantId:n.tenantId})});if(!i.ok)throw new Error(`Mira API ${i.status}`);return await i.json()}async function et(){if(!P?.hasAttribute("data-name"))try{let t=await fetch(`${n.apiBase}/api/widget/config?tenantId=${encodeURIComponent(n.tenantId)}`,{headers:{"X-Mira-Tenant":n.tenantId}});if(!t.ok)return;let e=await t.json();if(e.error)return;Object.assign(n,{name:e.name||n.name,avatar:e.avatar||n.avatar,greeting:e.greeting||n.greeting,primaryColor:e.primaryColor||n.primaryColor,position:e.position||n.position,autoMinimize:e.autoMinimize??n.autoMinimize,requireConsent:e.requireConsent??n.requireConsent,currency:e.currency||n.currency,voice:e.voice??n.voice}),l.classList.remove("mira-bottom-right","mira-bottom-left"),l.classList.add(`mira-${n.position}`),r.budget.currency=n.currency,W()}catch{}}let m=t=>String(t??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"),y=(t,e)=>{try{return new Intl.NumberFormat("en-US",{style:"currency",currency:e||"USD",maximumFractionDigits:0}).format(t)}catch{return`${e} ${Number(t).toFixed(2)}`}};function C(){let{limit:t,spent:e,currency:i}=r.budget,o=t===null?null:Math.max(0,t-e);if(r.budget.remaining=o,t===null){F.hidden=!0;return}F.hidden=!1;let a=Math.max(0,Math.min(100,(o??0)/t*100));j.style.width=`${a}%`,j.classList.toggle("mira-low",a<25),tt.textContent=`${y(o??0,i)} left of ${y(t,i)}`}function it(){c.innerHTML=r.messages.map(t=>{let e=m(t.content).replace(/\n/g,"<br>"),i="";if(t.recommendation){let a=t.recommendation,g=a.imageUrl?`<img src="${m(a.imageUrl)}" alt="" onerror="this.style.display='none'">`:`<div class="mira-product-placeholder">${m(a.title.slice(0,1))}</div>`,B=a.rating?`<span class="mira-rating">\u2605 ${Number(a.rating).toFixed(1)}${a.reviewCount?` (${Number(a.reviewCount).toLocaleString()})`:""}</span>`:"",lt=a.compareAtPrice&&a.compareAtPrice>a.price?`<span class="mira-was">${y(a.compareAtPrice,a.currency)}</span>`:"",mt=a.stock!==null&&a.stock!==void 0&&a.stock<=25?`<span class="mira-stock">Only ${a.stock} left</span>`:"";i=`
          <div class="mira-card">
            <div class="mira-card-top">${g}
              <div class="mira-card-info">
                <span class="mira-card-label">${a.technique?rt(a.technique):"Picked for you"}</span>
                <strong>${m(a.title)}</strong>
                <span><span class="mira-price">${y(a.price,a.currency)}</span> ${lt} ${B}</span>
                ${mt}
              </div>
            </div>
            ${a.talkTrack?`<p class="mira-card-why">${m(a.talkTrack)}</p>`:""}
            <div class="mira-card-actions">
              <button data-action="view" data-id="${m(a.productId)}" data-url="${m(a.url||"")}">View product \u2197</button>
              <button class="mira-primary-btn" data-action="add" data-id="${m(a.productId)}">Add to cart</button>
            </div>
          </div>`}let o=t.image?`<img class="mira-attachment" src="${m(t.image)}" alt="Customer attachment">`:"";return`<div class="mira-row mira-${t.role}"><div class="mira-bubble">${e}${o}${i}</div></div>`}).join(""),c.scrollTop=c.scrollHeight}let rt=t=>({SCARCITY:"Limited availability",SOCIAL_PROOF:"Customer favourite",FUTURE_PACING:"Picture this",LOSS_AVERSION:"Don't miss this",ANCHORING:"Best value",AUTHORITY:"The details matter",URGENCY:"Worth deciding today",RECIPROCITY:"A quick tip"})[t]||"Picked for you";function p(t,e,i,o){r.messages.push({id:`${Date.now()}_${Math.random().toString(36).slice(2,7)}`,role:t,content:e,image:o??void 0,recommendation:i??null}),it()}function G(t){r.busy=t,Z.hidden=!t,f.disabled=t,s(".mira-send").disabled=t}let v,h=!1;function at(){clearTimeout(v),!(!n.autoMinimize||!r.open)&&(v=setTimeout(()=>{!h&&r.open&&V()},2600))}function z(){clearTimeout(v),h=!0}function U(){r.open=!0,h=!1,k.hidden=!1,A.classList.add("mira-hidden"),l.classList.add("mira-open"),r.greeted||(r.greeted=!0,p("assistant",n.greeting)),H(),requestAnimationFrame(()=>{f.focus(),c.scrollTop=c.scrollHeight})}function V(){r.open=!1,h=!1,k.hidden=!0,A.classList.remove("mira-hidden"),l.classList.remove("mira-open"),clearTimeout(v)}A.addEventListener("click",U),s(".mira-minimize").addEventListener("click",V),k.addEventListener("pointerdown",z),k.addEventListener("focusin",z),f.addEventListener("input",()=>{h=!0,clearTimeout(v)});function H(){q.hidden=!n.requireConsent||r.consent!=="unknown"}q.querySelectorAll("button").forEach(t=>{t.addEventListener("click",async()=>{let e=t.dataset.choice==="accept";if(r.consent=e?"granted":"declined",x(u("consent"),r.consent),H(),e&&r.messages.length)try{await E("/api/widget/consent",{consent:"EXPLICIT",sessionId:r.sessionId,customerId:n.customerId})}catch{}})}),s(".mira-budget-edit-btn").addEventListener("click",()=>{I.hidden=!I.hidden,I.hidden||Y.focus()}),s(".mira-budget-form").addEventListener("submit",t=>{t.preventDefault();let e=Number(Y.value);if(!e||e<=0)return;r.budget.limit=e,r.budget.spent=0,r.budget.remaining=e,x(u("budget"),String(e)),I.hidden=!0,C();let i=`My budget is ${y(e,n.currency)}.`;p("user",i),r.turns.push({role:"user",content:i}),_(i)}),O.querySelectorAll("button").forEach(t=>{t.addEventListener("click",()=>{let e=t.dataset.suggest||t.textContent||"";f.value=e,R.requestSubmit()})}),R.addEventListener("submit",async t=>{t.preventDefault();let e=f.value.trim()||(r.pendingImage?"What do you think of this?":"");if(!e||r.busy)return;let i=r.pendingImage;r.pendingImage=null,f.value="",S(),O.hidden=!0,z(),p("user",e,null,i),r.turns.push({role:"user",content:i?`${e} [photo attached]`:e}),await _(e,i)});async function _(t,e){G(!0),h=!1;try{let i=await E("/api/widget/chat",{sessionId:r.sessionId,customerId:n.customerId,message:t,history:r.turns.slice(0,-1).slice(-12),budget:r.budget,consent:r.consent,recommendedProductIds:r.recommendedIds,...e?{image:e}:{}});r.turns.push({role:"assistant",content:i.reply}),i.recommendation&&(r.recommendedIds.push(i.recommendation.productId),r.recommendedIds=r.recommendedIds.slice(-12)),i.budget&&(r.budget={limit:i.budget.limit??r.budget.limit,spent:Number(i.budget.spent??0),remaining:i.budget.remaining,currency:i.budget.currency||n.currency},r.budget.limit!==null&&x(u("budget"),String(r.budget.limit))),C(),p("assistant",i.reply,i.recommendation),st(i.reply),await ot(i)}catch(i){p("assistant","I lost the connection for a moment. Could you try that again?"),console.warn("[Mira]",i)}finally{G(!1),at()}}function nt(t,e){return t&&/^https?:\/\//i.test(t)?t:t&&t.startsWith("/")?`${n.storeUrl}${t}`:`${n.storeUrl}/products/${encodeURIComponent(e)}`}async function ot(t){let e=t.actions?.find(i=>i.type==="add_to_cart");if(e?.productId&&await X(e.productId,!1),/checkout|buy now|place order/i.test(t.reply)){let i=[...r.turns].reverse().find(o=>o.role==="user")?.content??"";/checkout|buy|order/i.test(i)&&J()}}async function X(t,e){let i=Array.from(l.querySelectorAll('[data-action="add"]')).find(o=>o.dataset.id===t);i&&(i.disabled=!0,i.textContent="Adding\u2026");try{let o=await E("/api/widget/cart",{sessionId:r.sessionId,customerId:n.customerId,productId:t,quantity:1,budget:r.budget});if(o.checkoutUrl){c.querySelectorAll('[data-action="checkout"]').forEach(B=>B.remove());let g=document.createElement("div");g.className="mira-row mira-assistant",g.innerHTML=`<div class="mira-bubble">Added to your cart. <button class="mira-checkout" data-action="checkout" data-url="${m(o.checkoutUrl)}">Go to checkout \u2192</button></div>`,c.appendChild(g),c.scrollTop=c.scrollHeight}e&&p("assistant","Done \u2014 I've added it to your cart."),o.subtotal&&r.budget.limit!==null&&(r.budget.spent=o.subtotal,C());let a=document.createElement("div");a.className="mira-row mira-assistant",a.innerHTML='<div class="mira-bubble"><button class="mira-next" data-action="next">Show me the next one \u2192</button></div>',c.appendChild(a),c.scrollTop=c.scrollHeight}catch{i&&(i.disabled=!1,i.textContent="Add to cart"),p("assistant","I couldn't add that just now \u2014 please try again in a moment.")}}async function J(){try{let t=await E("/api/widget/cart/checkout",{sessionId:r.sessionId,customerId:n.customerId});t.checkoutUrl&&(window.location.href=t.checkoutUrl)}catch{p("assistant","Checkout isn't available right now \u2014 you can continue on the store page.")}}c.addEventListener("click",t=>{let e=t.target.closest("button[data-action]");if(!e)return;let i=e.dataset.action;if(i==="view")window.open(nt(e.dataset.url,e.dataset.id||""),"_blank","noopener,noreferrer");else if(i==="add")X(e.dataset.id||"",!0);else if(i==="checkout"){let o=e.dataset.url;o?window.location.href=o:J()}else if(i==="next"){e.disabled=!0;let o="Show me the next product that fits my budget.";p("user",o),r.turns.push({role:"user",content:o}),_(o)}});function st(t){if(!(!r.speak||typeof speechSynthesis>"u"))try{let e=new SpeechSynthesisUtterance(t.replace(/[*_#>]/g,"").slice(0,500));e.rate=1.03,speechSynthesis.cancel(),speechSynthesis.speak(e)}catch{}}function K(){M.classList.toggle("mira-active",r.speak),M.setAttribute("aria-pressed",String(r.speak))}M.addEventListener("click",()=>{r.speak=!r.speak,x(u("speak"),String(r.speak)),K(),!r.speak&&typeof speechSynthesis<"u"&&speechSynthesis.cancel()});function dt(){let t=window.SpeechRecognition||window.webkitSpeechRecognition;if(!n.voice||!t){b.hidden=!0;return}let e=new t;e.lang=navigator.language||"en-US",e.interimResults=!0,e.continuous=!1,e.onresult=i=>{let o="";for(let a=i.resultIndex;a<i.results.length;a++)o+=i.results[a][0]?.transcript||"";f.value=o,i.results[i.results.length-1]?.isFinal&&(b.classList.remove("mira-listening"),R.requestSubmit())},e.onerror=()=>b.classList.remove("mira-listening"),e.onend=()=>b.classList.remove("mira-listening"),b.addEventListener("click",()=>{if(b.classList.contains("mira-listening")){e.stop();return}try{e.start(),b.classList.add("mira-listening")}catch{b.classList.remove("mira-listening")}}),r.recognition=e}function S(){T.classList.toggle("mira-active",!!r.pendingImage),T.textContent=r.pendingImage?"\u{1F5BC}\uFE0F":"\u{1F4CE}",T.setAttribute("aria-label",r.pendingImage?"Photo attached \u2014 click to remove":"Attach a photo")}async function ct(t){let e=await new Promise((i,o)=>{let a=new FileReader;a.onload=()=>i(String(a.result)),a.onerror=o,a.readAsDataURL(t)});try{let i=new Image;i.src=e,await new Promise(g=>{i.complete?g():(i.onload=()=>g(),i.onerror=()=>g())});let o=Math.min(1,900/Math.max(i.width||1,i.height||1)),a=document.createElement("canvas");return a.width=Math.round((i.width||1)*o),a.height=Math.round((i.height||1)*o),a.getContext("2d")?.drawImage(i,0,0,a.width,a.height),a.toDataURL("image/jpeg",.75)}catch{return e}}T.addEventListener("click",()=>{if(r.pendingImage){r.pendingImage=null,S();return}L.click()}),L.addEventListener("change",async()=>{let t=L.files?.[0];!t||!t.type.startsWith("image/")||(r.pendingImage=await ct(t),L.value="",S(),f.focus())}),W(),dt(),typeof speechSynthesis>"u"?M.hidden=!0:K(),S(),C(),H(),et(),window.addEventListener("message",t=>{t.source===window&&t.data?.type==="mira:open"&&U()}),window.addEventListener("mira:open",U)})();function ut(){return`
:host{all:initial;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;}
*{box-sizing:border-box;}
.mira-root{--mira-primary:#7C5CFC;--mira-bg:#ffffff;--mira-ink:#14131a;--mira-muted:#6b6a78;position:fixed;bottom:22px;right:22px;z-index:2147483000;font-size:14px;line-height:1.5;color:var(--mira-ink);}
.mira-root.mira-bottom-left{right:auto;left:22px;}
.mira-fab{position:absolute;right:0;bottom:0;width:62px;height:62px;border:0;border-radius:20px;cursor:pointer;display:grid;place-items:center;font-size:29px;color:#fff;background:linear-gradient(145deg,var(--mira-primary),#4d2fd6);box-shadow:0 10px 30px rgba(80,50,200,.36),0 2px 6px rgba(0,0,0,.12);transition:transform .22s cubic-bezier(.2,.8,.2,1),opacity .2s;}
.mira-fab:hover{transform:translateY(-3px) scale(1.03);}
.mira-fab.mira-hidden{opacity:0;transform:scale(.7);pointer-events:none;}
.mira-fab::after{content:"";position:absolute;inset:-4px;border-radius:24px;border:2px solid var(--mira-primary);opacity:.25;animation:mira-pulse 2.6s infinite;}
@keyframes mira-pulse{0%{transform:scale(.9);opacity:.35}70%{transform:scale(1.18);opacity:0}100%{opacity:0}}
.mira-panel{width:380px;height:min(620px,calc(100vh - 40px));display:flex;flex-direction:column;background:var(--mira-bg);border-radius:22px;overflow:hidden;box-shadow:0 24px 70px rgba(20,15,50,.24),0 2px 10px rgba(0,0,0,.08);border:1px solid rgba(20,15,50,.07);animation:mira-in .26s cubic-bezier(.2,.8,.2,1);transform-origin:bottom right;}
.mira-bottom-left .mira-panel{transform-origin:bottom left;}
@keyframes mira-in{from{opacity:0;transform:translateY(14px) scale(.96)}to{opacity:1;transform:none}}
[hidden]{display:none!important;}
.mira-header{padding:15px 16px;background:linear-gradient(135deg,var(--mira-primary),#4d2fd6);color:#fff;display:flex;align-items:center;gap:11px;}
.mira-header-avatar{width:38px;height:38px;border-radius:12px;background:rgba(255,255,255,.18);display:grid;place-items:center;font-size:22px;}
.mira-header-copy{flex:1;min-width:0;}
.mira-title{font-weight:700;font-size:15px;display:flex;align-items:center;gap:6px;}
.mira-online{width:7px;height:7px;border-radius:50%;background:#6ee7a8;box-shadow:0 0 0 3px rgba(110,231,168,.2);}
.mira-subtitle{font-size:11px;opacity:.78;margin-top:1px;}
.mira-icon-btn{background:rgba(255,255,255,.14);border:0;color:#fff;width:30px;height:30px;border-radius:9px;cursor:pointer;font-size:15px;display:grid;place-items:center;}
.mira-icon-btn:hover{background:rgba(255,255,255,.24);}
.mira-budget{padding:10px 16px 9px;background:#faf9ff;border-bottom:1px solid #eeeafD;}
.mira-budget-head{display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--mira-muted);margin-bottom:6px;}
.mira-budget-edit-btn{background:none;border:0;color:var(--mira-primary);font-size:11px;cursor:pointer;font-weight:600;padding:0;}
.mira-budget-track{height:7px;border-radius:99px;background:#e8e4f5;overflow:hidden;}
.mira-budget-fill{height:100%;border-radius:99px;background:linear-gradient(90deg,var(--mira-primary),#22d3ee);transition:width .5s ease;}
.mira-budget-fill.mira-low{background:linear-gradient(90deg,#f97316,#ef4444);}
.mira-budget-text{display:block;margin-top:5px;font-size:11px;font-weight:600;color:#3b3750;}
.mira-budget-editor{display:flex;gap:6px;margin-top:8px;}
.mira-budget-input{flex:1;min-width:0;padding:6px 9px;border:1px solid #ddd8ee;border-radius:8px;font-size:12px;font-family:inherit;}
.mira-budget-editor button{border:0;background:var(--mira-primary);color:#fff;border-radius:8px;padding:0 12px;font-size:12px;cursor:pointer;}
.mira-consent{margin:10px 12px 0;padding:10px 12px;background:#f6f4ff;border:1px solid #e6e0ff;border-radius:12px;font-size:11.5px;color:#4a4560;}
.mira-consent p{margin:0 0 8px;}
.mira-consent-actions{display:flex;gap:7px;}
.mira-consent button{flex:1;border:1px solid #ddd6f5;background:#fff;border-radius:8px;padding:5px;font-size:11px;cursor:pointer;color:#4a4560;}
.mira-consent button[data-choice="accept"]{background:var(--mira-primary);color:#fff;border-color:var(--mira-primary);}
.mira-messages{flex:1;overflow-y:auto;padding:14px 14px 8px;display:flex;flex-direction:column;gap:10px;scrollbar-width:thin;}
.mira-row{display:flex;}
.mira-row.mira-user{justify-content:flex-end;}
.mira-bubble{max-width:88%;padding:10px 13px;border-radius:16px;font-size:13px;line-height:1.55;background:#f2f1f7;border-bottom-left-radius:5px;white-space:normal;overflow-wrap:anywhere;}
.mira-user .mira-bubble{background:var(--mira-primary);color:#fff;border-bottom-left-radius:16px;border-bottom-right-radius:5px;}
.mira-system .mira-bubble{background:#fff8e6;color:#6b5620;font-size:12px;text-align:center;max-width:100%;}
.mira-card{margin-top:10px;background:#fff;border:1px solid #ebe8f3;border-radius:14px;overflow:hidden;box-shadow:0 3px 12px rgba(30,20,70,.06);}
.mira-card-top{display:flex;gap:10px;padding:9px;}
.mira-card-top img,.mira-product-placeholder{width:58px;height:58px;object-fit:cover;border-radius:10px;flex:0 0 58px;background:#efeafb;display:grid;place-items:center;font-weight:800;color:var(--mira-primary);font-size:22px;}
.mira-card-info{min-width:0;display:flex;flex-direction:column;gap:2px;justify-content:center;}
.mira-card-label{font-size:9.5px;text-transform:uppercase;letter-spacing:.07em;color:var(--mira-primary);font-weight:800;}
.mira-card-info strong{font-size:13px;color:var(--mira-ink);line-height:1.25;}
.mira-price{font-weight:800;font-size:14px;color:var(--mira-ink);}
.mira-card-why{margin:0 9px 8px;font-size:11.5px;color:var(--mira-muted);line-height:1.45;}
.mira-card-actions{display:flex;gap:7px;padding:0 9px 9px;}
.mira-card-actions button{flex:1;border:1px solid #ddd8ee;background:#fff;border-radius:9px;padding:7px;font-size:11.5px;font-weight:600;cursor:pointer;color:#443f5a;font-family:inherit;}
.mira-card-actions .mira-primary-btn{background:var(--mira-primary);border-color:var(--mira-primary);color:#fff;}
.mira-card-actions button:disabled{opacity:.6;cursor:default;}
.mira-checkout{border:0;background:var(--mira-primary);color:#fff;border-radius:7px;padding:4px 9px;font-size:12px;cursor:pointer;margin-top:6px;}
.mira-typing{display:flex;gap:4px;padding:2px 4px 10px;}
.mira-typing i{width:6px;height:6px;border-radius:50%;background:var(--mira-primary);animation:mira-bounce 1.2s infinite;}
.mira-typing i:nth-child(2){animation-delay:.15s}.mira-typing i:nth-child(3){animation-delay:.3s}
@keyframes mira-bounce{0%,60%,100%{transform:translateY(0);opacity:.45}30%{transform:translateY(-5px);opacity:1}}
.mira-suggestions{display:flex;gap:6px;flex-wrap:wrap;padding:4px 14px 8px;}
.mira-suggestions button{border:1px solid #ddd8ee;background:#fff;border-radius:99px;padding:5px 10px;font-size:11px;color:#534e66;cursor:pointer;}
.mira-suggestions button:hover{border-color:var(--mira-primary);color:var(--mira-primary);}
.mira-form{display:flex;gap:8px;padding:10px 12px 13px;border-top:1px solid #f0eef6;background:#fff;}
.mira-input{flex:1;min-width:0;border:1px solid #e3e0ee;border-radius:11px;padding:10px 12px;font-size:13px;font-family:inherit;outline:none;background:#faf9fd;}
.mira-input:focus{border-color:var(--mira-primary);background:#fff;box-shadow:0 0 0 3px rgba(124,92,252,.1);}
.mira-input:disabled{opacity:.6;}
.mira-send{width:40px;height:40px;flex:0 0 40px;border:0;border-radius:11px;background:var(--mira-primary);color:#fff;font-size:17px;cursor:pointer;display:grid;place-items:center;}
.mira-send:disabled{opacity:.5;}
.mira-tool-btn{width:34px;height:34px;flex:0 0 34px;border:1px solid #e6e2f2;background:#faf9fd;border-radius:9px;cursor:pointer;font-size:15px;display:grid;place-items:center;color:#534e66;}
.mira-tool-btn:hover{border-color:var(--mira-primary);color:var(--mira-primary);}
.mira-tool-btn.mira-active{background:var(--mira-primary);border-color:var(--mira-primary);color:#fff;}
.mira-voice-btn.mira-listening{background:var(--mira-primary);color:#fff;border-color:var(--mira-primary);animation:mira-listen 1.1s infinite;}
@keyframes mira-listen{0%,100%{box-shadow:0 0 0 0 rgba(124,92,252,.45)}50%{box-shadow:0 0 0 6px rgba(124,92,252,0)}}
.mira-attachment{display:block;max-width:100%;max-height:140px;border-radius:10px;margin-top:8px;object-fit:cover;}
.mira-rating{font-size:10.5px;color:#b45309;font-weight:700;white-space:nowrap;}
.mira-was{font-size:11px;color:#9ca3af;text-decoration:line-through;}
.mira-stock{font-size:9.5px;font-weight:700;color:#dc2626;background:#fef2f2;border-radius:5px;padding:1px 5px;align-self:flex-start;}
.mira-next{border:1px solid var(--mira-primary);background:#fff;color:var(--mira-primary);border-radius:99px;padding:6px 12px;font-size:11.5px;font-weight:600;cursor:pointer;font-family:inherit;}
.mira-next:hover{background:var(--mira-primary);color:#fff;}
@media(max-width:480px){
  .mira-root{bottom:0;right:0;left:0;}
  .mira-panel{width:100%;height:min(78vh,680px);border-radius:20px 20px 0 0;transform-origin:bottom center;}
  .mira-fab{position:absolute;right:16px;bottom:20px;}
}
`}function pt(){return`
<div class="mira-panel" hidden>
  <div class="mira-header">
    <div class="mira-header-avatar"></div>
    <div class="mira-header-copy">
      <div class="mira-title"><span class="mira-title-name">Mira</span><span class="mira-online"></span></div>
      <div class="mira-subtitle">Your personal shopping companion</div>
    </div>
    <button class="mira-icon-btn mira-minimize" aria-label="Minimize chat">\u2500</button>
  </div>
  <div class="mira-budget" hidden>
    <div class="mira-budget-head"><span>Your shopping budget</span><button class="mira-budget-edit-btn">Edit</button></div>
    <div class="mira-budget-track"><div class="mira-budget-fill"></div></div>
    <span class="mira-budget-text"></span>
    <div class="mira-budget-editor" hidden>
      <input class="mira-budget-input" type="number" min="1" placeholder="e.g. 500" aria-label="Budget amount">
      <form class="mira-budget-form"><button type="submit">Save</button></form>
    </div>
  </div>
  <div class="mira-consent" hidden>
    <p>Mira remembers your preferences to make better suggestions. Store this on your device?</p>
    <div class="mira-consent-actions">
      <button data-choice="decline">No thanks</button>
      <button data-choice="accept">Sounds good</button>
    </div>
  </div>
  <div class="mira-messages"></div>
  <div class="mira-typing" hidden><i></i><i></i><i></i></div>
  <div class="mira-suggestions">
    <button data-suggest="I'm looking for a gift">\u{1F381} A gift</button>
    <button data-suggest="Under $300">\u{1F4B3} Under $300</button>
    <button data-suggest="Show me your best seller">\u2B50 Best seller</button>
  </div>
  <form class="mira-form">
    <button class="mira-tool-btn mira-attach-btn" type="button" aria-label="Attach a photo">\u{1F4CE}</button>
    <button class="mira-tool-btn mira-voice-btn" type="button" aria-label="Speak your message">\u{1F399}</button>
    <input class="mira-attach-input" type="file" accept="image/*" hidden>
    <input class="mira-input" placeholder="Ask Mira anything\u2026" autocomplete="off" aria-label="Message Mira">
    <button class="mira-tool-btn mira-speak-btn" type="button" aria-label="Read replies aloud" aria-pressed="false">\u{1F50A}</button>
    <button class="mira-send" type="submit" aria-label="Send">\u27A4</button>
  </form>
</div>
<button class="mira-fab" aria-label="Chat with Mira"><span class="mira-fab-avatar"></span></button>
`}})();

"use strict";(()=>{(()=>{"use strict";let $=document.currentScript,s=(t,e="")=>($?.getAttribute(t)??e).trim()||e,i={tenantId:window.MIRA_TENANT_ID||s("data-tenant")||window.MIRA_CONFIG?.tenantId||"",apiBase:(window.MIRA_API_URL||s("data-api","https://api.mira.app")||"").replace(/\/$/,""),storeUrl:(window.MIRA_STORE_URL||s("data-store-url",window.location.origin)).replace(/\/$/,""),customerId:window.MIRA_CUSTOMER_ID||s("data-customer-id"),name:s("data-name","Mira"),avatar:s("data-avatar","\u{1F916}"),primaryColor:s("data-color","#7C5CFC"),greeting:s("data-greeting","Hi! I'm Mira. What are you looking for today?"),position:s("data-position","bottom-right"),autoMinimize:s("data-auto-minimize","true")!=="false",requireConsent:s("data-consent","true")!=="false",currency:s("data-currency","USD")};if(!i.tenantId){console.warn('[Mira] Missing tenant id. Add data-tenant="YOUR_TENANT_ID" to the script tag.');return}let u=t=>`mira_${t}_${i.tenantId}`,k=t=>{try{return localStorage.getItem(t)}catch{return null}},h=(t,e)=>{try{localStorage.setItem(t,e)}catch{}},Y=()=>typeof crypto<"u"&&"randomUUID"in crypto?crypto.randomUUID():`ses_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,10)}`,r={sessionId:k(u("session"))||Y(),turns:[],messages:[],budget:{limit:Number(k(u("budget"))||0)||null,spent:0,remaining:null,currency:i.currency},consent:k(u("consent"))||"unknown",busy:!1,greeted:!1,open:!1,recommendedIds:[]};r.budget.limit!==null&&(r.budget.remaining=r.budget.limit-r.budget.spent),h(u("session"),r.sessionId);let T=document.createElement("div");T.id="mira-widget-host",document.body.appendChild(T);let z=T.attachShadow({mode:"open"}),A=document.createElement("style");A.textContent=tt(),z.appendChild(A);let d=document.createElement("div");d.className=`mira-root mira-${i.position}`,d.innerHTML=et(),z.appendChild(d);let o=t=>d.querySelector(t),x=o(".mira-panel"),M=o(".mira-fab"),c=o(".mira-messages"),R=o(".mira-form"),g=o(".mira-input"),j=o(".mira-typing"),S=o(".mira-consent"),U=o(".mira-suggestions"),H=o(".mira-budget"),_=o(".mira-budget-fill"),W=o(".mira-budget-text"),y=o(".mira-budget-editor"),D=o(".mira-budget-input"),q=()=>{d.style.setProperty("--mira-primary",i.primaryColor),d.style.setProperty("--mira-avatar",`"${i.avatar}"`),o(".mira-title-name").textContent=i.name,o(".mira-fab-avatar").textContent=i.avatar,o(".mira-header-avatar").textContent=i.avatar,o(".mira-greeting-name").textContent=i.name};async function v(t,e){let a=await fetch(`${i.apiBase}${t}`,{method:"POST",headers:{"Content-Type":"application/json","X-Mira-Tenant":i.tenantId},body:JSON.stringify({...e,tenantId:i.tenantId})});if(!a.ok)throw new Error(`Mira API ${a.status}`);return await a.json()}async function G(){if(!$?.hasAttribute("data-name"))try{let t=await fetch(`${i.apiBase}/api/widget/config?tenantId=${encodeURIComponent(i.tenantId)}`,{headers:{"X-Mira-Tenant":i.tenantId}});if(!t.ok)return;let e=await t.json();if(e.error)return;Object.assign(i,{name:e.name||i.name,avatar:e.avatar||i.avatar,greeting:e.greeting||i.greeting,primaryColor:e.primaryColor||i.primaryColor,position:e.position||i.position,autoMinimize:e.autoMinimize??i.autoMinimize,requireConsent:e.requireConsent??i.requireConsent,currency:e.currency||i.currency}),d.classList.remove("mira-bottom-right","mira-bottom-left"),d.classList.add(`mira-${i.position}`),r.budget.currency=i.currency,q()}catch{}}let m=t=>String(t??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"),w=(t,e)=>{try{return new Intl.NumberFormat("en-US",{style:"currency",currency:e||"USD",maximumFractionDigits:0}).format(t)}catch{return`${e} ${Number(t).toFixed(2)}`}};function I(){let{limit:t,spent:e,currency:a}=r.budget,n=t===null?null:Math.max(0,t-e);if(r.budget.remaining=n,t===null){H.hidden=!0;return}H.hidden=!1;let p=Math.max(0,Math.min(100,(n??0)/t*100));_.style.width=`${p}%`,_.classList.toggle("mira-low",p<25),W.textContent=`${w(n??0,a)} left of ${w(t,a)}`}function X(){c.innerHTML=r.messages.map(t=>{let e=m(t.content).replace(/\n/g,"<br>"),a="";if(t.recommendation){let n=t.recommendation;a=`
          <div class="mira-card">
            <div class="mira-card-top">${n.imageUrl?`<img src="${m(n.imageUrl)}" alt="" onerror="this.style.display='none'">`:`<div class="mira-product-placeholder">${m(n.title.slice(0,1))}</div>`}
              <div class="mira-card-info">
                <span class="mira-card-label">${n.technique?V(n.technique):"Picked for you"}</span>
                <strong>${m(n.title)}</strong>
                <span class="mira-price">${w(n.price,n.currency)}</span>
              </div>
            </div>
            ${n.talkTrack?`<p class="mira-card-why">${m(n.talkTrack)}</p>`:""}
            <div class="mira-card-actions">
              <button data-action="view" data-id="${m(n.productId)}" data-url="${m(n.url||"")}">View product</button>
              <button class="mira-primary-btn" data-action="add" data-id="${m(n.productId)}">Add to cart</button>
            </div>
          </div>`}return`<div class="mira-row mira-${t.role}"><div class="mira-bubble">${e}${a}</div></div>`}).join(""),c.scrollTop=c.scrollHeight}let V=t=>({SCARCITY:"Limited availability",SOCIAL_PROOF:"Customer favourite",FUTURE_PACING:"Picture this",LOSS_AVERSION:"Don't miss this",ANCHORING:"Best value",AUTHORITY:"The details matter",URGENCY:"Worth deciding today",RECIPROCITY:"A quick tip"})[t]||"Picked for you";function l(t,e,a){r.messages.push({id:`${Date.now()}_${Math.random().toString(36).slice(2,7)}`,role:t,content:e,recommendation:a??null}),X()}function N(t){r.busy=t,j.hidden=!t,g.disabled=t,o(".mira-send").disabled=t}let b,f=!1;function J(){clearTimeout(b),!(!i.autoMinimize||!r.open)&&(b=setTimeout(()=>{!f&&r.open&&B()},2600))}function E(){clearTimeout(b),f=!0}function C(){r.open=!0,f=!1,x.hidden=!1,M.classList.add("mira-hidden"),d.classList.add("mira-open"),r.greeted||(r.greeted=!0,l("assistant",i.greeting)),L(),requestAnimationFrame(()=>{g.focus(),c.scrollTop=c.scrollHeight})}function B(){r.open=!1,f=!1,x.hidden=!0,M.classList.remove("mira-hidden"),d.classList.remove("mira-open"),clearTimeout(b)}M.addEventListener("click",C),o(".mira-minimize").addEventListener("click",B),x.addEventListener("pointerdown",E),x.addEventListener("focusin",E),g.addEventListener("input",()=>{f=!0,clearTimeout(b)});function L(){S.hidden=!i.requireConsent||r.consent!=="unknown"}S.querySelectorAll("button").forEach(t=>{t.addEventListener("click",async()=>{let e=t.dataset.choice==="accept";if(r.consent=e?"granted":"declined",h(u("consent"),r.consent),L(),e&&r.messages.length)try{await v("/api/widget/consent",{consent:"EXPLICIT",sessionId:r.sessionId,customerId:i.customerId})}catch{}})}),o(".mira-budget-edit-btn").addEventListener("click",()=>{y.hidden=!y.hidden,y.hidden||D.focus()}),o(".mira-budget-form").addEventListener("submit",t=>{t.preventDefault();let e=Number(D.value);if(!e||e<=0)return;r.budget.limit=e,r.budget.spent=0,r.budget.remaining=e,h(u("budget"),String(e)),y.hidden=!0,I();let a=`My budget is ${w(e,i.currency)}.`;l("user",a),r.turns.push({role:"user",content:a}),P(a)}),U.querySelectorAll("button").forEach(t=>{t.addEventListener("click",()=>{let e=t.dataset.suggest||t.textContent||"";g.value=e,R.requestSubmit()})}),R.addEventListener("submit",async t=>{t.preventDefault();let e=g.value.trim();!e||r.busy||(g.value="",U.hidden=!0,E(),l("user",e),r.turns.push({role:"user",content:e}),await P(e))});async function P(t){N(!0),f=!1;try{let e=await v("/api/widget/chat",{sessionId:r.sessionId,customerId:i.customerId,message:t,history:r.turns.slice(0,-1).slice(-12),budget:r.budget,consent:r.consent,recommendedProductIds:r.recommendedIds});r.turns.push({role:"assistant",content:e.reply}),e.recommendation&&(r.recommendedIds.push(e.recommendation.productId),r.recommendedIds=r.recommendedIds.slice(-12)),e.budget&&(r.budget={limit:e.budget.limit??r.budget.limit,spent:Number(e.budget.spent??0),remaining:e.budget.remaining,currency:e.budget.currency||i.currency},r.budget.limit!==null&&h(u("budget"),String(r.budget.limit))),I(),l("assistant",e.reply,e.recommendation),await Q(e)}catch(e){l("assistant","I lost the connection for a moment. Could you try that again?"),console.warn("[Mira]",e)}finally{N(!1),J()}}function K(t,e){return t&&/^https?:\/\//i.test(t)?t:t&&t.startsWith("/")?`${i.storeUrl}${t}`:`${i.storeUrl}/products/${encodeURIComponent(e)}`}async function Q(t){let e=t.actions?.find(a=>a.type==="add_to_cart");if(e?.productId&&await O(e.productId,!1),/checkout|buy now|place order/i.test(t.reply)){let a=[...r.turns].reverse().find(n=>n.role==="user")?.content??"";/checkout|buy|order/i.test(a)&&F()}}async function O(t,e){let a=Array.from(d.querySelectorAll('[data-action="add"]')).find(n=>n.dataset.id===t);a&&(a.disabled=!0,a.textContent="Adding\u2026");try{let n=await v("/api/widget/cart",{sessionId:r.sessionId,customerId:i.customerId,productId:t,quantity:1,budget:r.budget});if(n.checkoutUrl){c.querySelectorAll('[data-action="checkout"]').forEach(Z=>Z.remove());let p=document.createElement("div");p.className="mira-row mira-assistant",p.innerHTML=`<div class="mira-bubble">Added to your cart. <button class="mira-checkout" data-action="checkout" data-url="${m(n.checkoutUrl)}">Go to checkout \u2192</button></div>`,c.appendChild(p),c.scrollTop=c.scrollHeight}e&&l("assistant","Done \u2014 I've added it to your cart."),n.subtotal&&r.budget.limit!==null&&(r.budget.spent=n.subtotal,I())}catch{a&&(a.disabled=!1,a.textContent="Add to cart"),l("assistant","I couldn't add that just now \u2014 please try again in a moment.")}}async function F(){try{let t=await v("/api/widget/cart/checkout",{sessionId:r.sessionId,customerId:i.customerId});t.checkoutUrl&&(window.location.href=t.checkoutUrl)}catch{l("assistant","Checkout isn't available right now \u2014 you can continue on the store page.")}}c.addEventListener("click",t=>{let e=t.target.closest("button[data-action]");if(!e)return;let a=e.dataset.action;if(a==="view")window.open(K(e.dataset.url,e.dataset.id||""),"_blank","noopener,noreferrer");else if(a==="add")O(e.dataset.id||"",!0);else if(a==="checkout"){let n=e.dataset.url;n?window.location.href=n:F()}}),q(),I(),L(),G(),window.addEventListener("message",t=>{t.source===window&&t.data?.type==="mira:open"&&C()}),window.addEventListener("mira:open",C)})();function tt(){return`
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
@media(max-width:480px){
  .mira-root{bottom:0;right:0;left:0;}
  .mira-panel{width:100%;height:min(78vh,680px);border-radius:20px 20px 0 0;transform-origin:bottom center;}
  .mira-fab{position:absolute;right:16px;bottom:20px;}
}
`}function et(){return`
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
    <input class="mira-input" placeholder="Ask Mira anything\u2026" autocomplete="off" aria-label="Message Mira">
    <button class="mira-send" type="submit" aria-label="Send">\u27A4</button>
  </form>
</div>
<button class="mira-fab" aria-label="Chat with Mira"><span class="mira-fab-avatar"></span></button>
`}})();

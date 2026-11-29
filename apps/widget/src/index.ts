/**
 * Mira — embeddable shopping companion.
 *
 * Zero dependencies at runtime. Everything lives inside a Shadow DOM tree, so
 * the host store's CSS can never break (or be broken by) the widget.
 */

interface Window {
  MIRA_TENANT_ID?: string;
  MIRA_API_URL?: string;
  MIRA_STORE_URL?: string;
  MIRA_CUSTOMER_ID?: string;
  MIRA_CONFIG?: {
    tenantId?: string;
    apiBase?: string;
    storeUrl?: string;
    customerId?: string;
    name?: string;
    avatar?: string;
    primaryColor?: string;
    greeting?: string;
    position?: "bottom-right" | "bottom-left";
    autoMinimize?: boolean;
    requireConsent?: boolean;
    currency?: string;
    /** Opt-in voice input via the shopper's own browser (no server API key). */
    voice?: boolean;
  };
}

(() => {
  "use strict";

  interface Recommendation {
    productId: string;
    title: string;
    price: number;
    compareAtPrice?: number | null;
    rating?: number | null;
    reviewCount?: number | null;
    stock?: number | null;
    currency: string;
    imageUrl?: string | null;
    url?: string | null;
    reason?: string;
    technique?: string;
    talkTrack?: string;
  }
  interface EngineResponse {
    reply: string;
    recommendation: Recommendation | null;
    techniques?: string[];
    budget?: { limit: number | null; spent: number; remaining: number | null; currency: string };
    actions?: Array<{ type: string; productId?: string; url?: string; quantity?: number }>;
  }
  interface ChatTurn {
    role: "user" | "assistant" | "system";
    content: string;
  }
  interface WidgetConfig {
    tenantId: string;
    apiBase: string;
    storeUrl: string;
    customerId: string;
    name: string;
    avatar: string;
    primaryColor: string;
    greeting: string;
    position: "bottom-right" | "bottom-left";
    autoMinimize: boolean;
    requireConsent: boolean;
    currency: string;
    voice: boolean;
  }

  const script = document.currentScript as HTMLScriptElement | null;
  const attr = (name: string, fallback = ""): string =>
    (script?.getAttribute(name) ?? fallback).trim() || fallback;

  const cfg: WidgetConfig = {
    tenantId: window.MIRA_TENANT_ID || attr("data-tenant") || window.MIRA_CONFIG?.tenantId || "",
    apiBase: (window.MIRA_API_URL || attr("data-api", "https://api.mira.app") || "").replace(/\/$/, ""),
    storeUrl: (window.MIRA_STORE_URL || attr("data-store-url", window.location.origin)).replace(/\/$/, ""),
    customerId: window.MIRA_CUSTOMER_ID || attr("data-customer-id"),
    name: attr("data-name", "Mira"),
    avatar: attr("data-avatar", "🤖"),
    primaryColor: attr("data-color", "#7C5CFC"),
    greeting: attr("data-greeting", "Hi! I'm Mira. What are you looking for today?"),
    position: (attr("data-position", "bottom-right") as WidgetConfig["position"]),
    autoMinimize: attr("data-auto-minimize", "true") !== "false",
    requireConsent: attr("data-consent", "true") !== "false",
    currency: attr("data-currency", "USD"),
    voice: attr("data-voice", window.MIRA_CONFIG?.voice ? "true" : "false") !== "false",
  };

  if (!cfg.tenantId) {
    console.warn("[Mira] Missing tenant id. Add data-tenant=\"YOUR_TENANT_ID\" to the script tag.");
    return;
  }

  const storageKey = (suffix: string) => `mira_${suffix}_${cfg.tenantId}`;
  const readLocal = (key: string): string | null => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const writeLocal = (key: string, value: string) => {
    try { localStorage.setItem(key, value); } catch { /* private mode */ }
  };
  const randomId = () => {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
    return `ses_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  };

  const state = {
    sessionId: readLocal(storageKey("session")) || randomId(),
    turns: [] as ChatTurn[],
    messages: [] as Array<{
      id: string;
      role: "user" | "assistant" | "system";
      content: string;
      image?: string;
      recommendation?: Recommendation | null;
    }>,
    /** The current speech-to-text recognition session, when voice is enabled. */
    recognition: null as any,
    pendingImage: null as string | null,
    speak: readLocal(storageKey("speak")) === "true",
    budget: {
      limit: Number(readLocal(storageKey("budget")) || 0) || null,
      spent: 0,
      remaining: null as number | null,
      currency: cfg.currency,
    },
    consent: (readLocal(storageKey("consent")) || "unknown") as "granted" | "declined" | "unknown",
    busy: false,
    greeted: false,
    open: false,
    recommendedIds: [] as string[],
  };
  if (state.budget.limit !== null) state.budget.remaining = state.budget.limit - state.budget.spent;
  writeLocal(storageKey("session"), state.sessionId);

  // ── Host & shadow tree ─────────────────────────────────────────────────────
  const host = document.createElement("div");
  host.id = "mira-widget-host";
  document.body.appendChild(host);
  const shadow = host.attachShadow({ mode: "open" });

  const style = document.createElement("style");
  style.textContent = CSS();
  shadow.appendChild(style);

  const root = document.createElement("div");
  root.className = `mira-root mira-${cfg.position}`;
  root.innerHTML = TEMPLATE();
  shadow.appendChild(root);

  const $ = <T extends Element = HTMLElement>(selector: string): T => root.querySelector(selector) as T;
  const panel = $<HTMLDivElement>(".mira-panel");
  const fab = $<HTMLButtonElement>(".mira-fab");
  const messagesEl = $<HTMLDivElement>(".mira-messages");
  const form = $<HTMLFormElement>(".mira-form");
  const input = $<HTMLInputElement>(".mira-input");
  const typing = $<HTMLDivElement>(".mira-typing");
  const consentEl = $<HTMLDivElement>(".mira-consent");
  const suggestions = $<HTMLDivElement>(".mira-suggestions");
  const budgetEl = $<HTMLDivElement>(".mira-budget");
  const budgetFill = $<HTMLDivElement>(".mira-budget-fill");
  const budgetText = $<HTMLSpanElement>(".mira-budget-text");
  const budgetEditor = $<HTMLDivElement>(".mira-budget-editor");
  const budgetInput = $<HTMLInputElement>(".mira-budget-input");
  const voiceBtn = $<HTMLButtonElement>(".mira-voice-btn");
  const speakBtn = $<HTMLButtonElement>(".mira-speak-btn");
  const attachBtn = $<HTMLButtonElement>(".mira-attach-btn");
  const attachInput = $<HTMLInputElement>(".mira-attach-input");

  const applyBranding = () => {
    root.style.setProperty("--mira-primary", cfg.primaryColor);
    root.style.setProperty("--mira-avatar", `"${cfg.avatar}"`);
    $(".mira-title-name").textContent = cfg.name;
    $(".mira-fab-avatar").textContent = cfg.avatar;
    $(".mira-header-avatar").textContent = cfg.avatar;
    $(".mira-greeting-name").textContent = cfg.name;
  };

  // ── API helpers ────────────────────────────────────────────────────────────
  async function post<T = any>(path: string, body: Record<string, unknown>): Promise<T> {
    const response = await fetch(`${cfg.apiBase}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Mira-Tenant": cfg.tenantId },
      body: JSON.stringify({ ...body, tenantId: cfg.tenantId }),
    });
    if (!response.ok) throw new Error(`Mira API ${response.status}`);
    return (await response.json()) as T;
  }

  async function loadRemoteConfig() {
    if (script?.hasAttribute("data-name")) return; // merchant configured inline
    try {
      const response = await fetch(
        `${cfg.apiBase}/api/widget/config?tenantId=${encodeURIComponent(cfg.tenantId)}`,
        { headers: { "X-Mira-Tenant": cfg.tenantId } },
      );
      if (!response.ok) return;
      const remote = (await response.json()) as Partial<WidgetConfig> & { error?: string };
      if (remote.error) return;
      Object.assign(cfg, {
        name: remote.name || cfg.name,
        avatar: remote.avatar || cfg.avatar,
        greeting: remote.greeting || cfg.greeting,
        primaryColor: remote.primaryColor || cfg.primaryColor,
        position: remote.position || cfg.position,
        autoMinimize: remote.autoMinimize ?? cfg.autoMinimize,
        requireConsent: remote.requireConsent ?? cfg.requireConsent,
        currency: remote.currency || cfg.currency,
        voice: remote.voice ?? cfg.voice,
      });
      root.classList.remove("mira-bottom-right", "mira-bottom-left");
      root.classList.add(`mira-${cfg.position}`);
      state.budget.currency = cfg.currency;
      applyBranding();
    } catch { /* offline / blocked — inline defaults still work */ }
  }

  // ── Rendering ──────────────────────────────────────────────────────────────
  const escapeHtml = (value: unknown) =>
    String(value ?? "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  const money = (amount: number, currency: string) => {
    try {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "USD", maximumFractionDigits: 0 }).format(amount);
    } catch { return `${currency} ${Number(amount).toFixed(2)}`; }
  };

  function renderBudget() {
    const { limit, spent, currency } = state.budget;
    const remaining = limit === null ? null : Math.max(0, limit - spent);
    state.budget.remaining = remaining;
    if (limit === null) {
      budgetEl.hidden = true;
      return;
    }
    budgetEl.hidden = false;
    const pct = Math.max(0, Math.min(100, ((remaining ?? 0) / limit) * 100));
    budgetFill.style.width = `${pct}%`;
    budgetFill.classList.toggle("mira-low", pct < 25);
    budgetText.textContent = `${money(remaining ?? 0, currency)} left of ${money(limit, currency)}`;
  }

  function renderMessages() {
    messagesEl.innerHTML = state.messages.map((m) => {
      const safe = escapeHtml(m.content).replace(/\n/g, "<br>");
      let card = "";
      if (m.recommendation) {
        const p = m.recommendation;
        const image = p.imageUrl
          ? `<img src="${escapeHtml(p.imageUrl)}" alt="" onerror="this.style.display='none'">`
          : `<div class="mira-product-placeholder">${escapeHtml(p.title.slice(0, 1))}</div>`;
        const rating = p.rating
          ? `<span class="mira-rating">★ ${Number(p.rating).toFixed(1)}${p.reviewCount ? ` (${Number(p.reviewCount).toLocaleString()})` : ""}</span>`
          : "";
        const was = p.compareAtPrice && p.compareAtPrice > p.price
          ? `<span class="mira-was">${money(p.compareAtPrice, p.currency)}</span>`
          : "";
        const stock = p.stock !== null && p.stock !== undefined && p.stock <= 25
          ? `<span class="mira-stock">Only ${p.stock} left</span>`
          : "";
        card = `
          <div class="mira-card">
            <div class="mira-card-top">${image}
              <div class="mira-card-info">
                <span class="mira-card-label">${p.technique ? techniqueLabel(p.technique) : "Picked for you"}</span>
                <strong>${escapeHtml(p.title)}</strong>
                <span><span class="mira-price">${money(p.price, p.currency)}</span> ${was} ${rating}</span>
                ${stock}
              </div>
            </div>
            ${p.talkTrack ? `<p class="mira-card-why">${escapeHtml(p.talkTrack)}</p>` : ""}
            <div class="mira-card-actions">
              <button data-action="view" data-id="${escapeHtml(p.productId)}" data-url="${escapeHtml(p.url || "")}">View product ↗</button>
              <button class="mira-primary-btn" data-action="add" data-id="${escapeHtml(p.productId)}">Add to cart</button>
            </div>
          </div>`;
      }
      const attachment = m.image
        ? `<img class="mira-attachment" src="${escapeHtml(m.image)}" alt="Customer attachment">`
        : "";
      return `<div class="mira-row mira-${m.role}"><div class="mira-bubble">${safe}${attachment}${card}</div></div>`;
    }).join("");
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  const techniqueLabel = (technique: string) => {
    const labels: Record<string, string> = {
      SCARCITY: "Limited availability",
      SOCIAL_PROOF: "Customer favourite",
      FUTURE_PACING: "Picture this",
      LOSS_AVERSION: "Don't miss this",
      ANCHORING: "Best value",
      AUTHORITY: "The details matter",
      URGENCY: "Worth deciding today",
      RECIPROCITY: "A quick tip",
    };
    return labels[technique] || "Picked for you";
  };

  function addMessage(
    role: ChatTurn["role"],
    content: string,
    recommendation?: Recommendation | null,
    image?: string | null,
  ) {
    state.messages.push({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      role,
      content,
      image: image ?? undefined,
      recommendation: recommendation ?? null,
    });
    renderMessages();
  }

  function setBusy(value: boolean) {
    state.busy = value;
    typing.hidden = !value;
    input.disabled = value;
    (<HTMLButtonElement> $(".mira-send")).disabled = value;
  }

  // ── Panel / auto-minimize ─────────────────────────────────────────────────
  let minimizeTimer: ReturnType<typeof setTimeout> | undefined;
  let interacting = false;

  function scheduleMinimize() {
    clearTimeout(minimizeTimer);
    if (!cfg.autoMinimize || !state.open) return;
    minimizeTimer = setTimeout(() => {
      if (!interacting && state.open) closePanel();
    }, 2600);
  }
  function cancelMinimize() {
    clearTimeout(minimizeTimer);
    interacting = true;
  }
  function openPanel() {
    state.open = true;
    interacting = false;
    panel.hidden = false;
    fab.classList.add("mira-hidden");
    root.classList.add("mira-open");
    if (!state.greeted) {
      state.greeted = true;
      addMessage("assistant", cfg.greeting);
    }
    updateConsentUI();
    requestAnimationFrame(() => { input.focus(); messagesEl.scrollTop = messagesEl.scrollHeight; });
  }
  function closePanel() {
    state.open = false;
    interacting = false;
    panel.hidden = true;
    fab.classList.remove("mira-hidden");
    root.classList.remove("mira-open");
    clearTimeout(minimizeTimer);
  }

  fab.addEventListener("click", openPanel);
  $<HTMLButtonElement>(".mira-minimize").addEventListener("click", closePanel);
  panel.addEventListener("pointerdown", cancelMinimize);
  panel.addEventListener("focusin", cancelMinimize);
  input.addEventListener("input", () => { interacting = true; clearTimeout(minimizeTimer); });

  // ── Consent ────────────────────────────────────────────────────────────────
  function updateConsentUI() {
    consentEl.hidden = !cfg.requireConsent || state.consent !== "unknown";
  }
  consentEl.querySelectorAll<HTMLButtonElement>("button").forEach((button) => {
    button.addEventListener("click", async () => {
      const granted = button.dataset.choice === "accept";
      state.consent = granted ? "granted" : "declined";
      writeLocal(storageKey("consent"), state.consent);
      updateConsentUI();
      if (granted && state.messages.length) {
        try {
          await post("/api/widget/consent", { consent: "EXPLICIT", sessionId: state.sessionId, customerId: cfg.customerId });
        } catch { /* non-fatal */ }
      }
    });
  });

  // ── Budget editor ──────────────────────────────────────────────────────────
  $<HTMLButtonElement>(".mira-budget-edit-btn").addEventListener("click", () => {
    budgetEditor.hidden = !budgetEditor.hidden;
    if (!budgetEditor.hidden) budgetInput.focus();
  });
  $<HTMLFormElement>(".mira-budget-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const value = Number(budgetInput.value);
    if (!value || value <= 0) return;
    state.budget.limit = value;
    state.budget.spent = 0;
    state.budget.remaining = value;
    writeLocal(storageKey("budget"), String(value));
    budgetEditor.hidden = true;
    renderBudget();
    const text = `My budget is ${money(value, cfg.currency)}.`;
    addMessage("user", text);
    state.turns.push({ role: "user", content: text });
    void sendMessage(text);
  });

  // ── Suggestions ────────────────────────────────────────────────────────────
  suggestions.querySelectorAll<HTMLButtonElement>("button").forEach((button) => {
    button.addEventListener("click", () => {
      const text = button.dataset.suggest || button.textContent || "";
      input.value = text;
      void form.requestSubmit();
    });
  });

  // ── Chat flow ──────────────────────────────────────────────────────────────
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const text = input.value.trim() || (state.pendingImage ? "What do you think of this?" : "");
    if (!text || state.busy) return;
    const image = state.pendingImage;
    state.pendingImage = null;
    input.value = "";
    renderPendingImage();
    suggestions.hidden = true;
    cancelMinimize();
    addMessage("user", text, null, image);
    state.turns.push({ role: "user", content: image ? `${text} [photo attached]` : text });
    await sendMessage(text, image);
  });

  async function sendMessage(text: string, image?: string | null) {
    setBusy(true);
    interacting = false;
    try {
      const result = await post<EngineResponse>("/api/widget/chat", {
        sessionId: state.sessionId,
        customerId: cfg.customerId,
        message: text,
        history: state.turns.slice(0, -1).slice(-12),
        budget: state.budget,
        consent: state.consent,
        recommendedProductIds: state.recommendedIds,
        ...(image ? { image } : {}),
      });

      state.turns.push({ role: "assistant", content: result.reply });
      if (result.recommendation) {
        state.recommendedIds.push(result.recommendation.productId);
        state.recommendedIds = state.recommendedIds.slice(-12);
      }
      if (result.budget) {
        state.budget = {
          limit: result.budget.limit ?? state.budget.limit,
          spent: Number(result.budget.spent ?? 0),
          remaining: result.budget.remaining,
          currency: result.budget.currency || cfg.currency,
        };
        if (state.budget.limit !== null) writeLocal(storageKey("budget"), String(state.budget.limit));
      }
      renderBudget();
      addMessage("assistant", result.reply, result.recommendation);
      speak(result.reply);
      await handleActions(result);
    } catch (error) {
      addMessage("assistant", "I lost the connection for a moment. Could you try that again?");
      console.warn("[Mira]", error);
    } finally {
      setBusy(false);
      scheduleMinimize();
    }
  }

  function productUrl(url: string | undefined, productId: string): string {
    if (url && /^https?:\/\//i.test(url)) return url;
    if (url && url.startsWith("/")) return `${cfg.storeUrl}${url}`;
    return `${cfg.storeUrl}/products/${encodeURIComponent(productId)}`;
  }

  async function handleActions(result: EngineResponse) {
    const add = result.actions?.find((a) => a.type === "add_to_cart");
    if (add?.productId) await addToCart(add.productId, false);
    if (/checkout|buy now|place order/i.test(result.reply)) {
      // The engine never auto-redirects; only a shopper's explicit intent does.
      const lastUser = [...state.turns].reverse().find((t) => t.role === "user")?.content ?? "";
      if (/checkout|buy|order/i.test(lastUser)) void checkout();
    }
  }

  async function addToCart(productId: string, notify: boolean) {
    const button = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-action="add"]'))
      .find((b) => b.dataset.id === productId);
    if (button) { button.disabled = true; button.textContent = "Adding…"; }
    try {
      const result = await post<{ ok: boolean; checkoutUrl?: string; itemCount?: number; subtotal?: number }>("/api/widget/cart", {
        sessionId: state.sessionId,
        customerId: cfg.customerId,
        productId,
        quantity: 1,
        budget: state.budget,
      });
      if (result.checkoutUrl) {
        messagesEl.querySelectorAll<HTMLButtonElement>(`[data-action="checkout"]`).forEach((b) => b.remove());
        const row = document.createElement("div");
        row.className = "mira-row mira-assistant";
        row.innerHTML = `<div class="mira-bubble">Added to your cart. <button class="mira-checkout" data-action="checkout" data-url="${escapeHtml(result.checkoutUrl)}">Go to checkout →</button></div>`;
        messagesEl.appendChild(row);
        messagesEl.scrollTop = messagesEl.scrollHeight;
      }
      if (notify) addMessage("assistant", "Done — I've added it to your cart.");
      if (result.subtotal && state.budget.limit !== null) {
        state.budget.spent = result.subtotal;
        renderBudget();
      }
      // Continue the sequence with the next-highest item still inside budget.
      const nextRow = document.createElement("div");
      nextRow.className = "mira-row mira-assistant";
      nextRow.innerHTML = `<div class="mira-bubble"><button class="mira-next" data-action="next">Show me the next one →</button></div>`;
      messagesEl.appendChild(nextRow);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    } catch {
      if (button) { button.disabled = false; button.textContent = "Add to cart"; }
      addMessage("assistant", "I couldn't add that just now — please try again in a moment.");
    }
  }

  async function checkout() {
    try {
      const result = await post<{ checkoutUrl?: string }>("/api/widget/cart/checkout", {
        sessionId: state.sessionId,
        customerId: cfg.customerId,
      });
      if (result.checkoutUrl) window.location.href = result.checkoutUrl;
    } catch { addMessage("assistant", "Checkout isn't available right now — you can continue on the store page."); }
  }

  messagesEl.addEventListener("click", (event) => {
    const target = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-action]");
    if (!target) return;
    const action = target.dataset.action;
    if (action === "view") {
      window.open(productUrl(target.dataset.url, target.dataset.id || ""), "_blank", "noopener,noreferrer");
    } else if (action === "add") {
      void addToCart(target.dataset.id || "", true);
    } else if (action === "checkout") {
      const url = target.dataset.url;
      if (url) window.location.href = url;
      else void checkout();
    } else if (action === "next") {
      target.disabled = true;
      const text = "Show me the next product that fits my budget.";
      addMessage("user", text);
      state.turns.push({ role: "user", content: text });
      void sendMessage(text);
    }
  });

  // ── Device-only voice & image input ────────────────────────────────────────
  // Voice runs entirely in the shopper's browser (Web Speech API). No server
  // API key, no audio upload, and nothing is stored unless the shopper speaks.
  function speak(text: string) {
    if (!state.speak || typeof speechSynthesis === "undefined") return;
    try {
      const utterance = new SpeechSynthesisUtterance(text.replace(/[*_#>]/g, "").slice(0, 500));
      utterance.rate = 1.03;
      speechSynthesis.cancel();
      speechSynthesis.speak(utterance);
    } catch { /* speech unsupported on this device */ }
  }

  function syncSpeakButton() {
    speakBtn.classList.toggle("mira-active", state.speak);
    speakBtn.setAttribute("aria-pressed", String(state.speak));
  }

  speakBtn.addEventListener("click", () => {
    state.speak = !state.speak;
    writeLocal(storageKey("speak"), String(state.speak));
    syncSpeakButton();
    if (!state.speak && typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  });

  function setupVoice() {
    const Recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!cfg.voice || !Recognition) { voiceBtn.hidden = true; return; }
    const recognition = new Recognition();
    recognition.lang = navigator.language || "en-US";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event: any) => {
      let text = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        text += event.results[i][0]?.transcript || "";
      }
      input.value = text;
      if (event.results[event.results.length - 1]?.isFinal) {
        voiceBtn.classList.remove("mira-listening");
        void form.requestSubmit();
      }
    };
    recognition.onerror = () => voiceBtn.classList.remove("mira-listening");
    recognition.onend = () => voiceBtn.classList.remove("mira-listening");
    voiceBtn.addEventListener("click", () => {
      if (voiceBtn.classList.contains("mira-listening")) { recognition.stop(); return; }
      try {
        recognition.start();
        voiceBtn.classList.add("mira-listening");
      } catch { voiceBtn.classList.remove("mira-listening"); }
    });
    state.recognition = recognition;
  }

  function renderPendingImage() {
    attachBtn.classList.toggle("mira-active", Boolean(state.pendingImage));
    attachBtn.textContent = state.pendingImage ? "🖼️" : "📎";
    attachBtn.setAttribute("aria-label", state.pendingImage ? "Photo attached — click to remove" : "Attach a photo");
  }

  async function resizeImage(file: File): Promise<string> {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    try {
      const img = new Image();
      img.src = dataUrl;
      await new Promise<void>((resolve) => {
        if (img.complete) resolve();
        else { img.onload = () => resolve(); img.onerror = () => resolve(); }
      });
      const scale = Math.min(1, 900 / Math.max(img.width || 1, img.height || 1));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round((img.width || 1) * scale);
      canvas.height = Math.round((img.height || 1) * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/jpeg", 0.75);
    } catch { return dataUrl; }
  }

  attachBtn.addEventListener("click", () => {
    if (state.pendingImage) { state.pendingImage = null; renderPendingImage(); return; }
    attachInput.click();
  });
  attachInput.addEventListener("change", async () => {
    const file = attachInput.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    state.pendingImage = await resizeImage(file);
    attachInput.value = "";
    renderPendingImage();
    input.focus();
  });

  // ── Boot ───────────────────────────────────────────────────────────────────
  applyBranding();
  setupVoice();
  if (typeof speechSynthesis === "undefined") speakBtn.hidden = true;
  else syncSpeakButton();
  renderPendingImage();
  renderBudget();
  updateConsentUI();
  void loadRemoteConfig();

  // Allow merchants to open the chat programmatically: window.postMessage
  // { type: "mira:open" } or dispatch a `mira:open` event on window.
  window.addEventListener("message", (event) => {
    if (event.source !== window) return;
    if (event.data?.type === "mira:open") openPanel();
  });
  window.addEventListener("mira:open", openPanel);
})();

// ── Styles & markup ──────────────────────────────────────────────────────────

function CSS(): string {
  return `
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
`;
}

function TEMPLATE(): string {
  return `
<div class="mira-panel" hidden>
  <div class="mira-header">
    <div class="mira-header-avatar"></div>
    <div class="mira-header-copy">
      <div class="mira-title"><span class="mira-title-name">Mira</span><span class="mira-online"></span></div>
      <div class="mira-subtitle">Your personal shopping companion</div>
    </div>
    <button class="mira-icon-btn mira-minimize" aria-label="Minimize chat">─</button>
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
    <button data-suggest="I'm looking for a gift">🎁 A gift</button>
    <button data-suggest="Under $300">💳 Under $300</button>
    <button data-suggest="Show me your best seller">⭐ Best seller</button>
  </div>
  <form class="mira-form">
    <button class="mira-tool-btn mira-attach-btn" type="button" aria-label="Attach a photo">📎</button>
    <button class="mira-tool-btn mira-voice-btn" type="button" aria-label="Speak your message">🎙</button>
    <input class="mira-attach-input" type="file" accept="image/*" hidden>
    <input class="mira-input" placeholder="Ask Mira anything…" autocomplete="off" aria-label="Message Mira">
    <button class="mira-tool-btn mira-speak-btn" type="button" aria-label="Read replies aloud" aria-pressed="false">🔊</button>
    <button class="mira-send" type="submit" aria-label="Send">➤</button>
  </form>
</div>
<button class="mira-fab" aria-label="Chat with Mira"><span class="mira-fab-avatar"></span></button>
`;
}

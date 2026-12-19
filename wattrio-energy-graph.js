/*! Wattrio Energy Graph – Copyright (C) 2026 spikesch – GPL-3.0-or-later with additional terms (section 7 b, see ADDITIONAL-TERMS.md) – Based on Wattrio Energy Graph by spikesch – https://github.com/spikesch/wattrio-energy-graph */
// SPDX-License-Identifier: GPL-3.0-or-later
//
// Strompreise, Akkustände, Netzbezug und PV in einem Grafen.
// Mit Wattrio Energiefluss übernimmt die Karte Akkus, PV, Netzbezug und
// Strompreis automatisch; ohne Wattrio trägt man die Sensoren selbst ein.

const WEG_VERSION = "0.3.1";
const WEG_TAG = "wattrio-energy-graph-card";

const WEG_THEMES = {
  wattrio: {
    low: "#3ee08f", mid: "#7f9bb8", high: "#ff6a3d",
    bats: ["#e8f4ff", "#ff6b9d", "#8f7dff", "#4dd0e1", "#ffa94d"],
    bar: "#4db2ff", pv: "#ffd43b", now: "#cfeaff",
    surf: "#0b2a47", lbl: "#eaf6ff", ax: "rgba(214,236,255,.62)", ax2: "rgba(214,236,255,.75)",
    grid: "rgba(214,236,255,.08)", hatch: "rgba(214,236,255,.10)",
    card: "radial-gradient(38% 30% at 18% 12%, rgba(255,212,59,.10), transparent 70%)," +
      "radial-gradient(34% 32% at 10% 62%, rgba(62,224,143,.08), transparent 70%)," +
      "radial-gradient(60% 50% at 96% 50%, rgba(77,178,255,.10), transparent 70%)," +
      "linear-gradient(165deg, #0d2a47 0%, #0b3150 45%, #0a2440 100%)",
    border: "1px solid rgba(160,215,255,.14)", title: "#eaf6ff",
    shadow: "0 14px 40px rgba(0,10,25,.55), inset 0 1px 0 rgba(255,255,255,.08)",
    glassBars: true, // Netzbezug als Glasplatten wie in der SmartFlow Preisampel
  },
  neon: {
    low: "#2ecc71", mid: "#f1c40f", high: "#e74c3c",
    bats: ["#38a3ec", "#e0559a", "#9b6cf0", "#4dd0e1", "#ff9f43"],
    bar: "#d7ff1f", pv: "#ffffff", now: "#b06ad0",
    surf: "#1c1c1e", lbl: "#e6e6e6", ax: "#8a8e93", ax2: "#a3a6aa",
    grid: "rgba(255,255,255,.07)", hatch: "rgba(255,255,255,.10)",
    card: "#1c1c1e", border: "1px solid #2c2e31", title: "#e6e6e6", shadow: "none",
  },
};
const WEG_LEVEL = { LOW: "low", NORMAL: "mid", HIGH: "high", VERY_CHEAP: "low", CHEAP: "low", EXPENSIVE: "high", VERY_EXPENSIVE: "high" };
const WEG_LV_NAME = { low: "niedrig", mid: "normal", high: "hoch" };
const WEG_LABELS = {
  title: "Titel", theme: "Farbwelt", hours_back: "Stunden zurück", height: "Höhe (px)",
  wattrio: "Werte von Wattrio übernehmen", wattrio_entry_id: "Wattrio-Instanz",
  batteries: "Akkus (Ladestand)", pv: "PV-Leistung", grid_import: "Netzbezug (Zählerstand kWh)",
  price_entity: "Strompreis-Sensor", tibber_entry_id: "Tibber Prices (Preise mit Preisstufe)",
  consumers: "Verbraucher (Energiezähler kWh)", home_energy: "Hausverbrauch (Energiezähler kWh)",
};
const SVGNS = "http://www.w3.org/2000/svg";

class WattrioEnergyGraphCard extends HTMLElement {
  static getStubConfig() { return { theme: "wattrio" }; }

  static getConfigForm() {
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        { type: "grid", name: "", schema: [
          { name: "theme", selector: { select: { mode: "dropdown", options: [{ value: "wattrio", label: "Wattrio" }, { value: "neon", label: "Neon" }] } } },
          { name: "hours_back", selector: { number: { min: 6, max: 72, step: 1, mode: "box" } } },
          { name: "height", selector: { number: { min: 200, max: 900, step: 10, mode: "box" } } },
        ] },
        { name: "wattrio", selector: { boolean: {} } },
        { type: "expandable", name: "", title: "Sensoren (leer lassen = von Wattrio übernehmen)", schema: [
          { name: "batteries", selector: { entity: { multiple: true, filter: { domain: "sensor" } } } },
          { name: "pv", selector: { entity: { filter: { domain: "sensor" } } } },
          { name: "grid_import", selector: { entity: { filter: { domain: "sensor" } } } },
          { name: "price_entity", selector: { entity: { filter: { domain: "sensor" } } } },
          { name: "tibber_entry_id", selector: { config_entry: { integration: "tibber_prices" } } },
          { name: "consumers", selector: { entity: { multiple: true, filter: { domain: "sensor", device_class: "energy" } } } },
          { name: "home_energy", selector: { entity: { filter: { domain: "sensor", device_class: "energy" } } } },
          { name: "wattrio_entry_id", selector: { config_entry: { integration: "energiefluss" } } },
        ] },
      ],
      computeLabel: (s) => WEG_LABELS[s.name],
    };
  }

  setConfig(config) {
    this._cfg = { theme: "wattrio", title: "Wattrio Energie & Preise", hours_back: 24, height: 340, refresh_minutes: 5, wattrio: true, ...config };
    this._T = WEG_THEMES[this._cfg.theme] || WEG_THEMES.wattrio;
    this._src = null;
    this._data = null;
    this._build();
    if (this._hass) this._load();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first && this._cfg) this._load();
    const now = Date.now();
    if (this._data && (!this._lastLive || now - this._lastLive > 30000)) { this._lastLive = now; this._draw(); }
  }

  getCardSize() { return Math.ceil((this._cfg?.height || 340) / 50) + 1; }
  getGridOptions() { return { columns: "full", rows: Math.ceil(((this._cfg?.height || 340) + 60) / 56), min_rows: 5 }; }

  connectedCallback() {
    if (!this._ro) this._ro = new ResizeObserver(() => { clearTimeout(this._rt); this._rt = setTimeout(() => this._draw(), 80); });
    if (this._chart) this._ro.observe(this._chart);
    clearInterval(this._timer);
    this._timer = setInterval(() => this._load(), (this._cfg?.refresh_minutes || 5) * 60000);
    if (this._hass && this._cfg && !this._loading && this._data) this._load();
    // Tippen außerhalb des Grafen blendet angetippte Werte wieder aus (auf dem Handy gibt es kein Verlassen mit der Maus)
    if (!this._outside) this._outside = (ev) => { if (this._svg && this._hideTip && !ev.composedPath().includes(this._svg)) this._hideTip(); };
    window.addEventListener("click", this._outside, true);
  }
  disconnectedCallback() { clearInterval(this._timer); this._ro?.disconnect(); window.removeEventListener("click", this._outside, true); }

  _build() {
    const T = this._T;
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `
      <style>
        :host { display:block; }
        ha-card { display:block; background:${T.card}; border:${T.border}; box-shadow:${T.shadow}; border-radius:var(--ha-card-border-radius,12px);
                  padding:14px 14px 8px; color:${T.title}; overflow:visible; }
        .head { display:flex; justify-content:space-between; align-items:center; gap:10px; margin:0 4px 6px; flex-wrap:wrap; }
        .head b { font-weight:500; font-size:16px; }
        /* Farbwelt Wattrio: Titel in Glasbuchstaben wie der Wattrio-Schriftzug,
           mit der Kartenbreite wachsend wie dort */
        ha-card { container-type:inline-size; }
        .head b.glass { font-weight:700; font-size:clamp(15px, 2.06cqw, 30px); letter-spacing:.08em; line-height:1.15; opacity:.5;
          background:linear-gradient(180deg, rgba(255,255,255,.95) 0%, rgba(216,239,255,.55) 45%, rgba(168,212,255,.3) 55%, rgba(207,234,255,.6) 100%);
          -webkit-background-clip:text; background-clip:text; color:transparent;
          -webkit-text-stroke:.5px rgba(207,234,255,.5); filter:drop-shadow(0 1px 1.5px rgba(0,6,15,.75)); }
        .nav { display:inline-flex; align-items:center; gap:4px; margin-right:auto; }
        .nav button { background:transparent; border:1px solid ${T.grid}; color:${T.ax2}; border-radius:6px; font:inherit; font-size:12px;
                      line-height:1; padding:4px 8px; cursor:pointer; font-variant-numeric:tabular-nums; }
        .nav button.ar { font-size:15px; padding:2px 8px 4px; }
        .nav button:hover:not(:disabled) { color:${T.lbl}; border-color:${T.ax}; }
        .nav button:disabled { opacity:.35; cursor:default; }
        .legend { display:flex; gap:12px; flex-wrap:wrap; color:${T.ax2}; font-size:12px; }
        .legend span { display:inline-flex; align-items:center; gap:5px; }
        .sw { width:10px; height:10px; border-radius:2px; display:inline-block; box-sizing:border-box; }
        .sw.ln { height:3px; width:14px; }
        .chart { position:relative; width:100%; }
        svg { display:block; width:100%; overflow:visible; font-family:inherit; }
        .ax { fill:${T.ax}; font-size:11px; font-variant-numeric:tabular-nums; }
        .lbl { font-size:12px; font-weight:600; font-variant-numeric:tabular-nums; }
        .msg { color:${T.ax2}; font-size:13px; padding:40px 12px; text-align:center; }
        .tip { position:absolute; pointer-events:none; background:rgba(16,18,22,.96); border:1px solid rgba(255,255,255,.16); border-radius:8px;
               padding:8px 10px; font-size:12px; color:#eee; min-width:160px; display:none; z-index:5; box-shadow:0 6px 20px rgba(0,0,0,.45); }
        .tip .t { color:#aab; margin-bottom:4px; }
        .tip .r { display:flex; justify-content:space-between; gap:14px; }
        .tip .r i { font-style:normal; display:inline-flex; align-items:center; gap:6px; color:#bbc; }
        .tip .r b { font-weight:500; font-variant-numeric:tabular-nums; }
        .hit { cursor:pointer; }
        .pop { position:absolute; top:6px; width:300px; max-width:calc(100% - 12px); max-height:calc(100% - 12px); overflow:auto; z-index:6;
               background:${T.surf}; border:1px solid ${T.bar}; border-radius:10px; padding:10px 12px; box-shadow:0 10px 30px rgba(0,0,0,.5);
               color:${T.lbl}; font-size:12px; }
        .pop .ph { display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:2px; }
        .pop .ph b { font-size:13px; font-weight:600; }
        .pop button { background:none; border:0; color:${T.ax2}; font-size:18px; line-height:1; cursor:pointer; padding:0 2px; }
        .pop .ps { color:${T.ax2}; margin-bottom:8px; }
        .pop .row { display:grid; grid-template-columns: minmax(0,1fr) 70px 58px; gap:8px; align-items:center; padding:2px 0; }
        .pop .row.child { padding-left:12px; color:${T.ax2}; }
        .pop .row span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .pop .row i { display:block; height:6px; border-radius:3px; background:${T.bar}; opacity:.85; }
        .pop .row.rest i { background:${T.ax}; }
        .pop .sec { color:${T.ax2}; margin:8px 0 2px; border-top:1px solid ${T.grid}; padding-top:6px; }
        .pop .row b { text-align:right; font-weight:500; font-variant-numeric:tabular-nums; }
        .pop .note { color:${T.ax2}; margin-top:6px; }
        .pop .ps.buy { color:${T.lbl}; font-size:13px; margin-bottom:4px; }
        .pop .ps.buy b { font-weight:600; }
        .pop .note.warn { margin:0 0 6px; font-size:11px; font-style:italic; }
      </style>
      <ha-card>
        <div class="head"><b${this._cfg.theme === "neon" ? "" : ' class="glass"'}></b><div class="nav"><button class="ar prev" title="Einen Tag zurück">‹</button><button class="when" title="Zurück zu jetzt"></button><button class="ar next" title="Einen Tag vor">›</button></div><div class="legend"></div></div>
        <div class="chart"><div class="msg">Lade Daten …</div></div>
      </ha-card>`;
    this.shadowRoot.querySelector(".head b").textContent = this._cfg.title || "";
    this._chart = this.shadowRoot.querySelector(".chart");
    this._legend = this.shadowRoot.querySelector(".legend");
    if (this._ro) this._ro.observe(this._chart);
    const nav = this.shadowRoot.querySelector(".nav");
    nav.querySelector(".prev").onclick = () => this._page(-1);
    nav.querySelector(".next").onclick = () => this._page(1);
    nav.querySelector(".when").onclick = () => this._page(0);
    this._updateNav();
  }

  // ---------- Blättern: tageweise zurück, 0 = jetzt ----------
  _page(d) {
    const off = d === 0 ? 0 : Math.min(0, (this._off || 0) + d);
    if (off === (this._off || 0)) return;
    this._off = off;
    this._closeHour();
    this._updateNav();
    if (this._chart) this._chart.style.opacity = ".55";
    this._load();
  }
  _updateNav() {
    const nav = this.shadowRoot && this.shadowRoot.querySelector(".nav");
    if (!nav) return;
    const off = this._off || 0, tz = (this._hass && this._hass.config && this._hass.config.time_zone) || undefined;
    nav.querySelector(".when").textContent = off === 0 ? "heute" : off === -1 ? "gestern"
      : new Date(Date.now() + off * 86400000).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: tz });
    nav.querySelector(".next").disabled = off === 0;
    nav.querySelector(".when").disabled = off === 0;
  }
  _endOfDay(t) {
    const tz = (this._hass && this._hass.config && this._hass.config.time_zone) || undefined;
    const p = new Intl.DateTimeFormat("en-CA", { timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date(t * 1000)).reduce((o, x) => ((o[x.type] = x.value), o), {});
    return t - ((+p.hour) * 3600 + (+p.minute) * 60 + (+p.second)) + 86400;
  }

  _renderLegend() {
    const T = this._T, s = this._src;
    if (!s) return;
    let h = ["low", "mid", "high"].map((k) => `<span><i class="sw" style="background:${T[k]}"></i>${WEG_LV_NAME[k]}</span>`).join("");
    if (this._hasBest) h += `<span><i class="sw" style="background:${T.low}2e;border-top:3px solid ${T.low}"></i>billigste Zeit</span>`;
    s.batteries.forEach((b, i) => { h += `<span><i class="sw ln" style="background:${T.bats[i % T.bats.length]}"></i>${this._esc(b.name)}</span>`; });
    if (s.grid_import) h += `<span><i class="sw" style="border:1.6px solid ${T.bar}"></i>Netzbezug</span>`;
    if (s.pv) h += `<span><i class="sw" style="background:${T.pv}55;border-top:2px solid ${T.pv}"></i>PV</span>`;
    this._legend.innerHTML = h;
  }

  _esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

  // ---------- Quellen: Konfiguration vor Wattrio ----------
  async _resolve() {
    const c = this._cfg, hass = this._hass;
    const r = { batteries: [], pv: null, grid_import: null, price_entity: null, tibber_entry_id: c.tibber_entry_id || null, wattrio: null,
      consumers: [], home_energy: null, unmeasured: null };
    let wNames = {};
    if (c.wattrio !== false) {
      try {
        const msg = { type: "energiefluss/config" };
        if (c.wattrio_entry_id) msg.entry_id = c.wattrio_entry_id;
        const inst = (await hass.callWS(msg)).instance || {};
        r.wattrio = inst.title || "Wattrio";
        r.batteries = (inst.batteries || []).filter((b) => b.soc).map((b) => ({ entity: b.soc, name: b.name, power: b.power || null }));
        r.pv = (inst.entities && inst.entities.solar_power) || null;
        r.grid_import = (inst.grid && inst.grid.import_today) || null;
        r.price_entity = (inst.grid && inst.grid.price) || null;
        wNames = inst.names || {};
        const addL = (l, parent) => {
          if (l.today) r.consumers.push({ entity: l.today, src: l.entity, parent });
          (l.children || []).forEach((ch) => addL(ch, l.today || parent));
        };
        const loads = (inst.loads && [].concat(inst.loads.fixed || [], inst.loads.flexible || [])) || [];
        loads.forEach((l) => addL(l, null));
        (inst.batteries || []).forEach((b) => (b.backup || []).forEach((l) => addL(l, null)));
        if (inst.wallbox && inst.wallbox.today) r.consumers.push({ entity: inst.wallbox.today, src: inst.wallbox.power, name: inst.wallbox.name, parent: null });
        r.home_energy = inst.home_today || null;
        r.unmeasured = inst.unmeasured_today || null;
      } catch (e) { /* Wattrio nicht installiert: nur eigene Sensoren */ }
    }
    if (Array.isArray(c.batteries) && c.batteries.length) {
      r.batteries = c.batteries.map((b) => (typeof b === "string" ? { entity: b } : { ...b }));
    }
    for (const k of ["pv", "grid_import", "price_entity", "home_energy"]) if (c[k]) r[k] = c[k];
    if (Array.isArray(c.consumers) && c.consumers.length) {
      r.consumers = c.consumers.map((x) => (typeof x === "string" ? { entity: x, parent: null } : { parent: null, ...x }));
      r.unmeasured = null;
    }
    const names = c.names || {};
    const fn = (e) => (e && hass.states[e] && hass.states[e].attributes.friendly_name) || null;
    r.consumers.forEach((x) => {
      x.name = names[x.src] || names[x.entity] || x.name || wNames[x.src] || fn(x.src) || (fn(x.entity) || x.entity).replace(/ heute$/i, "");
    });
    r.batteries.forEach((b) => {
      b.name = names[b.entity] || b.name || hass.states[b.entity]?.attributes.friendly_name || b.entity;
    });
    if (!r.tibber_entry_id) {
      try {
        const es = await hass.callWS({ type: "config_entries/get", domain: "tibber_prices" });
        const e = (es || []).find((x) => x.state === "loaded") || (es || [])[0];
        if (e) r.tibber_entry_id = e.entry_id;
      } catch (e) { /* kein Admin oder nicht installiert */ }
    }
    return r;
  }

  // ---------- Preise ----------
  _centFactor(entity) {
    const u = String(this._hass.states[entity]?.attributes.unit_of_measurement || "").toLowerCase();
    return /ct|cent|c\/|öre|ore|øre|pence|p\//.test(u) ? 1 : 100;
  }

  async _loadPrices(r, t0, startIso) {
    const hass = this._hass, P = [];
    const push = (t, v, lv) => { if (isFinite(t) && v != null && isFinite(v)) P.push({ t, v: +v, lv: lv || null }); };
    if (r.tibber_entry_id) {
      try {
        const res = await hass.callWS({ type: "call_service", domain: "tibber_prices", service: "get_chartdata", return_response: true,
          service_data: { entry_id: r.tibber_entry_id, day: ["yesterday", "today", "tomorrow"], include_rating_level: true, subunit_currency: true, output_format: "array_of_objects" } });
        const raw = (res && res.response && (res.response.data || res.response)) || [];
        if (Array.isArray(raw)) raw.forEach((p) => push(Date.parse(p.start_time) / 1000, p.price_per_kwh, WEG_LEVEL[String(p.rating_level || "").toUpperCase()]));
        if (P.length) return P;
      } catch (e) { console.warn("wattrio-energy-graph: tibber_prices", e); }
    }
    const pe = r.price_entity;
    if (!pe) return P;
    const f = this._centFactor(pe);
    const platform = hass.entities && hass.entities[pe] && hass.entities[pe].platform;
    // Vergangenheit aus dem Verlauf des Preissensors
    try {
      const hi = await hass.callWS({ type: "history/history_during_period", start_time: startIso, entity_ids: [pe], minimal_response: true, no_attributes: true });
      (hi[pe] || []).forEach((e) => push(e.lu != null ? e.lu : Date.parse(e.last_updated) / 1000, parseFloat(e.s != null ? e.s : e.state) * f));
    } catch (e) { /* ohne Verlauf */ }
    // Zukunft: Tibber (Kern-Integration) oder Nordpool-Attribute
    const future = [];
    if (platform === "tibber") {
      try {
        const res = await hass.callWS({ type: "call_service", domain: "tibber", service: "get_prices", return_response: true, service_data: {} });
        const homes = (res && res.response && res.response.prices) || {};
        const list = Object.values(homes)[0] || [];
        list.forEach((p) => future.push({ t: Date.parse(p.start_time) / 1000, v: p.price * 100 }));
      } catch (e) { console.warn("wattrio-energy-graph: tibber.get_prices", e); }
    } else {
      const a = hass.states[pe]?.attributes || {};
      [].concat(a.raw_today || [], a.raw_tomorrow || []).forEach((p) => future.push({ t: Date.parse(p.start) / 1000, v: p.value * f }));
    }
    if (future.length) {
      const first = Math.min(...future.map((p) => p.t));
      const past = P.filter((p) => p.t < first);
      P.length = 0;
      past.forEach((p) => P.push(p));
      future.forEach((p) => push(p.t, p.v));
    }
    return P;
  }

  // Beste Preisperioden (wie die Markierung „Beste Preisperiode“ von Tibber Prices): gestern bis morgen
  async _loadBest(r) {
    try {
      const res = await this._hass.callWS({ type: "call_service", domain: "tibber_prices", service: "get_chartdata", return_response: true,
        service_data: { entry_id: r.tibber_entry_id, day: ["yesterday", "today", "tomorrow"], period_filter: "best_price", output_format: "array_of_objects" } });
      const raw = (res && res.response && (res.response.data || res.response)) || [];
      return (Array.isArray(raw) ? raw : []).map((p) => ({ a: Date.parse(p.start_time) / 1000, b: Date.parse(p.end_time) / 1000 }))
        .filter((p) => isFinite(p.a) && isFinite(p.b) && p.b > p.a);
    } catch (e) { console.warn("wattrio-energy-graph: tibber_prices best_price", e); return []; }
  }

  // Preise eines beliebigen Zeitraums (beim Zurückblättern). Tibber Prices: Dienst get_price;
  // sonst der Verlauf des Preissensors. Stufen kommen aus _fallbackLevels.
  async _loadPricesRange(r, a, b) {
    const hass = this._hass, P = [], iso = (t) => new Date(t * 1000).toISOString();
    const push = (t, v) => { if (isFinite(t) && v != null && isFinite(v)) P.push({ t, v: +v, lv: null }); };
    if (r.tibber_entry_id) {
      try {
        const res = await hass.callWS({ type: "call_service", domain: "tibber_prices", service: "get_price", return_response: true,
          service_data: { entry_id: r.tibber_entry_id, start_time: iso(a), end_time: iso(b) } });
        const list = (res && res.response && res.response.price_info) || [];
        list.forEach((p) => push(Date.parse(p.startsAt || p.start_time) / 1000, p.total != null ? p.total * 100 : p.price_per_kwh));
        if (P.length) return P;
      } catch (e) { console.warn("wattrio-energy-graph: tibber_prices.get_price", e); }
    }
    const pe = r.price_entity;
    if (!pe) return P;
    const f = this._centFactor(pe);
    try {
      const hi = await hass.callWS({ type: "history/history_during_period", start_time: iso(a), end_time: iso(b), entity_ids: [pe], minimal_response: true, no_attributes: true });
      (hi[pe] || []).forEach((e) => push(e.lu != null ? e.lu : Date.parse(e.last_updated) / 1000, parseFloat(e.s != null ? e.s : e.state) * f));
    } catch (e) { /* ohne Verlauf */ }
    return P;
  }

  // ---------- Daten ----------
  async _load() {
    if (!this._hass || this._loading) return;
    this._loading = true;
    const c = this._cfg, hass = this._hass;
    const now = Date.now() / 1000, off = this._off || 0;
    // Zurückgeblättert: genau ein Kalendertag (0–24 Uhr) des gewählten Tags
    const A = now + off * 86400;
    const t1 = off ? this._endOfDay(A) : null;
    const t0 = off ? t1 - 86400 : Math.floor((A - c.hours_back * 3600) / 3600) * 3600;
    const live = !t1 || t1 > now;
    const startIso = new Date(t0 * 1000).toISOString();
    const rng = t1 ? { start_time: startIso, end_time: new Date(Math.min(t1, now) * 1000).toISOString() } : { start_time: startIso };
    try {
      const T = performance.now(), times = {};
      const timed = (k, p) => Promise.resolve(p).then((v) => { times[k] = Math.round(performance.now() - T); return v; });
      // Quellen nur einmal ermitteln (Wattrio-Abfrage), danach aus dem Zwischenspeicher
      const r = this._src || await timed("quellen", this._resolve());
      if (!this._src) { this._src = r; this._renderLegend(); }
      const hist = r.batteries.map((b) => b.entity);
      // PV ändert sich im Sekundentakt: 5-Minuten-Mittel aus der Statistik statt tausender Rohwerte
      const [P, hi, st, pvs, best] = await Promise.all([
        timed("preise", t1 ? this._loadPricesRange(r, t0 - 86400, t1) : this._loadPrices(r, t0, startIso)),
        hist.length ? timed("akkus", hass.callWS({ type: "history/history_during_period", ...rng, entity_ids: hist, minimal_response: true, no_attributes: true, significant_changes_only: false })) : {},
        r.grid_import ? timed("netz", hass.callWS({ type: "recorder/statistics_during_period", ...rng, statistic_ids: [r.grid_import], period: "hour", types: ["change", "state"] })) : {},
        r.pv ? timed("pv", this._loadPv(r.pv, rng, live)) : [],
        r.tibber_entry_id ? timed("beste", this._loadBest(r)) : [],
      ]);
      console.debug("wattrio-energy-graph: Ladezeiten (ms)", times, "gesamt", Math.round(performance.now() - T));
      P.sort((a, b) => a.t - b.t);
      // doppelte Zeitpunkte entfernen, Dauer je Preis
      const PU = P.filter((p, i) => i === 0 || p.t !== P[i - 1].t);
      PU.forEach((p, i) => { p.d = i + 1 < PU.length ? Math.min(3600, PU[i + 1].t - p.t) : (i ? Math.min(3600, PU[i].t - PU[i - 1].t) : 900); });
      this._fallbackLevels(PU);
      const series = {};
      for (const id of hist) {
        series[id] = ((hi && hi[id]) || []).map((e) => [e.lu != null ? e.lu : Date.parse(e.last_updated) / 1000, parseFloat(e.s != null ? e.s : e.state)])
          .filter((x) => isFinite(x[0]));
      }
      if (r.pv) series[r.pv] = pvs;
      const toSec = (x) => { const n = typeof x === "number" ? x : Date.parse(x); return n > 1e11 ? n / 1000 : n; };
      const BZ = ((st && st[r.grid_import]) || []).map((q) => ({ t: toSec(q.start), v: q.change != null ? Math.max(0, q.change) : null, state: q.state }))
        .filter((b) => b.v != null && b.t >= t0 && (!t1 || b.t < t1));
      this._data = { t0, t1, live, P: PU, series, BZ, best };
      if (this._hasBest !== best.length > 0) { this._hasBest = best.length > 0; this._renderLegend(); }
      this._err = null;
      if (!r.batteries.length && !PU.length && !r.pv && !r.grid_import) {
        this._err = "Keine Daten gefunden. Wattrio ist nicht installiert oder die Sensoren fehlen – bitte im Karteneditor eintragen.";
        this._data = null;
      }
    } catch (e) {
      this._err = (e && (e.message || e.code)) || String(e);
      console.warn("wattrio-energy-graph:", e);
    }
    this._loading = false;
    if ((this._off || 0) !== off) { this._load(); return; } // währenddessen weitergeblättert
    if (this._chart) this._chart.style.opacity = "";
    this._updateNav();
    this._draw();
  }

  // PV als 5-Minuten-Mittel (Mitte des Intervalls), am Ende der aktuelle Wert.
  // Ohne Statistik (kein state_class) Rückfall auf den Verlauf.
  async _loadPv(id, rng, live = true) {
    const hass = this._hass;
    let out = [];
    try {
      const st = await hass.callWS({ type: "recorder/statistics_during_period", ...rng, statistic_ids: [id], period: "5minute", types: ["mean"] });
      out = ((st && st[id]) || []).map((q) => {
        const s = typeof q.start === "number" ? q.start : Date.parse(q.start);
        return [(s > 1e11 ? s / 1000 : s) + 150, q.mean];
      }).filter((x) => isFinite(x[0]) && x[1] != null && isFinite(x[1]));
    } catch (e) { /* ohne Statistik */ }
    if (!out.length) {
      const hi = await hass.callWS({ type: "history/history_during_period", ...rng, entity_ids: [id], minimal_response: true, no_attributes: true });
      return ((hi && hi[id]) || []).map((e) => [e.lu != null ? e.lu : Date.parse(e.last_updated) / 1000, parseFloat(e.s != null ? e.s : e.state)])
        .filter((x) => isFinite(x[0]));
    }
    const cur = live ? this._stateNum(id) : null;
    if (cur != null) out.push([Date.now() / 1000, cur]);
    return out;
  }

  // Ersatz, wenn die Quelle keine Preisstufe liefert: Stundenmittel gegen gleitendes 24-h-Mittel, ±10 %
  _fallbackLevels(P) {
    if (!P.some((p) => !p.lv)) return;
    P.forEach((p) => {
      if (p.lv) return;
      const h0 = Math.floor(p.t / 3600) * 3600;
      const hv = P.filter((q) => q.t >= h0 && q.t < h0 + 3600), tr = P.filter((q) => q.t >= p.t - 86400 && q.t <= p.t);
      const v = hv.reduce((a, q) => a + q.v, 0) / hv.length, m = tr.reduce((a, q) => a + q.v, 0) / tr.length;
      p.lv = v < m * 0.9 ? "low" : v > m * 1.1 ? "high" : "mid";
    });
  }

  _stateNum(id) {
    const s = this._hass && this._hass.states[id];
    const v = s ? parseFloat(s.state) : NaN;
    return isFinite(v) ? v : null;
  }
  _pvScale(id) { // auf kW
    const u = this._hass && this._hass.states[id] && this._hass.states[id].attributes.unit_of_measurement;
    return u === "kW" ? 1 : u === "MW" ? 1000 : 0.001;
  }

  // ---------- Zeichnen ----------
  _draw() {
    if (!this._chart || !this._cfg) return;
    const T = this._T, c = this._cfg, host = this._chart, src = this._src;
    if (this._err && !this._data) { host.innerHTML = `<div class="msg">${this._esc(this._err)}</div>`; return; }
    if (!this._data || !src) return;
    const W = host.clientWidth;
    if (!W) return;
    const { t0, P, series, BZ } = this._data;
    const live = this._data.live !== false;
    // Ganz in der Vergangenheit: Daten bis zum Fensterende, ohne Jetzt-Linie und Live-Werte
    const now = live ? Date.now() / 1000 : this._data.t1;
    const tz = (this._hass && this._hass.config && this._hass.config.time_zone) || undefined;
    const lastP = P.length ? P[P.length - 1].t + P[P.length - 1].d : 0;
    const t1 = this._data.t1 || Math.max(this._endOfDay(now), lastP);
    const PW = P.filter((p) => p.t + p.d > t0 && p.t < t1);
    const H = c.height;

    const sample = (id) => {
      const arr = series[id] || [], out = [];
      let i = 0, cur = null;
      for (let t = t0; t <= now; t += 300) {
        while (i < arr.length && arr[i][0] <= t) { if (isFinite(arr[i][1])) cur = arr[i][1]; i++; }
        out.push({ t, v: cur });
      }
      const lv = live ? this._stateNum(id) : null;
      out.push({ t: now, v: lv != null ? lv : cur });
      return out;
    };
    const SOC = src.batteries.map((b) => sample(b.entity));
    const pvK = src.pv ? this._pvScale(src.pv) : 0.001;
    const PV = src.pv ? sample(src.pv).map((p) => ({ t: p.t, v: p.v == null ? null : Math.max(0, p.v * pvK) })) : [];

    const BZx = BZ.slice();
    if (live && src.grid_import && BZ.length) { // laufende Stunde nur in der aktuellen Ansicht
      const last = BZ[BZ.length - 1], cur = this._stateNum(src.grid_import), h0 = last.t + 3600;
      // Tageszähler springen um Mitternacht auf 0: dann zählt der aktuelle Stand allein
      if (cur != null && last.state != null && now >= h0 && now < h0 + 3600) BZx.push({ t: h0, v: cur >= last.state ? cur - last.state : cur, partial: true });
    }

    // rechts nur Platz für die Prozent-Achse; die Schilder an der Jetzt-Linie weichen bei Bedarf nach links aus
    const x0 = 44, x1 = W - (SOC.length ? 40 : 10), y0 = 18, y1 = H - 26;
    const X = (t) => x0 + (t - t0) / (t1 - t0) * (x1 - x0);
    const pvs = PW.map((p) => p.v);
    const pMax = Math.max(40, Math.ceil(Math.max(...pvs, 0) / 20) * 20);
    const pMin = Math.min(0, Math.floor(Math.min(...pvs, 0) / 10) * 10);
    const Yp = (v) => y1 - (v - pMin) / (pMax - pMin) * (y1 - y0);
    const Ys = (v) => y1 - v / 100 * (y1 - y0);
    const eMax = Math.max(1, ...BZx.map((b) => b.v), ...PV.map((p) => p.v || 0));
    const Yb = (v) => y1 - v / eMax * (y1 - y0) * 0.3;

    host.innerHTML = "";
    const svg = this._el("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, host);
    const uid = "weg" + Math.random().toString(36).slice(2, 8);
    const defs = this._el("defs", {}, svg);
    for (const lv of ["low", "mid", "high"]) {
      const g = this._el("linearGradient", { id: `${uid}-${lv}`, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      this._el("stop", { offset: "0", "stop-color": T[lv], "stop-opacity": 0.55 }, g);
      this._el("stop", { offset: "1", "stop-color": T[lv], "stop-opacity": 0.08 }, g);
    }
    const pat = this._el("pattern", { id: `${uid}-h`, width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
    this._el("line", { x1: 0, y1: 0, x2: 0, y2: 6, stroke: T.hatch, "stroke-width": 2 }, pat);
    if (T.glassBars) {
      const lg = (id, stops) => { const e = this._el("linearGradient", { id: `${uid}-${id}`, x1: 0, y1: 0, x2: 0, y2: 1 }, defs); stops.forEach(([off, c, op]) => this._el("stop", { offset: off, "stop-color": c, "stop-opacity": op }, e)); };
      lg("slab", [["0", "#ffffff", 0.16], ["0.5", "#ffffff", 0.05], ["1", "#ffffff", 0.03]]);
      lg("sheen", [["0", "#ffffff", 0.26], ["1", "#ffffff", 0]]);
    }
    // Glasplatte (wie die Kacheln der Wattrio-Glaskarte): Schatten, getönter Körper, matter Verlauf, Glanzkante
    const slab = (parent, x, y, w, h, colour, o = {}) => {
      const r = Math.max(0, Math.min(o.r ?? 7, h / 3, w / 2));
      if (o.shadow !== false) this._el("rect", { x: x + 1, y: y + 2.5, width: w, height: h, rx: r, fill: "#020a14", "fill-opacity": 0.32 }, parent);
      this._el("rect", { x, y, width: w, height: h, rx: r, fill: colour, "fill-opacity": o.body ?? 0.1 }, parent);
      this._el("rect", { x, y, width: w, height: h, rx: r, fill: `url(#${uid}-slab)`, stroke: colour, "stroke-opacity": o.rim ?? 0.55, "stroke-width": 0.9 }, parent);
      if (w > 4) this._el("rect", { x: x + 1.5, y: y + 1.2, width: w - 3, height: Math.min(h * 0.42, 12), rx: Math.max(1, r - 1), fill: `url(#${uid}-sheen)` }, parent);
    };
    const g = this._el("g", {}, svg);

    // Raster und Achsen
    const pStep = pMax - pMin > 120 ? 40 : 20;
    for (let v = Math.ceil(pMin / pStep) * pStep; v <= pMax; v += pStep) {
      this._el("line", { x1: x0, x2: x1, y1: Yp(v), y2: Yp(v), stroke: T.grid }, g);
      this._txt(g, x0 - 6, Yp(v) + 4, v, { class: "ax", "text-anchor": "end" });
    }
    if (PW.length) this._txt(g, x0 - 6, y0 - 6, "ct/kWh", { class: "ax", "text-anchor": "end" });
    if (SOC.length) for (let v = 0; v <= 100; v += 25) this._txt(g, x1 + 6, Ys(v) + 4, v + " %", { class: "ax" });

    // Billigste Zeit (beste Preisperiode) als grünes Band über die ganze Höhe
    const best = (this._data.best || []).filter((q) => q.b > t0 && q.a < t1);
    for (const q of best) {
      const xa = X(Math.max(t0, q.a)), xb = X(Math.min(t1, q.b));
      this._el("rect", { x: xa, y: y0, width: Math.max(1, xb - xa), height: y1 - y0, fill: T.low, "fill-opacity": 0.13 }, g);
      this._el("rect", { x: xa, y: y0, width: Math.max(1, xb - xa), height: 3, fill: T.low, "fill-opacity": 0.9 }, g);
    }

    // Preisfläche je Stufe
    const base = Yp(Math.max(pMin, 0));
    const runs = [];
    PW.forEach((p) => { const r = runs[runs.length - 1]; if (r && r.lv === p.lv && Math.abs(r.end - p.t) < 1) { r.pts.push(p); r.end = p.t + p.d; } else runs.push({ lv: p.lv, pts: [p], end: p.t + p.d }); });
    const cx = (t) => X(Math.max(t0, Math.min(t1, t)));
    for (const r of runs) {
      let d = `M${cx(r.pts[0].t)},${base}`, top = "";
      r.pts.forEach((p, i) => { const xa = cx(p.t), xb = cx(p.t + p.d), y = Yp(p.v); d += `L${xa},${y}L${xb},${y}`; top += (i ? "L" : "M") + `${xa},${y}L${xb},${y}`; });
      d += `L${cx(r.end)},${base}Z`;
      this._el("path", { d, fill: `url(#${uid}-${r.lv})` }, g);
      this._el("path", { d: top, fill: "none", stroke: T[r.lv], "stroke-width": 1.5, "stroke-linejoin": "round" }, g);
    }

    // Netzbezug als hohle Balken mit Wert (anklickbar: Verbraucher der Stunde)
    const hits = this._el("g", {}, null);
    const labs = this._el("g", {}, null); // Balkenwerte, kommen über PV-Fläche und Akkulinien
    BZx.forEach((b) => {
      if (b.v < 0.1 || b.t + 3600 <= t0) return;
      const x = X(b.t) + 2, w = Math.max(2, X(b.t + 3600) - X(b.t) - 4), y = Yb(b.v), h = Math.max(1, y1 - y), rr = Math.min(3, h, w / 2);
      const d = `M${x},${y1}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y1}`;
      if (T.glassBars) slab(g, x, y, w, h + 2, T.bar, { r: Math.min(3, w / 2), body: b.partial ? 0.06 : 0.16, rim: b.partial ? 0.4 : 0.8, shadow: w > 6 });
      else {
        this._el("path", { d, fill: T.bar, "fill-opacity": 0.1, stroke: T.surf, "stroke-width": 4, "stroke-linejoin": "round" }, g);
        this._el("path", { d, fill: "none", stroke: T.bar, "stroke-width": 1.6, "stroke-linejoin": "round", "stroke-dasharray": b.partial ? "3 2" : null }, g);
      }
      // Wert über dem Balken; schmale Balken (viele Stunden im Bild) bekommen ihn senkrecht
      const lab = { class: "ax", fill: "#ffffff", "font-weight": 600, stroke: T.surf, "stroke-width": 3, "paint-order": "stroke", "stroke-linejoin": "round" };
      if (w > 16) this._txt(labs, x + w / 2, y - 5, this._fmt(b.v, 1), { ...lab, "text-anchor": "middle", "font-size": 10.5 });
      else if (w >= 6) { const lx = x + w / 2 + 3.5, ly = y - 4; this._txt(labs, lx, ly, this._fmt(b.v, 1), { ...lab, "font-size": 9.5, transform: `rotate(-90 ${lx} ${ly})` }); }
    });

    // PV-Fläche
    if (PV.length) {
      let d = `M${X(PV[0].t)},${y1}`, l = "";
      PV.forEach((p, i) => { const y = Yb(p.v || 0); d += `L${X(p.t).toFixed(1)},${y.toFixed(1)}`; l += (i ? "L" : "M") + `${X(p.t).toFixed(1)},${y.toFixed(1)}`; });
      d += `L${X(PV[PV.length - 1].t)},${y1}Z`;
      this._el("path", { d, fill: T.pv, "fill-opacity": 0.16 }, g);
      this._el("path", { d: l, fill: "none", stroke: T.pv, "stroke-width": 1.6, "stroke-linejoin": "round" }, g);
    }

    // Zukunft schraffiert, Tagesgrenzen, Stunden, Jetzt
    if (now < t1) this._el("rect", { x: X(now), y: y0, width: X(t1) - X(now), height: y1 - y0, fill: `url(#${uid}-h)` }, g);
    const hourOf = (t) => +new Intl.DateTimeFormat("de-DE", { hour: "numeric", hourCycle: "h23", timeZone: tz }).formatToParts(new Date(t * 1000)).find((p) => p.type === "hour").value;
    const dayName = (t) => new Date(t * 1000).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: tz });
    const hhmm = (t) => new Date(t * 1000).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: tz });
    const every = (x1 - x0) / ((t1 - t0) / 3600) < 9 ? 6 : 3;
    for (let t = Math.ceil(t0 / 3600) * 3600; t <= t1; t += 3600) {
      const h = hourOf(t);
      if (h === 0) {
        this._el("line", { x1: X(t), x2: X(t), y1: y0, y2: y1, stroke: T.grid, "stroke-width": 1.5, "stroke-dasharray": "2 3" }, g);
        // Tagesname nur, wenn rechts davon noch Platz ist (sonst trifft er die Prozent-Achse)
        if (X(t) + 70 <= x1) this._txt(g, X(t) + 4, y0 + 11, dayName(t), { class: "ax", fill: T.ax2 });
      }
      if (h % every === 0) this._txt(g, X(t), y1 + 15, String(h).padStart(2, "0"), { class: "ax", "text-anchor": "middle" });
    }
    if (live) {
      this._el("line", { x1: X(now), x2: X(now), y1: y0, y2: y1, stroke: T.now, "stroke-width": 1.5, "stroke-dasharray": "4 3" }, g);
      this._txt(g, X(now), y0 - 4, "jetzt " + hhmm(now), { class: "ax", fill: T.now, "text-anchor": "middle" });
    }

    // Akkulinien mit Trennring
    SOC.forEach((s, i) => {
      let d = "", pen = false;
      s.forEach((p) => { if (p.v == null) { pen = false; return; } d += (pen ? "L" : "M") + `${X(p.t).toFixed(1)},${Ys(p.v).toFixed(1)}`; pen = true; });
      if (!d) return;
      this._el("path", { d, fill: "none", stroke: T.surf, "stroke-width": 5, "stroke-linejoin": "round", opacity: 0.8 }, g);
      this._el("path", { d, fill: "none", stroke: T.bats[i % T.bats.length], "stroke-width": 2.2, "stroke-linejoin": "round", "stroke-linecap": "round" }, g);
    });

    g.appendChild(labs);

    // Endwerte an der Jetzt-Linie
    const priceAt = (t) => { for (const p of PW) if (t >= p.t && t < p.t + p.d) return p; return null; };
    const items = [];
    if (live) SOC.forEach((s, i) => { const v = s[s.length - 1].v; if (v != null) items.push({ y: Ys(v), s: `${this._fmt(v, 0)} %`, c: T.bats[i % T.bats.length] }); });
    const pn = live ? priceAt(now) : null;
    if (pn) items.push({ y: Yp(pn.v), s: `${this._fmt(pn.v, 1)} ct`, c: T[pn.lv] });
    if (live && PV.length) { const v = PV[PV.length - 1].v || 0; items.push({ y: Math.min(Yb(v), y1 - 10), s: `PV ${v < 1 ? this._fmt(v * 1000, 0) + " W" : this._fmt(v, 1) + " kW"}`, c: T.pv }); }
    items.forEach((it) => { it.cy = it.y; });
    items.sort((a, b) => a.y - b.y);
    for (let i = 1; i < items.length; i++) if (items[i].y - items[i - 1].y < 16) items[i].y = items[i - 1].y + 16;
    const over = items.length ? items[items.length - 1].y - (y1 - 4) : 0;
    if (over > 0) items.forEach((it) => { it.y -= over; });
    const xn = X(now);
    const pwOf = (it) => it.s.length * 7 + 14, pwMax = Math.max(0, ...items.map(pwOf));
    const toLeft = xn + 8 + pwMax > W - 2;
    items.forEach((it) => {
      this._el("circle", { cx: xn, cy: it.cy, r: 3.5, fill: it.c, stroke: T.surf, "stroke-width": 2 }, g);
      const lx = toLeft ? xn - 8 - pwOf(it) : xn + 8;
      this._el("rect", { x: lx, y: it.y - 9, width: pwOf(it), height: 18, rx: 4, fill: T.surf, stroke: it.c, "stroke-width": 1.2 }, g);
      this._txt(g, lx + 7, it.y + 4, it.s, { class: "lbl", fill: T.lbl });
    });

    svg.appendChild(hits);
    // Klick oder Tippen unten im Balkenbereich (ganze Stundenspalte, auf dem Handy sind die Balken nur wenige Pixel breit)
    // öffnet die Details der Stunde; weiter oben zeigt er nur die Werte wie beim Darüberfahren mit der Maus
    const barTop = y1 - (y1 - y0) * 0.3 - 24;
    const barAt = (px) => { const t = t0 + (px - x0) / (x1 - x0) * (t1 - t0); return BZx.find((q) => q.v >= 0.1 && q.t + 3600 > t0 && t >= q.t && t < q.t + 3600); };
    svg.addEventListener("click", (e) => {
      const rc = svg.getBoundingClientRect(), px = e.clientX - rc.left, py = e.clientY - rc.top;
      if (px < x0 || px > x1 || py < y0 - 12 || py > y1 + 20) return;
      e.stopPropagation();
      const b = py >= barTop ? barAt(px) : null;
      if (b) { hide(); this._openHour(b, X(b.t + 1800)); return; }
      this._closeHour();
      move(e.clientX, e.clientY);
    });
    this._svg = svg;
    if (this._pop && this._popHour != null) { const b = BZx.find((q) => q.t === this._popHour); if (b) this._openHour(b, X(b.t + 1800), true); }

    // Tooltip
    const tip = document.createElement("div"); tip.className = "tip"; host.appendChild(tip);
    const cross = this._el("line", { y1: y0, y2: y1, stroke: "rgba(255,255,255,.35)", "stroke-width": 1, visibility: "hidden" }, svg);
    const at = (arr, t) => { if (!arr.length || t > now) return null; return arr[Math.max(0, Math.min(arr.length - 1, Math.round((t - t0) / 300)))].v; };
    const move = (clientX, clientY) => {
      const rc = svg.getBoundingClientRect(), px = clientX - rc.left;
      if (px < x0 || px > x1) { hide(); return; }
      const t = t0 + (px - x0) / (x1 - x0) * (t1 - t0), p = priceAt(t), b = BZx.find((q) => t >= q.t && t < q.t + 3600);
      cross.setAttribute("x1", px); cross.setAttribute("x2", px); cross.setAttribute("visibility", "visible");
      svg.style.cursor = b && b.v >= 0.1 && clientY - rc.top >= barTop ? "pointer" : "";
      const inBest = best.some((q) => t >= q.a && t < q.b);
      let h = `<div class="t">${dayName(t)} · ${hhmm(Math.floor(t / 900) * 900)}${inBest ? ` · <span style="color:${T.low}">billigste Zeit</span>` : ""}</div>`;
      if (p) h += `<div class="r"><i><span class="sw" style="background:${T[p.lv]}"></span>Preis (${WEG_LV_NAME[p.lv]})</i><b>${this._fmt(p.v, 1)} ct</b></div>`;
      src.batteries.forEach((bt, i) => { h += `<div class="r"><i><span class="sw ln" style="background:${T.bats[i % T.bats.length]}"></span>${this._esc(bt.name)}</i><b>${t > now ? "–" : this._fmt(at(SOC[i], t), 0) + " %"}</b></div>`; });
      if (src.grid_import) h += `<div class="r"><i><span class="sw" style="border:1.6px solid ${T.bar}"></span>Bezug ${b ? hhmm(b.t) + "–" + hhmm(b.t + 3600) : ""}</i><b>${b ? this._fmt(b.v, 2) + " kWh" : "–"}</b></div>`;
      if (b && src.consumers.length) h += `<div class="t" style="margin:4px 0 0">Klick oder Tippen unten auf den Balken: Kauf und Verbraucher dieser Stunde</div>`;
      if (src.pv) { const v = at(PV, t); h += `<div class="r"><i><span class="sw" style="background:${T.pv}"></span>PV</i><b>${v == null ? "–" : this._fmt(v * 1000, 0) + " W"}</b></div>`; }
      tip.innerHTML = h; tip.style.display = "block";
      const tw = tip.offsetWidth; tip.style.left = (px + 16 + tw > rc.width ? px - 16 - tw : px + 16) + "px"; tip.style.top = Math.max(0, Math.min(clientY - rc.top - 20, rc.height - tip.offsetHeight)) + "px";
    };
    const hide = () => { tip.style.display = "none"; cross.setAttribute("visibility", "hidden"); };
    this._hideTip = hide;
    svg.addEventListener("mousemove", (e) => move(e.clientX, e.clientY));
    svg.addEventListener("touchmove", (e) => { const q = e.touches[0]; if (q) move(q.clientX, q.clientY); }, { passive: true });
    svg.addEventListener("mouseleave", hide); svg.addEventListener("touchend", hide);
  }

  // ---------- Eine Stunde im Detail: Kauf, Kosten, Verbraucher ----------
  async _openHour(b, xc, keep) {
    const src = this._src, hass = this._hass, host = this._chart;
    if (!src || !host) return;
    if (this._pop && this._pop.isConnected === false) this._pop = null;
    const tz = (hass.config && hass.config.time_zone) || undefined;
    const hh = (t) => new Date(t * 1000).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: tz });
    const day = new Date(b.t * 1000).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: tz });
    let pop = this._pop;
    if (!pop) {
      pop = document.createElement("div"); pop.className = "pop";
      pop.addEventListener("click", (e) => e.stopPropagation());
      this._pop = pop;
      if (!this._docClose) { this._docClose = () => this._closeHour(); this.shadowRoot.addEventListener("click", this._docClose); }
    }
    host.appendChild(pop);
    const W = host.clientWidth, pw = Math.min(300, W - 12);
    pop.style.left = Math.max(6, Math.min(W - pw - 6, xc - pw / 2)) + "px";
    this._popHour = b.t;
    const head = `<div class="ph"><b>${day} · ${hh(b.t)}–${hh(b.t + 3600)}${b.partial ? " (läuft)" : ""}</b><button title="Schließen">×</button></div>`;
    const wire = () => { pop.querySelector("button").onclick = () => this._closeHour(); };
    const key = b.t + (b.partial ? ":" + Math.floor(Date.now() / 300000) : "");
    this._hourCache = this._hourCache || {};
    let res = this._hourCache[key];
    if (!res) {
      if (!keep) { pop.innerHTML = head + `<div class="ps">Lade …</div>`; wire(); }
      res = await this._hourData(b);
      this._hourCache[key] = res;
    }
    if (this._popHour !== b.t || !this._pop) return;
    const T = this._T;
    // --- Kauf ---
    const buy = res.grid5 != null ? res.grid5 : b.v;
    const P = (this._data && this._data.P) || [];
    const priceAt = (t) => { for (const p of P) if (t >= p.t && t < p.t + p.d) return p.v; return null; };
    let cost = null;
    if (res.gridRows && res.gridRows.length) {
      cost = 0;
      for (const q of res.gridRows) { const pr = priceAt(q.t + 150); if (pr == null) { cost = null; break; } cost += q.v * pr / 100; }
    }
    if (cost == null) {
      const ps = P.filter((p) => p.t >= b.t && p.t < b.t + 3600);
      if (ps.length) cost = buy * ps.reduce((a, p) => a + p.v, 0) / ps.length / 100;
    }
    const cur = (hass.config && hass.config.currency) || "EUR";
    const money = (v) => v.toLocaleString("de-DE", { style: "currency", currency: cur, minimumFractionDigits: 2, maximumFractionDigits: 2 });
    // --- Energiebilanz der Stunde: wohin ging der Kauf ---
    const home = src.home_energy ? res[src.home_energy] : null;
    const bats = src.batteries.map((x, i) => ({ name: x.name, ch: x.power ? res["chg:" + x.power] : null, dis: x.power ? res["dis:" + x.power] : null, c: T.bats[i % T.bats.length] }));
    const charge = bats.reduce((a, x) => a + (x.ch || 0), 0), discharge = bats.reduce((a, x) => a + (x.dis || 0), 0);
    const pv = res.pv != null ? res.pv : 0;
    const hasBat = bats.some((x) => x.ch != null);
    let toHouse = null, toBat = 0, unknown = buy;
    if (home != null) {
      // PV und Akku decken das Haus zuerst, der Rest des Hauses kam aus dem Netz
      toHouse = Math.min(buy, Math.max(0, home - Math.min(pv, home) - discharge));
      unknown = buy - toHouse;
    }
    if (hasBat) { toBat = Math.min(unknown, charge); unknown -= toBat; }
    const rows = src.consumers.map((x) => ({ ...x, v: res[x.entity] || 0 }));
    const tops = rows.filter((x) => !x.parent && x.v >= 0.005).sort((a, z) => z.v - a.v);
    const sumTop = tops.reduce((a, x) => a + x.v, 0);
    const rest = src.unmeasured != null ? res[src.unmeasured] : home != null ? Math.max(0, home - sumTop) : null;
    const max = Math.max(0.001, buy, home || 0, ...tops.map((x) => x.v), rest || 0);
    const line = (name, v, cls, color) => `<div class="row ${cls || ""}"><span title="${this._esc(name)}">${this._esc(name)}</span>` +
      `<i style="width:${Math.max(2, v / max * 100)}%${color ? ";background:" + color : ""}"></i><b>${this._fmt(v, 2)}</b></div>`;
    let h = head + `<div class="ps buy">Gekauft <b>${this._fmt(buy, 2)} kWh</b>${cost != null ? ` · <b>≈ ${money(cost)}</b> (Ø ${this._fmt(buy > 0 ? cost * 100 / buy : 0, 1)} ct/kWh)` : ""}</div>`;
    if (cost != null) h += `<div class="note warn">Ungefähre Werte aus den Messungen in Home Assistant. Keine Abrechnung und nicht als Nachweis gegenüber dem Energieversorger geeignet.</div>`;
    if (res.__err) h += `<div class="note">Fehler: ${this._esc(res.__err)}</div>`;
    else {
      if (buy >= 0.005 && (toHouse != null || hasBat)) {
        h += `<div class="sec">Wohin ging der Kauf (aus der Energiebilanz)</div>`;
        if (toHouse != null && toHouse >= 0.005) h += line("ins Haus", toHouse);
        if (toBat >= 0.005) {
          h += line("in die Akkus", toBat);
          bats.filter((x) => (x.ch || 0) >= 0.005).sort((a, z) => z.ch - a.ch).forEach((x) => { h += line(x.name, toBat * x.ch / charge, "child", x.c); });
        }
        if (unknown >= 0.005) h += line("nicht zuordenbar", unknown, "rest");
      }
      if (src.consumers.length || home != null) h += `<div class="sec">Verbrauch im Haus (aus Netz, PV und Akku)${home != null ? ": " + this._fmt(home, 2) + " kWh" : ""}</div>`;
      if (!src.consumers.length) h += `<div class="note">Keine Verbraucher hinterlegt. Mit Wattrio kommen sie automatisch, sonst unter „Verbraucher“ Energiezähler eintragen.</div>`;
      tops.forEach((x) => {
        h += line(x.name, x.v);
        rows.filter((ch) => ch.parent === x.entity && ch.v >= 0.005).sort((a, z) => z.v - a.v).forEach((ch) => { h += line(ch.name, ch.v, "child"); });
      });
      if (rest != null && rest >= 0.005) h += line("nicht erfasst", rest, "rest");
      if (src.consumers.length && !tops.length && !(rest >= 0.005)) h += `<div class="note">In dieser Stunde wurde im Haus nichts gemessen.</div>`;
      h += `<div class="note">Werte in kWh${pv >= 0.005 || discharge >= 0.005 ? ` · PV ${this._fmt(pv, 2)} · aus Akkus ${this._fmt(discharge, 2)}` : ""}</div>`;
    }
    pop.innerHTML = h; wire();
  }

  // Messwerte einer Stunde: Kauf in 5-Minuten-Schritten (für die Kosten), PV und Akkus als
  // 5-Minuten-Mittel der Leistung, Verbraucher als Zählerzuwachs
  async _hourData(b) {
    const src = this._src, hass = this._hass;
    const res = {};
    const range = { start_time: new Date(b.t * 1000).toISOString(), end_time: new Date((b.t + 3600) * 1000).toISOString() };
    const toSec = (x) => { const n = typeof x === "number" ? x : Date.parse(x); return n > 1e11 ? n / 1000 : n; };
    const kwf = (id) => (hass.states[id]?.attributes.unit_of_measurement === "kW" ? 1 : 0.001);
    const pids = src.batteries.map((x) => x.power).filter(Boolean);
    const fids = pids.concat(src.pv ? [src.pv] : [], src.grid_import ? [src.grid_import] : []);
    if (fids.length) {
      try {
        const st = await hass.callWS({ type: "recorder/statistics_during_period", ...range, statistic_ids: fids, period: "5minute", types: ["mean", "change"] });
        for (const id of pids) {
          const r = (st && st[id]) || [];
          if (!r.length) continue;
          res["chg:" + id] = r.reduce((a, q) => a + Math.max(0, q.mean || 0) * kwf(id) / 12, 0);
          res["dis:" + id] = r.reduce((a, q) => a + Math.max(0, -(q.mean || 0)) * kwf(id) / 12, 0);
        }
        if (src.pv && st && st[src.pv] && st[src.pv].length) res.pv = st[src.pv].reduce((a, q) => a + Math.max(0, q.mean || 0) * kwf(src.pv) / 12, 0);
        const g = src.grid_import && st && st[src.grid_import];
        if (g && g.length) {
          res.gridRows = g.map((q) => ({ t: toSec(q.start), v: Math.max(0, q.change || 0) }));
          res.grid5 = res.gridRows.reduce((a, q) => a + q.v, 0);
        }
      } catch (e) { /* ohne 5-Minuten-Werte: Stundenwert und Stundenmittel des Preises */ }
    }
    const ids = src.consumers.map((x) => x.entity).concat(src.home_energy ? [src.home_energy] : [], src.unmeasured ? [src.unmeasured] : []);
    if (ids.length) {
      try {
        const st = await hass.callWS({ type: "recorder/statistics_during_period", ...range, statistic_ids: ids, period: b.partial ? "5minute" : "hour", types: ["change"] });
        for (const id of ids) res[id] = ((st && st[id]) || []).reduce((a, q) => a + Math.max(0, q.change || 0), 0);
      } catch (e) { res.__err = (e && e.message) || String(e); }
    }
    return res;
  }

  _closeHour() { if (this._pop) { this._pop.remove(); this._pop = null; } this._popHour = null; }

  _fmt(v, d = 1) { return v == null || !isFinite(v) ? "–" : Number(v).toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d }); }
  _el(tag, attrs, parent) {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  _txt(parent, x, y, s, attrs = {}) { const e = this._el("text", { x, y, ...attrs }, parent); e.textContent = s; return e; }
}

if (!customElements.get(WEG_TAG)) customElements.define(WEG_TAG, WattrioEnergyGraphCard);
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === WEG_TAG)) {
  window.customCards.push({ type: WEG_TAG, name: "Wattrio Energy Graph", description: "Strompreise, Akkus, Netzbezug und PV in einem Grafen – übernimmt die Werte aus Wattrio Energiefluss", preview: false });
}
console.info(`%c WATTRIO ENERGY GRAPH %c ${WEG_VERSION} `, "background:#3ee08f;color:#0b2a47;font-weight:600", "background:#0b2a47;color:#eaf6ff");

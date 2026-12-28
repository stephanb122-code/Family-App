/*
 * Family App – eigene Oberfläche für Home Assistant (Panel)
 * Version 0.1.0 – Seite „Zuhause“ (Licht je Raum, Heizung, Alles aus)
 *
 * Bewusst ohne Build-Schritt und ohne Bibliotheken: läuft so, wie es ist,
 * auch in Safari 17 (iPad 6). Enthält keine persönlichen Daten – alle Namen,
 * Räume und Geräte kommen zur Laufzeit aus Home Assistant.
 */

const VERSION = "0.32.0";

/* ---------- Farben: zentrale Stelle für das Farbkonzept „Nordisch“ ---------- */
const FAM_ICON = '<svg viewBox="0 0 30 30" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="11.6" cy="9.5" r="2.2"/><path d="M8 20.5v-1.3a3.6 3.6 0 0 1 7.2 0v1.3"/><circle cx="18.4" cy="9.5" r="2.2"/><path d="M14.8 20.5v-1.3a3.6 3.6 0 0 1 7.2 0v1.3"/><circle cx="6.3" cy="14" r="1.5"/><path d="M3.9 21v-.6a2.4 2.4 0 0 1 3.4-2.2"/><circle cx="23.7" cy="14" r="1.5"/><path d="M26.1 21v-.6a2.4 2.4 0 0 0-3.4-2.2"/></g></svg>';

const THEME_CSS = `
  :host {
    --fa-bg: #f3f5f8;
    --fa-card: #ffffff;
    --fa-ink: #16202c;
    --fa-mute: #56616f;
    --fa-line: #e6eaf0;
    --fa-accent: #34558b;
    --fa-accent-soft: #d9e3f3;
    --fa-on: #f1e7d3;
    --fa-on-ink: #7a5a22;
    --fa-btn: #e9edf3;
    --fa-info: #e5ecf6;
  }
  @media (prefers-color-scheme: dark) {
    :host {
      --fa-bg: #0f141b;
      --fa-card: #18202b;
      --fa-ink: #e8edf3;
      --fa-mute: #9aa6b4;
      --fa-line: #253040;
      --fa-accent: #93b4ec;
      --fa-accent-soft: #24344d;
      --fa-on: #3a3324;
      --fa-on-ink: #e6cf9f;
      --fa-btn: #232d3a;
      --fa-info: #1c2736;
    }
  }
`;

const BASE_CSS = `
  :host { display:block; min-height:var(--fa-min-h, 100vh); background:var(--fa-bg); color:var(--fa-ink);
    -webkit-tap-highlight-color: transparent; }
  * { box-sizing:border-box; }
  button { font:inherit; color:inherit; cursor:pointer; }
  .app { display:flex; min-height:100vh; }
  .ios { font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif; }
  .md  { font-family: Roboto, "Google Sans", "Segoe UI", sans-serif; }

  /* Navigation */
  .nav { flex:none; display:flex; }
  .nav button { border:0; background:none; display:flex; align-items:center; color:var(--fa-mute); }
  .nav button[aria-current="page"] { color:var(--fa-accent); font-weight:600; }
  .nav button[disabled] { opacity:.45; cursor:default; }
  .nav svg { width:22px; height:22px; flex:none; }

  /* Seitenleiste auf breiten Bildschirmen fest: bleibt beim Scrollen stehen (0.16.1) */
  .wide .nav { position:sticky; top:0; align-self:flex-start; height:100vh; overflow-y:auto; z-index:3; }

  .wide .nav.md-rail { flex-direction:column; width:84px; padding:16px 0; gap:6px; align-items:center; background:var(--fa-card); }
  .wide .nav.md-rail button { flex-direction:column; gap:4px; font-size:12px; padding:4px 0; width:72px; }
  .wide .nav.md-rail button .pill { padding:4px 16px; border-radius:16px; display:flex; }
  .wide .nav.md-rail button[aria-current="page"] .pill { background:var(--fa-accent-soft); }

  .wide .nav.ios-side { flex-direction:column; width:240px; padding:24px 14px; gap:2px; background:var(--fa-card); border-right:1px solid var(--fa-line); }
  .wide .nav.ios-side .title { font-size:22px; font-weight:700; padding:0 10px 14px; }
  .wide .nav.ios-side button { gap:12px; font-size:16px; padding:9px 10px; border-radius:10px; text-align:left; }
  .wide .nav.ios-side button[aria-current="page"] { background:var(--fa-accent); color:#fff; }
  @media (prefers-color-scheme: dark) { .wide .nav.ios-side button[aria-current="page"] { color:#0f141b; } }

  .list a.row { color:inherit; text-decoration:none; }
  .wide .nav.rail { flex-direction:column; width:68px; padding:14px 0 16px; gap:4px; align-items:center; background:var(--fa-card); border-right:1px solid var(--fa-line); }
  .wide .nav.rail button { width:56px; justify-content:center; padding:2px 0; }
  .wide .nav.rail .pill { position:relative; display:flex; padding:9px 14px; border-radius:16px; }
  .wide .nav.rail button[aria-current="page"] .pill { background:var(--fa-accent-soft); }
  .wide .nav.rail button:hover .pill { background:color-mix(in srgb, var(--fa-accent) 8%, transparent); }
  .wide .nav.rail button[aria-current="page"]:hover .pill { background:var(--fa-accent-soft); }
  .wide .nav.rail .rl { display:none; }
  .wide .nav.rail .rtog { margin-bottom:6px; }
  .wide .nav.rail .rtog .pill { padding:6px 14px; color:var(--fa-mute); }
  .wide .nav.rail.open { width:220px; align-items:stretch; padding-left:10px; padding-right:10px; }
  .wide .nav.rail.open button { width:auto; justify-content:flex-start; gap:12px; padding:2px 0; }
  .wide .nav.rail.open .rl { display:block; font-size:15px; color:var(--fa-ink); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .wide .nav.rail.open button[aria-current="page"] .rl { color:var(--fa-accent); font-weight:650; }
  .wide .nav.rail.open .rsep { width:auto; margin:8px 6px; }
  .wide .nav.rail.open .rtog { align-self:flex-end; }
  .ruser { display:flex; align-items:center; gap:10px; }
  .wide .nav.rail .uchip, .wide .nav.rail.open .uchip { width:40px; height:40px; padding:0; justify-content:center; flex:none; }
  .wide .nav.rail.open .ruser { padding:0 6px; }
  .ruser .rl small { display:block; font-size:11px; color:var(--fa-mute); }
  .rsep { width:28px; height:1px; background:var(--fa-line); margin:8px 0; flex:none; }
  .rgrow { flex:1; min-height:12px; }
  .rbadge { position:absolute; top:2px; right:6px; min-width:16px; height:16px; border-radius:8px; background:#e9a23b; color:#fff; font:700 10px/16px system-ui, sans-serif; font-style:normal; text-align:center; padding:0 3px; box-sizing:border-box; }
  .rdot { position:absolute; top:5px; right:9px; width:9px; height:9px; border-radius:50%; border:2px solid var(--fa-card); }
  .rdot.bad { background:#d64545; } .rdot.warn { background:#e9a23b; }
  .uchip { width:40px; height:40px; border-radius:50%; border:0; background:var(--pc); color:#fff; font:700 16px/40px system-ui, sans-serif; display:inline-flex; align-items:center; justify-content:center; padding:0; flex:none; cursor:pointer; }
  .uchip svg { width:20px; height:20px; }
  .nav .uchip, .nav .uchip:hover { background:var(--pc); color:#fff; }
  .wide .nav.rail .uchip { width:40px; }
  .uchip.big { width:52px; height:52px; font-size:21px; cursor:default; }
  .urow { display:flex; align-items:center; gap:14px; margin:6px 0 18px; } .urow .n { font-size:17px; font-weight:650; } .urow .s { color:var(--fa-mute); font-size:13px; }
  .narrow .app { flex-direction:column; }
  .narrow .nav { position:fixed; left:0; right:0; bottom:0; z-index:5; justify-content:space-around;
    background:var(--fa-card); border-top:1px solid var(--fa-line);
    padding:6px 4px calc(6px + env(safe-area-inset-bottom)); }
  .narrow .nav .title { display:none; }
  .narrow .nav button { flex-direction:column; gap:3px; font-size:11px; padding:4px 6px; min-width:56px; }
  .narrow .md .nav button .pill { padding:3px 16px; border-radius:16px; display:flex; }
  .narrow .md .nav button[aria-current="page"] .pill { background:var(--fa-accent-soft); }

  /* Inhalt */
  main { flex:1; min-width:0; padding:24px 28px 40px; }
  .narrow main { padding:18px 16px 96px; }
  header { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap; margin-bottom:18px; }
  h1 { margin:0; font-size:30px; font-weight:700; letter-spacing:-.01em; }
  .md h1 { font-weight:500; }
  .sub { color:var(--fa-mute); font-size:14px; margin-top:2px; }
  .chips { display:flex; gap:8px; flex-wrap:wrap; align-items:center; }
  .chip { background:var(--fa-card); border-radius:16px; padding:6px 12px; font-size:13px; }
  .chip.away { color:var(--fa-mute); }
  .alloff { border:0; border-radius:16px; padding:7px 14px; font-size:13px; font-weight:600;
    background:var(--fa-ink); color:var(--fa-bg); }
  .ios .alloff { background:var(--fa-card); color:#c0392b; }

  .cols { display:grid; grid-template-columns: minmax(0,1.55fr) minmax(0,1fr); gap:24px; align-items:start; }
  .narrow .cols { grid-template-columns: minmax(0,1fr); }
  h2 { margin:0 0 10px; font-size:17px; font-weight:600; display:flex; justify-content:space-between; align-items:baseline; }
  .ios h2 { font-size:13px; text-transform:uppercase; letter-spacing:.04em; color:var(--fa-mute); font-weight:600; }

  .tiles { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:10px; }
  .narrow .tiles { grid-template-columns:repeat(2, minmax(0,1fr)); }
  .tile { border:0; text-align:left; background:var(--fa-card); border-radius:14px; padding:14px 16px;
    min-height:72px; display:flex; flex-direction:column; justify-content:center; gap:3px; transition:background .15s; }
  .md .tile { border-radius:16px; }
  .tile.on { background:var(--fa-on); }
  .tile .n { font-size:15px; font-weight:600; }
  .tile .s { font-size:13px; color:var(--fa-mute); }
  .tile.on .s { color:var(--fa-on-ink); }
  .tile.busy { opacity:.6; }
  .hint { color:var(--fa-mute); font-size:12px; margin-top:10px; }

  .list { background:var(--fa-card); border-radius:14px; overflow:hidden; }
  .row { display:flex; align-items:center; gap:10px; padding:12px 14px; border-top:1px solid var(--fa-line); }
  .row:first-child { border-top:0; }
  .row .t { flex:1; min-width:0; }
  .row .n { font-size:15px; font-weight:600; }
  .row .s { font-size:12px; color:var(--fa-mute); }
  .step { width:40px; height:40px; border-radius:50%; border:0; background:var(--fa-btn); font-size:20px; line-height:1;
    display:flex; align-items:center; justify-content:center; }
  .ios .step { color:var(--fa-accent); }
  .val { width:62px; text-align:center; font-size:18px; font-weight:600; font-variant-numeric:tabular-nums; }
  .info { margin-top:12px; background:var(--fa-info); border-radius:12px; padding:10px 14px; font-size:13px; color:var(--fa-mute); }
  .empty { color:var(--fa-mute); font-size:14px; padding:14px; }
  .modes { margin-top:20px; }
  .modes .info { margin:0 0 10px; }
  .ver { color:var(--fa-mute); font-size:11px; margin-top:28px; opacity:.7; }
  /* Heute */
  .datehead { font-size:13px; font-weight:600; color:var(--fa-mute); text-transform:uppercase; letter-spacing:.04em; }
  .md .datehead { text-transform:none; letter-spacing:0; font-size:14px; font-weight:400; }
  .dayhead { align-items:flex-end; flex-wrap:nowrap; }
  .daynav { display:flex; gap:8px; align-items:center; flex:none; }
  .arrow { width:40px; height:40px; border-radius:50%; border:0; background:var(--fa-card); font-size:24px; line-height:1;
    display:flex; align-items:center; justify-content:center; padding-bottom:3px; }
  .ios .arrow { color:var(--fa-accent); }
  .md .arrow { background:var(--fa-btn); }
  .todaybtn { border:0; border-radius:16px; padding:8px 14px; font-size:14px; font-weight:600; background:var(--fa-accent); color:#fff; }
  @media (prefers-color-scheme: dark) { .todaybtn { color:#0f141b; } }
  /* Assistent */
  .uplrow { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:10px; margin-bottom:14px; max-width:720px; }
  .form [hidden] { display:none !important; }
  /* Zuhause (Fokussiert) */
  .zhead { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:14px; flex-wrap:nowrap; }
  .zhead h1 { margin:0; }
  .zstatus { display:flex; align-items:center; gap:12px; flex:none; }
  .wide .zstatus { background:var(--fa-card); border-radius:999px; padding:5px 14px 5px 18px; }
  .zwho { border:0; background:transparent; padding:0 0 0 6px; display:flex; align-items:center; gap:8px; color:var(--fa-ink); cursor:pointer; }
  .zwho .zn { font-size:14px; font-weight:600; color:var(--fa-mute); }
  .zc { border-radius:50%; box-sizing:border-box; display:flex; align-items:center; justify-content:center; font-weight:700; margin-left:-11px; flex:none; letter-spacing:-.4px; box-shadow:0 0 0 2px var(--fa-bg); }
  .wide .zstatus .zc { box-shadow:0 0 0 2px var(--fa-card); }
  .zwho .zc:first-child { margin-left:0; }
  .zwholist .zc, .zc.big { margin-left:0; }
  .zc.zcv { width:38px; height:38px; background:var(--fa-btn); color:var(--fa-accent); }
  .zc svg, .zhint svg, .zscene svg, .alloff svg, .zvcard svg { width:20px; height:20px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; flex:none; }
  .zdiv { width:1px; height:28px; background:var(--fa-line); }
  .zvac { border:0; background:transparent; padding:0; display:flex; flex-direction:column; align-items:center; gap:2px; font-size:11px; font-weight:600; color:var(--fa-mute); cursor:pointer; }
  .sw.small { width:38px; height:22px; border-radius:11px; display:block; }
  .sw.small::after { top:3px; left:3px; width:16px; height:16px; }
  .sw.small.on::after { left:19px; }
  .zhint { display:flex; align-items:center; gap:10px; background:#fff7e8; color:#5a4520; border-radius:16px; padding:10px 12px 10px 14px; font-size:13px; margin-bottom:14px; }
  .zhint span { flex:1; } .zhint svg { color:#a8731f; }
  .zhint button { border:0; background:#fff; color:#5a4520; border-radius:999px; padding:8px 14px; font-weight:650; font-size:13px; cursor:pointer; }
  @media (prefers-color-scheme: dark) { .zhint { background:#3a3324; color:#e6cf9f; } .zhint svg { color:#e6cf9f; } .zhint button { background:#4a412e; color:#f1e7d3; } }
  .zcols { display:grid; grid-template-columns:minmax(0,1fr) 340px; gap:28px; align-items:start; }
  .zcols.urlaub { grid-template-columns:400px minmax(0,1fr); }
  .narrow .zcols, .narrow .zcols.urlaub { grid-template-columns:minmax(0,1fr); gap:18px; }
  .zmain, .zside { display:flex; flex-direction:column; gap:18px; min-width:0; }
  .zscenes { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px; }
  .zscene { border:0; border-radius:20px; background:var(--fa-card); color:var(--fa-ink); height:84px; padding:14px 12px; display:flex; flex-direction:column; justify-content:space-between; align-items:flex-start; text-align:left; font-size:14px; font-weight:650; cursor:pointer; }
  .wide .zscene { height:92px; font-size:17px; padding:16px 18px; }
  .zscene.on { background:var(--fa-accent); color:#fff; }
  .zsh { display:flex; align-items:center; justify-content:space-between; margin-bottom:10px; }
  .zsh h2 { margin:0; } .zsh h2 small { font-size:14px; font-weight:500; color:var(--fa-mute); }
  .zsmall { font-size:12px; color:var(--fa-mute); }
  .alloff { border:0; background:var(--fa-ink); color:var(--fa-bg); border-radius:999px; padding:9px 16px; font-size:14px; font-weight:600; display:flex; align-items:center; gap:6px; cursor:pointer; }
  .alloff svg { width:16px; height:16px; stroke-width:2; }
  .zl { min-height:70px; justify-content:space-between; padding:12px 14px 10px; }
  .zl-top { display:flex; justify-content:space-between; align-items:center; gap:6px; width:100%; }
  .zbar { display:block; width:100%; height:5px; border-radius:3px; background:var(--fa-btn); overflow:hidden; }
  .zbar span { display:block; height:100%; background:#c4923a; border-radius:3px; }
  .tile.dead { opacity:.6; }
  .linkbtn.inline { display:inline; padding:0; font-size:12px; }
  .zheats { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
  .zheat { background:var(--fa-card); border-radius:16px; padding:10px 12px; display:flex; flex-direction:column; gap:6px; }
  .zh-t { display:flex; flex-direction:column; } .zh-t b { font-size:14px; font-weight:650; } .zh-t span { font-size:12px; color:var(--fa-mute); }
  .zh-c { display:flex; align-items:center; justify-content:space-between; }
  .zh-v { font-size:19px; font-weight:700; font-variant-numeric:tabular-nums; }
  .zheat .step { width:36px; height:36px; font-size:19px; }
  .zheats.compact { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .zheat.compact { flex-direction:row; align-items:center; gap:8px; padding:8px 10px 8px 14px; }
  .zheat.compact .zh-t { flex:1; min-width:0; }
  .zheat.compact .zh-c { gap:6px; } .zheat.compact .zh-v { font-size:16px; min-width:44px; text-align:center; }
  .narrow .zheats.compact { grid-template-columns:minmax(0,1fr); gap:6px; }
  .zminis { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
  .zmini { border:0; border-radius:12px; background:var(--fa-card); color:var(--fa-ink); height:46px; padding:0 10px; display:flex; align-items:center; gap:7px; font-size:13px; font-weight:600; text-align:left; cursor:pointer; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
  .zmini i { width:8px; height:8px; border-radius:50%; background:var(--fa-line); flex:none; }
  .zmini.on { background:var(--fa-on); color:var(--fa-on-ink); } .zmini.on i { background:#c4923a; }
  .zmini.dead { opacity:.55; }
  .zvcard { background:var(--fa-accent); color:#fff; border-radius:22px; padding:16px 18px; }
  .zvc-top { display:flex; align-items:center; gap:12px; font-size:19px; } .zvc-top b { flex:1; }
  .zvcard p { margin:10px 0 0; font-size:14px; line-height:1.4; opacity:.9; }
  .zvcard .sw.on { background:#9fc2f5; }
  .zdot { width:10px; height:10px; border-radius:50%; background:#b8c1cc; flex:none; } .zdot.ok { background:#3f8f5a; } .zdot.warn { background:#d39a2c; } .zdot.bad { background:#c0392b; }
  .zrow { width:100%; border:0; background:transparent; text-align:left; color:inherit; font:inherit; cursor:pointer; }
  .chev { color:var(--fa-mute); }
  .zcams { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
  .zcam { margin:0; display:flex; flex-direction:column; gap:4px; }
  .zcam img, .zcam-off { width:100%; aspect-ratio:4/3; object-fit:cover; border-radius:14px; background:var(--fa-btn); }
  .zcam-off { display:flex; align-items:center; justify-content:center; font-size:12px; color:var(--fa-mute); }
  .zcam figcaption { font-size:12px; color:var(--fa-mute); }
  .zstate { background:#e6f2ea; color:#245c37; border-radius:14px; padding:10px 14px; font-size:13px; margin-bottom:12px; }
  .zstate.empty { background:var(--fa-info); color:var(--fa-mute); }
  @media (prefers-color-scheme: dark) { .zstate { background:#1f3527; color:#a9d8b8; } }
  .zst { font-weight:500; color:var(--fa-mute); } .zst.here { color:#2f7a48; }
  .zauto { font-size:11px; color:var(--fa-mute); flex:none; }
  .sheet .list + .list { margin-top:12px; }

  .evbtn { cursor:pointer; }
  .unreach { color:#d39a2c; font-weight:700; }
  .tile.dead { opacity:.6; }
  .row.lamp.dead .n { color:var(--fa-mute); }
  button.ev { width:100%; border:0; border-top:1px solid var(--fa-line); text-align:left; font:inherit; color:inherit; background:transparent; }
  .evd { display:flex; flex-direction:column; gap:10px; border-left:4px solid var(--pc); padding:4px 0 4px 14px; margin-bottom:16px; }
  .evd-row { display:flex; gap:10px; align-items:flex-start; font-size:15px; }
  .evd-row a { color:var(--fa-accent); }
  .evd-ic { width:22px; flex:0 0 22px; text-align:center; }
  .evd-note { background:var(--fa-card); border-radius:12px; padding:10px 12px; font-size:14px; color:var(--fa-mute); line-height:1.45; }
  .evd-btns .actbtn { flex:1; }
  .evd-hint { margin-top:8px; font-size:13px; color:var(--fa-mute); }
  .form textarea { font:inherit; font-size:16px; color:var(--fa-ink); background:var(--fa-card); border:1px solid var(--fa-line); border-radius:10px; padding:10px 12px; resize:vertical; }
  .txtbox { display:flex; gap:10px; align-items:stretch; max-width:720px; margin-bottom:14px; }
  .txtbox textarea { flex:1; min-width:0; border:1px solid var(--fa-line); border-radius:14px; padding:12px 14px; font:inherit; font-size:15px; background:var(--fa-card); color:inherit; resize:vertical; min-height:52px; }
  .txtbox .uplbtn { flex:0 0 auto; padding:0 18px; }
  /* Heute (0.16) */
  .hhead { align-items:center; margin-bottom:14px; }
  .hhead h1 { line-height:1.1; }
  .hright { display:flex; align-items:center; gap:8px; }
  .hcircles { border:0; background:none; padding:0 0 0 7px; display:flex; align-items:center; min-height:44px; }
  .hdot { width:30px; height:30px; border-radius:50%; color:#fff; display:inline-flex; align-items:center; justify-content:center; font-size:13px; font-weight:700; flex:none; }
  .hdot.sm { font-size:10px; letter-spacing:-.2px; }
  .hdot.ov { margin-left:-4px; box-shadow:0 0 0 2px var(--fa-bg); }
  .hfx { margin-left:6px; font-size:18px; color:var(--fa-mute); }
  .hdiv { width:1px; height:28px; background:var(--fa-line); }
  .hgrid { display:grid; grid-template-columns:minmax(0,1fr); gap:18px; }
  .wide .hgrid { grid-template-columns:minmax(0,1fr) minmax(0,1.15fr); align-items:start; gap:24px; }
  .hcol { display:flex; flex-direction:column; gap:18px; min-width:0; }
  .hcol h2 { margin:0 0 8px; }
  .hwx { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
  .hwxbox { background:var(--fa-card); border-radius:16px; padding:10px 12px; display:flex; align-items:center; gap:10px; min-width:0; }
  .hwxbox svg { width:28px; height:28px; flex:none; fill:none; stroke:var(--fa-accent); stroke-width:1.6; stroke-linecap:round; stroke-linejoin:round; }
  .hwxbox .s { font-size:12px; color:var(--fa-mute); }
  .hwxbox .v { display:flex; align-items:baseline; gap:6px; white-space:nowrap; }
  .hwxbox .v b { font-size:20px; }
  .hwxbox .v span { font-size:12px; color:var(--fa-mute); overflow:hidden; text-overflow:ellipsis; }
  .hlist { background:var(--fa-card); border-radius:18px; overflow:hidden; }
  .hpack, .hev { width:100%; border:0; background:none; text-align:left; display:flex; align-items:center; gap:12px; padding:11px 14px; border-top:1px solid var(--fa-line); color:inherit; min-height:56px; }
  .hlist > :first-child { border-top:0; }
  .hpack .t, .hev .t { flex:1; min-width:0; display:flex; flex-direction:column; }
  .hpack b, .hev b { font-size:15px; font-weight:650; }
  .hpack .s, .hev .s { font-size:12px; color:var(--fa-mute); }
  .hbox { width:24px; height:24px; border-radius:7px; border:2px solid var(--pc); flex:none; display:flex; align-items:center; justify-content:center; }
  .hbox svg { width:16px; height:16px; fill:none; stroke:#fff; stroke-width:3; stroke-linecap:round; stroke-linejoin:round; }
  .hpack.done .hbox { background:var(--pc); }
  .hpack.done .t { text-decoration:line-through; opacity:.5; }
  .hpack.done .hdot { opacity:.5; }
  .ht { width:48px; flex:none; font-size:14px; font-weight:700; font-variant-numeric:tabular-nums; display:flex; flex-direction:column; }
  .ht small { font-size:11px; font-weight:500; color:var(--fa-mute); }
  .ht.all { font-size:12px; color:var(--fa-mute); line-height:1.2; }
  .hbar { width:4px; align-self:stretch; border-radius:2px; flex:none; }
  .hev.past { opacity:.55; }
  .hsep { height:1px; background:var(--fa-line); }
  .hnow { display:flex; align-items:center; gap:8px; padding:2px 14px; }
  .hnow span { font-size:11px; font-weight:700; color:#c0392b; }
  .hnow i { flex:1; height:2px; background:#e8a49c; border-radius:1px; }
  .hfab { position:fixed; right:20px; bottom:calc(var(--fa-navh, 66px) + 18px); z-index:6; width:60px; height:60px; border-radius:20px; border:0; background:var(--fa-accent); box-shadow:0 6px 18px rgba(30,50,90,.28); display:flex; align-items:center; justify-content:center; }
  .wide .hfab { bottom:28px; right:28px; }
  .hfab svg { width:28px; height:28px; fill:none; stroke:#fff; stroke-width:2.2; stroke-linecap:round; }
  .hfrow { width:100%; border:0; background:none; text-align:left; display:flex; align-items:center; gap:12px; color:inherit; }
  .hfrow.sel { font-weight:700; }
  .nanpick { display:flex; flex-wrap:wrap; gap:8px; }
  .pksearch { width:100%; box-sizing:border-box; border:1px solid var(--fa-line); background:var(--fa-card); color:var(--fa-ink); border-radius:12px; padding:11px 14px; font:inherit; font-size:15px; margin:0 0 14px; }
  .pkn { color:var(--fa-mute); font-size:13px; margin:0 0 8px; }
  .pkrow .pkic { width:28px; text-align:center; font-size:18px; flex:none; }
  .pkrow.done { opacity:.6; }
  .pkchip { border:1.5px solid var(--pc); background:transparent; color:var(--pc); border-radius:999px; padding:7px 14px; font:inherit; font-weight:650; }
  .pkchip.sel { background:var(--pc); color:#fff; }
  .pkvl { display:flex; flex-direction:column; gap:6px; font-size:13px; }
  .pkv { display:grid; grid-template-columns:96px 1fr; gap:8px; } .pkv span:first-child { color:var(--fa-mute); }
  .nanchip { position:relative; }
  .nanchip input { position:absolute; opacity:0; pointer-events:none; }
  .nanchip span { display:inline-block; border:1.5px solid var(--pc); color:var(--pc); border-radius:999px; padding:8px 16px; font-weight:650; font-size:15px; cursor:pointer; }
  .nanchip input:checked + span { background:var(--pc); color:#fff; }
  .nanchip input:focus-visible + span { outline:2px solid var(--fa-accent); outline-offset:2px; }
  .nanact { display:flex; gap:8px; justify-content:center; flex-wrap:wrap; }
  .nanact .cbtn { width:auto; padding:0 14px; }
  .nanact .cbtn.danger { color:#b3261e; }
  .hdot.fam svg { width:100%; height:100%; display:block; }
  .hfbox { width:22px; height:22px; border-radius:6px; border:2px solid var(--fa-line); flex:none; display:flex; align-items:center; justify-content:center; }
  .hfbox.on { background:var(--fa-accent); border-color:var(--fa-accent); }
  .hfbox svg { width:15px; height:15px; fill:none; stroke:#fff; stroke-width:3; stroke-linecap:round; stroke-linejoin:round; }
  @media (prefers-color-scheme: dark) { .hfbox svg { stroke:#0f141b; } }
  .hpage { padding-bottom:80px; }
  @media (prefers-color-scheme: dark) { .hfab svg, .hbox svg { stroke:#0f141b; } .hdot { color:#0f141b; } }
  .ccard.tt { gap:10px; }
  .tthead { display:flex; align-items:center; gap:10px; }
  .tthead .t { flex:1; min-width:0; display:flex; flex-direction:column; }
  .ttbadge { width:30px; height:30px; border-radius:50%; color:#fff; font-size:10px; font-weight:700; display:flex; align-items:center; justify-content:center; flex:none; }
  .ttgrid { display:flex; flex-direction:column; gap:6px; }
  .ttrow { display:flex; gap:8px; align-items:flex-start; }
  .ttrow > b { width:24px; flex:none; font-size:13px; padding-top:4px; }
  .ttl { display:flex; flex-wrap:wrap; gap:5px; min-width:0; }
  .ttc { background:var(--fa-bg); border-radius:8px; padding:4px 7px; font-size:12px; }
  .ttc i { font-style:normal; color:var(--fa-mute); margin-right:4px; font-variant-numeric:tabular-nums; }
  .ttc em { font-style:normal; font-weight:700; color:var(--fa-accent); }
  .ttc.miss { outline:1px dashed #c0392b; }
  .ttnote { font-size:13px; background:#fff7e8; color:#5a4520; border-radius:10px; padding:7px 10px; }
  @media (prefers-color-scheme: dark) { .ttnote { background:#3a3324; color:#e6cf9f; } .ttbadge { color:#0f141b; } }
  /* Assistent als Chat */
  main.pa { padding-bottom:0; }
  .narrow main.pa { padding-bottom:0; }
  .chat { display:grid; grid-template-columns:minmax(0,1fr); gap:28px; align-items:start; }
  .wide .chat { grid-template-columns:minmax(0,680px) 320px; justify-content:center; }
  @media (max-width: 1080px) { .wide .chat { grid-template-columns:minmax(0,680px); } .wide .chat .caside { display:none; } }
  .ccol { display:flex; flex-direction:column; min-width:0; min-height:calc(100vh - 150px); }
  .chead { margin-bottom:4px; align-items:center; }
  .cchip { border:0; background:var(--fa-accent-soft); color:var(--fa-accent); border-radius:999px; padding:7px 12px; font-size:13px; font-weight:700; }
  .cthread { flex:1; display:flex; flex-direction:column; justify-content:flex-end; gap:10px; padding:6px 0 12px; }
  .cday { align-self:center; font-size:12px; color:var(--fa-mute); margin:8px 0 0; }
  .cmore { align-self:center; border:0; background:var(--fa-btn); border-radius:14px; padding:6px 12px; font-size:13px; }
  .cme { align-self:flex-end; display:flex; flex-direction:column; align-items:flex-end; gap:4px; max-width:84%; }
  .cmeta { font-size:11px; color:var(--fa-mute); }
  .cbub { border-radius:18px; padding:10px 14px; font-size:15px; line-height:1.4; white-space:pre-wrap; overflow-wrap:anywhere; }
  .cbub.me { background:var(--fa-accent); color:#fff; border-radius:18px 18px 4px 18px; }
  .cbub.bot { background:var(--fa-card); border-radius:18px 18px 18px 4px; }
  .cbub.err { background:#fbe9e7; color:#8c1d18; }
  .cbub.pend, .cimg.pend, .cfile.pend { opacity:.7; }
  .cmailh { font-weight:700; font-size:13px; margin-bottom:2px; }
  .cmailt { font-size:13px; opacity:.9; margin-top:2px; }
  .cimg { border:0; padding:0; background:var(--fa-btn); border-radius:16px 16px 4px 16px; overflow:hidden; width:170px; height:124px; display:flex; align-items:center; justify-content:center; font-size:13px; color:var(--fa-mute); }
  .cimg img { width:100%; height:100%; object-fit:cover; display:block; }
  .cfile { border:0; background:var(--fa-card); border-radius:16px 16px 4px 16px; padding:12px 14px; font-size:14px; font-weight:600; display:flex; gap:8px; align-items:center; max-width:100%; text-align:left; overflow-wrap:anywhere; }
  .cbot { align-self:stretch; display:flex; flex-direction:column; gap:8px; max-width:560px; }
  .cbotrow { display:flex; gap:8px; align-items:flex-end; }
  .cav { width:28px; height:28px; border-radius:50%; background:var(--fa-accent); color:#fff; flex:none; display:flex; align-items:center; justify-content:center; }
  .cav svg { width:16px; height:16px; }
  .ccards { margin-left:36px; display:flex; flex-direction:column; gap:8px; }
  .ccard { background:var(--fa-card); border-radius:16px; padding:12px; display:flex; flex-direction:column; gap:10px; }
  .ctop { display:flex; gap:12px; align-items:center; }
  .cdate { width:48px; border-radius:10px; background:var(--fa-accent-soft); color:var(--fa-accent); display:flex; flex-direction:column; align-items:center; padding:5px 0; flex:none; line-height:1.15; }
  .cdate small { font-size:11px; font-weight:600; }
  .cdate b { font-size:19px; }
  .ccard .t, .cdone .t { flex:1; min-width:0; display:flex; flex-direction:column; }
  .ccard b, .cdone b { font-size:15px; font-weight:650; }
  .ccard .s, .cdone .s { font-size:13px; color:var(--fa-mute); }
  .ccard .x { font-size:12px; color:var(--fa-mute); }
  .cbtns { display:flex; gap:8px; }
  .cbtns .actbtn { flex:1; border-radius:12px; padding:10px; }
  .ccard.task { flex-direction:row; align-items:center; gap:10px; }
  .cbox { width:24px; height:24px; border-radius:7px; border:2px solid var(--fa-accent); flex:none; }
  .cbtn { border:0; width:40px; height:40px; border-radius:12px; background:var(--fa-btn); color:var(--fa-mute); flex:none; font-size:15px; }
  .cbtn.ok { background:var(--fa-accent-soft); color:var(--fa-accent); font-weight:700; }
  .cdone { background:var(--fa-card); border-radius:16px; padding:10px 12px; display:flex; gap:12px; align-items:center; }
  .cdone .bar, .crow .bar { width:4px; align-self:stretch; min-height:30px; border-radius:2px; background:var(--pc); flex:none; }
  .cdone .st { font-size:12px; color:#1f7a4d; margin-top:1px; }
  .cdone.verworfen, .cdone.ersetzt, .cdone.weg { opacity:.6; }
  .cdone.verworfen b { text-decoration:line-through; }
  .cdone.verworfen .st, .cdone.ersetzt .st, .cdone.weg .st { color:var(--fa-mute); }
  .typing { color:var(--fa-mute); }
  .typing i { display:inline-block; width:6px; height:6px; border-radius:50%; background:var(--fa-mute); margin-right:3px; animation:fadot 1.2s infinite ease-in-out; }
  .typing i:nth-child(2) { animation-delay:.2s; }
  .typing i:nth-child(3) { animation-delay:.4s; }
  @keyframes fadot { 0%,80%,100% { opacity:.25; } 40% { opacity:1; } }
  .cwrap { position:sticky; bottom:0; z-index:4; background:var(--fa-bg); padding:8px 0 14px; }
  .narrow .cwrap { bottom:var(--fa-navh, 66px); margin:0 -16px; padding:8px 10px; background:var(--fa-card); border-top:1px solid var(--fa-line); }
  .ccomp { display:flex; gap:4px; align-items:flex-end; }
  .wide .ccomp { background:var(--fa-card); border-radius:24px; padding:8px 10px; box-shadow:0 1px 0 var(--fa-line); }
  .cic { border:0; width:40px; height:44px; border-radius:12px; background:transparent; color:var(--fa-accent); flex:none; display:flex; align-items:center; justify-content:center; padding:0; }
  .cic svg { width:22px; height:22px; }
  .ccomp textarea { flex:1; min-width:0; border:0; border-radius:22px; height:44px; min-height:44px; max-height:140px; padding:11px 14px; margin-left:2px; font:inherit; font-size:16px; line-height:22px; background:var(--fa-bg); color:inherit; resize:none; outline:none; }
  .csend { border:0; width:44px; height:44px; border-radius:50%; background:var(--fa-accent); color:#fff; flex:none; display:flex; align-items:center; justify-content:center; margin-left:4px; padding:0; }
  .csend svg { width:20px; height:20px; }
  .csend[disabled] { opacity:.5; }
  .ccomp.rec { align-items:center; min-height:44px; }
  .recdot { width:12px; height:12px; border-radius:50%; background:#d93025; margin:0 6px 0 12px; animation:fadot 1.2s infinite; flex:none; }
  .rect { flex:1; font-size:15px; }
  .cend { height:1px; }
  .narrow .cend { height:var(--fa-navh, 66px); }
  .cerr { color:#b3261e; font-size:13px; padding:0 4px 6px; }
  .narrow .caside { display:none; }
  .caside { position:sticky; top:16px; display:flex; flex-direction:column; gap:10px; padding-top:8px; }
  .caside h2 { margin:6px 0 0; font-size:17px; }
  .clist { background:var(--fa-card); border-radius:16px; overflow:hidden; }
  .crow { display:flex; gap:10px; align-items:center; padding:11px 14px; border-top:1px solid var(--fa-line); }
  .crow:first-child { border-top:0; }
  .crow .t { flex:1; min-width:0; }
  .crow b { display:block; font-size:14px; }
  .crow .s { font-size:12px; color:var(--fa-mute); }
  .crow .cbtn { width:34px; height:34px; border-radius:50%; }
  .srcimg { width:100%; border-radius:12px; display:block; }
  @media (prefers-color-scheme: dark) { .cbub.me, .csend, .cav { color:#0f141b; } .cbub.err { background:#3d1f1d; color:#f2b8b5; } .cdone .st { color:#8fd3a8; } }
  .uplbtn { border:0; border-radius:16px; padding:16px 12px; font-size:16px; font-weight:600; background:var(--fa-card); }
  .vlist { display:flex; flex-direction:column; gap:10px; }
  .vcard { background:var(--fa-card); border-radius:16px; padding:14px; }
  .vsrc { font-size:12px; color:var(--fa-mute); margin-bottom:4px; }
  .vtitle { font-size:16px; font-weight:600; margin-bottom:2px; }
  .vcard .s { font-size:13px; color:var(--fa-mute); }
  .vextra { margin-top:8px; font-size:13px; background:var(--fa-bg); border-radius:10px; padding:6px 10px; }
  .vbtns { display:flex; gap:8px; margin-top:10px; align-items:center; }
  .vbtns .actbtn { flex:1; }
  .tickbox { width:26px; height:26px; border-radius:8px; border:2px solid var(--fa-accent); background:transparent; flex:none; }
  .s.late { color:#b3261e; }
  .form .chk { flex-direction:row; align-items:center; gap:8px; font-size:15px; color:var(--fa-ink); }
  .form .two { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
  /* Mehr + Taschengeld */
  .mods { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:12px; }
  .narrow .mods { grid-template-columns:minmax(0,1fr); }
  .mod { border:0; text-align:left; background:var(--fa-card); border-radius:16px; padding:16px; display:flex; gap:14px; align-items:center; }
  .mod[disabled] { opacity:.5; cursor:default; }
  .mod .mic { font-size:26px; width:40px; text-align:center; }
  .mod .n { display:block; font-size:16px; font-weight:600; }
  .mod .s { display:block; font-size:13px; color:var(--fa-mute); }
  .backlink { border:0; background:none; padding:0; color:var(--fa-accent); font-size:14px; font-weight:600; text-transform:none; letter-spacing:0; }
  .pots { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:12px; margin-bottom:14px; }
  .pot { background:var(--fa-card); border-radius:16px; padding:16px; border-top:4px solid var(--pc); }
  .pot .big { font-size:30px; font-weight:700; margin:4px 0; font-variant-numeric:tabular-nums; }
  .pot .s { font-size:13px; color:var(--fa-mute); }
  .actions { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:20px; }
  .actbtn { border:0; border-radius:18px; padding:9px 16px; font-size:14px; font-weight:600; background:var(--fa-accent); color:#fff; }
  @media (prefers-color-scheme: dark) { .actbtn { color:#0f141b; } }
  .actbtn.ghost { background:var(--fa-btn); color:var(--fa-ink); }
  .tick { border:1.5px solid var(--fa-accent); background:transparent; color:var(--fa-accent); border-radius:16px; padding:6px 14px; font-size:14px; font-weight:600; }
  .val.sm { width:auto; font-size:15px; }
  .del { border:0; background:none; color:var(--fa-mute); font-size:20px; width:32px; height:32px; }
  .form { display:flex; flex-direction:column; gap:12px; }
  .form label { display:flex; flex-direction:column; gap:5px; font-size:13px; color:var(--fa-mute); }
  .form .two > label { min-width:0; }
  .form .two input { width:100%; box-sizing:border-box; min-width:0; }
  .form input, .form select { font:inherit; font-size:17px; color:var(--fa-ink); background:var(--fa-card); border:1px solid var(--fa-line); border-radius:10px; padding:10px 12px; }
  .form .s { font-size:13px; color:var(--fa-mute); }
  .formerr { color:#b3261e; font-size:13px; min-height:1em; }
  .savebtn { border:0; border-radius:14px; padding:12px; font-size:16px; font-weight:700; background:var(--fa-accent); color:#fff; }
  @media (prefers-color-scheme: dark) { .savebtn { color:#0f141b; } }
  /* Woche */
  .whead { flex-wrap:nowrap; align-items:flex-start; }
  .whead .wht { flex:1; min-width:130px; }
  .whead .sub { white-space:nowrap; }
  .wback { border:0; background:none; padding:6px 0 0; font-size:13px; font-weight:650; color:var(--fa-accent); }
  .whead .hright { flex:none; }
  .narrow .whead h1 { font-size:26px; }
  .narrow .whead .hdiv { display:none; }
  .narrow .whead .hright { gap:6px; flex-wrap:wrap; justify-content:flex-end; row-gap:8px; flex:0 1 auto; min-width:0; }
  .narrow .whead .wht { min-width:118px; }
  .wnav { display:inline-flex; gap:inherit; }

  .narrow .hcircles { padding-left:6px; }
  .narrow .hcircles .hdot { width:26px; height:26px; font-size:12px; }
  .narrow .hcircles .hdot.sm { font-size:9px; }
  .narrow .hcircles .hdot.ov { margin-left:-6px; }
  .narrow .whead .arrow { width:36px; height:36px; font-size:22px; }
  .wsick { border:0; border-radius:12px; padding:5px 10px; font-size:12px; font-weight:650; background:#fde4e4; color:#a12f2f; white-space:nowrap; }
  .wad.sickad { background:#fde4e4; color:#a12f2f; }
  .hsicks { display:flex; flex-direction:column; gap:10px; margin-bottom:16px; }
  .hsick { display:flex; align-items:center; gap:12px; background:#fdecec; border-radius:16px; padding:12px 14px; }
  .hsick.ask { background:var(--fa-card); }
  .hsick .t { flex:1; min-width:0; display:flex; flex-direction:column; }
  .hsick b { font-size:15px; font-weight:650; }
  .hsick .s { font-size:12px; color:var(--fa-mute); }
  .hsbtn { border:0; border-radius:12px; padding:8px 12px; font-size:13px; font-weight:650; background:var(--fa-accent); color:#fff; text-decoration:none; white-space:nowrap; }
  .hsbtn.ok { background:var(--fa-btn, #e8ecf2); color:var(--fa-ink); }
  .narrow .hsick { flex-wrap:wrap; } .narrow .hsick .t { flex-basis:calc(100% - 50px); }
  .narrow .hsick .hsbtn { flex:1; text-align:center; }
  .kidpick { display:flex; gap:10px; flex-wrap:wrap; }
  .kidbtn { display:flex; align-items:center; gap:8px; border:2px solid var(--fa-line); background:var(--fa-card); border-radius:14px; padding:8px 14px 8px 8px; font-size:15px; font-weight:600; color:var(--fa-ink); }
  .kidbtn.sel { border-color:var(--fa-accent); background:color-mix(in srgb, var(--fa-accent) 10%, var(--fa-card)); }
  .plusic { width:36px; height:36px; border-radius:12px; background:color-mix(in srgb, var(--fa-accent) 14%, var(--fa-card)); display:flex; align-items:center; justify-content:center; flex:none; }
  .plusic.sick { background:#fde4e4; }
  .plusic svg { width:20px; height:20px; fill:none; stroke:var(--fa-accent); stroke-width:2; stroke-linejoin:round; stroke-linecap:round; }
  .plusic.sick svg { stroke:#c0392b; }
  .hfrow .t .s { display:block; font-size:12px; color:var(--fa-mute); font-weight:400; }
  .sntime { font:inherit; font-size:15px; border:1px solid var(--fa-line); border-radius:10px; padding:6px 8px; background:var(--fa-card); color:var(--fa-ink); }
  @media (prefers-color-scheme: dark) { .wsick, .wad.sickad, .plusic.sick { background:#4a2323; color:#f5b5b5; } .hsick { background:#3a2222; } .hsick.ask { background:var(--fa-card); } .hsbtn { color:#0f141b; } .hsbtn.ok { color:var(--fa-ink); } }
  .setsecs { display:flex; flex-direction:column; gap:10px; }
  .setsec { background:var(--fa-card); border-radius:16px; overflow:hidden; }
  .sethead { width:100%; border:0; background:none; display:flex; align-items:center; gap:12px; padding:14px 16px; text-align:left; color:inherit; }
  .sethead .t { flex:1; display:flex; flex-direction:column; }
  .sethead b { font-size:16px; font-weight:650; }
  .sethead .s { font-size:12px; color:var(--fa-mute); }
  .sethead .chev { color:var(--fa-mute); }
  .setbody { padding:0 16px 16px; border-top:1px solid var(--fa-line); padding-top:14px; }
  .setrow { border-bottom:1px solid var(--fa-line); padding-bottom:12px; margin-bottom:4px; display:flex; flex-direction:column; gap:8px; }
  .setrowh { display:flex; align-items:center; gap:10px; }
  .setlist { display:flex; flex-direction:column; gap:8px; }
  .setline { display:flex; gap:6px; align-items:center; flex-wrap:wrap; }
  .setline input:not([type=color]):not([type=hidden]), .setline select { flex:1 1 110px; min-width:0; font:inherit; font-size:15px; border:1px solid var(--fa-line); border-radius:10px; padding:8px 10px; background:var(--fa-card); color:var(--fa-ink); }
  .setline input[type=color], .form input[type=color] { width:44px; height:38px; padding:2px; border-radius:10px; border:1px solid var(--fa-line); background:var(--fa-card); }
  .setline .inl { display:flex; align-items:center; gap:4px; font-size:13px; color:var(--fa-mute); flex:0 0 auto; }
  .setline .inl input { width:70px; flex:0 0 70px !important; }
  .setline .s { font-size:12px; color:var(--fa-mute); }
  .setline.nl { display:grid; grid-template-columns:minmax(0,1fr) 44px 84px 36px; }
  .setline.pl { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr) 36px; padding-bottom:8px; border-bottom:1px solid var(--fa-line); }
  .setline.pl [data-f=item] { grid-column:1 / span 2; }
  .setline.pl .cbtn { grid-column:3; grid-row:1 / span 2; }
  .setline.wl { display:grid; grid-template-columns:minmax(0,1fr) 36px; }
  .setline.rl { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.3fr) 64px 36px; }
  .setline.rl .dl { display:flex; align-items:center; gap:4px; font-size:12px; color:var(--fa-muted, #777); }
  .setline.rl .dl input { width:38px; text-align:center; padding-left:2px; padding-right:2px; }
  .setline.nl .inl input { width:56px; flex:none !important; }
  .setline .inl { flex-direction:row !important; }
  .setdays { display:flex; flex-wrap:wrap; gap:10px; }
  .cabs { display:flex; flex-direction:column; margin:4px 0 8px; border-top:1px solid var(--fa-line); }
  .cabrow { display:flex; align-items:center; gap:10px; border:0; background:none; padding:8px 2px; text-align:left; color:inherit; font-size:14px; border-bottom:1px solid var(--fa-line); }
  .cabrow > span:nth-child(2) { flex:1; font-weight:600; }
  .cabrow .s { font-size:12px; color:var(--fa-mute); }
  .cdate.sick b { color:#c0392b; }
  .wbans { display:flex; flex-direction:column; gap:8px; margin-bottom:14px; }
  .wban { border:0; background:var(--fa-card); border-radius:14px; padding:10px 14px; display:flex; align-items:center; gap:10px; text-align:left; color:inherit; box-shadow:inset 4px 0 0 var(--pc); }
  .wban b { font-size:14px; font-weight:650; flex:1; min-width:0; }
  .wban span { font-size:12px; color:var(--fa-mute); }
  .wlist { display:flex; flex-direction:column; gap:12px; }
  .wcard { background:var(--fa-card); border-radius:18px; overflow:hidden; }
  .wcard.past { opacity:.6; }
  .wch { display:flex; align-items:center; gap:12px; padding:9px 14px; background:color-mix(in srgb, var(--fa-accent) 9%, var(--fa-card)); }
  .wcard.today .wch { background:var(--fa-accent); color:#fff; }
  .wgo { display:flex; align-items:center; gap:12px; flex:1; min-width:0; border:0; background:none; color:inherit; font:inherit; padding:0; text-align:left; cursor:pointer; }
  .hnan { display:flex; align-items:center; gap:10px; padding:10px 12px; border-radius:12px; background:#fdf1dc; color:#7a4b06; font-size:14px; margin-bottom:10px; }
  .hnan b { flex:1; font-weight:650; }
  .hnan button { border:0; border-radius:999px; padding:6px 12px; background:#e9a23b; color:#fff; font:inherit; font-size:13px; font-weight:650; }
  @media (prefers-color-scheme: dark) { .hnan { background:#3d2c12; color:#f4c98a; } .hnan button { color:#0f141b; } }
  .wbadge { display:flex; flex-direction:column; align-items:center; width:30px; line-height:1; }
  .wbadge small { font-size:10px; font-weight:700; letter-spacing:.4px; opacity:.75; }
  .wbadge b { font-size:20px; font-weight:750; }
  .wname { flex:1; font-size:14px; font-weight:650; min-width:0; }
  .wopen { border:0; border-radius:12px; padding:5px 11px; font-size:12px; font-weight:650; background:#fff1dc; color:#8a4b00; white-space:nowrap; }
  .wcard .hev:first-child, .wcard .wnote:first-child { border-top:0; }
  .wnote { padding:11px 14px; font-size:13px; color:var(--fa-mute); border-top:1px solid var(--fa-line); }
  .hev.wles { min-height:40px; padding:6px 14px; }
  .hev.wles .ht { font-size:12px; font-weight:500; color:var(--fa-mute); }
  .hev.wles .ht small { display:none; }
  .hev.wles .t { font-size:14px; color:var(--fa-mute); }
  .wtag { font-size:11px; color:var(--fa-mute); }
  .wg { display:grid; grid-template-columns:44px repeat(7, minmax(0,1fr)); column-gap:0; }
  .wgh { text-align:center; padding:6px 0; border-radius:12px; margin:0 3px; line-height:1.1; }
  .wgh small { display:block; font-size:10px; font-weight:700; letter-spacing:.4px; color:var(--fa-mute); }
  .wgh b { font-size:18px; font-weight:750; }
  .wgh.today { background:var(--fa-accent); color:#fff; } .wgh.today small { color:#fff; opacity:.8; }
  .wgh.past { opacity:.55; }
  .wlane { display:flex; flex-direction:column; gap:3px; padding:6px 3px 8px; min-width:0; }
  .wad { border:0; border-radius:6px; padding:3px 6px; font-size:11px; font-weight:650; text-align:left; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
    background:color-mix(in srgb, var(--pc) 18%, var(--fa-card)); color:var(--fa-ink); }
  .wad.full { background:var(--pc); color:#fff; }
  .wad.note { background:transparent; border:1px dashed var(--fa-line); color:var(--fa-mute); }
  .wlane .wopen { border-radius:6px; padding:3px 6px; font-size:11px; text-align:left; }
  .wtimes { position:relative; }
  .wtimes span { position:absolute; right:6px; transform:translateY(-50%); font-size:10px; color:var(--fa-mute); font-variant-numeric:tabular-nums; }
  .wcol { position:relative; border-left:1px solid var(--fa-line);
    background:repeating-linear-gradient(to bottom, var(--fa-line) 0, var(--fa-line) 1px, transparent 1px, transparent var(--ph)); }
  .wblk { position:absolute; border:0; border-radius:7px; padding:3px 6px; text-align:left; overflow:hidden; display:flex; flex-direction:column; gap:1px;
    background:var(--fa-card); color:var(--fa-ink); box-shadow:inset 3px 0 0 var(--pc), 0 1px 3px rgba(20,30,50,.12); }
  .wblk b { font-size:12px; font-weight:650; line-height:1.2; overflow-wrap:anywhere; }
  .wblk span { font-size:10px; color:var(--fa-mute); }
  .wblk.sm { flex-direction:row; align-items:center; }
  .wblk.les { background:color-mix(in srgb, var(--fa-mute) 12%, var(--fa-card)); box-shadow:none; }
  .wblk.les b { font-weight:500; color:var(--fa-mute); }
  .wband { position:absolute; top:0; bottom:0; z-index:0; border:0; border-radius:7px; padding:4px 2px; overflow:hidden; display:flex; justify-content:center;
    background:color-mix(in srgb, var(--pc) 14%, transparent); box-shadow:inset 0 3px 0 var(--pc); color:var(--fa-ink); cursor:pointer; }
  .wband b { writing-mode:vertical-rl; transform:rotate(180deg); white-space:nowrap; font-size:11px; font-weight:700; color:color-mix(in srgb, var(--pc) 75%, var(--fa-ink)); align-self:flex-end; padding-bottom:6px; }
  .wband.warn { background:repeating-linear-gradient(135deg, color-mix(in srgb, var(--pc) 14%, transparent) 0 8px, color-mix(in srgb, #e9a23b 18%, transparent) 8px 16px); }
  .wg.ph .wband b { font-size:9px; }
  .evd-row.warnrow { color:#9a5b00; }
  .wnan { position:absolute; left:2px; right:3px; z-index:0; border:0; border-radius:7px; padding:3px 5px; text-align:left; overflow:hidden; display:flex; flex-direction:column; gap:1px;
    background:color-mix(in srgb, var(--pc) 20%, transparent); box-shadow:inset 3px 0 0 var(--pc); color:var(--fa-ink); }
  .wnan b { font-size:11px; font-weight:700; color:color-mix(in srgb, var(--pc) 75%, var(--fa-ink)); writing-mode:vertical-rl; transform:rotate(180deg); white-space:nowrap; }
  .wnan span { display:none; }
  .wblk { z-index:1; }
  .wg.ph .wnan { padding:2px 1px; box-shadow:inset 2px 0 0 var(--pc); }
  .wg.ph .wnan b { font-size:9px; }
  .wg.ph .wblk b { overflow-wrap:normal; word-break:normal; hyphens:auto; }
  .wg.ph .wblk { padding:2px 3px; border-radius:5px; box-shadow:inset 2px 0 0 var(--pc), 0 1px 2px rgba(20,30,50,.12); }
  .wg.ph .wblk.les { box-shadow:none; }
  .wg.ph .wblk b { font-size:10px; font-weight:600; line-height:1.15; }
  .wg.ph .wblk span { display:none; }
  .wg.ph .wgh { margin:0 1px; padding:4px 0; border-radius:9px; }
  .wg.ph .wgh b { font-size:15px; }
  .wg.ph .wlane { padding:4px 1px 6px; }
  .wg.ph .wad, .wg.ph .wlane .wopen { font-size:9px; padding:2px 3px; border-radius:4px; }
  .wg.ph .wtimes span { right:3px; font-size:9px; }
  .wgh { border:0; background:transparent; color:inherit; font:inherit; cursor:pointer; }
  .wvt { display:inline-flex; align-items:center; justify-content:center; }
  .wnow { position:absolute; left:0; right:0; height:2px; background:#d64545; }
  @media (prefers-color-scheme: dark) { .wopen { background:#3d2c12; color:#f4c98a; } .wcard.today .wch, .wgh.today, .wgh.today small { color:#0f141b; } .wad.full { color:#0f141b; } }
  .wev.holiday { background:transparent; border:1px dashed var(--fa-line); color:var(--fa-mute); font-weight:600; }
  .pickbtn.none { --pc: var(--fa-mute); border-style:dashed; }
  .wfree { font-size:11px; color:var(--fa-mute); }
  .todos { display:flex; flex-direction:column; gap:10px; }
  .todo { background:var(--fa-card); border-radius:12px; padding:12px; }
  .todo .n { font-size:14px; font-weight:600; }
  .todo .s { font-size:12px; color:var(--fa-mute); }
  .pick { display:flex; flex-wrap:wrap; gap:6px; margin-top:8px; }
  .pickbtn { border:1.5px solid var(--pc); background:transparent; border-radius:14px; padding:5px 12px; font-size:13px; font-weight:600; color:var(--pc); }
  .fchips { display:flex; gap:8px; flex-wrap:wrap; margin:14px 0 16px; }
  .fchip { border:0; border-radius:16px; padding:7px 14px; font-size:14px; background:var(--fa-card); }
  .fchip.sel { background:var(--fa-ink); color:var(--fa-bg); font-weight:600; }
  .md .fchip { border:1px solid var(--fa-line); border-radius:8px; background:transparent; }
  .md .fchip.sel { background:var(--fa-accent-soft); color:var(--fa-ink); border-color:transparent; }
  .day { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:16px; align-items:start; }
  .narrow .day { grid-template-columns:minmax(0,1fr); }
  .stack { display:flex; flex-direction:column; gap:10px; margin-bottom:16px; }
  .nanny { display:flex; align-items:center; gap:12px; border-radius:14px; padding:12px 14px; background:var(--fa-card); border-left:5px solid var(--nc); }
  .nanny .n { font-size:15px; font-weight:600; }
  .nanny .s { font-size:13px; color:var(--fa-mute); }
  .nanny .dot { width:34px; height:34px; border-radius:50%; background:var(--nc); color:#fff; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:14px; flex:none; }
  .person h2 { color:var(--pc); }
  .ios .person h2 { color:var(--pc); }
  .ev { display:flex; gap:12px; padding:11px 14px; border-top:1px solid var(--fa-line); }
  .ev:first-child { border-top:0; }
  .ev .bar { width:4px; border-radius:2px; background:var(--pc); flex:none; }
  .ev .n { font-size:15px; font-weight:600; }
  .ev .s { font-size:13px; color:var(--fa-mute); }
  .ev.past { opacity:.5; }
  .hintcard { display:flex; gap:12px; align-items:center; background:var(--fa-card); border-radius:14px; padding:12px 14px; }
  .hintcard .ic { font-size:20px; width:28px; text-align:center; flex:none; }
  .hintcard .n { font-size:15px; font-weight:600; }
  .hintcard .s { font-size:13px; color:var(--fa-mute); }
  .err { color:#b3261e; font-size:13px; margin-top:8px; }
  .dot { width:12px; height:12px; border-radius:50%; flex:0 0 12px; background:var(--fa-mute); }
  .dot.ok { background:#3f8f5a; } .dot.warn { background:#d39a2c; } .dot.bad { background:#c0392b; } .dot.off { background:var(--fa-line); }
  .sysgrid { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:20px; align-items:start; }
  .narrow .sysgrid { grid-template-columns:minmax(0,1fr); }
  .sysgrid section h2 { display:flex; align-items:center; justify-content:flex-start; gap:8px; }
  .sysbar { display:flex; gap:10px; align-items:center; flex-wrap:wrap; margin-bottom:16px; }
  .sysbar .chip { display:flex; gap:6px; align-items:center; border:0; color:inherit; font:inherit; font-size:13px; }
  .row .v { font-size:13px; color:var(--fa-mute); text-align:right; white-space:nowrap; }
  .linkbtn { background:none; border:0; color:var(--fa-accent); font-size:13px; padding:10px 14px; cursor:pointer; display:block; text-decoration:none; }
  .tile.more { background:transparent; border:1.5px dashed var(--fa-line); }
  .tile.more .n { color:var(--fa-accent); }
  .tile { -webkit-user-select:none; user-select:none; -webkit-touch-callout:none; touch-action:manipulation; }

  /* Fenster für Helligkeit und einzelne Lampen */
  .scrim { position:fixed; inset:0; z-index:20; background:rgba(10,15,22,.42); display:flex; align-items:center; justify-content:center; }
  .narrow .scrim { align-items:flex-end; }
  .sheet { background:var(--fa-bg); width:min(560px, 100%); max-height:86vh; overflow:auto; border-radius:20px;
    padding:18px 18px calc(18px + env(safe-area-inset-bottom)); box-shadow:0 12px 40px rgba(0,0,0,.25); }
  .narrow .sheet { border-radius:20px 20px 0 0; }
  .md .sheet { border-radius:28px; }
  .narrow .md .sheet { border-radius:28px 28px 0 0; }
  .sheet-head { display:flex; align-items:center; justify-content:space-between; margin-bottom:14px; }
  .sheet-head h3 { margin:0; font-size:20px; font-weight:700; }
  .close { border:0; background:var(--fa-btn); border-radius:16px; padding:7px 14px; font-size:14px; font-weight:600; }
  .ios .close { background:none; color:var(--fa-accent); font-size:16px; padding:4px 0; }
  .group { font-size:13px; font-weight:600; color:var(--fa-mute); margin:16px 2px 6px; }
  .ios .group { text-transform:uppercase; letter-spacing:.04em; font-size:12px; }
  .row.lamp { display:flex; flex-direction:column; align-items:stretch; gap:8px; }
  .lamp-top { display:flex; align-items:center; gap:10px; }
  .lamp-top .t { flex:1; min-width:0; }
  .sw { width:52px; height:32px; border-radius:16px; border:0; background:var(--fa-btn); position:relative; flex:none; transition:background .15s; }
  .sw::after { content:""; position:absolute; top:4px; left:4px; width:24px; height:24px; border-radius:50%; background:#fff;
    box-shadow:0 1px 3px rgba(0,0,0,.25); transition:left .15s; }
  .sw.on { background:var(--fa-accent); }
  .sw.on::after { left:24px; }
  .slider { display:flex; align-items:center; gap:10px; }
  .slider input { flex:1; accent-color:var(--fa-accent); height:28px; }
  .slider .pct { width:44px; text-align:right; font-size:13px; color:var(--fa-mute); font-variant-numeric:tabular-nums; }
  .roomdim { background:var(--fa-card); border-radius:14px; padding:12px 14px; }
  .roomdim .n { font-size:14px; font-weight:600; margin-bottom:4px; }
`;

/* ---------- kleine Helfer ---------- */
const ICONS = {
  heute: '<circle cx="12" cy="12" r="3.5"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  woche: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  zuhause: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',
  assistent: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  mehr: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  urlaub: '<path d="M4 8h16v12H4zM9 8V5h6v3M4 13h16"/>',
  pakete: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8M8 6l8 4"/>',
  taschengeld: '<rect x="3.5" y="7" width="17" height="12" rx="2"/><path d="M3.5 11h17M7 7V5.5h10V7"/><circle cx="16.5" cy="15" r="1.2"/>',
  einstellungen: '<path d="M4 7h9M18 7h2M4 17h3M12 17h8"/><circle cx="15.5" cy="7" r="2.2"/><circle cx="9.5" cy="17" r="2.2"/>',
  system: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
  tablet: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M11 18h2"/>',
};
const icon = (k) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]}</svg>`;

const esc = (s) =>
  String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const fmtTemp = (v) => (v == null || isNaN(v) ? "–" : Number(v).toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 }));

const WEATHER_DE = {
  "clear-night": "klar", cloudy: "bewölkt", exceptional: "Unwetter", fog: "Nebel", hail: "Hagel",
  lightning: "Gewitter", "lightning-rainy": "Gewitter", partlycloudy: "teils bewölkt", pouring: "Starkregen",
  rainy: "Regen", snowy: "Schnee", "snowy-rainy": "Schneeregen", sunny: "sonnig", windy: "windig", "windy-variant": "windig",
};

function isApple() {
  const ua = navigator.userAgent || "";
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

// Gemeinsamer Zustand für Uploads: Die Dateiauswahl liegt außerhalb der Karte,
// damit ein Neuzeichnen oder ein neu erzeugtes Element sie nicht verliert.
const FA_UPL = { msg: null, err: null, pend: [] };
const FA_INST = new Set();
const FA_NAV_KEY = "family-app-nav";
function faSaveNav(page, module) { try { sessionStorage.setItem(FA_NAV_KEY, JSON.stringify({ page, module, t: Date.now() })); } catch (_) {} }
function faLoadNav() { try { const v = JSON.parse(sessionStorage.getItem(FA_NAV_KEY) || "null"); return v && Date.now() - v.t < 15 * 60 * 1000 ? v : null; } catch (_) { return null; } }
function faAll(fn) { for (const el of FA_INST) { try { fn(el); } catch (_) {} } }

// Aufnahme (Float32, Gerätetakt) → WAV mit 16 kHz, mono, 16 bit für die Spracherkennung
function faWav(chunks, rate) {
  let len = 0;
  chunks.forEach((c) => { len += c.length; });
  const all = new Float32Array(len);
  let o = 0;
  chunks.forEach((c) => { all.set(c, o); o += c.length; });
  const ratio = rate / 16000, n = Math.floor(all.length / ratio);
  const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const w = (p, s) => { for (let i = 0; i < s.length; i++) v.setUint8(p + i, s.charCodeAt(i)); };
  w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true);
  v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const a = Math.floor(i * ratio), b = Math.min(all.length, Math.floor((i + 1) * ratio));
    let s = 0;
    for (let k = a; k < b; k++) s += all[k];
    s = b > a ? s / (b - a) : 0;
    s = Math.max(-1, Math.min(1, s));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}

// Eigene Rückfrage statt window.confirm/alert: die werden in manchen
// App-Ansichten (HA-App, eingebettete Browser) still unterdrückt.
function faAsk(text, ok = "OK", cancel = "Abbrechen") {
  return new Promise((resolve) => {
    const dark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const bg = dark ? "#1f2329" : "#ffffff", fg = dark ? "#eef0f3" : "#1b2430", mute = dark ? "#2c323a" : "#e9edf2";
    const wrap = document.createElement("div");
    wrap.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:24px;font-family:inherit;";
    const box = document.createElement("div");
    box.setAttribute("role", "alertdialog");
    box.style.cssText = `background:${bg};color:${fg};border-radius:20px;max-width:380px;width:100%;padding:22px 20px 16px;box-shadow:0 10px 40px rgba(0,0,0,.3);font:16px/1.45 system-ui,-apple-system,Roboto,sans-serif;`;
    const msg = document.createElement("div");
    msg.style.cssText = "white-space:pre-line;margin-bottom:18px;";
    msg.textContent = text;
    const row = document.createElement("div");
    row.style.cssText = "display:flex;gap:10px;justify-content:flex-end;";
    const btn = (label, primary, val) => {
      const b = document.createElement("button");
      b.textContent = label;
      b.style.cssText = `border:0;border-radius:999px;padding:11px 18px;font:600 15px system-ui,-apple-system,Roboto,sans-serif;cursor:pointer;${primary ? "background:#34558b;color:#fff;" : `background:${mute};color:${fg};`}`;
      b.addEventListener("click", (e) => { e.stopPropagation(); wrap.remove(); resolve(val); });
      return b;
    };
    if (cancel) row.appendChild(btn(cancel, false, false));
    row.appendChild(btn(ok, true, true));
    box.append(msg, row);
    wrap.appendChild(box);
    wrap.addEventListener("click", (e) => { if (e.target === wrap) { wrap.remove(); resolve(false); } });
    document.body.appendChild(wrap);
  });
}

/* ---------- das Panel ---------- */
class FamilyAppPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._page = null;        // wird aus der Einstellung start_page gesetzt
    this._events = {};        // entity_id -> Liste der Termine (heute und morgen)
    this._evLoaded = 0;
    this._filter = [];      // Personenfilter (Namen); leer = alle
    this._dayOffset = 0;      // 0 = heute, -1 = gestern, 1 = morgen …
    this._loadedDays = {};    // Tag (YYYY-MM-DD) -> Zeitpunkt des Ladens
    this._pendingTemp = {};   // entity_id -> Wunschwert, solange noch nicht gesendet
    this._tempTimers = {};
    this._busy = {};          // area_id -> true, solange ein Schaltbefehl läuft
    this._raf = 0;
    this._style = isApple() ? "ios" : "md";
    this._mq = window.matchMedia("(max-width: 760px)");
    this._mq.addEventListener ? this._mq.addEventListener("change", () => this._queue()) : this._mq.addListener(() => this._queue());
    this._sheet = null;       // offenes Fenster: {kind:"room", area} oder {kind:"all"}
    this._dragging = false;   // während ein Regler gezogen wird, nicht neu zeichnen
    this._dirty = false;
    const root = this.shadowRoot;
    root.addEventListener("click", (e) => this._onClick(e));
    root.addEventListener("pointerdown", (e) => this._onDown(e));
    root.addEventListener("pointerup", () => this._cancelHold());
    root.addEventListener("pointercancel", () => this._cancelHold());
    root.addEventListener("pointermove", (e) => {
      if (this._downAt && Math.hypot(e.clientX - this._downAt[0], e.clientY - this._downAt[1]) > 10) this._cancelHold();
    });
    root.addEventListener("contextmenu", (e) => { if (e.target.closest("[data-act=room]")) e.preventDefault(); });
    root.addEventListener("input", (e) => this._onInput(e));
    // Wischen auf der Tagesansicht: links = nächster Tag, rechts = vorheriger
    root.addEventListener("touchstart", (e) => { if (e.target && e.target.id === "a-text") this._holdText = Date.now() + 12000; }, { passive: true });
    root.addEventListener("touchstart", (e) => {
      if (this._page !== "heute" || this._sheet || e.touches.length !== 1) return;
      this._swipe = [e.touches[0].clientX, e.touches[0].clientY];
    }, { passive: true });
    root.addEventListener("touchend", (e) => {
      if (!this._swipe) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - this._swipe[0], dy = t.clientY - this._swipe[1];
      this._swipe = null;
      if (Math.abs(dx) > 110 && Math.abs(dy) < 40 && Math.abs(dx) > Math.abs(dy) * 3) this._goDay(dx < 0 ? 1 : -1);
    }, { passive: true });
    root.addEventListener("change", (e) => this._onChange(e));
    // Während im Textfeld getippt wird, nicht neu zeichnen (sonst gehen Text und Cursor verloren)
    // Bild in das Textfeld einfügen (lange drücken → Einfügen): direkt an den Assistenten
    root.addEventListener("paste", (e) => {
      if (!e.target || e.target.id !== "a-text" || !e.clipboardData) return;
      const files = Array.from(e.clipboardData.files || []).filter((f) => /^image\/|pdf$/.test(f.type));
      if (!files.length) return;
      e.preventDefault();
      this._uploadFiles({ files: files.map((f, n) => this._namedClip(f, n)) });
    });
    root.addEventListener("focusin", (e) => { if (e.target && (e.target.id === "a-text" || e.target.id === "pk-q")) { clearTimeout(this._txtBlur); this._formOpen = true; } });
    root.addEventListener("focusout", (e) => {
      if (!e.target || (e.target.id !== "a-text" && e.target.id !== "pk-q")) return;
      this._txtBlur = setTimeout(() => { if (this._formOpen && !this._sheet) { this._formOpen = false; if (this._dirty) { this._dirty = false; this._queue(); } } }, 400);
    });
    window.addEventListener("keydown", (e) => { if (e.key === "Escape" && this._sheet) { this._sheet = null; this._queue(); } });
    root.addEventListener("keydown", (e) => { if (e.target && e.target.id === "a-text" && e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); this._sendText(); } });
  }

  set hass(hass) { this._hass = hass; this._queue(); }
  get hass() { return this._hass; }
  set narrow(v) { this._narrow = v; this._queue(); }
  set panel(p) { this._panel = p; }

  connectedCallback() {
    // Werte übernehmen, die gesetzt wurden, bevor das Element registriert war
    for (const k of ["hass", "narrow", "panel"]) {
      if (Object.prototype.hasOwnProperty.call(this, k)) { const v = this[k]; delete this[k]; this[k] = v; }
    }
    FA_INST.add(this);
    this._queue();
  }
  disconnectedCallback() { FA_INST.delete(this); }

  _queue() {
    if (this._dragging || this._formOpen) { this._dirty = true; return; }
    // Kurz nach einer Berührung des Textfelds nicht neu zeichnen: sonst verschwindet
    // das Einfügen-Menü beim langen Drücken, bevor man „Einfügen“ wählen kann
    const wait = (this._holdText || 0) - Date.now();
    if (wait > 0) { this._dirty = true; clearTimeout(this._holdTextT); this._holdTextT = setTimeout(() => { if (this._dirty) { this._dirty = false; this._queue(); } }, wait + 50); return; }
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => { this._raf = 0; this._render(); });
  }

  /* --- Daten aus HA zusammenstellen --- */
  _areaOf(entityId) {
    const h = this._hass;
    const reg = h.entities && h.entities[entityId];
    if (!reg) return null;
    if (reg.area_id) return reg.area_id;
    const dev = reg.device_id && h.devices && h.devices[reg.device_id];
    return dev ? dev.area_id || null : null;
  }

  _visible(entityId) {
    const reg = this._hass.entities && this._hass.entities[entityId];
    if (!reg) return true;
    return !reg.hidden && !reg.entity_category;
  }

  _byDomain(domain) {
    return Object.keys(this._hass.states).filter(
      (id) => id.startsWith(domain + ".") && this._visible(id) && this._hass.states[id].state !== "unavailable"
    );
  }

  _areaName(areaId) {
    const a = this._hass.areas && this._hass.areas[areaId];
    return a ? a.name : "Ohne Raum";
  }

  _lightRooms() {
    const rooms = {};
    // auch nicht erreichbare Lampen zeigen (z. B. am Wandschalter aus), mit Hinweis
    const lights = Object.keys(this._hass.states).filter((id) => id.startsWith("light.") && this._visible(id));
    for (const id of lights) {
      // Hue-Raumgruppen (Lampengruppen) nicht doppelt zählen
      const st = this._hass.states[id];
      if (st.attributes && (Array.isArray(st.attributes.entity_id) || st.attributes.is_hue_group)) continue;
      const area = this._areaOf(id) || "_none";
      (rooms[area] = rooms[area] || []).push(id);
    }
    return Object.keys(rooms)
      .map((area) => {
        const all = rooms[area];
        const off = all.filter((id) => this._hass.states[id].state === "unavailable");
        const ids = all.filter((id) => !off.includes(id));
        const on = ids.filter((id) => this._hass.states[id].state === "on");
        const bri = on.map((id) => this._hass.states[id].attributes.brightness).filter((b) => typeof b === "number");
        const pct = bri.length ? Math.round((bri.reduce((a, b) => a + b, 0) / bri.length / 255) * 100) : null;
        return { area, name: area === "_none" ? "Ohne Raum" : this._areaName(area), ids, all, unreach: off.length, on: on.length, pct };
      })
      .sort((a, b) => (a.area === "_none") - (b.area === "_none") || a.name.localeCompare(b.name, "de"));
  }

  _climates() {
    return this._byDomain("climate")
      .map((id) => {
        const st = this._hass.states[id];
        const area = this._areaOf(id);
        return {
          id,
          name: area ? this._areaName(area) : String(st.attributes.friendly_name || id).replace(/^Heizung\s+/i, ""),
          cur: st.attributes.current_temperature,
          target: this._pendingTemp[id] != null ? this._pendingTemp[id] : st.attributes.temperature,
          step: st.attributes.target_temp_step || 0.5,
          min: st.attributes.min_temp != null ? st.attributes.min_temp : 5,
          max: st.attributes.max_temp != null ? st.attributes.max_temp : 30,
          off: st.state === "off",
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name, "de"));
  }

  _weather() {
    const id = this._byDomain("weather")[0];
    if (!id) return "";
    const st = this._hass.states[id];
    const t = st.attributes.temperature;
    const unit = st.attributes.temperature_unit || "°C";
    const cond = WEATHER_DE[st.state] || st.state;
    return `Außen ${t != null ? Math.round(t) + " " + unit : ""} · ${cond}`;
  }

  _presence() {
    return this._byDomain("person").map((id) => {
      const st = this._hass.states[id];
      return { name: (st.attributes.friendly_name || id).split(" ")[0], home: st.state === "home" };
    });
  }

  /* --- Bedienung --- */
  _onClick(e) {
    const el = e.target.closest("[data-act]");
    if (!el || !this._hass) return;
    const act = el.dataset.act;
    if (act === "room") {
      if (this._held) { this._held = false; return; }   // langes Drücken war schon
      this._toggleRoom(el.dataset.area);
    }
    else if (act === "all") { this._sheet = { kind: "all" }; this._queue(); }
    else if (act === "close") { this._sheet = null; this._queue(); }
    else if (act === "scrim") { if (e.target === el) { this._formOpen = false; this._sheet = null; this._queue(); } }
    else if (act === "lamp") this._toggleLamp(el.dataset.id);
    else if (act === "mode") this._toggleMode(el.dataset.id);
    else if (act === "temp") this._stepTemp(el.dataset.id, Number(el.dataset.dir));
    else if (act === "alloff") this._allOff();
    else if (act === "zwho") { this._sheet = { kind: "who" }; this._queue(); }
    else if (act === "zvac") this._toggleVacation();
    else if (act === "zmode") this._toggleEntity(el.dataset.id);
    else if (act === "scene") this._hass.callService("scene", "turn_on", { entity_id: el.dataset.id }).catch((e) => console.error(e));
    else if (act === "zheat") { this._heatOpenState = !this._heatOpen(); try { localStorage.setItem("family-app-heat-open", this._heatOpenState ? "1" : "0"); } catch (_) {} this._queue(); }
    else if (act === "zsys") { this._page = "mehr"; this._module = "system"; this._loadSystem(true); this._queue(); }
    else if (act === "nav") { if (this._setOpen) { this._formOpen = false; this._setOpen = ""; } this._page = el.dataset.page; if (this._page === "heute") { this._dayOffset = 0; this._loadEvents(); } if (this._page === "woche") { this._weekOffset = 0; this._loadWeek(); } if (this._page === "mehr") this._module = null; if (this._page === "assistent") { this._chatScroll = true; this._loadAssist(true); } this._queue(); }
    else if (act === "day") this._goDay(Number(el.dataset.d));
    else if (act === "wgoday") { this._page = "heute"; this._dayOffset = Number(el.dataset.off); this._loadEvents(); this._queue(); }
    else if (act === "wview") { this._wView = this._gridMode() ? "list" : "grid"; try { localStorage.setItem("fa-wview-" + (this._isNarrow() ? "p" : "t"), this._wView); } catch (_) {} this._queue(); }
    else if (act === "week") { const d = Number(el.dataset.d); this._weekOffset = d === 0 ? 0 : (this._weekOffset || 0) + d; this._loadWeek(); this._queue(); }
    else if (act === "upl") this._pickFiles(el.dataset.k);
    else if (act === "asend") this._sendText();
    else if (act === "recstart") this._recStart();
    else if (act === "recstop") this._recStop();
    else if (act === "recx") this._recCancel();
    else if (act === "srcopen") this._openSource(el.dataset.q);
    else if (act === "hfilter") { this._sheet = { kind: "hfilter" }; this._queue(); }
    else if (act === "hpick") { this._filter = []; this._queue(); }
    else if (act === "htoggle") { const n = el.dataset.f, cur = this._fSel(); this._filter = cur.includes(n) ? cur.filter((x) => x !== n) : cur.concat([n]); this._queue(); }
    else if (act === "pkopen") { this._sheet = { kind: "pk", id: el.dataset.id }; this._queue(); }
    else if (act === "pkdone") this._pkAction(el.dataset.id, "zugestellt");
    else if (act === "pkdel") this._pkAction(el.dataset.id, "loeschen");
    else if (act === "pkfuer") this._pkAction(el.dataset.id, "aendern", { fuer: el.dataset.v });
    else if (act === "hpack") { this._packDone = this._packDone || {}; this._packDone[el.dataset.k] = !this._packDone[el.dataset.k]; this._queue(); }
    else if (act === "evnew") { this._sheet = { kind: "plus" }; this._queue(); }
    else if (act === "evnewform") this._newEvent();
    else if (act === "sicknew") this._openSick();
    else if (act === "sickkid") this._openSick(el.dataset.n);
    else if (act === "sicksave") this._saveSick();
    else if (act === "sicknanny") this._applySickNanny(el.dataset.m);
    else if (act === "sickext") this._sickExtend(el.dataset.n);
    else if (act === "sickno") this._sickNo(el.dataset.n);
    else if (act === "tttake") this._ttTake(el.dataset.v);
    else if (act === "ttdrop") this._ttDrop(el.dataset.v);
    else if (act === "ttrun") this._ttRun();
    else if (act === "evnewsave") this._saveNewEvent();
    else if (act === "cmore") { this._chatLimit = (this._chatLimit || 60) + 60; this._queue(); }
    else if (act === "copen") { const f = this.shadowRoot.querySelector(".ccard"); if (f) f.scrollIntoView({ behavior: "smooth", block: "center" }); }
    else if (act === "evopen") this._openEvent(el.dataset.k);
    else if (act === "evedit") this._editEvent();
    else if (act === "evdel") this._deleteEvent();
    else if (act === "evsave") this._saveEvent();
    else if (act === "vtake") this._takeProposal(el.dataset.uid);
    else if (act === "setopen" && el.dataset.k === "assistent" && this._setOpen !== "assistent") { this._wissen = null; this._setOpen = "assistent"; this._formOpen = false; this._render(); this._formOpen = true; }
    else if (act === "setopen") { this._setOpen = this._setOpen === el.dataset.k ? "" : el.dataset.k; this._formOpen = false; this._render(); this._formOpen = !!this._setOpen; }
    else if (act === "setsave") this._setSave(el.dataset.k);
    else if (act === "setadd") this._setAddRow(el.dataset.k);
    else if (act === "setdel") { const row = el.closest(".setline"); if (row) row.remove(); }
    else if (act === "abstoggle") { this._absOff = this._absOff || {}; const o = this._absOff[el.dataset.v] = this._absOff[el.dataset.v] || {}; o[el.dataset.i] = !o[el.dataset.i]; this._queue(); }
    else if (act === "vdrop") this._dropProposal(el.dataset.uid);
    else if (act === "vedit") this._editProposal(el.dataset.uid);
    else if (act === "vsave") this._saveEdit();
    else if (act === "vcancel") this._closeForm();
    else if (act === "taskdone") this._taskDone(el.dataset.uid);
    else if (act === "navmod") { this._formOpen = false; this._setOpen = ""; this._page = "mehr"; this._module = el.dataset.m; if (this._module === "taschengeld") this._loadLedger(true); if (this._module === "system") this._loadSystem(true); this._queue(); }
    else if (act === "railtoggle") { this._railOpen = !this._railOpen; try { localStorage.setItem("fa-rail", this._railOpen ? "open" : "closed"); } catch (_) {} this._queue(); }
    else if (act === "usersheet") { this._sheet = { kind: "user" }; this._queue(); }
    else if (act === "logout") this._logout();
    else if (act === "module") { this._formOpen = false; this._setOpen = ""; this._module = el.dataset.m || null; if (this._module === "taschengeld") this._loadLedger(true); if (this._module === "system") this._loadSystem(true); this._queue(); }
    else if (act === "sysref") this._loadSystem(true);
    else if (act === "sysall") { this._sysAll = Object.assign({}, this._sysAll, { [el.dataset.k]: !(this._sysAll || {})[el.dataset.k] }); this._queue(); }
    else if (act === "kid") { this._kid = el.dataset.k; this._queue(); }
    else if (act === "tickweek") this._tickWeek(el.dataset.w);
    else if (act === "book") this._openBooking(el.dataset.t);
    else if (act === "bookcancel") this._closeForm();
    else if (act === "booksave") this._saveBooking();
    else if (act === "bookdel") this._deleteBooking(el.dataset.uid);
    else if (act === "nonanny") { this._sheet = null; this._queue(); this._addNone(Number(el.dataset.off)); }
    else if (act === "nansave") this._nanSave();
    else if (act === "nannone") this._nanNone();
    else if (act === "nandel") this._nanDelete();
    else if (act === "addnanny") { this._sheet = null; this._queue(); this._addNanny(Number(el.dataset.off), el.dataset.name); }
    else if (act === "wnanny") { this._sheet = { kind: "wnanny", off: Number(el.dataset.off) }; this._queue(); }
    else if (act === "filter") { this._filter = el.dataset.f === "alle" ? [] : [el.dataset.f]; this._queue(); }
  }

  _onDown(e) {
    if (e.target && e.target.id === "a-text") this._holdText = Date.now() + 12000;
    const el = e.target.closest("[data-act=room]");
    if (!el) return;
    this._held = false;
    this._cancelHold();
    this._downAt = [e.clientX, e.clientY];
    const area = el.dataset.area;
    this._holdTimer = setTimeout(() => {
      this._held = true;
      this._sheet = { kind: "room", area };
      if (navigator.vibrate) { try { navigator.vibrate(15); } catch (_) {} }
      this._queue();
    }, 500);
  }

  _cancelHold() { clearTimeout(this._holdTimer); this._downAt = null; }

  _onInput(e) {
    if (e.target && e.target.id === "pk-q") { this._pkQ = e.target.value; const box = this.shadowRoot.querySelector("#pk-res"); if (box) box.innerHTML = this._pkResults(); return; }
    if (e.target && e.target.id === "a-text") { this._aText = e.target.value; this._aVoice = this._aVoice && !!e.target.value; this._holdText = Date.now() + 3000; this._composerInput(e.target); return; }
    const r = e.target.closest("input[type=range]");
    if (!r) return;
    this._dragging = true;
    const out = r.parentElement.querySelector(".pct");
    if (out) out.textContent = r.value + " %";
  }

  async _onChange(e) {
    if (e.target && e.target.type === "file") { this._uploadFiles(e.target); return; }
    if (e.target && e.target.id === "ed-ganz") { const t = this.shadowRoot.querySelector("#ed-zeiten"); if (t) t.hidden = e.target.checked; return; }
    if (e.target && e.target.id === "ed-datum") { const b = this.shadowRoot.querySelector("#ed-bisdatum"); if (b && (!b.value || b.value < e.target.value)) b.value = e.target.value; return; }
    const r = e.target.closest("input[type=range]");
    if (!r) return;
    const pct = Number(r.value);
    const ids = r.dataset.ids.split(",");
    this._dragging = false;
    // gewählten Wert kurz festhalten, bis HA den neuen Zustand meldet
    this._pendingBri = this._pendingBri || {};
    this._pendingBri[r.dataset.ids] = pct;
    setTimeout(() => { delete this._pendingBri[r.dataset.ids]; this._queue(); }, 2500);
    try {
      if (pct <= 0) await this._hass.callService("light", "turn_off", { entity_id: ids });
      else await this._hass.callService("light", "turn_on", { entity_id: ids, brightness_pct: pct });
    } catch (err) {
      console.error("Family App: Helligkeit setzen fehlgeschlagen", err);
    }
    if (this._dirty) { this._dirty = false; }
    this._queue();
  }

  async _toggleLamp(id) {
    const st = this._hass.states[id];
    if (!st) return;
    try { await this._hass.callService("light", st.state === "on" ? "turn_off" : "turn_on", { entity_id: id }); }
    catch (err) { console.error("Family App: Lampe schalten fehlgeschlagen", err); }
  }

  _dimmable(id) {
    const modes = (this._hass.states[id].attributes.supported_color_modes) || [];
    return modes.length > 0 && !(modes.length === 1 && modes[0] === "onoff");
  }

  _lampName(id, roomName) {
    const st = this._hass.states[id];
    let n = st.attributes.friendly_name || id;
    if (roomName && n.toLowerCase().startsWith(roomName.toLowerCase() + " ")) n = n.slice(roomName.length + 1);
    return n;
  }

  _pctOf(id) {
    const st = this._hass.states[id];
    if (st.state !== "on") return 0;
    const b = st.attributes.brightness;
    return typeof b === "number" ? Math.max(1, Math.round((b / 255) * 100)) : 100;
  }

  _lampRows(ids, roomName) {
    return ids.map((id) => {
      if (this._hass.states[id].state === "unavailable") {
        return `<div class="row lamp dead"><div class="lamp-top"><div class="t"><div class="n">${esc(this._lampName(id, roomName))} <span class="unreach">⚠︎</span></div><div class="s">nicht erreichbar</div></div></div></div>`;
      }
      const on = this._hass.states[id].state === "on";
      const pend = this._pendingBri && this._pendingBri[id];
      const pct = pend != null ? pend : this._pctOf(id);
      return `<div class="row lamp">
        <div class="lamp-top">
          <div class="t"><div class="n">${esc(this._lampName(id, roomName))}</div><div class="s">${on ? "An" : "Aus"}</div></div>
          <button class="sw ${on ? "on" : ""}" data-act="lamp" data-id="${esc(id)}" role="switch" aria-checked="${on}" aria-label="${esc(this._lampName(id, roomName))}"></button>
        </div>
        ${this._dimmable(id) ? `<div class="slider"><input type="range" min="0" max="100" step="1" value="${pct}" data-ids="${esc(id)}" aria-label="Helligkeit"><span class="pct">${pct} %</span></div>` : ""}
      </div>`;
    }).join("");
  }

  _sheetHtml() {
    if (!this._sheet) return "";
    const rooms = this._lightRooms();
    let title, body;
    if (this._sheet.kind === "book" || this._sheet.kind === "edit") return "";
    if (this._sheet.kind === "evd") return this._evDetailSheet();
    if (this._sheet.kind === "pk") return this._pkSheet();
    if (this._sheet.kind === "user") return this._userSheet();
    if (this._sheet.kind === "src") return this._srcSheet();
    if (this._sheet.kind === "hfilter") return this._hFilterSheet();
    if (this._sheet.kind === "wnanny" || this._sheet.kind === "nan") return this._nanSheet();
    if (this._sheet.kind === "plus") return this._plusSheet();
    if (this._sheet.kind === "sick") return this._sickSheet();
    if (this._sheet.kind === "sicknanny") return this._sickNannySheet();
    if (this._sheet.kind === "evnew") return this._evNewSheet();
    if (this._sheet.kind === "ttplan") return this._ttPlanSheet();
    if (this._sheet.kind === "who") return this._whoSheet();
    if (this._sheet.kind === "evedit") return this._evEditSheet();
    if (this._sheet.kind === "room") {
      const r = rooms.find((x) => x.area === this._sheet.area);
      if (!r) { this._sheet = null; return ""; }
      title = r.name;
      const dimIds = r.ids.filter((id) => this._dimmable(id));
      const pend = this._pendingBri && this._pendingBri[dimIds.join(",")];
      const avg = pend != null ? pend : r.on ? (r.pct != null ? r.pct : 100) : 0;
      body = (dimIds.length ? `<div class="roomdim"><div class="n">Ganzer Raum</div>
          <div class="slider"><input type="range" min="0" max="100" step="1" value="${avg}" data-ids="${esc(dimIds.join(","))}" aria-label="Helligkeit ganzer Raum"><span class="pct">${avg} %</span></div></div>` : "")
        + (r.unreach ? `<div class="info">⚠︎ ${r.unreach === r.all.length ? "Die Lampen sind" : r.unreach + " Lampe" + (r.unreach === 1 ? " ist" : "n sind")} nicht erreichbar – meist ist der Wandschalter aus.</div>` : "")
        + `<div class="group">Lampen</div><div class="list">${this._lampRows(r.all, r.name)}</div>`;
    } else {
      title = "Einzelne Lampen";
      body = rooms.map((r) => `<div class="group">${esc(r.name)}</div><div class="list">${this._lampRows(r.all, r.name)}</div>`).join("");
    }
    return `<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet-head"><h3>${esc(title)}</h3><button class="close" data-act="close">Fertig</button></div>
      ${body}</div></div>`;
  }

  async _toggleRoom(area) {
    const room = this._lightRooms().find((r) => r.area === area);
    if (!room || this._busy[area]) return;
    if (!room.ids.length) { this._sheet = { kind: "room", area }; this._queue(); return; }
    this._busy[area] = true; this._queue();
    try {
      await this._hass.callService("light", room.on ? "turn_off" : "turn_on", { entity_id: room.ids });
    } catch (err) {
      console.error("Family App: Licht schalten fehlgeschlagen", err);
    } finally {
      this._busy[area] = false; this._queue();
    }
  }

  async _allOff() {
    const ids = this._byDomain("light").filter((id) => this._hass.states[id].state === "on");
    if (!ids.length) return;
    try { await this._hass.callService("light", "turn_off", { entity_id: ids }); }
    catch (err) { console.error("Family App: Alles aus fehlgeschlagen", err); }
  }

  _stepTemp(id, dir) {
    const c = this._climates().find((x) => x.id === id);
    if (!c || c.target == null) return;
    const next = Math.min(c.max, Math.max(c.min, Math.round((c.target + dir * c.step) * 10) / 10));
    this._pendingTemp[id] = next;
    this._queue();
    clearTimeout(this._tempTimers[id]);
    // kurz warten, damit mehrfaches Tippen nur einen Befehl schickt
    this._tempTimers[id] = setTimeout(async () => {
      try { await this._hass.callService("climate", "set_temperature", { entity_id: id, temperature: next }); }
      catch (err) { console.error("Family App: Temperatur setzen fehlgeschlagen", err); }
      finally { delete this._pendingTemp[id]; this._queue(); }
    }, 700);
  }

  /* --- Darstellung --- */
  _nav() {
    const items = [
      ["heute", "Heute", true], ["woche", "Woche", true], ["zuhause", this._hass && this._vacation() ? "Urlaub" : "Zuhause", true],
      ["assistent", "Assistent", true], ["mehr", "Mehr", true],
    ];
    const wide = !this._isNarrow();
    if (wide) return this._rail(items);
    return `<nav class="nav md-rail" aria-label="Seiten">
      ${items.map(([k, label]) => `
        <button data-act="nav" data-page="${k}" ${k === this._page ? 'aria-current="page"' : ""}>
          <span class="pill">${icon(k === "zuhause" && label === "Urlaub" ? "urlaub" : k)}</span>
          <span>${label}</span>
        </button>`).join("")}
    </nav>`;
  }

  // Tablet/Computer: schmale Leiste nur mit Symbolen, dazu Bereiche aus „Mehr“ und der angemeldete Nutzer
  _rail(items) {
    const admin = !!(this._hass && this._hass.user && this._hass.user.is_admin);
    if (this._railOpen === undefined) { try { this._railOpen = localStorage.getItem("fa-rail") === "open"; } catch (_) { this._railOpen = false; } }
    const open = this._railOpen;
    const btn = (attrs, ic, label, cur, badge) => `<button ${attrs} title="${esc(label)}" aria-label="${esc(label)}" ${cur ? 'aria-current="page"' : ""}><span class="pill">${icon(ic)}${badge || ""}</span><span class="rl">${esc(label)}</span></button>`;
    const main = items.filter(([k]) => k !== "mehr").map(([k, label]) =>
      btn(`data-act="nav" data-page="${k}"`, k === "zuhause" && label === "Urlaub" ? "urlaub" : k, label, k === this._page)).join("");
    const inMehr = (m) => this._page === "mehr" && this._module === m;
    const today = (this._pakete || []).filter((p) => p.status !== "zugestellt" && p.liefertag && this._offOf(p.liefertag) === 0).length;
    let sysDot = "";
    if (admin) { try { this._loadSystem(); const c = this._sysCounts(this._sysData()); sysDot = c.bad ? '<i class="rdot bad"></i>' : c.warn ? '<i class="rdot warn"></i>' : ""; } catch (_) {} }
    if (this._pakete === undefined) this._loadPakete();
    const mods = [
      btn('data-act="navmod" data-m="pakete"', "pakete", "Pakete", inMehr("pakete"), today ? `<i class="rbadge">${today}</i>` : ""),
      btn('data-act="navmod" data-m="taschengeld"', "taschengeld", "Taschengeld", inMehr("taschengeld")),
      btn('data-act="navmod" data-m="einstellungen"', "einstellungen", "Einstellungen", inMehr("einstellungen")),
      admin ? btn('data-act="navmod" data-m="system"', "system", "System", inMehr("system"), sysDot) : "",
    ].join("");
    const mehr = btn('data-act="nav" data-page="mehr"', "mehr", "Mehr", this._page === "mehr" && !this._module);
    const tog = `<button class="rtog" data-act="railtoggle" aria-label="${open ? "Leiste einklappen" : "Leiste aufklappen"}" title="${open ? "Einklappen" : "Aufklappen"}" aria-expanded="${open}"><span class="pill"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${open ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"}"/></svg></span></button>`;
    const u = this._userInfo();
    const user = `<div class="ruser">${this._userChip()}<span class="rl"><small>Angemeldet als</small>${esc(u.name)}</span></div>`;
    return `<nav class="nav rail ${open ? "open" : ""}" aria-label="Seiten">${tog}${main}<span class="rsep"></span>${mods}${mehr}<span class="rgrow"></span>${user}</nav>`;
  }

  _userInfo() {
    const u = (this._hass && this._hass.user) || {};
    const name = u.name || "Unbekannt";
    const p = this._people().find((x) => x.name && x.name.toLowerCase() === name.toLowerCase());
    return { name, color: (p && p.color) || "var(--fa-accent)", tablet: /tablet/i.test(name), admin: !!u.is_admin };
  }
  _userChip() {
    const u = this._userInfo();
    return `<button class="uchip" data-act="usersheet" title="Angemeldet als ${esc(u.name)}" aria-label="Angemeldet als ${esc(u.name)}" style="--pc:${esc(u.color)}">${u.tablet ? icon("tablet") : esc(u.name.slice(0, 1).toUpperCase())}</button>`;
  }
  _userSheet() {
    const u = this._userInfo();
    return `<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="Angemeldet">
      <div class="sheet-head"><h3>Angemeldet</h3><button class="close" data-act="close">Schließen</button></div>
      <div class="urow"><span class="uchip big" style="--pc:${esc(u.color)}">${u.tablet ? icon("tablet") : esc(u.name.slice(0, 1).toUpperCase())}</span>
        <div><div class="n">${esc(u.name)}</div><div class="s">${u.admin ? "mit Admin-Zugang" : "ohne Admin-Zugang"}</div></div></div>
      <button class="savebtn" data-act="logout">Abmelden</button>
    </div></div>`;
  }
  async _logout() {
    if (!await faAsk(`Wirklich abmelden? Danach erscheint die Anmeldeseite von Home Assistant.`)) return;
    this._sheet = null;
    this.dispatchEvent(new CustomEvent("hass-logout", { bubbles: true, composed: true }));
  }

  _isNarrow() { return this._mq.matches; }

  /* ---------- Seite „Heute“ ---------- */
  /* ---------- Einstellungen (für alle änderbar, gespeichert in einer To-do-Liste) ---------- */
  _setList() { return (this._config || {}).settings_list || "todo.familien_app_einstellungen"; }
  async _loadSettings(force) {
    const id = this._setList(), h = this._hass;
    if (!h || !h.callWS || !h.states[id] || this._setBusy) return;
    const stamp = h.states[id].last_updated;
    if (!force && this._setStamp === stamp) return;
    this._setBusy = true; this._setStamp = stamp;
    try {
      const t = await h.callWS({ type: "todo/item/list", entity_id: id });
      const items = {}, vals = {};
      for (const it of t.items || []) {
        try { vals[it.summary] = JSON.parse(it.description || "{}"); items[it.summary] = it.uid; } catch (_) {}
      }
      this._settings = vals; this._setItems = items; this._setRev = (this._setRev || 0) + 1;
    } catch (e) { console.warn("Family App: Einstellungen nicht geladen", e); }
    this._setBusy = false;
    this._queue();
  }
  // Grundeinstellungen der Karte, überschrieben durch die Einstellungen aus der App (Pfad → Wert)
  _cfg() {
    const base = this._config || {};
    if (!this._settings) return base;
    if (this._cfgC && this._cfgC.b === base && this._cfgC.r === this._setRev) return this._cfgC.c;
    const c = JSON.parse(JSON.stringify(base));
    for (const sec of Object.keys(this._settings)) {
      const pairs = this._settings[sec] || {};
      for (const path of Object.keys(pairs)) {
        const parts = path.split(".");
        let o = c;
        for (let i = 0; i < parts.length - 1; i++) {
          const k = parts[i];
          if (Array.isArray(o)) { let el = o.find((x) => x && x.name === k); if (!el) { el = { name: k }; o.push(el); } o = el; continue; }
          if (o[k] == null || typeof o[k] !== "object") o[k] = {};
          o = o[k];
        }
        const last = parts[parts.length - 1];
        if (Array.isArray(o)) { const el = o.find((x) => x && x.name === last); if (el) Object.assign(el, pairs[path]); }
        else o[last] = pairs[path];
      }
    }
    this._cfgC = { b: base, r: this._setRev, c };
    return c;
  }
  async _saveSection(sec, pairs) {
    const id = this._setList();
    if (!this._hass.states[id]) { faAsk("Die Einstellungsliste fehlt in Home Assistant.", "OK", null); return false; }
    const merged = Object.assign({}, (this._settings || {})[sec] || {}, pairs);
    try {
      const uid = (this._setItems || {})[sec];
      if (uid) await this._hass.callService("todo", "update_item", { entity_id: id, item: uid, description: JSON.stringify(merged) });
      else await this._hass.callService("todo", "add_item", { entity_id: id, item: sec, description: JSON.stringify(merged) });
      this._settings = Object.assign({}, this._settings || {}, { [sec]: merged });
      this._setRev = (this._setRev || 0) + 1;
      await this._loadSettings(true);
      return true;
    } catch (e) {
      console.error("Family App: Einstellung speichern", e);
      faAsk("Das hat nicht geklappt: " + (e.message || e), "OK", null);
      return false;
    }
  }

  _einstellungen() {
    this._loadSettings();
    if (this._setOpen === "assistent" && !this._wissen && !this._wissenBusy) this._loadWissen();
    const c = this._cfg(), h = this._hass;
    const back = `<button class="backlink" data-act="module" data-m="">‹ Mehr</button>`;
    const open = this._setOpen || "";
    const cals = Object.keys(h.states).filter((x) => x.startsWith("calendar.")).sort();
    const calOpts = (sel) => `<option value="">– keiner –</option>` + cals.map((x) => `<option value="${esc(x)}" ${x === sel ? "selected" : ""}>${esc(h.states[x].attributes.friendly_name || x)}</option>`).join("");
    const sec = (k, title, sub, body) => `<section class="setsec ${open === k ? "open" : ""}">
      <button class="sethead" data-act="setopen" data-k="${k}"><span class="t"><b>${esc(title)}</b><span class="s">${esc(sub)}</span></span><span class="chev">${open === k ? "▾" : "▸"}</span></button>
      ${open === k ? `<div class="setbody form" data-sec="${k}">${body}<div class="formerr"></div><button class="savebtn" data-act="setsave" data-k="${k}">Speichern</button></div>` : ""}</section>`;
    const people = c.people || [];
    const tts = (c.today || {}).timetables || {};
    const nn = c.nanny || {};
    const nannies = Object.keys(nn.colors || {});
    const [nA, nB] = String(nn.default_time || "15:30-18:30").split("-");
    const days = (nn.days || [1, 2, 3, 4, 5]).map(Number);
    const sc = c.school || {}, td = c.today || {};
    const states = ["Baden-Württemberg", "Bayern", "Berlin", "Brandenburg", "Bremen", "Hamburg", "Hessen", "Mecklenburg-Vorpommern", "Niedersachsen", "Nordrhein-Westfalen", "Rheinland-Pfalz", "Saarland", "Sachsen", "Sachsen-Anhalt", "Schleswig-Holstein", "Thüringen"];
    const persOpts = (sel) => `<option value="">alle</option>` + people.filter((p) => !p.family).map((p) => `<option ${p.name === sel ? "selected" : ""}>${esc(p.name)}</option>`).join("");
    const rateId = (n) => `input_number.nanny_stundensatz_${String(n).toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "_")}`;
    const auto = h.states["automation.nanny_abrechnung_freitags"];
    const weathers = Object.keys(h.states).filter((x) => x.startsWith("weather.")).sort();
    const al = c.allowance || {};
    const pages = [["heute", "Heute"], ["woche", "Woche"], ["zuhause", "Zuhause"], ["assistent", "Assistent"], ["mehr", "Mehr"]];

    const body = {
      personen: people.map((p) => `<div class="setrow" data-person="${esc(p.name)}"><div class="setrowh">${this._dot(this._people().find((x) => x.name === p.name) || p)}<b>${esc(p.name)}</b></div>
        <div class="two">${p.family ? "" : `<label>Kürzel<input data-f="ini" value="${esc(p.ini || "")}" maxlength="4"></label>`}<label>Farbe<input data-f="color" type="color" value="${esc(/^#[0-9a-f]{6}$/i.test(p.color || "") ? p.color : "#4d6b8a")}"></label></div>
        <label>Kalender<select data-f="calendar">${calOpts(p.calendar)}</select></label>
        ${p.family ? "" : `<label>Stundenplan-Kalender<select data-f="timetable">${calOpts(tts[p.name])}</select></label>`}</div>`).join("")
        + `<label>Farbe für Haushalt (z. B. Putzfrau)<input id="st-house" type="color" value="${esc(c.household_color || "#8a6a3a")}"></label>`,
      nanny: `<div class="setlist" id="st-nannies">${nannies.map((n) => `<div class="setline nl" data-nanny="${esc(n)}"><input data-f="name" value="${esc(n)}" aria-label="Name"><input data-f="color" type="color" value="${esc(nn.colors[n])}" aria-label="Farbe">
          ${h.states[rateId(n)] ? `<label class="inl"><input data-f="rate" type="number" step="0.5" min="0" value="${esc(h.states[rateId(n)].state)}" aria-label="Stundensatz"> €</label>` : `<span class="s">${h.user && h.user.is_admin ? "Satz: nach Speichern" : "Satz: Admin"}</span>`}
          <button class="cbtn" data-act="setdel" aria-label="Entfernen">✕</button></div>`).join("")}</div>
        <button class="pickbtn" style="--pc:var(--fa-accent)" data-act="setadd" data-k="nanny">+ Nanny</button>
        <div class="two"><label>Standardzeit von<input id="st-na" type="time" value="${esc(nA || "15:30")}"></label><label>bis<input id="st-nb" type="time" value="${esc(nB || "18:30")}"></label></div>
        <div class="s">Betreuung nötig an</div><div class="setdays">${["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((d, i) => `<label class="chk"><input type="checkbox" data-day="${i + 1}" ${days.includes(i + 1) ? "checked" : ""}> ${d}</label>`).join("")}</div>
        <label>Text für „keine Nanny“<input id="st-none" value="${esc(nn.none_label || "Keine Nanny")}"></label>
        ${auto ? `<label class="chk"><input id="st-auto" type="checkbox" ${auto.state === "on" ? "checked" : ""}> Abrechnung freitags um 18 Uhr als Aufgabe anlegen</label>` : ""}`,
      schule: `<label>Telefon der Schule<input id="st-phone" type="tel" value="${esc(sc.phone || "")}"></label>
        <label>Krankmelden bis (Uhrzeit)<input id="st-dl" value="${esc(sc.sick_deadline || "8:30")}"></label>
        <label>Bundesland (Feiertage)<select id="st-land"><option value="">– nur bundesweite Feiertage –</option>${states.map((x) => `<option ${x === td.state ? "selected" : ""}>${x}</option>`).join("")}</select></label>
        <label>Schulfrei, wenn ein ganztägiger Termin so heißt (Wörter mit | trennen)<input id="st-free" value="${esc(td.school_free || "ferien|unterrichtsfrei|schulfrei")}"></label>`,
      mitgeben: `<div class="s">Wenn ein Termin dieses Wort enthält, steht der Gegenstand in „Mitgeben“.</div>
        <div class="setlist" id="st-pack">${(td.pack || []).map((r) => `<div class="setline pl"><input data-f="match" value="${esc(r.match)}" placeholder="Termin enthält" aria-label="Termin enthält"><select data-f="person" aria-label="Für">${persOpts(r.person)}</select><input data-f="item" value="${esc(r.item)}" placeholder="Mitgeben" aria-label="Mitgeben"><button class="cbtn" data-act="setdel" aria-label="Entfernen">✕</button></div>`).join("")}</div>
        <button class="pickbtn" style="--pc:var(--fa-accent)" data-act="setadd" data-k="pack">+ Regel</button>
        <div class="s" style="margin-top:10px">Erinnerungen: stehen in „Mitgeben“, am Tag selbst (0) oder so viele Tage vorher. Ein Betrag im Termin (z. B. „70 €“) wird mit angezeigt.</div>
        <div class="setlist" id="st-rem">${(c.reminders || []).map((r) => `<div class="setline rl"><input data-f="match" value="${esc(r.match)}" placeholder="Termin enthält" aria-label="Termin enthält"><input data-f="text" value="${esc(r.text)}" placeholder="Erinnerung" aria-label="Erinnerung"><label class="dl"><input data-f="days" type="number" min="0" max="14" inputmode="numeric" value="${Number(r.days) || 0}" aria-label="Tage vorher">T.</label><input type="hidden" data-f="icon" value="${esc(r.icon || "")}"><button class="cbtn" data-act="setdel" aria-label="Entfernen">✕</button></div>`).join("")}</div>
        <button class="pickbtn" style="--pc:var(--fa-accent)" data-act="setadd" data-k="rem">+ Erinnerung</button>`,
      zuhause: `<label>Hinweis „Es ist dunkel“ so viele Minuten vorher zeigen<input id="st-dark" type="number" min="0" max="240" value="${esc((c.home || {}).dark_hint_minutes || 30)}"></label>
        ${(c.modes || []).map((m) => `<div class="setrow" data-mode="${esc(m.entity)}"><label>Modus<input data-f="name" value="${esc(m.name || "")}"></label><label>Hinweis<input data-f="hint" value="${esc(m.hint || "")}"></label></div>`).join("")}`,
      taschengeld: (al.kids || []).map((k) => `<label>${esc(k.name)}: Euro pro Woche<input data-kid="${esc(k.name)}" type="number" step="0.5" min="0" value="${esc(k.amount)}"></label>`).join("")
        + `<label>Startwoche (z. B. 2027-W01)<input id="st-astart" value="${esc(al.start || "")}" pattern="\\d{4}-W\\d{1,2}"></label>`,
      assistent: (this._wissen ? `<div class="s">Das merkt sich der Assistent dauerhaft und nutzt es bei jeder Antwort. Falsches einfach ändern oder löschen.</div>
        <div class="setlist" id="st-wissen">${this._wissen.map((f) => `<div class="setline wl" data-wid="${esc(f.id)}"><input data-f="text" value="${esc(f.text)}" aria-label="Fakt"><button class="cbtn" data-act="setdel" aria-label="Entfernen">✕</button></div>`).join("") || '<div class="s">Noch nichts gespeichert.</div>'}</div>
        <button class="pickbtn" style="--pc:var(--fa-accent)" data-act="setadd" data-k="wissen">+ Eintrag</button>` : `<div class="s">${this._wissenErr ? esc(this._wissenErr) : "Lädt …"}</div>`),
      allgemein: `<label>Startseite der App<select id="st-start">${pages.map(([k, n]) => `<option value="${k}" ${k === (c.start_page || "heute") ? "selected" : ""}>${n}</option>`).join("")}</select></label>
        <label>Wetter<select id="st-wx">${weathers.map((x) => `<option value="${esc(x)}" ${x === td.weather ? "selected" : ""}>${esc(h.states[x].attributes.friendly_name || x)}${h.states[x].state === "unavailable" ? " (nicht verfügbar)" : ""}</option>`).join("")}</select></label>
        <div class="s">Family App ${VERSION}</div>`,
    };
    return `<header class="dayhead"><div><div class="datehead">${back}</div><h1>Einstellungen</h1></div></header>
      <div class="setsecs">
        ${sec("personen", "Familie & Personen", "Kürzel, Farben, Kalender", body.personen)}
        ${sec("nanny", "Nanny", "Nannys, Stundensätze, Standardzeit, Abrechnung", body.nanny)}
        ${sec("schule", "Schule", "Telefon, Krankmelden, Feiertage, schulfrei", body.schule)}
        ${sec("mitgeben", "Mitgeben & Erinnerungen", "Regeln für die Mitgeben-Liste", body.mitgeben)}
        ${sec("zuhause", "Zuhause", "Modi, Hinweis bei Dunkelheit", body.zuhause)}
        ${al.kids && al.kids.length ? sec("taschengeld", "Taschengeld", "Betrag pro Woche, Startwoche", body.taschengeld) : ""}
        ${this._aCfg().addon ? sec("assistent", "Assistent", "Was der Assistent über die Familie weiß", body.assistent) : ""}
        ${sec("allgemein", "Allgemein", "Startseite, Wetter", body.allgemein)}
      </div>
      <div class="hint">Änderungen gelten für alle Geräte der Familie.</div>`;
  }

  async _loadWissen() {
    this._wissenBusy = true; this._wissenErr = "";
    try {
      const r = await this._svc("/wissen");
      const j = await r.json();
      this._wissen = j.fakten || [];
    } catch (e) { this._wissenErr = "Der Assistent ist gerade nicht erreichbar."; }
    this._wissenBusy = false;
    this._formOpen = false; this._render(); this._formOpen = !!this._setOpen && this._module === "einstellungen";
  }

  _setAddRow(k) {
    const r = this.shadowRoot;
    const tpl = {
      nanny: `<div class="setline nl" data-nanny=""><input data-f="name" placeholder="Name" aria-label="Name"><input data-f="color" type="color" value="#7a62b8" aria-label="Farbe"><span class="s">Satz später</span><button class="cbtn" data-act="setdel" aria-label="Entfernen">✕</button></div>`,
      pack: `<div class="setline pl"><input data-f="match" placeholder="Termin enthält" aria-label="Termin enthält"><select data-f="person" aria-label="Für"><option value="">alle</option>${(this._cfg().people || []).filter((p) => !p.family).map((p) => `<option>${esc(p.name)}</option>`).join("")}</select><input data-f="item" placeholder="Mitgeben" aria-label="Mitgeben"><button class="cbtn" data-act="setdel" aria-label="Entfernen">✕</button></div>`,
      wissen: `<div class="setline wl" data-wid=""><input data-f="text" placeholder="z. B. Tom: Klasse 3a" aria-label="Fakt"><button class="cbtn" data-act="setdel" aria-label="Entfernen">✕</button></div>`,
      rem: `<div class="setline rl"><input data-f="match" placeholder="Termin enthält" aria-label="Termin enthält"><input data-f="text" placeholder="Erinnerung" aria-label="Erinnerung"><label class="dl"><input data-f="days" type="number" min="0" max="14" inputmode="numeric" value="0" aria-label="Tage vorher">T.</label><input type="hidden" data-f="icon" value=""><button class="cbtn" data-act="setdel" aria-label="Entfernen">✕</button></div>`,
    }[k];
    const box = r.querySelector(k === "nanny" ? "#st-nannies" : k === "pack" ? "#st-pack" : k === "wissen" ? "#st-wissen" : "#st-rem");
    if (box && tpl) box.insertAdjacentHTML("beforeend", tpl);
    this._formOpen = true;
  }

  async _setSave(k) {
    const r = this.shadowRoot, h = this._hass, c = this._cfg();
    const root = r.querySelector(`.setbody[data-sec="${k}"]`);
    if (!root) return;
    const err = (m) => { const e = root.querySelector(".formerr"); if (e) e.textContent = m; };
    const val = (sel) => { const e = root.querySelector(sel); return e ? e.value.trim() : ""; };
    const pairs = {};
    const tasks = [];
    if (k === "assistent") {
      const btn = root.querySelector("[data-act=setsave]");
      if (btn) { btn.disabled = true; btn.textContent = "Speichert …"; }
      const rows = Array.from(root.querySelectorAll("#st-wissen .setline")).map((x) => ({ id: x.dataset.wid, text: x.querySelector("input").value.trim() }));
      const post = (b) => this._svc("/wissen", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
      try {
        for (const f of this._wissen || []) {
          const row = rows.find((x) => x.id === f.id);
          if (!row || !row.text) await post({ aktion: "loeschen", id: f.id });
          else if (row.text !== f.text) await post({ aktion: "aendern", id: f.id, text: row.text });
        }
        for (const row of rows) if (!row.id && row.text) await post({ aktion: "neu", text: row.text });
      } catch (e) { err("Das hat nicht geklappt."); }
      this._wissen = null;
      await this._loadWissen();
      return;
    }
    if (k === "personen") {
      for (const row of root.querySelectorAll("[data-person]")) {
        const n = row.dataset.person, f = (x) => { const e = row.querySelector(`[data-f="${x}"]`); return e ? e.value.trim() : null; };
        const o = { color: f("color"), color_dark: f("color"), calendar: f("calendar") || null };
        if (f("ini") !== null) o.ini = f("ini") || null;
        pairs["people." + n] = o;
        if (f("timetable") !== null) pairs["today.timetables." + n] = f("timetable") || null;
      }
      pairs.household_color = val("#st-house");
    } else if (k === "nanny") {
      const colors = {}, dark = {};
      for (const row of root.querySelectorAll("#st-nannies .setline")) {
        const n = row.querySelector('[data-f="name"]').value.trim();
        if (!n) continue;
        const col = row.querySelector('[data-f="color"]').value;
        colors[n] = col; dark[n] = col;
        const rate = row.querySelector('[data-f="rate"]');
        const rid = `input_number.nanny_stundensatz_${n.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "_")}`;
        if (rate && h.states[rid] && rate.value !== "" && Number(rate.value) !== Number(h.states[rid].state)) tasks.push(() => h.callService("input_number", "set_value", { entity_id: rid, value: Number(rate.value) }));
        if (!h.states[rid] && h.user && h.user.is_admin) tasks.push(() => h.callWS({ type: "input_number/create", name: "Nanny Stundensatz " + n, min: 0, max: 100, step: 0.5, mode: "box", unit_of_measurement: "€/h", icon: "mdi:cash-clock" }));
      }
      if (!Object.keys(colors).length) return err("Mindestens eine Nanny eintragen.");
      const a = val("#st-na"), b = val("#st-nb");
      if (!a || !b || b <= a) return err("Bitte eine gültige Standardzeit eingeben.");
      pairs["nanny.colors"] = colors; pairs["nanny.colors_dark"] = dark;
      pairs["nanny.default_time"] = `${a}-${b}`;
      pairs["nanny.days"] = Array.from(root.querySelectorAll("[data-day]")).filter((x) => x.checked).map((x) => Number(x.dataset.day));
      pairs["nanny.none_label"] = val("#st-none") || "Keine Nanny";
      const au = root.querySelector("#st-auto");
      if (au && (au.checked !== (h.states["automation.nanny_abrechnung_freitags"].state === "on"))) tasks.push(() => h.callService("automation", au.checked ? "turn_on" : "turn_off", { entity_id: "automation.nanny_abrechnung_freitags" }));
    } else if (k === "schule") {
      pairs["school.phone"] = val("#st-phone");
      pairs["school.sick_deadline"] = val("#st-dl") || "8:30";
      pairs["today.state"] = val("#st-land");
      pairs["today.school_free"] = val("#st-free") || "ferien|unterrichtsfrei|schulfrei";
    } else if (k === "mitgeben") {
      const pack = [], rem = [];
      for (const row of root.querySelectorAll("#st-pack .setline")) {
        const g = (x) => row.querySelector(`[data-f="${x}"]`).value.trim();
        if (!g("match") || !g("item")) continue;
        const o = { match: g("match").toLowerCase(), item: g("item") };
        if (g("person")) o.person = g("person");
        pack.push(o);
      }
      for (const row of root.querySelectorAll("#st-rem .setline")) {
        const g = (x) => row.querySelector(`[data-f="${x}"]`).value.trim();
        if (!g("match") || !g("text")) continue;
        const dd = Math.max(0, Math.min(14, parseInt(g("days"), 10) || 0));
        rem.push({ match: g("match"), text: g("text"), days: dd || undefined, icon: g("icon") || undefined });
      }
      pairs["today.pack"] = pack; pairs.reminders = rem;
    } else if (k === "zuhause") {
      pairs["home.dark_hint_minutes"] = Math.max(0, Number(val("#st-dark") || 30));
      pairs.modes = (c.modes || []).map((m) => {
        const row = root.querySelector(`[data-mode="${m.entity}"]`);
        return row ? Object.assign({}, m, { name: row.querySelector('[data-f="name"]').value.trim() || m.name, hint: row.querySelector('[data-f="hint"]').value.trim() }) : m;
      });
    } else if (k === "taschengeld") {
      for (const inp of root.querySelectorAll("[data-kid]")) pairs["allowance.kids." + inp.dataset.kid] = { amount: Number(inp.value || 0) };
      const st = val("#st-astart");
      if (st && !/^\d{4}-W\d{1,2}$/.test(st)) return err("Startwoche bitte als z. B. 2027-W01 angeben.");
      if (st) pairs["allowance.start"] = st;
    } else if (k === "allgemein") {
      pairs.start_page = val("#st-start");
      if (val("#st-wx")) pairs["today.weather"] = val("#st-wx");
    }
    const btn = root.querySelector("[data-act=setsave]");
    if (btn) { btn.disabled = true; btn.textContent = "Speichert …"; }
    try { for (const t of tasks) await t(); } catch (e) { console.warn("Family App: Einstellung", e); }
    const ok = await this._saveSection(k, pairs);
    if (btn) { btn.disabled = false; btn.textContent = ok ? "Gespeichert ✓" : "Speichern"; }
    if (ok) { this._wx = null; this._wxAt = 0; setTimeout(() => { this._formOpen = false; this._render(); this._formOpen = !!this._setOpen && this._module === "einstellungen"; }, 900); }
  }


  _people() {
    // Personen samt Kalender und Farbe kommen aus den Einstellungen (Dashboard-Karte)
    const list = this._cfg().people || [];
    return list.map((p) => {
      let cal = p.calendar;
      if (!cal) {
        // kein Kalender eingetragen: passenden Kalender am Namen erkennen
        cal = Object.keys(this._hass.states).find((id) => id.startsWith("calendar.")
          && (this._hass.states[id].attributes.friendly_name || "").toLowerCase() === String(p.name).toLowerCase());
      }
      const dark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
      const color = (dark && p.color_dark) || p.color || "var(--fa-accent)";
      return { name: p.name, calendar: cal && this._hass.states[cal] ? cal : null, color, family: !!p.family, ini: p.ini || null };
    });
  }

  _dayBounds(offset) {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + offset);
    return d;
  }

  _dayKey(offset) {
    const d = this._dayBounds(offset);
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  // lädt den gewählten Tag und den Folgetag (für die Erinnerungen am Vortag)
  async _loadEvents(force, startOff, days) {
    if (!this._hass || !this._hass.callApi) return;
    const off = startOff != null ? startOff : this._dayOffset;
    const n = days || 2;
    const fresh = (k) => this._loadedDays[k] && Date.now() - this._loadedDays[k] < 4 * 60 * 1000;
    const keys = []; for (let i = 0; i < n; i++) keys.push(this._dayKey(off + i));
    if (!force && keys.every(fresh)) return;
    keys.forEach((k) => { this._loadedDays[k] = Date.now(); });
    this._evLoaded = Date.now();
    const from = this._dayBounds(off), to = this._dayBounds(off + n);
    const cals = this._people().map((p) => p.calendar).filter(Boolean);
    const hol = this._cfg().holidays;
    if (hol && this._hass.states[hol] && !cals.includes(hol)) cals.push(hol);
    for (const tt of this._ttCals()) if (!cals.includes(tt.id)) cals.push(tt.id);
    this._evError = null;
    this._evLoading = (this._evLoading || 0) + 1;
    await Promise.all(cals.map(async (id) => {
      try {
        const list = await this._hass.callApi("GET", `calendars/${id}?start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(to.toISOString())}`);
        // alte Einträge dieses Zeitraums ersetzen (so verschwinden auch gelöschte Termine)
        const keep = (this._events[id] || []).filter((ev) => { const t = this._evTimes(ev); return !(t.s < to && t.e > from); });
        this._events[id] = keep.concat(list || []);
      } catch (err) {
        console.error("Family App: Kalender laden fehlgeschlagen", id, err);
        this._evError = "Ein Kalender konnte nicht geladen werden.";
        keys.forEach((k) => { delete this._loadedDays[k]; });
      }
    }));
    this._evLoading = Math.max(0, (this._evLoading || 1) - 1);
    this._queue();
  }

  /* ---------- Seite „Assistent“ (KI-Eingabe) ---------- */
  _aCfg() { return this._cfg().assistant || {}; }

  async _loadAssist(force) {
    const c = this._aCfg();
    if (!c.proposals || !this._hass.callWS) return;
    this._loadChat(force);
    const stamp = [c.proposals, c.tasks].map((id) => (this._hass.states[id] || {}).last_updated).join("|");
    if (!force && this._aStamp === stamp) return;
    if (this._aBusy) return;
    this._aBusy = true;
    this._aStamp = stamp;
    try {
      const res = await this._hass.callWS({ type: "todo/item/list", entity_id: c.proposals });
      this._proposals = (res.items || []).map((it) => {
        let d = {};
        try { d = JSON.parse(it.description || "{}"); } catch (_) { d = {}; }
        return { uid: it.uid, summary: it.summary, ...d };
      });
      if (c.tasks && this._hass.states[c.tasks]) {
        const t = await this._hass.callWS({ type: "todo/item/list", entity_id: c.tasks });
        this._tasks = (t.items || []).filter((x) => x.status === "needs_action");
      }
      this._aError = null;
    } catch (err) {
      console.error("Family App: Vorschläge laden fehlgeschlagen", err);
      this._aError = "Die Vorschläge konnten nicht geladen werden.";
    }
    this._aBusy = false;
    this._queue();
  }

  // Ingress-Adresse des Dienstes und eine Sitzung dafür holen (geht auch ohne Adminrechte)
  async _ingressUrl() {
    const c = this._aCfg();
    if (!this._ingressBase) {
      const info = await this._hass.callWS({ type: "supervisor/api", endpoint: `/addons/${c.addon}/info`, method: "get" });
      this._ingressBase = info.ingress_url;
    }
    const sess = await this._hass.callWS({ type: "supervisor/api", endpoint: "/ingress/session", method: "post" });
    const secure = location.protocol === "https:" ? ";Secure" : "";
    document.cookie = `ingress_session=${sess.session};path=/api/hassio_ingress/;SameSite=Strict${secure}`;
    return this._ingressBase;
  }

  async _shrinkImage(file) {
    if (!file.type.startsWith("image/") || file.size < 1.5 * 1024 * 1024) return file;
    try {
      const bmp = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = URL.createObjectURL(file); });
      const max = 2200, scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
      const cv = document.createElement("canvas");
      cv.width = Math.round(bmp.width * scale); cv.height = Math.round(bmp.height * scale);
      cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
      const blob = await new Promise((ok) => cv.toBlob(ok, "image/jpeg", 0.85));
      return blob ? new File([blob], (file.name || "foto").replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
    } catch (_) { return file; }
  }

  _namedClip(blob, n) {
    const ext = (blob.type.split("/")[1] || "png").replace("jpeg", "jpg");
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    try { return new File([blob], `Zwischenablage-${stamp}${n ? "-" + n : ""}.${ext}`, { type: blob.type }); }
    catch (_) { blob.name = `Zwischenablage-${stamp}.${ext}`; return blob; }
  }

  async _sendText() {
    const ta = this.shadowRoot.querySelector("#a-text");
    const text = ((ta && ta.value) || this._aText || "").trim();
    if (!text || this._aSending) return;
    this._aSending = true;
    this._aPending = text;
    this._aText = "";
    if (ta) ta.value = "";
    this._formOpen = false;
    this._holdText = 0;
    this._chatScroll = true;
    FA_UPL.err = null;
    this._queue();
    try {
      const r = await this._svc("/text", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, sprache: !!this._aVoice }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.fehler || "Senden fehlgeschlagen (" + r.status + ")");
      this._aVoice = false;
      await this._loadChat(true);
    } catch (err) {
      console.error("Family App: Text senden fehlgeschlagen", err);
      FA_UPL.err = String(err.message || err);
      this._aText = text;
    }
    this._aPending = null;
    this._aSending = false;
    this._chatScroll = true;
    faAll((el) => el._queue());
    this._queue();
  }

  _pickFiles(kind) {
    faSaveNav("assistent", null);
    const inp = document.createElement("input");
    inp.type = "file";
    inp.accept = kind === "foto" || kind === "bild" ? "image/*" : "image/*,application/pdf";
    if (kind === "foto") inp.setAttribute("capture", "environment"); else inp.multiple = true;
    inp.style.cssText = "position:fixed;left:-1000px;top:0;width:1px;height:1px;opacity:0;";
    document.body.appendChild(inp);
    inp.addEventListener("change", () => { this._uploadFiles(inp).finally(() => inp.remove()); }, { once: true });
    inp.click();
  }
  async _uploadFiles(input) {
    const files = Array.from(input.files || []);
    try { input.value = ""; } catch (_) {}
    if (!files.length) return;
    // sofort als Vorschau im Verlauf zeigen, bis der Dienst sie bestätigt hat
    FA_UPL.pend = files.map((f) => ({ name: f.name || "Datei", url: /^image\//.test(f.type || "") ? URL.createObjectURL(f) : null }));
    FA_UPL.msg = null;
    this._chatScroll = true;
    FA_UPL.err = null;
    faAll((el) => el._queue()); this._queue();
    try {
      const base = await this._ingressUrl();
      for (const f0 of files) {
        const f = await this._shrinkImage(f0);
        const fd = new FormData();
        fd.append("datei", f, f.name || "dokument");
        const r = await fetch(base.replace(/\/$/, "") + "/upload", { method: "POST", body: fd, credentials: "same-origin" });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok) throw new Error(j.fehler || "Hochladen fehlgeschlagen (" + r.status + ")");
      }
      FA_UPL.msg = null;
      this._chatScroll = true;
      await this._loadChat(true);
      this._clearPend();
      setTimeout(() => faAll((el) => el._loadAssist(true)), 30000);
    } catch (err) {
      console.error("Family App: Upload fehlgeschlagen", err);
      this._clearPend();
      FA_UPL.msg = null;
      FA_UPL.err = String(err.message || err);
    }
    faAll((el) => el._queue()); this._queue();
  }

  _clearPend() {
    (FA_UPL.pend || []).forEach((x) => { if (x.url) { try { URL.revokeObjectURL(x.url); } catch (_) {} } });
    FA_UPL.pend = [];
  }

  _personCal(name) {
    const p = this._people().find((x) => x.name === name && x.calendar);
    const fam = this._familyCal();
    return { cal: p ? p.calendar : fam, viaFamily: !p || p.calendar === fam };
  }

  _fmtWhen(v) {
    if (v.typ === "aufgabe") return v.faellig ? "bis " + new Date(v.faellig + "T00:00:00").toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" }) : "ohne Frist";
    if (!v.start) return "ohne Datum";
    const s = new Date(v.start.length > 10 ? v.start : v.start + "T00:00:00");
    const d = s.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" });
    const fmtD = (x) => x.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" });
    if (v.ganztaegig || v.start.length <= 10) {
      if (v.ende && v.ende.slice(0, 10) > v.start.slice(0, 10)) {
        const e = new Date(v.ende.slice(0, 10) + "T00:00:00"); e.setDate(e.getDate() - 1);
        if (this._ymd(e) > v.start.slice(0, 10)) return `${d} – ${fmtD(e)} · ganztägig`;
      }
      return d + " · ganztägig";
    }
    const e = v.ende && v.ende.length > 10 ? new Date(v.ende) : null;
    if (e && v.ende.slice(0, 10) !== v.start.slice(0, 10)) return `${d}, ${this._fmtTime(s)} – ${fmtD(e)}, ${this._fmtTime(e)}`;
    return `${d} · ${this._fmtTime(s)}${e ? "–" + this._fmtTime(e) : ""}`;
  }

  async _takeProposal(uid, override) {
    const c = this._aCfg();
    const v = override || (this._proposals || []).find((x) => x.uid === uid);
    if (!v) return;
    try {
      if (v.typ === "krank") {
        const p = this._schoolKids().find((k) => k.name === v.person) || this._people().find((k) => k.name === v.person && k.calendar && !k.family);
        if (!p) throw new Error("Für " + (v.person || "?") + " gibt es keinen Kalender.");
        const von = String(v.start || this._ymd(new Date())).slice(0, 10), bis = String(v.ende || von).slice(0, 10) < von ? von : String(v.ende || von).slice(0, 10);
        await this._hass.callWS({ type: "calendar/event/create", entity_id: p.calendar,
          event: { summary: `${p.name} krank`, dtstart: von, dtend: this._plusDays(bis, 1), description: ["Krankmeldung", ...this._srcLines(v)].join("\n") } });
        if (v.uid) await this._hass.callService("todo", "remove_item", { entity_id: c.proposals, item: v.uid });
        await this._decide(v, "uebernommen");
        await this._loadAssist(true);
        await this._sickAfter(p, von, bis);
        return;
      }
      if (v.typ === "absage") {
        const off = (this._absOff || {})[v.vid] || {};
        const list = (v.termine || []).filter((t, i) => !off[i]);
        if (!list.length) throw new Error("Es ist kein Termin ausgewählt.");
        for (const t of list) {
          const del = { type: "calendar/event/delete", entity_id: t.cal, uid: t.uid };
          if (t.recurrence_id) del.recurrence_id = t.recurrence_id;
          await this._hass.callWS(del);
        }
        if (v.uid) await this._hass.callService("todo", "remove_item", { entity_id: c.proposals, item: v.uid });
        await this._decide(v, "uebernommen");
        this._loadedDays = {};
        this._loadEvents(true);
        await this._loadAssist(true);
        return;
      }
      if (v.typ === "aufgabe") {
        const data = { entity_id: c.tasks, item: (v.person && v.person !== "Familie" ? v.person + ": " : "") + v.titel };
        if (v.faellig) data.due_date = v.faellig;
        const tdesc = [v.notiz || "", ...this._srcLines(v)].filter(Boolean).join("\n");
        if (tdesc) data.description = tdesc;
        await this._hass.callService("todo", "add_item", data);
      } else {
        const { cal, viaFamily } = this._personCal(v.person);
        const allDay = v.ganztaegig || !v.start || v.start.length <= 10;
        let start = (v.start || this._ymd(new Date())).slice(0, allDay ? 10 : 16);
        let end = (v.ende || "").slice(0, allDay ? 10 : 16);
        if (allDay) {
          if (!end || end <= start) { const d = new Date(start + "T00:00:00"); d.setDate(d.getDate() + 1); end = this._ymd(d); }
        } else {
          if (!end || end <= start) { const d = new Date(start); d.setHours(d.getHours() + 1); end = this._ymd(d) + "T" + this._fmtTime(d); }
          start += ":00"; end += ":00";
        }
        const desc = [
          v.einpacken && v.einpacken.length ? "Einpacken: " + v.einpacken.join(", ") : "",
          v.erinnerung ? "Erinnerung: " + v.erinnerung : "",
          v.notiz || "",
          ...this._srcLines(v),
        ].filter(Boolean).join("\n");
        const summary = (viaFamily && v.person && v.person !== "Familie" ? v.person + " " : "") + v.titel;
        const ev = { summary, dtstart: start, dtend: end };
        if (desc) ev.description = desc;
        if (v.ort) ev.location = v.ort;
        if (v.wiederholung) ev.rrule = String(v.wiederholung).replace(/^RRULE:/i, "");
        if (ev.rrule && v.nur_schulzeit) {
          const parts = await this._schoolSeries(ev);
          if (!parts.length) throw new Error("Im Zeitraum liegt kein Schultag.");
          for (const x of parts) await this._hass.callWS({ type: "calendar/event/create", entity_id: cal, event: x });
        } else await this._hass.callWS({ type: "calendar/event/create", entity_id: cal, event: ev });
        if (v.alte_serie && v.alte_serie.uid) {
          try { await this._hass.callWS({ type: "calendar/event/delete", entity_id: v.alte_serie.cal, uid: v.alte_serie.uid }); }
          catch (e) { console.warn("Family App: alte Serie nicht gelöscht", e); }
          this._loadedDays = {};
        }
        // Einpacken und Erinnerung als Aufgabe für den Vortag
        if (c.tasks && ((v.einpacken && v.einpacken.length) || v.erinnerung)) {
          const day = new Date(start.slice(0, 10) + "T00:00:00"); day.setDate(day.getDate() - 1);
          const text = v.einpacken && v.einpacken.length ? `Einpacken für ${v.titel}: ${v.einpacken.join(", ")}` : v.erinnerung;
          await this._hass.callService("todo", "add_item", { entity_id: c.tasks, item: (v.person && v.person !== "Familie" ? v.person + ": " : "") + text, due_date: this._ymd(day) });
        }
        delete this._loadedDays[this._dayKey(0)];
      }
      if (v.uid) await this._hass.callService("todo", "remove_item", { entity_id: c.proposals, item: v.uid });
      await this._decide(v, "uebernommen");
      await this._loadAssist(true);
    } catch (err) {
      console.error("Family App: Übernehmen fehlgeschlagen", err);
      faAsk("Das hat nicht geklappt: " + (err.message || err), "OK", null);
    }
  }

  async _dropProposal(uid) {
    const v = (this._proposals || []).find((x) => x.uid === uid);
    if (!await faAsk(`Vorschlag verwerfen?\n${v ? v.titel : ""}`, "Verwerfen")) return;
    try {
      await this._hass.callService("todo", "remove_item", { entity_id: this._aCfg().proposals, item: uid });
      await this._decide(v, "verworfen");
      await this._loadAssist(true);
    } catch (err) { faAsk("Das hat nicht geklappt.", "OK", null); }
  }

  async _taskDone(uid) {
    try {
      await this._hass.callService("todo", "update_item", { entity_id: this._aCfg().tasks, item: uid, status: "completed" });
      this._tasks = (this._tasks || []).filter((x) => x.uid !== uid);
      await this._loadAssist(true);
    } catch (err) { faAsk("Das hat nicht geklappt.", "OK", null); }
  }

  _editProposal(uid) {
    const v = (this._proposals || []).find((x) => x.uid === uid);
    if (!v) return;
    this._sheet = { kind: "edit", v: { ...v } };
    this._formOpen = false;
    this._render();
    this._formOpen = true;
  }

  _saveEdit() {
    const r = this.shadowRoot, sh = this._sheet;
    if (!sh) return;
    const v = sh.v;
    v.titel = r.querySelector("#ed-titel").value.trim() || v.titel;
    v.person = r.querySelector("#ed-person").value;
    if (v.typ === "aufgabe") {
      v.faellig = r.querySelector("#ed-faellig").value || "";
    } else {
      const allDay = r.querySelector("#ed-ganz").checked;
      v.ganztaegig = allDay;
      const d = r.querySelector("#ed-datum").value;
      let d2 = r.querySelector("#ed-bisdatum").value || d;
      const t1 = r.querySelector("#ed-von").value, t2 = r.querySelector("#ed-bis").value;
      if (!d) { r.querySelector(".formerr").textContent = "Bitte ein Datum wählen."; return; }
      if (d2 < d) { r.querySelector(".formerr").textContent = "Das Ende liegt vor dem Beginn."; return; }
      if (allDay) {
        // Kalender erwarten bei ganztägigen Terminen das Ende als Folgetag
        const e = new Date(d2 + "T00:00:00"); e.setDate(e.getDate() + 1);
        v.start = d; v.ende = this._ymd(e);
      } else {
        v.start = `${d}T${t1 || "09:00"}`;
        v.ende = `${d2}T${t2 || t1 || "10:00"}`;
        if (v.ende <= v.start) { r.querySelector(".formerr").textContent = "Das Ende liegt vor dem Beginn."; return; }
      }
      const ep = r.querySelector("#ed-ein").value.trim();
      v.einpacken = ep ? ep.split(",").map((x) => x.trim()).filter(Boolean) : [];
    }
    this._formOpen = false;
    this._sheet = null;
    this._queue();
    this._takeProposal(v.uid, v);
  }

  _editSheet() {
    const v = this._sheet.v;
    const names = this._people().map((p) => p.name);
    const isTask = v.typ === "aufgabe";
    const date = (v.start || "").slice(0, 10);
    const t1 = v.start && v.start.length > 10 ? v.start.slice(11, 16) : "";
    const t2 = v.ende && v.ende.length > 10 ? v.ende.slice(11, 16) : "";
    const allDay = !!(v.ganztaegig || (v.start && v.start.length <= 10));
    let endDate = (v.ende || "").slice(0, 10) || date;
    if (allDay && v.ende && v.ende.length <= 10 && v.ende > date) { const e = new Date(v.ende + "T00:00:00"); e.setDate(e.getDate() - 1); endDate = this._ymd(e); }
    if (endDate < date) endDate = date;
    return `<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="Vorschlag ändern">
      <div class="sheet-head"><h3>${isTask ? "Aufgabe" : "Termin"} ändern</h3><button class="close" data-act="vcancel">Abbrechen</button></div>
      <div class="form">
        <label>Titel<input id="ed-titel" value="${esc(v.titel)}"></label>
        <label>Für<select id="ed-person">${names.map((n) => `<option ${n === v.person ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>
        ${isTask ? `<label>Fällig am<input id="ed-faellig" type="date" value="${esc(v.faellig || "")}"></label>` : `
          <div class="two"><label>Beginn<input id="ed-datum" type="date" value="${esc(date)}"></label><label>Ende<input id="ed-bisdatum" type="date" value="${esc(endDate)}"></label></div>
          <label class="chk"><input id="ed-ganz" type="checkbox" ${allDay ? "checked" : ""}> ganztägig</label>
          <div class="two" id="ed-zeiten" ${allDay ? "hidden" : ""}><label>Von (Uhrzeit)<input id="ed-von" type="time" value="${esc(t1)}"></label><label>Bis (Uhrzeit)<input id="ed-bis" type="time" value="${esc(t2)}"></label></div>
          <label>Einpacken (mit Komma getrennt)<input id="ed-ein" value="${esc((v.einpacken || []).join(", "))}"></label>`}
        <div class="formerr"></div>
        <button class="savebtn" data-act="vsave">Speichern und übernehmen</button>
      </div></div></div>`;
  }

  /* ---------- Seite „Assistent“ als Chat ---------- */
  async _svc(path, opts) {
    const base = await this._ingressUrl();
    return fetch(base.replace(/\/$/, "") + path, Object.assign({ credentials: "same-origin" }, opts || {}));
  }

  async _loadChat(force) {
    const c = this._aCfg();
    if (!c.addon || !this._hass.callWS) return;
    const st = this._hass.states[c.sensor || "sensor.familien_assistent"];
    const stand = st && st.attributes && st.attributes.verlauf_stand;
    if (!force && this._chat && this._chatStand === stand) return;
    if (this._chatBusy) { this._chatAgain = true; return; }
    this._chatBusy = true;
    this._chatStand = stand;
    try {
      const r = await this._svc("/verlauf");
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error("Verlauf nicht geladen (" + r.status + ")");
      const before = (this._chat || []).length;
      this._chat = j.nachrichten || [];
      if (this._chat.length !== before) this._chatGrew = true;
      this._chatErr = null;
      clearTimeout(this._chatPoll);
      if (this._chat.some((m) => m.status === "liest")) this._chatPoll = setTimeout(() => this._loadChat(true), 15000);
    } catch (err) {
      console.error("Family App: Verlauf laden fehlgeschlagen", err);
      this._chatErr = "Der Verlauf konnte nicht geladen werden.";
    }
    this._chatBusy = false;
    if (this._chatAgain) { this._chatAgain = false; this._loadChat(true); }
    this._queue();
  }

  async _decide(v, status) {
    if (!v || !v.vid) return;
    (this._chat || []).forEach((m) => (m.vorschlaege || []).forEach((x) => {
      if (x.vid === v.vid) { x.status = status; x.von = (this._hass.user && this._hass.user.name) || ""; }
    }));
    try {
      await this._svc("/entscheidung", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vid: v.vid, status }) });
    } catch (err) { console.warn("Family App: Entscheidung nicht gemeldet", err); }
  }

  _linkBase() { return this._aCfg().link || (location.origin + location.pathname); }

  // Quelle als Zeilen für die Beschreibung von Termin und Aufgabe
  _srcLines(v) {
    const q = v.q || {}, out = [];
    if (q.art) {
      const z = q.zeit ? new Date(q.zeit) : null;
      const when = z && isFinite(z) ? z.toLocaleDateString("de-DE", { day: "numeric", month: "numeric", year: "numeric" }) + " " + this._fmtTime(z) : "";
      out.push("Quelle: " + [q.art + (q.name ? ` „${q.name}“` : ""), q.von, when].filter(Boolean).join(" · "));
      if (q.text) out.push(`„${String(q.text).slice(0, 300)}“`);
      if (q.qid) { const b = this._linkBase(); out.push("Original: " + b + (b.indexOf("?") >= 0 ? "&" : "?") + "quelle=" + q.qid); }
    } else if (v.quelle) out.push("Quelle: " + v.quelle);
    return out;
  }

  _rruleText(r) {
    if (!r) return "";
    const p = {};
    String(r).replace(/^RRULE:/i, "").split(";").forEach((kv) => { const [k, val] = kv.split("="); if (k) p[k.toUpperCase()] = val || ""; });
    const n = Number(p.INTERVAL || 1);
    const unit = { DAILY: ["jeden Tag", "Tage"], WEEKLY: ["jede Woche", "Wochen"], MONTHLY: ["jeden Monat", "Monate"], YEARLY: ["jedes Jahr", "Jahre"] }[p.FREQ] || ["regelmäßig", ""];
    let t = n > 1 ? `alle ${n} ${unit[1]}` : unit[0];
    if (p.UNTIL) {
      const u = p.UNTIL.slice(0, 8);
      const d = new Date(`${u.slice(0, 4)}-${u.slice(4, 6)}-${u.slice(6, 8)}T00:00:00`);
      if (isFinite(d)) t += " bis " + d.toLocaleDateString("de-DE", { day: "numeric", month: "long" });
    } else if (p.COUNT) t += ` (${p.COUNT}-mal)`;
    return t;
  }

  _dayLabel(day) {
    const today = this._ymd(new Date());
    const y = new Date(); y.setDate(y.getDate() - 1);
    if (day === today) return "Heute";
    if (day === this._ymd(y)) return "Gestern";
    const d = new Date(day + "T00:00:00");
    return isFinite(d) ? d.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "long" }) : "";
  }

  _pColor(name) {
    const p = this._people().find((x) => x.name === name);
    return p ? p.color : "var(--fa-accent)";
  }

  _cTime(v) {
    if (!v.start) return "ohne Datum";
    const allDay = v.ganztaegig || v.start.length <= 10;
    if (allDay) {
      if (v.ende && v.ende.slice(0, 10) > v.start.slice(0, 10)) {
        const e = new Date(v.ende.slice(0, 10) + "T00:00:00"); e.setDate(e.getDate() - 1);
        if (this._ymd(e) > v.start.slice(0, 10)) return "bis " + e.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" }) + " · ganztägig";
      }
      return "ganztägig";
    }
    const s = new Date(v.start), e = v.ende && v.ende.length > 10 ? new Date(v.ende) : null;
    if (e && v.ende.slice(0, 10) !== v.start.slice(0, 10)) return this._fmtWhen(v);
    return `${this._fmtTime(s)}${e ? "–" + this._fmtTime(e) : ""} Uhr`;
  }

  _cCard(v, p, status, von) {
    if (v.typ === "krank" || v.typ === "absage") return this._cCardSpecial(v, p, status, von);
    const isTask = v.typ === "aufgabe";
    const color = this._pColor(v.person);
    const title = esc(v.titel || v.summary || "");
    const who = esc(v.person || "Familie");
    if (status !== "offen" || !p) {
      const by = von ? " · von " + esc(von) : "";
      const txt = status === "uebernommen" ? `✓ ${isTask ? "in Aufgaben" : "im Kalender"}${by}`
        : status === "verworfen" ? `verworfen${by}` : status === "ersetzt" ? "durch neuen Vorschlag ersetzt" : "nicht mehr offen";
      return `<div class="cdone ${esc(status)}" style="--pc:${esc(color)}"><span class="bar"></span><span class="t"><b>${title}</b>
        <span class="s">${isTask ? "Aufgabe" : who} · ${esc(this._fmtWhen(v))}</span><span class="st">${txt}</span></span></div>`;
    }
    const uid = esc(p.uid);
    if (isTask) {
      return `<div class="ccard task"><span class="cbox" style="border-color:${esc(color)}"></span>
        <span class="t"><b>${title}</b><span class="s">Aufgabe · ${esc(this._fmtWhen(v))}${v.person && v.person !== "Familie" ? " · " + who : ""}</span></span>
        <button class="cbtn" data-act="vedit" data-uid="${uid}" aria-label="Ändern">✎</button>
        <button class="cbtn" data-act="vdrop" data-uid="${uid}" aria-label="Verwerfen">✕</button>
        <button class="cbtn ok" data-act="vtake" data-uid="${uid}" aria-label="Übernehmen">✓</button></div>`;
    }
    let block = `<span class="cdate"><small>–</small><b>?</b><small></small></span>`;
    if (v.start) {
      const d = new Date(v.start.length > 10 ? v.start : v.start + "T00:00:00");
      if (isFinite(d)) block = `<span class="cdate"><small>${esc(d.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "").toUpperCase())}</small><b>${d.getDate()}</b><small>${esc(d.toLocaleDateString("de-DE", { month: "short" }))}</small></span>`;
    }
    const extra = [
      v.ort ? "📍 " + esc(v.ort) : "",
      v.einpacken && v.einpacken.length ? "Einpacken: " + esc(v.einpacken.join(", ")) : "",
      v.wiederholung ? "🔁 " + esc(this._rruleText(v.wiederholung)) + (v.nur_schulzeit ? " · nur in der Schulzeit" : "") : "",
      v.alte_serie ? "ersetzt die bestehende Serie „" + esc(v.alte_serie.summary) + "“" : "",
      v.erinnerung ? "🔔 " + esc(v.erinnerung) : "",
    ].filter(Boolean);
    return `<div class="ccard"><div class="ctop">${block}<span class="t"><b>${title}</b>
        <span class="s">${esc(this._cTime(v))} · <span style="color:${esc(color)};font-weight:600">${who}</span></span>
        ${extra.map((x) => `<span class="x">${x}</span>`).join("")}</span></div>
      <div class="cbtns"><button class="actbtn" data-act="vtake" data-uid="${uid}">Übernehmen</button>
        <button class="actbtn ghost" data-act="vedit" data-uid="${uid}">Ändern</button>
        <button class="cbtn" data-act="vdrop" data-uid="${uid}" aria-label="Verwerfen">✕</button></div></div>`;
  }

  _cCardSpecial(v, p, status, von) {
    const color = this._pColor(v.person);
    const who = esc(v.person || "Familie");
    const fd = (x) => { const d = new Date(String(x).slice(0, 10) + "T00:00:00"); return isFinite(d) ? d.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" }) : ""; };
    const span = v.start ? (String(v.ende || v.start).slice(0, 10) > String(v.start).slice(0, 10) ? `${fd(v.start)} – ${fd(v.ende)}` : fd(v.start)) : "";
    const krank = v.typ === "krank";
    const title = krank ? `${who} krank` : `Absagen: ${esc(v.titel || "")}`;
    if (status !== "offen" || !p) {
      const by = von ? " · von " + esc(von) : "";
      const txt = status === "uebernommen" ? `✓ ${krank ? "eingetragen" : "abgesagt"}${by}` : status === "verworfen" ? `verworfen${by}` : status === "ersetzt" ? "durch neuen Vorschlag ersetzt" : "nicht mehr offen";
      return `<div class="cdone ${esc(status)}" style="--pc:${esc(color)}"><span class="bar"></span><span class="t"><b>${title}</b>
        <span class="s">${krank ? "" : who + " · "}${esc(span)}</span><span class="st">${txt}</span></span></div>`;
    }
    const uid = esc(p.uid);
    let body = "";
    if (!krank) {
      const off = (this._absOff || {})[v.vid] || {};
      const ts = v.termine || [];
      body = ts.length ? `<div class="cabs">${ts.map((t, i) => {
        const d = new Date(t.start.length > 10 ? t.start : t.start + "T00:00:00");
        const when = isFinite(d) ? d.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" }) + (t.start.length > 10 ? " · " + this._fmtTime(d) : "") : t.start;
        const on = !off[i];
        return `<button class="cabrow" data-act="abstoggle" data-v="${esc(v.vid)}" data-i="${i}" role="checkbox" aria-checked="${on}"><span class="hfbox ${on ? "on" : ""}">${on ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>' : ""}</span><span>${esc(t.summary)}</span><span class="s">${esc(when)}</span></button>`;
      }).join("")}</div>` : `<div class="s" style="padding:6px 0">Im Zeitraum habe ich keinen passenden Termin gefunden.</div>`;
    }
    return `<div class="ccard"><div class="ctop"><span class="cdate ${krank ? "sick" : ""}"><small>${krank ? "KRANK" : "AB"}</small><b>${krank ? "✚" : "✕"}</b><small></small></span><span class="t"><b>${title}</b>
        <span class="s">${esc(span)}${krank ? "" : ` · <span style="color:${esc(color)};font-weight:600">${who}</span>`}</span>
        ${krank ? `<span class="x">Kalender, Aufgaben zum Krankmelden und zur Entschuldigung, Frage zur Nanny</span>` : ""}</span></div>${body}
      <div class="cbtns">${krank || (v.termine || []).length ? `<button class="actbtn" data-act="vtake" data-uid="${uid}">${krank ? "Eintragen" : "Absagen"}</button>` : ""}
        <button class="cbtn" data-act="vdrop" data-uid="${uid}" aria-label="Verwerfen">✕</button></div></div>`;
  }

  _cUser(m) {
    const z = new Date(m.zeit);
    const time = isFinite(z) ? this._fmtTime(z) : "";
    const base = this._ingressBase ? this._ingressBase.replace(/\/$/, "") : null;
    const file = (d) => {
      if (!d) return "";
      if (d.mime && d.mime.indexOf("image/") === 0) {
        return `<button class="cimg" data-act="srcopen" data-q="${esc(d.qid)}" aria-label="${esc(d.art || "Bild")} ansehen">${base ? `<img src="${esc(base + "/quelle/" + d.qid)}" alt="" loading="lazy">` : esc(d.art || "Bild")}</button>`;
      }
      return `<button class="cfile" data-act="srcopen" data-q="${esc(d.qid)}">📄 ${esc(d.name || d.art || "Datei")}</button>`;
    };
    let body;
    if (m.art === "mail") {
      const anh = m.anhaenge || [];
      body = `<div class="cbub me"><div class="cmailh">✉︎ Mail · ${esc(m.betreff || "")}</div>${m.text ? `<div class="cmailt">${esc(m.text)}</div>` : ""}</div>${anh.map(file).join("")}`;
    } else if (m.datei) {
      body = file(m.datei) + (m.text ? `<div class="cbub me">${esc(m.text)}</div>` : "");
    } else body = `<div class="cbub me">${esc(m.text || "")}${m.art === "sprache" ? " 🎙" : ""}</div>`;
    return `<div class="cme">${body}<div class="cmeta">${esc(m.von || "")}${time ? " · " + time : ""}</div></div>`;
  }

  _cBot(m, byVid) {
    const av = `<span class="cav"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></svg></span>`;
    if (m.status === "liest") return `<div class="cbot"><div class="cbotrow">${av}<div class="cbub bot typing"><i></i><i></i><i></i> liest …</div></div></div>`;
    const cards = (m.vorschlaege || []).map((v) => {
      const p = byVid[v.vid];
      let st = v.status || "offen";
      if (st === "offen" && !p) st = "weg";
      return this._cCard(p || v, p, st, v.von);
    }).join("");
    const all = cards + (m.stundenplan ? this._ttCard(m) : "");
    return `<div class="cbot"><div class="cbotrow">${av}<div class="cbub bot ${m.status === "fehler" ? "err" : ""}">${esc(m.text || "")}</div></div>${all ? `<div class="ccards">${all}</div>` : ""}</div>`;
  }

  _composer() {
    const rec = this._rec;
    const svg = (d, w) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w || 1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
    if (rec) {
      const s = Math.round((Date.now() - rec.start) / 1000);
      return `<div class="ccomp rec"><span class="recdot"></span><span class="rect">${rec.busy ? "Erkenne Sprache …" : `Aufnahme läuft · 0:${String(s).padStart(2, "0")}`}</span>
        <button class="cic" data-act="recx" aria-label="Aufnahme abbrechen" ${rec.busy ? "disabled" : ""}>${svg("M6 6l12 12M18 6L6 18")}</button>
        <button class="csend" data-act="recstop" aria-label="Aufnahme beenden" ${rec.busy ? "disabled" : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/></svg></button></div>`;
    }
    return `<div class="ccomp">
      ${this._touch() ? `<button class="cic" data-act="upl" data-k="foto" aria-label="Foto aufnehmen">${svg("M4 7h3l2-2h6l2 2h3v12H4zM12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z")}</button>` : ""}
      <button class="cic" data-act="upl" data-k="bild" aria-label="Bild auswählen">${svg("M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01")}</button>
      <button class="cic" data-act="upl" data-k="datei" aria-label="Datei auswählen">${svg("M6 3h9l3 3v15H6zM9 12h6M9 16h6")}</button>
      <textarea id="a-text" rows="1" placeholder="Nachricht …" aria-label="Nachricht an den Assistenten">${esc(this._aText || "")}</textarea>
      ${this._goBtn()}</div>`;
  }

  // Handy und Tablet (Kamera vorhanden) – am Computer gibt es keinen Foto-Knopf
  _touch() {
    try { return window.matchMedia("(pointer: coarse)").matches || (navigator.maxTouchPoints || 0) > 1; } catch (_) { return true; }
  }

  _goBtn() {
    const has = !!String(this._aText || "").trim();
    const icon = has ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3"/></svg>`;
    return `<button class="csend" id="a-go" data-act="${has ? "asend" : "recstart"}" aria-label="${has ? "Senden" : "Sprechen"}" ${this._aSending ? "disabled" : ""}>${icon}</button>`;
  }

  // Beim Tippen: Knopf zwischen Mikrofon und Senden umschalten, Feld mitwachsen lassen (ohne neu zu zeichnen)
  _composerInput(ta) {
    ta.style.height = "auto";
    ta.style.height = Math.min(140, Math.max(44, ta.scrollHeight)) + "px";
    const btn = this.shadowRoot.querySelector("#a-go");
    if (!btn) return;
    const want = String(ta.value || "").trim() ? "asend" : "recstart";
    if (btn.dataset.act !== want) btn.outerHTML = this._goBtn();
  }

  async _recStart() {
    if (this._rec) return;
    if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      faAsk("Die Spracheingabe geht nur über die sichere Adresse (https). Nimm solange das Mikrofon der Tastatur.", "OK", null);
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    let ctx;
    try { ctx = new AC(); } catch (_) { faAsk("Dieses Gerät kann hier nicht aufnehmen. Nimm das Mikrofon der Tastatur.", "OK", null); return; }
    this._formOpen = false;
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    } catch (err) {
      try { ctx.close(); } catch (_) {}
      faAsk("Kein Zugriff auf das Mikrofon. Erlaube es in den Einstellungen – oder nimm das Mikrofon der Tastatur.", "OK", null);
      return;
    }
    const src = ctx.createMediaStreamSource(stream);
    const proc = ctx.createScriptProcessor(4096, 1, 1);
    const rec = { stream, ctx, src, proc, chunks: [], rate: ctx.sampleRate, start: Date.now(), busy: false };
    proc.onaudioprocess = (e) => { if (!rec.busy) rec.chunks.push(new Float32Array(e.inputBuffer.getChannelData(0))); };
    src.connect(proc);
    proc.connect(ctx.destination);
    if (ctx.state === "suspended") { try { await ctx.resume(); } catch (_) {} }
    this._rec = rec;
    FA_UPL.err = null;
    rec.timer = setInterval(() => {
      const s = Math.round((Date.now() - rec.start) / 1000);
      const el = this.shadowRoot.querySelector(".rect");
      if (el && !rec.busy) el.textContent = `Aufnahme läuft · 0:${String(s).padStart(2, "0")}`;
      if (s >= 30) this._recStop();
    }, 500);
    this._queue();
  }

  _recEnd(rec) {
    clearInterval(rec.timer);
    try { rec.proc.disconnect(); rec.src.disconnect(); } catch (_) {}
    try { rec.stream.getTracks().forEach((t) => t.stop()); } catch (_) {}
    try { rec.ctx.close(); } catch (_) {}
  }

  _recCancel() { const r = this._rec; if (!r) return; this._recEnd(r); this._rec = null; this._queue(); }

  async _recStop() {
    const rec = this._rec;
    if (!rec || rec.busy) return;
    rec.busy = true;
    this._recEnd(rec);
    this._queue();
    try {
      const wav = faWav(rec.chunks, rec.rate);
      if (wav.size < 16000) throw new Error("Die Aufnahme war zu kurz.");
      const r = await this._svc("/sprache", { method: "POST", headers: { "Content-Type": "audio/wav" }, body: wav });
      const j = await r.json().catch(() => ({}));
      if (!j.ok) throw new Error(j.fehler || "Die Spracherkennung hat nicht geklappt.");
      const prev = String(this._aText || "").trim();
      this._aText = (prev ? prev + " " : "") + j.text;
      this._aVoice = true;
    } catch (err) {
      FA_UPL.err = String(err.message || err);
    }
    this._rec = null;
    this._queue();
  }

  async _openSource(qid) {
    if (!qid) return;
    this._sheet = { kind: "src", qid, url: null, type: null, err: null };
    this._queue();
    try {
      const r = await this._svc("/quelle/" + encodeURIComponent(qid));
      if (!r.ok) throw new Error(r.status === 404 ? "Das Original ist nicht mehr vorhanden. Originale bleiben ein Jahr gespeichert." : "Das Original konnte nicht geladen werden (" + r.status + ").");
      const b = await r.blob();
      if (this._sheet && this._sheet.qid === qid) { this._sheet.url = URL.createObjectURL(b); this._sheet.type = b.type; }
    } catch (err) {
      if (this._sheet && this._sheet.qid === qid) this._sheet.err = String(err.message || err);
    }
    this._queue();
  }

  _srcSheet() {
    const s = this._sheet;
    let body;
    if (s.err) body = `<div class="err">${esc(s.err)}</div>`;
    else if (!s.url) body = `<div class="empty">Lade das Original …</div>`;
    else if ((s.type || "").indexOf("image/") === 0) body = `<img class="srcimg" src="${esc(s.url)}" alt="Original">`;
    else body = `<div class="vbtns"><a class="actbtn" href="${esc(s.url)}" target="_blank" rel="noopener" style="text-align:center;text-decoration:none">PDF öffnen</a></div>`;
    return `<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="Original">
      <div class="sheet-head"><h3>Original</h3><button class="close" data-act="close">Schließen</button></div>${body}</div></div>`;
  }

  _assistent() {
    const c = this._aCfg();
    if (!c.proposals) return `<header><div><h1>Assistent</h1></div></header><div class="empty">Noch nicht eingerichtet.</div>`;
    this._loadAssist();
    const st = this._hass.states[c.sensor || "sensor.familien_assistent"];
    const props = this._proposals || [];
    const byVid = {};
    props.forEach((p) => { if (p.vid) byVid[p.vid] = p; });
    const chat = this._chat || [];
    const known = new Set();
    chat.forEach((m) => (m.vorschlaege || []).forEach((v) => known.add(v.vid)));
    const legacy = props.filter((p) => !p.vid || !known.has(p.vid));
    const limit = this._chatLimit || 60;
    const shown = chat.slice(-limit);
    let thread = chat.length > limit ? `<button class="cmore" data-act="cmore">Ältere Nachrichten anzeigen</button>` : "";
    let lastDay = "";
    const av = `<span class="cav"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></svg></span>`;
    if (!chat.length && this._chat) {
      thread += `<div class="cbot"><div class="cbotrow">${av}<div class="cbub bot">Schick mir ein Foto, ein PDF oder schreib einfach, was ansteht – zum Beispiel „Lena hat am 14.1. um 15 Uhr Zahnarzt“. Ich mache daraus Vorschläge für Kalender und Aufgaben.</div></div></div>`;
    }
    for (const m of shown) {
      const day = String(m.zeit || "").slice(0, 10);
      if (day && day !== lastDay) { thread += `<div class="cday">${esc(this._dayLabel(day))}</div>`; lastDay = day; }
      thread += m.rolle === "nutzer" ? this._cUser(m) : this._cBot(m, byVid);
    }
    if (legacy.length) {
      thread += `<div class="cbot"><div class="cbotrow">${av}<div class="cbub bot">Noch offen aus früheren Eingängen:</div></div>
        <div class="ccards">${legacy.map((p) => this._cCard(p, p, "offen")).join("")}</div></div>`;
    }
    for (const f of FA_UPL.pend || []) {
      thread += `<div class="cme">${f.url ? `<div class="cimg pend"><img src="${esc(f.url)}" alt=""></div>` : `<div class="cfile pend">📄 ${esc(f.name)}</div>`}<div class="cmeta">wird gesendet …</div></div>`;
    }
    if (this._aPending) thread += `<div class="cme"><div class="cbub me pend">${esc(this._aPending)}</div><div class="cmeta">wird gesendet …</div></div>`;
    else if (FA_UPL.msg) thread += `<div class="cme"><div class="cbub me pend">${esc(FA_UPL.msg)}</div></div>`;

    const errs = [FA_UPL.err, this._chatErr, this._aError, st && st.state === "fehler" && st.attributes.letzter_fehler ? "Assistent: " + st.attributes.letzter_fehler : null].filter(Boolean);
    const tasks = (this._tasks || []).slice().sort((a, b) => String(a.due || "9").localeCompare(String(b.due || "9")));
    const taskRows = tasks.length ? tasks.map((t) => {
      const due = t.due ? new Date(String(t.due).slice(0, 10) + "T00:00:00") : null;
      const late = due && due < this._dayBounds(0);
      return `<div class="crow"><button class="tickbox" data-act="taskdone" data-uid="${esc(t.uid)}" aria-label="Erledigt"></button>
        <span class="t"><b>${esc(t.summary)}</b>${due ? `<span class="s ${late ? "late" : ""}">bis ${due.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" })}</span>` : ""}</span></div>`;
    }).join("") : `<div class="crow"><span class="t"><span class="s">Keine offenen Aufgaben.</span></span></div>`;
    const openRows = props.length ? props.map((p) => `<div class="crow" style="--pc:${esc(this._pColor(p.person))}"><span class="bar"></span>
        <span class="t"><b>${esc(p.titel || p.summary)}</b><span class="s">${esc(this._fmtWhen(p))}</span></span>
        <button class="cbtn ok" data-act="vtake" data-uid="${esc(p.uid)}" aria-label="Übernehmen">✓</button></div>`).join("")
      : `<div class="crow"><span class="t"><span class="s">Nichts offen.</span></span></div>`;

    return `<div class="chat">
      <div class="ccol">
        <header class="chead"><div><h1>Assistent</h1></div>${props.length ? `<button class="cchip" data-act="copen">${props.length} offen</button>` : ""}</header>
        <div class="cthread">${thread}</div>
        <div class="cwrap">${errs.map((e) => `<div class="cerr">${esc(e)}</div>`).join("")}${this._composer()}</div>
        <div class="cend"></div>
      </div>
      <aside class="caside"><h2>Offene Vorschläge · ${props.length}</h2><div class="clist">${openRows}</div>
        <h2>Aufgaben</h2><div class="clist">${taskRows}</div></aside>
    </div>
    ${this._sheet && this._sheet.kind === "edit" ? this._editSheet() : ""}`;
  }

  /* ---------- Seite „Mehr“ und Taschengeld ---------- */
  _mehr() {
    if (this._module === "taschengeld") return this._taschengeld();
    if (this._module === "pakete") return this._paketeSeite();
    if (this._module === "system") return this._system();
    if (this._module === "einstellungen") return this._einstellungen();
    const admin = !!(this._hass && this._hass.user && this._hass.user.is_admin);
    if (admin) this._loadSystem();
    const mods = [
      ["taschengeld", "Taschengeld", "💰", "Wochen abhaken, Portemonnaie", true],
      ["pakete", "Pakete", "📦", this._pkSummary(), true],
      ["ordner", "Familienordner", "🗂️", "kommt später", false],
      ["garten", "Garten", "🌱", "kommt später", false],
      ["aquarium", "Aquarium", "🐟", "kommt später", false],
      ["einstellungen", "Einstellungen", "⚙️", "Personen, Nanny, Schule, Mitgeben", true],
    ];
    if (admin) mods.push(["system", "System", "🩺", this._sysSummaryText(), true]);
    return `<header><div><h1>Mehr</h1></div>${this._isNarrow() ? `<div class="hright">${this._userChip()}</div>` : ""}</header>
      <div class="mods">${mods.map(([k, n, ic, sub, ok]) => `<button class="mod" data-act="module" data-m="${k}" ${ok ? "" : "disabled"}>
        <span class="mic">${ic}</span><span><span class="n">${n}</span><span class="s">${sub}</span></span></button>`).join("")}</div>
      <div class="ver">Family App ${VERSION}</div>`;
  }

  /* ---------- Seite „System“ (nur für Admins) ---------- */
  _sysCfg() { return this._cfg().system || {}; }
  _ago(ts) {
    if (!ts) return "nie";
    const t = new Date(ts).getTime();
    if (!isFinite(t)) return "–";
    const m = Math.round((Date.now() - t) / 60000);
    if (m < -1) { const f = -m; return f < 60 ? `in ${f} Min.` : f < 1440 ? `in ${Math.round(f / 60)} Std.` : `in ${Math.round(f / 1440)} Tagen`; }
    if (m < 1) return "gerade eben";
    if (m < 60) return `vor ${m} Min.`;
    if (m < 1440) return `vor ${Math.round(m / 60)} Std.`;
    const d = Math.round(m / 1440);
    return d === 1 ? "vor 1 Tag" : `vor ${d} Tagen`;
  }
  _hoursSince(ts) { const t = new Date(ts).getTime(); return isFinite(t) ? (Date.now() - t) / 36e5 : Infinity; }

  async _loadSystem(force) {
    const h = this._hass;
    if (!h || !h.callWS || !h.user || !h.user.is_admin) return;
    if (!force && this._sys && Date.now() - (this._sysAt || 0) < 60000) return;
    if (this._sysBusy) return;
    this._sysBusy = true;
    this._sysAt = Date.now();
    const ws = async (msg) => { try { return await h.callWS(msg); } catch (e) { return null; } };
    const [entries, issues, traces, backups] = await Promise.all([
      ws({ type: "config_entries/get" }),
      ws({ type: "repairs/list_issues" }),
      ws({ type: "trace/list", domain: "automation" }),
      ws({ type: "backup/info" }),
    ]);
    this._sys = { entries, issues, traces, backups };
    this._sysBusy = false;
    this._queue();
  }

  // Ampel-Zeilen für alle Bereiche: [{l:"ok|warn|bad|off", n, s, v}]
  _sysData() {
    const h = this._hass, st = h.states, cfg = this._sysCfg(), sys = this._sys || {};
    const out = {};
    const row = (l, n, s, v) => ({ l, n, s: s || "", v: v || "" });
    const ALL = Object.keys(st).map((id) => st[id].entity_id === id ? st[id] : Object.assign({}, st[id], { entity_id: id }));

    // KI & Assistent
    const ac = this._aCfg();
    const ki = [];
    const fa = st[cfg.assistant_sensor || "sensor.familien_assistent"];
    if (!fa || fa.state === "unavailable" || fa.state === "unknown") ki.push(row("bad", "Familien-Assistent", "Dienst läuft nicht – unter Einstellungen → Apps neu starten"));
    else if (fa.state === "fehler") ki.push(row("bad", "Familien-Assistent", fa.attributes.letzter_fehler || "Fehler", this._ago(fa.attributes.letzter_fehler_zeit)));
    else ki.push(row("ok", "Familien-Assistent", `Version ${fa.attributes.version || "?"} · läuft`, ""));
    if (fa && fa.attributes) {
      const pf = fa.attributes.postfach;
      if (!pf || pf === "nicht eingerichtet") ki.push(row("warn", "Postfach", "noch nicht eingerichtet (App-Passwort fehlt)"));
      else {
        const age = this._hoursSince(fa.attributes.letzter_abruf);
        ki.push(row(age < 1 ? "ok" : age < 3 ? "warn" : "bad", "Postfach", age < 3 ? "wird regelmäßig abgerufen" : "kein Abruf seit Längerem – Passwort prüfen", this._ago(fa.attributes.letzter_abruf)));
      }
    }
    const kiEnt = st[cfg.ki_entity || "ai_task.arbeitszimmer_claude_ai_task"];
    ki.push(row(!kiEnt ? "bad" : kiEnt.state === "unavailable" ? "bad" : "ok", "Claude (KI)", !kiEnt ? "KI-Integration fehlt" : kiEnt.state === "unavailable" ? "nicht erreichbar – API-Schlüssel oder Guthaben prüfen" : "verbunden"));
    if (fa && fa.attributes) {
      const n = Number(fa.attributes.dokumente_monat || 0);
      const per = Number(cfg.cost_per_document || 0.025);
      ki.push(row("ok", "Kosten diesen Monat", `${n} Dokument${n === 1 ? "" : "e"} ausgewertet · grobe Schätzung`, `≈ ${this._euro(n * per)}`));
    }
    if (ac.proposals && st[ac.proposals]) {
      const open = Number(st[ac.proposals].state) || 0;
      ki.push(row(open > 5 ? "warn" : "ok", "Offene Vorschläge", open ? "warten auf Prüfung" : "nichts offen", String(open)));
    }
    out.ki = ki;

    // Verbindungen
    const names = { google: "Google Kalender", cloud: "Nabu Casa (Fernzugriff)", hacs: "Marketplace", hue: "Philips Hue", fritz: "FRITZ!Box", anthropic: "Claude (Anthropic)", mobile_app: "HA-App auf Handys", better_thermostat: "Better Thermostat", ha_mcp_tools: "KI-Werkzeug (BieAi)", tapo: "Tapo", shelly: "Shelly", zha: "Zigbee", matter: "Matter" };
    const lvl = (e) => e.disabled_by ? "off" : e.state === "loaded" ? "ok" : e.state === "setup_retry" || e.state === "setup_in_progress" ? "warn" : e.state === "not_loaded" ? "warn" : "bad";
    const stText = { loaded: "verbunden", setup_retry: "verbindet neu …", setup_error: "Einrichtung fehlgeschlagen", migration_error: "Fehler nach Update", failed_unload: "hängt", not_loaded: "nicht geladen", setup_in_progress: "startet …" };
    const con = [];
    const entries = Array.isArray(sys.entries) ? sys.entries : null;
    if (entries) {
      const rank = { bad: 0, warn: 1, ok: 2, off: 3 };
      const byDom = {};
      for (const e of entries) {
        if (!names[e.domain]) continue;
        const l = lvl(e);
        const cur = byDom[e.domain];
        if (!cur || rank[l] < rank[cur.l]) byDom[e.domain] = { l, e, n: (cur ? cur.n : 0) + 1 };
        else cur.n++;
      }
      for (const d of Object.keys(names)) {
        const b = byDom[d];
        if (!b) continue;
        const why = b.l === "ok" ? (b.n > 1 ? `${b.n} Verbindungen` : "verbunden") : `${b.e.title}: ${stText[b.e.state] || b.e.state}${b.e.reason ? " – " + b.e.reason : ""}`;
        con.push(row(b.l, names[d], why));
      }
      const rem = st["binary_sensor.remote_ui"];
      if (rem) {
        const i = con.findIndex((r) => r.n.startsWith("Nabu Casa"));
        const r = row(rem.state === "on" ? "ok" : "bad", "Nabu Casa (Fernzugriff)", rem.state === "on" ? "von unterwegs erreichbar" : "Fernzugriff aus – App von unterwegs nicht erreichbar");
        if (i >= 0) con[i] = r; else con.push(r);
      }
      const other = entries.filter((e) => !names[e.domain] && !e.disabled_by);
      const bad = other.filter((e) => lvl(e) !== "ok");
      for (const e of bad) con.push(row(lvl(e), e.title || e.domain, `${e.domain}: ${stText[e.state] || e.state}${e.reason ? " – " + e.reason : ""}`));
      con.push(row("ok", "Weitere Integrationen", bad.length ? `${other.length - bad.length} von ${other.length} laufen` : `alle ${other.length} laufen`));
    } else con.push(row("off", "Verbindungen", "werden geladen …"));
    const issues = sys.issues && Array.isArray(sys.issues.issues) ? sys.issues.issues.filter((i) => !i.ignored && !i.dismissed_version) : [];
    if (issues.length) {
      for (const i of issues.slice(0, 6)) con.push(row(i.severity === "error" || i.severity === "critical" ? "bad" : "warn", "Reparatur: " + (i.domain || "System"), String(i.translation_key || i.issue_id).replace(/_/g, " ")));
      if (issues.length > 6) con.push(row("warn", "Weitere Reparaturen", "unter Einstellungen → Reparaturen", String(issues.length - 6)));
    }
    out.con = con;

    // Automationen
    const last = {};
    const traces = Array.isArray(sys.traces) ? sys.traces : [];
    for (const t of traces) {
      const k = t.item_id;
      const ts = (t.timestamp && t.timestamp.start) || "";
      if (!last[k] || ts > last[k].ts) last[k] = { ts, t };
    }
    const autos = ALL.filter((s) => s.entity_id.startsWith("automation."));
    const arows = autos.map((a) => {
      const tr = last[a.attributes.id];
      const err = tr && (tr.t.error || tr.t.script_execution === "error");
      const n = a.attributes.friendly_name || a.entity_id;
      if (a.state === "unavailable") return row("bad", n, "fehlerhaft – lässt sich nicht laden");
      if (err) return row("bad", n, "Fehler beim letzten Lauf" + (tr.t.error ? ": " + tr.t.error : ""), this._ago(tr.ts));
      if (a.state === "off") return row("off", n, "ausgeschaltet");
      return row("ok", n, a.attributes.last_triggered ? "zuletzt gelaufen" : "noch nie ausgelöst", a.attributes.last_triggered ? this._ago(a.attributes.last_triggered) : "");
    });
    const rk = { bad: 0, warn: 1, off: 2, ok: 3 };
    arows.sort((a, b) => rk[a.l] - rk[b.l] || a.n.localeCompare(b.n, "de"));
    out.auto = arows;

    // Backups
    const bk = [];
    const lastOk = st[cfg.backup_last || "sensor.backup_letztes_erfolgreiches_automatisches_backup"];
    const lastTry = st[cfg.backup_attempt || "sensor.backup_zuletzt_versuchtes_automatisches_backup"];
    const next = st[cfg.backup_next || "sensor.backup_nachstes_geplantes_automatisches_backup"];
    const size = st[cfg.backup_size || "sensor.backup_grosse_des_letzten_erfolgreichen_automatischen_backups"];
    if (lastOk) {
      const age = this._hoursSince(lastOk.state);
      bk.push(row(age < 30 ? "ok" : age < 72 ? "warn" : "bad", "Letztes Backup", size && isFinite(Number(size.state)) ? `${Math.round(Number(size.state))} MB` : "", this._ago(lastOk.state)));
    } else bk.push(row("bad", "Letztes Backup", "keine Angaben – Backup-Einstellungen prüfen"));
    if (lastTry && lastOk && new Date(lastTry.state) - new Date(lastOk.state) > 3600e3) bk.push(row("bad", "Letzter Versuch", "fehlgeschlagen", this._ago(lastTry.state)));
    if (next) bk.push(row("ok", "Nächstes Backup", "automatisch", this._ago(next.state)));
    const binfo = sys.backups;
    if (binfo && Array.isArray(binfo.backups) && binfo.backups.length) {
      const newest = binfo.backups.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
      const agentName = (id) => id === "backup.local" || id === "hassio.local" ? "Home Assistant (lokal)" : id === "cloud.cloud" ? "Nabu Casa Cloud" : id.startsWith("hassio.") ? "Netzlaufwerk " + id.slice(7) : id;
      const ag = Object.keys(newest.agents || {});
      bk.push(row(ag.length > 1 ? "ok" : "warn", "Speicherorte", ag.length ? ag.map(agentName).join(", ") : "unbekannt", ag.length > 1 ? "" : "nur 1 Ort"));
      bk.push(row("ok", "Gespeicherte Backups", "insgesamt", String(binfo.backups.length)));
    }
    out.backup = bk;

    // Batterien
    const ex = new RegExp(cfg.battery_exclude || "auto_|ladezustand|ladestatus|hochvolt|flipz4|sm_x616b|iphone", "i");
    const bat = ALL.filter((s) => s.entity_id.startsWith("sensor.") && s.attributes.device_class === "battery" && !ex.test(s.entity_id + " " + (s.attributes.friendly_name || "")));
    const brows = bat.map((s) => {
      const n = (s.attributes.friendly_name || s.entity_id).replace(/\s*(Batterie(stand)?|Battery level)\s*$/i, "");
      const v = Number(s.state);
      if (!isFinite(v)) return row("off", n, "nicht erreichbar");
      return row(v < 20 ? "bad" : v < 35 ? "warn" : "ok", n, v < 20 ? "bald wechseln" : "", `${Math.round(v)} %`);
    });
    brows.sort((a, b) => rk[a.l] - rk[b.l] || (parseFloat(a.v) || 999) - (parseFloat(b.v) || 999));
    out.batt = brows;

    // Handys, Push, GPS
    const ph = [];
    const pushes = Object.keys((h.services && h.services.notify) || {}).filter((k) => k.startsWith("mobile_app_"));
    const persons = ALL.filter((s) => s.entity_id.startsWith("person."));
    for (const p of persons) {
      const trk = (p.attributes.device_trackers || []).map((id) => st[id]).filter(Boolean);
      const gps = trk.find((t) => t.attributes.source_type === "gps");
      const n = p.attributes.friendly_name || p.entity_id;
      if (!gps) ph.push(row("warn", n, "kein GPS – HA-App noch nicht eingerichtet"));
      else {
        const age = this._hoursSince(gps.last_updated);
        ph.push(row(age < 6 ? "ok" : age < 24 ? "warn" : "bad", n, age < 24 ? "GPS-Ortung aktiv" : "GPS meldet sich nicht – Standortfreigabe in der App prüfen", this._ago(gps.last_updated)));
      }
    }
    ph.push(row(pushes.length ? "ok" : "bad", "Push-Nachrichten", pushes.length ? `${pushes.length} Gerät${pushes.length === 1 ? "" : "e"} angemeldet` : "kein Gerät angemeldet"));
    out.phones = ph;

    // Updates
    const ups = ALL.filter((s) => s.entity_id.startsWith("update.") && s.state === "on");
    out.upd = ups.length
      ? ups.map((u) => row("warn", u.attributes.title || u.attributes.friendly_name, `${u.attributes.installed_version || "?"} → ${u.attributes.latest_version || "?"}`))
      : [row("ok", "Alles aktuell", "keine Updates offen")];
    return out;
  }

  _sysCounts(d) {
    const all = [].concat(...Object.values(d));
    return { bad: all.filter((r) => r.l === "bad").length, warn: all.filter((r) => r.l === "warn").length };
  }
  _sysSummaryText() {
    try {
      const c = this._sysCounts(this._sysData());
      return c.bad ? `${c.bad} Problem${c.bad === 1 ? "" : "e"}` : c.warn ? `${c.warn} Hinweis${c.warn === 1 ? "" : "e"}` : "Alles in Ordnung";
    } catch (_) { return "Verbindungen, Backups, KI"; }
  }

  _system() {
    const h = this._hass;
    const back = `<button class="backlink" data-act="module" data-m="">‹ Mehr</button>`;
    if (!h.user || !h.user.is_admin) return `<header class="dayhead"><div><div class="datehead">${back}</div><h1>System</h1></div></header><div class="empty">Nur für Eltern mit Admin-Zugang.</div>`;
    this._loadSystem();
    const d = this._sysData();
    const c = this._sysCounts(d);
    const worst = (rows) => rows.some((r) => r.l === "bad") ? "bad" : rows.some((r) => r.l === "warn") ? "warn" : "ok";
    const rowsHtml = (rows) => rows.map((r) => `<div class="row"><span class="dot ${r.l}"></span><div class="t"><div class="n">${esc(r.n)}</div>${r.s ? `<div class="s">${esc(r.s)}</div>` : ""}</div>${r.v ? `<div class="v">${esc(r.v)}</div>` : ""}</div>`).join("");
    const sec = (k, title, rows, opts = {}) => {
      let shown = rows, more = "";
      if (opts.collapse) {
        const all = (this._sysAll || {})[k];
        const prob = rows.filter((r) => r.l !== "ok");
        if (!all) shown = prob.length ? prob : [];
        const okN = rows.length - prob.length;
        if (!all && !prob.length) shown = [{ l: "ok", n: opts.okText || "Alles in Ordnung", s: `${okN} ${opts.unit || "Einträge"}`, v: "" }];
        more = `<button class="linkbtn" data-act="sysall" data-k="${k}">${all ? "Nur Auffälliges zeigen" : `Alle ${rows.length} zeigen`}</button>`;
      }
      return `<section><h2><span class="dot ${worst(rows)}"></span>${title}</h2><div class="list">${rowsHtml(shown)}${more}${opts.extra || ""}</div></section>`;
    };
    const billing = `<a class="linkbtn" href="https://console.anthropic.com/settings/billing" target="_blank" rel="noopener">Guthaben in der Anthropic Console ansehen ›</a>`;
    const status = c.bad ? `<span class="dot bad"></span>${c.bad} Problem${c.bad === 1 ? "" : "e"}` : c.warn ? `<span class="dot warn"></span>${c.warn} Hinweis${c.warn === 1 ? "" : "e"}` : `<span class="dot ok"></span>Alles in Ordnung`;
    return `
      <header class="dayhead"><div><div class="datehead">${back}</div><h1>System</h1><div class="sub">Was die App zum Laufen braucht – nur für euch Eltern sichtbar.</div></div></header>
      <div class="sysbar"><span class="chip">${status}</span><button class="chip" data-act="sysref">↻ Aktualisieren</button><span class="sub">Stand ${this._ago(this._sysAt)}</span></div>
      <div class="sysgrid">
        ${sec("ki", "KI-Assistent", d.ki, { extra: billing })}
        ${sec("con", "Verbindungen", d.con)}
        ${sec("backup", "Backups", d.backup)}
        ${sec("phones", "Handys, Push & GPS", d.phones)}
        ${sec("auto", "Automationen", d.auto, { collapse: true, okText: "Alle laufen", unit: "Automationen" })}
        ${sec("batt", "Batterien", d.batt, { collapse: true, okText: "Alle Batterien gut", unit: "Geräte" })}
        ${sec("upd", "Updates", d.upd)}
      </div>
      <div class="info">Bei Rot kommt eine Push-Nachricht. Updates bitte erst einspielen, wenn ihr zu Hause seid.</div>
      <section><h2>Home Assistant</h2><div class="list">
        <a class="row" href="/config/dashboard" target="_top"><span class="dot ok"></span><div class="t"><div class="n">Einstellungen öffnen</div><div class="s">Home Assistant mit Seitenleiste, z. B. für Geräte und Automationen</div></div></a>
        <a class="row" href="${location.pathname}?disable_km" target="_top"><span class="dot ok"></span><div class="t"><div class="n">Diese Seite mit Home-Assistant-Leisten</div><div class="s">blendet Kopfzeile und Seitenleiste einmal wieder ein</div></div></a>
      </div></section>
      <div class="ver">Family App ${VERSION}</div>`;
  }


  /* ---------- Termin-Details, Ändern und Löschen ---------- */
  _isAdmin() { return !!(this._hass && this._hass.user && this._hass.user.is_admin); }
  _evKey(i) {
    this._evMap = this._evMap || {};
    const ev = i.ev;
    const k = [i.cal, ev.uid || ev.summary, ev.recurrence_id || i.t.s.getTime()].join("|");
    this._evMap[k] = i;
    return esc(k);
  }
  _evLoc(ev) { return String(ev.location || "").trim(); }
  _evPack(ev) { const m = /^Einpacken:\s*(.+)$/m.exec(ev.description || ""); return m ? m[1].trim() : ""; }
  // Kurze Zusatzzeile in Listen: Ort, Einpacken, Notiz
  _evExtra(i) {
    const ev = i.ev, out = [];
    const loc = this._evLoc(ev);
    if (loc) out.push("📍 " + esc(loc.length > 40 ? loc.slice(0, 38) + "…" : loc));
    if (this._evPack(ev)) out.push("🎒");
    const note = String(ev.description || "").split("\n").map((l) => l.trim()).filter((l) => l && !/^(Einpacken|Erinnerung|Quelle|Original):/.test(l) && !/^„/.test(l));
    if (note.length) out.push("📝");
    return out.join(" · ");
  }
  _fmtSpan(t) {
    const fd = (d) => d.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" });
    if (t.allDay) {
      const last = new Date(t.e); last.setDate(last.getDate() - 1);
      return last > t.s ? `${fd(t.s)} – ${fd(last)} · ganztägig` : `${fd(t.s)} · ganztägig`;
    }
    if (this._ymd(t.s) !== this._ymd(t.e)) return `${fd(t.s)}, ${this._fmtTime(t.s)} – ${fd(t.e)}, ${this._fmtTime(t.e)}`;
    return `${fd(t.s)} · ${this._fmtTime(t.s)}–${this._fmtTime(t.e)}`;
  }
  _isSeries(ev) { return !!(ev.rrule || ev.recurrence_id); }
  _ownerOf(i) { return i.owner || i.person || {}; }
  _plainTitle(i) {
    const o = this._ownerOf(i), t = String(i.ev.summary || "");
    if (i.person && i.person.family && o && !o.family && t.toLowerCase().startsWith(String(o.name).toLowerCase() + " ")) return t.slice(o.name.length + 1);
    return t;
  }

  _openEvent(k) {
    const i = (this._evMap || {})[k];
    if (!i) return;
    if (this._isNannyTitle(i.title || i.ev.summary || "") && !i.t.allDay) {
      this._sheet = { kind: "nan", off: this._offOf(this._ymd(i.t.s)), k };
      this._queue();
      return;
    }
    this._sheet = { kind: "evd", k };
    this._queue();
  }

  _evDetailSheet() {
    const i = (this._evMap || {})[this._sheet.k];
    if (!i) { this._sheet = null; return ""; }
    const ev = i.ev, o = this._ownerOf(i), admin = this._isAdmin(), series = this._isSeries(ev);
    const loc = this._evLoc(ev);
    const lines = String(ev.description || "").split("\n").map((l) => l.trim()).filter(Boolean);
    const pack = this._evPack(ev);
    const orig = lines.map((l) => /^Original:.*[?&]quelle=([A-Za-z0-9]+)/.exec(l)).find(Boolean);
    const rest = lines.filter((l) => !/^(Einpacken|Original):/.test(l));
    const color = o.color || "var(--fa-accent)";
    return `<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="Termin">
      <div class="sheet-head"><h3>${esc(this._plainTitle(i))}</h3><button class="close" data-act="vcancel">Schließen</button></div>
      <div class="evd" style="--pc:${esc(color)}">
        <div class="evd-row"><span class="evd-ic">👤</span><span>${esc(o.name || "Familie")}</span></div>
        <div class="evd-row"><span class="evd-ic">🕒</span><span>${esc(this._fmtSpan(i.t))}</span></div>
        ${this._adSuspicious(i) ? `<div class="evd-row warnrow"><span class="evd-ic">⚠︎</span><span>Ganztägig über ${this._adDays(i)} Tage – stimmt das Ende? Sonst bitte im Kalender korrigieren.</span></div>` : ""}
        ${series ? `<div class="evd-row"><span class="evd-ic">🔁</span><span>Serientermin</span></div>` : ""}
        ${loc ? `<div class="evd-row"><span class="evd-ic">📍</span><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc)}" target="_blank" rel="noopener">${esc(loc)}</a></div>` : ""}
        ${pack ? `<div class="evd-row"><span class="evd-ic">🎒</span><span>${esc(pack)}</span></div>` : ""}
        ${rest.length ? `<div class="evd-note">${rest.map((l) => esc(l)).join("<br>")}</div>` : ""}
        ${orig ? `<div class="vbtns"><button class="actbtn ghost" data-act="srcopen" data-q="${esc(orig[1])}">Quelle ansehen</button></div>` : ""}
      </div>
      ${admin ? `<div class="vbtns evd-btns">
        ${series ? "" : `<button class="actbtn" data-act="evedit">Ändern</button>`}
        <button class="actbtn ghost" data-act="evdel">${series ? "Nur diesen Termin löschen" : "Löschen"}</button></div>
        ${series ? `<div class="s evd-hint">Die ganze Serie änderst du in der Google-Kalender-App.</div>` : ""}` : ""}
      </div></div>`;
  }

  _editEvent() {
    const i = (this._evMap || {})[this._sheet && this._sheet.k];
    if (!i || this._isSeries(i.ev)) return;
    this._sheet = { kind: "evedit", k: this._sheet.k };
    this._formOpen = false;
    this._render();
    this._formOpen = true;
  }

  _evEditSheet() {
    const i = (this._evMap || {})[this._sheet.k];
    if (!i) { this._sheet = null; return ""; }
    const ev = i.ev, o = this._ownerOf(i), t = i.t;
    const names = this._people().map((p) => p.name);
    const d1 = this._ymd(t.s);
    let d2 = this._ymd(t.e);
    if (t.allDay) { const l = new Date(t.e); l.setDate(l.getDate() - 1); d2 = this._ymd(l < t.s ? t.s : l); }
    const t1 = t.allDay ? "" : this._fmtTime(t.s), t2 = t.allDay ? "" : this._fmtTime(t.e);
    return `<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="Termin ändern">
      <div class="sheet-head"><h3>Termin ändern</h3><button class="close" data-act="vcancel">Abbrechen</button></div>
      <div class="form">
        <label>Titel<input id="ed-titel" value="${esc(this._plainTitle(i))}"></label>
        <label>Für<select id="ed-person">${names.map((n) => `<option ${n === o.name ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>
        <div class="two"><label>Beginn<input id="ed-datum" type="date" value="${esc(d1)}"></label><label>Ende<input id="ed-bisdatum" type="date" value="${esc(d2)}"></label></div>
        <label class="chk"><input id="ed-ganz" type="checkbox" ${t.allDay ? "checked" : ""}> ganztägig</label>
        <div class="two" id="ed-zeiten" ${t.allDay ? "hidden" : ""}><label>Von (Uhrzeit)<input id="ed-von" type="time" value="${esc(t1)}"></label><label>Bis (Uhrzeit)<input id="ed-bis" type="time" value="${esc(t2)}"></label></div>
        <label>Ort<input id="ed-ort" value="${esc(ev.location || "")}"></label>
        <label>Notiz<textarea id="ed-notiz" rows="4">${esc(ev.description || "")}</textarea></label>
        <div class="formerr"></div>
        <button class="savebtn" data-act="evsave">Speichern</button>
      </div></div></div>`;
  }

  async _saveEvent() {
    const r = this.shadowRoot, sh = this._sheet;
    const i = (this._evMap || {})[sh && sh.k];
    if (!i) return;
    const err = (m) => { const e = r.querySelector(".formerr"); if (e) e.textContent = m; };
    const titel = r.querySelector("#ed-titel").value.trim();
    const person = r.querySelector("#ed-person").value;
    const allDay = r.querySelector("#ed-ganz").checked;
    const d = r.querySelector("#ed-datum").value;
    const d2 = r.querySelector("#ed-bisdatum").value || d;
    const t1 = r.querySelector("#ed-von").value, t2 = r.querySelector("#ed-bis").value;
    const ort = r.querySelector("#ed-ort").value.trim();
    const notiz = r.querySelector("#ed-notiz").value.trim();
    if (!titel) return err("Bitte einen Titel eingeben.");
    if (this._isNannyTitle(titel)) return err("Nanny-Einträge bitte über das Nanny-Fenster anlegen (Tipp auf „Nanny offen“ oder auf den Nanny-Eintrag).");
    if (!d) return err("Bitte ein Datum wählen.");
    if (d2 < d) return err("Das Ende liegt vor dem Beginn.");
    let dtstart, dtend;
    if (allDay) {
      const e = new Date(d2 + "T00:00:00"); e.setDate(e.getDate() + 1);
      dtstart = d; dtend = this._ymd(e);
    } else {
      dtstart = `${d}T${t1 || "09:00"}:00`;
      dtend = `${d2}T${t2 || t1 || "10:00"}:00`;
      if (dtend <= dtstart) return err("Das Ende liegt vor dem Beginn.");
    }
    // Gleiche Person: im bisherigen Kalender bleiben; neue Person: in deren Kalender
    const same = person === this._ownerOf(i).name;
    const target = same ? { cal: i.cal, viaFamily: !!(i.person && i.person.family) } : this._personCal(person);
    const { cal, viaFamily } = target;
    const summary = (viaFamily && person && person !== "Familie" ? person + " " : "") + titel;
    const ev = { summary, dtstart, dtend };
    if (notiz) ev.description = notiz;
    if (ort) ev.location = ort;
    const btn = r.querySelector("[data-act=evsave]");
    if (btn) { btn.disabled = true; btn.textContent = "Speichert …"; }
    try {
      // Google-Kalender können über HA nicht ändern: neu anlegen, dann den alten löschen
      await this._hass.callWS({ type: "calendar/event/create", entity_id: cal, event: ev });
      await this._hass.callWS({ type: "calendar/event/delete", entity_id: i.cal, uid: i.ev.uid });
    } catch (e) {
      console.error("Family App: Termin speichern fehlgeschlagen", e);
      if (btn) { btn.disabled = false; btn.textContent = "Speichern"; }
      return err("Das hat nicht geklappt: " + (e.message || e));
    }
    this._formOpen = false;
    this._sheet = null;
    this._afterEventChange();
  }

  async _deleteEvent() {
    const i = (this._evMap || {})[this._sheet && this._sheet.k];
    if (!i) return;
    const series = this._isSeries(i.ev);
    const when = this._fmtSpan(i.t);
    if (!await faAsk(`${series ? "Nur diesen Termin der Serie löschen?" : "Termin löschen?"}\n${this._plainTitle(i)} – ${when}`, "Löschen")) return;
    const msg = { type: "calendar/event/delete", entity_id: i.cal, uid: i.ev.uid };
    if (series && i.ev.recurrence_id) msg.recurrence_id = i.ev.recurrence_id;
    try {
      await this._hass.callWS(msg);
    } catch (e) {
      console.error("Family App: Löschen fehlgeschlagen", e);
      faAsk("Das hat nicht geklappt: " + (e.message || e), "OK", null);
      return;
    }
    this._sheet = null;
    this._afterEventChange();
  }

  _afterEventChange() {
    this._loadedDays = {};
    if (this._page === "woche") this._loadWeek(true); else this._loadEvents(true);
    this._queue();
  }


  /* ---------- Seite „Zuhause“ (Fokussiert) ---------- */
  _zCfg() { return this._cfg().home || {}; }
  _st(id) { return id && this._hass.states[id]; }
  _isOn(id) { const s = this._st(id); return !!(s && s.state === "on"); }
  _hhmm(d) { return d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }); }
  _famCalEvent() {
    // laufender (oder nächster) Termin im Familienkalender, wie HA ihn am Kalender meldet
    const s = this._st(this._familyCal());
    if (!s || !s.attributes || !s.attributes.message) return null;
    const a = s.attributes;
    return { on: s.state === "on", title: String(a.message), start: a.start_time ? new Date(String(a.start_time).replace(" ", "T")) : null, end: a.end_time ? new Date(String(a.end_time).replace(" ", "T")) : null };
  }

  _whoList() {
    const h = this._hass, cfg = this._zCfg(), ppl = this._people();
    const color = (name, fb) => { const p = ppl.find((x) => x.name === name); return (p && p.color) || fb; };
    const out = [];
    // ohne Einstellung: alle Personen der App, zu denen es in HA eine person.<name> gibt
    const persons = cfg.persons || ppl.filter((p) => !p.family).map((p) => ({ name: p.name, ini: p.ini, entity: "person." + String(p.name).toLowerCase() }));
    for (const p of persons) {
      const s = this._st(p.entity);
      if (!s) continue;
      const home = s.state === "home";
      const src = this._st(s.attributes.source);
      const how = src && src.attributes.source_type === "gps" ? "über GPS erkannt" : "über WLAN erkannt";
      const since = new Date(s.last_changed);
      const sameDay = since.toDateString() === new Date().toDateString();
      out.push({ key: p.entity, name: p.name, ini: p.ini || p.name[0], color: p.color || color(p.name, "#4d6b8a"), here: home, always: true, auto: true,
        st: home ? "zu Hause" : "unterwegs", info: `seit ${sameDay ? this._hhmm(since) : since.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" }) + ", " + this._hhmm(since)} · ${how}` });
    }
    const ev = this._famCalEvent();
    const nan = this._cfg().nanny || {};
    const nPrefix = String(nan.prefix || "Nanny").toLowerCase();
    const extras = cfg.extras || [
      { name: "Nanny", ini: "N", entity: "input_boolean.nanny_ist_da", kind: "nanny" },
      { name: "Putzfrau", ini: "P", entity: "input_boolean.putzfrau_ist_da", kind: "clean" },
    ];
    for (const x of extras) {
      if (!this._st(x.entity)) continue;
      const here = this._isOn(x.entity);
      let ini = x.ini, col = x.color || color(x.name, "#5d6878"), st = here ? "da" : "nicht da", info = here ? "von Hand" : "";
      if (x.kind === "nanny") {
        col = x.color || "#7d5fbf";
        if (ev && ev.on && ev.title.toLowerCase().startsWith(nPrefix)) {
          const who = this._nannyName(ev.title) || "";
          if (who) { ini = who[0].toUpperCase(); st = who; col = this._nannyColor(who) || col; }
          info = `heute ${this._hhmm(ev.start)}–${this._hhmm(ev.end)} Uhr · laut Kalender`;
        } else if (!here) info = "laut Kalender, sonst von Hand";
      }
      if (x.kind === "clean") {
        col = x.color || this._cfg().household_color || "#8a6a3a";
        if (ev && ev.on && /putz/i.test(ev.title)) info = `heute ${this._hhmm(ev.start)}–${this._hhmm(ev.end)} Uhr · laut Kalender`;
        else if (!here) info = ev && !ev.on && /putz/i.test(ev.title) && ev.start ? `nächstes Mal ${ev.start.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" })}, ${this._hhmm(ev.start)} Uhr` : "laut Kalender, sonst von Hand";
      }
      if (!x.kind && !here) info = "zum Einschalten antippen";
      out.push({ key: x.entity, name: x.name, ini, color: col, here, always: !!x.always, auto: false, st, info, entity: x.entity });
    }
    return out;
  }

  _vacation() { return this._isOn(this._zCfg().vacation || "input_boolean.urlaubsmodus"); }

  _circle(p, size) {
    const s = size || 30;
    const style = p.here ? `background:${p.color};color:#fff;border:2px solid var(--fa-bg)` : `background:var(--fa-bg);color:${p.color};border:2px dashed ${p.color}`;
    const fs = Math.round(s / (String(p.ini).length > 2 ? 3.4 : 3));
    return `<span class="zc" style="width:${s}px;height:${s}px;font-size:${fs}px;${style}">${esc(p.ini)}</span>`;
  }

  _zHeader(title, vac) {
    const who = this._whoList();
    const shown = who.filter((p) => p.always || p.here);
    const n = who.filter((p) => p.here).length;
    const label = shown.map((p) => `${p.name} ${p.here ? "da" : "weg"}`).join(", ");
    return `<header class="zhead">
      <h1>${esc(title)}</h1>
      <div class="zstatus">
        <button class="zwho" data-act="zwho" aria-label="Wer ist da: ${esc(label)}">${shown.map((p) => this._circle(p, this._isNarrow() ? 30 : 34)).join("")}${this._isNarrow() ? "" : `<span class="zn">${n} da</span>`}</button>
        <span class="zdiv"></span>
        <button class="zvac" data-act="zvac" role="switch" aria-checked="${vac}"><span class="sw ${vac ? "on" : ""} small"></span><span>Urlaub</span></button>
      </div>
    </header>`;
  }

  _darkHint() {
    const sun = this._st("sun.sun");
    if (!sun || !sun.attributes.next_setting) return "";
    const set = new Date(sun.attributes.next_setting);
    const at = new Date(set.getTime() - 15 * 60000);
    const now = new Date();
    if (at.toDateString() !== now.toDateString() || at < now) return "";
    // erst 30 Minuten vorher ankündigen (Einstellung home.dark_hint_minutes)
    const lead = Number(this._zCfg().dark_hint_minutes || 30);
    if (at.getTime() - now.getTime() > lead * 60000) return "";
    const anyone = this._whoList().some((p) => p.here);
    return `<div class="zhint"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v4M5 9l2 2M19 9l-2 2"/></svg>
      <span>„Es ist dunkel“ startet heute automatisch um <b>${this._hhmm(at)}</b>${anyone ? "" : ", sobald jemand zu Hause ist"}.</span>
      <button data-act="scene" data-id="${esc(this._zCfg().dark_scene || "scene.es_ist_dunkel")}">Jetzt</button></div>`;
  }

  _scenes() {
    const list = this._zCfg().scenes || [
      { name: "Es ist dunkel", entity: "scene.es_ist_dunkel", icon: "M3 18h18M7 18a5 5 0 0 1 10 0M12 4v4M5 9l2 2M19 9l-2 2" },
      { name: "Wir essen", entity: "scene.wir_essen", icon: "M7 3v8a2 2 0 0 0 2 2v8M5 3v5a2 2 0 0 0 4 0V3M17 21V3c-2 1-3 3-3 6v4h3" },
      { name: "Gute Nacht", entity: "scene.gute_nacht", icon: "M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" },
    ];
    const items = list.filter((s) => this._st(s.entity));
    // die zuletzt (heute) gestartete Szene hervorheben
    const today = new Date().toDateString();
    let last = null, lastT = 0;
    for (const s of items) { const t = new Date(this._st(s.entity).state).getTime(); if (isFinite(t) && new Date(t).toDateString() === today && t > lastT) { lastT = t; last = s.entity; } }
    return items.map((s) => `<button class="zscene ${s.entity === last ? "on" : ""}" data-act="scene" data-id="${esc(s.entity)}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${esc(s.icon || "M12 3v3M12 18v3M3 12h3M18 12h3")}"/></svg><span>${esc(s.name)}</span></button>`).join("");
  }

  _zLights(compact) {
    const rooms = this._lightRooms();
    if (!rooms.length) return `<div class="empty">Keine Lampen gefunden.</div>`;
    return rooms.map((r) => {
      const dead = !r.ids.length;
      if (compact) return `<button class="zmini ${r.on ? "on" : ""} ${dead ? "dead" : ""}" data-act="room" data-area="${esc(r.area)}" aria-pressed="${r.on ? "true" : "false"}"><i></i>${esc(r.name)}${r.unreach ? ' <span class="unreach">⚠︎</span>' : ""}</button>`;
      const pct = r.on ? (r.pct != null ? r.pct : 100) : 0;
      const right = dead ? "⚠︎" : r.on ? (r.pct != null ? r.pct + " %" : "An") : "Aus";
      return `<button class="tile zl ${r.on ? "on" : ""} ${dead ? "dead" : ""} ${this._busy[r.area] ? "busy" : ""}" data-act="room" data-area="${esc(r.area)}" aria-pressed="${r.on ? "true" : "false"}">
        <span class="zl-top"><span class="n">${esc(r.name)}${r.unreach && !dead ? ' <span class="unreach">⚠︎</span>' : ""}</span><span class="s">${right}</span></span>
        <span class="zbar"><span style="width:${pct}%"></span></span></button>`;
    }).join("");
  }

  _zHeat(compact) {
    const cl = this._climates();
    if (!cl.length) return `<div class="empty">Keine Heizungen gefunden.</div>`;
    return cl.map((c) => `<div class="zheat ${compact ? "compact" : ""}">
      <div class="zh-t"><b>${esc(c.name)}</b><span>ist ${fmtTemp(c.cur)}°${c.off ? " · aus" : ""}</span></div>
      <div class="zh-c"><button class="step" data-act="temp" data-id="${esc(c.id)}" data-dir="-1" aria-label="${esc(c.name)} kälter">−</button>
      <span class="zh-v">${fmtTemp(c.target)}°</span>
      <button class="step" data-act="temp" data-id="${esc(c.id)}" data-dir="1" aria-label="${esc(c.name)} wärmer">+</button></div></div>`).join("");
  }

  _heatOpen() {
    if (this._heatOpenState != null) return this._heatOpenState;
    try { const v = localStorage.getItem("family-app-heat-open"); if (v != null) return v === "1"; } catch (_) {}
    const m = new Date().getMonth() + 1;
    return !(m >= 5 && m <= 9);   // im Sommer eingeklappt
  }

  _zuhause() {
    const vac = this._vacation();
    if (vac) return this._urlaubView();
    const lightsOn = this._lightRooms().filter((r) => r.on).length;
    const open = this._heatOpen();
    const heat = this._climates();
    const avg = heat.filter((c) => c.target != null).map((c) => Number(c.target));
    const range = avg.length ? `${fmtTemp(Math.min(...avg))}–${fmtTemp(Math.max(...avg))} °C` : "";
    const lightSec = `<section class="zsec"><div class="zsh"><h2>Licht <small>· ${lightsOn ? lightsOn + (lightsOn === 1 ? " Raum an" : " Räume an") : "alles aus"}</small></h2>
        <button class="alloff" data-act="alloff"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v9M6.3 7a8 8 0 1 0 11.4 0"/></svg>Alles aus</button></div>
        <div class="tiles ztiles">${this._zLights(false)}</div>
        <div class="hint">Kurz tippen: an/aus · lange drücken: Helligkeit und einzelne Lampen · <button class="linkbtn inline" data-act="all">Einzelne Lampen</button></div></section>`;
    const heatSec = `<section class="zsec"><div class="zsh"><h2>Heizung <small>· ${open ? "nach Plan" : range}</small></h2>
        <button class="linkbtn" data-act="zheat">${open ? "Einklappen" : "Aufklappen"}</button></div>
        ${open ? `<div class="zheats">${this._zHeat(false)}</div>` : ""}</section>`;
    return `${this._zHeader("Zuhause", false)}
      ${this._isNarrow() ? this._darkHint() : ""}
      <div class="zcols">
        <div class="zmain">${this._isNarrow() ? "" : this._darkHint()}<div class="zscenes">${this._scenes()}</div>${lightSec}</div>
        <div class="zside">${heatSec}</div>
      </div>
      <div class="ver">Family App ${VERSION}</div>`;
  }

  _urlaubView() {
    const cfg = this._zCfg();
    const ev = this._famCalEvent();
    let ret = "";
    if (ev && ev.on && /urlaub/i.test(ev.title) && ev.end) {
      const back = new Date(ev.end.getTime() - 12 * 3600000);
      ret = `Rückkehr laut Kalender <b>${back.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" })}, ${this._hhmm(back)} Uhr</b> – dann geht der Modus von selbst aus und die Heizung läuft wieder nach Plan.`;
    } else ret = "Läuft, bis du ihn ausschaltest oder jemand von euch nach Hause kommt.";
    const simId = cfg.simulation || "automation.anwesenheitssimulation_im_urlaub";
    const visitId = cfg.visitor || "input_boolean.jemand_ist_da";
    const modes = [];
    if (this._st(simId)) modes.push({ id: simId, n: "Licht wie bewohnt", s: "ab 17 Uhr zufällig an und aus", on: this._isOn(simId) });
    if (this._st(visitId)) modes.push({ id: visitId, n: "Jemand schaut nach", s: "z. B. Blumen gießen – das Haus gilt solange als bewohnt", on: this._isOn(visitId) });
    const heats = this._climates().map((c) => Number(c.target)).filter((x) => isFinite(x));
    const tech = this._isAdmin() ? this._sysSummaryText() : "";
    const cams = (cfg.cameras || ["camera.wohnzimmer_tapo_c210_04d6_sd_stream", "camera.tapo_c210_f11c_sd_stream"]).filter((id) => this._st(id));
    const camHtml = cams.map((id) => {
      const s = this._st(id);
      const name = String(s.attributes.friendly_name || id).replace(/tapo_?c210_?\w*|SD Stream|HD Stream/gi, "").trim() || "Kamera";
      const src = s.attributes.entity_picture ? s.attributes.entity_picture + "&t=" + Math.floor(Date.now() / 10000) : "";
      return `<figure class="zcam">${src && s.state !== "unavailable" ? `<img src="${esc(src)}" alt="Kamerabild ${esc(name)}" loading="lazy">` : `<div class="zcam-off">Kamera nicht erreichbar</div>`}<figcaption>${esc(name)}</figcaption></figure>`;
    }).join("");
    const left = `<div class="zvcard"><div class="zvc-top"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16v12H4zM9 8V5h6v3M4 13h16"/></svg><b>Urlaubsmodus an</b>
        <button class="sw on" data-act="zvac" role="switch" aria-checked="true" aria-label="Urlaubsmodus"></button></div><p>${ret}</p></div>
      <div class="list zmodes">
        ${modes.map((m) => `<div class="row"><i class="zdot ${m.on ? "ok" : ""}"></i><div class="t"><div class="n">${esc(m.n)}</div><div class="s">${esc(m.s)}</div></div>
          <button class="sw ${m.on ? "on" : ""}" data-act="zmode" data-id="${esc(m.id)}" role="switch" aria-checked="${m.on}" aria-label="${esc(m.n)}"></button></div>`).join("")}
        <div class="row"><i class="zdot ok"></i><div class="t"><div class="n">Heizung abgesenkt</div><div class="s">${heats.length ? "zurzeit " + fmtTemp(Math.min(...heats)) + "–" + fmtTemp(Math.max(...heats)) + " °C" : ""}</div></div></div>
        ${this._isAdmin() ? `<button class="row zrow" data-act="zsys"><i class="zdot ${/Problem/.test(tech) ? "bad" : /Hinweis/.test(tech) ? "warn" : "ok"}"></i><div class="t"><div class="n">Technik</div><div class="s">${esc(tech)}</div></div><span class="chev">›</span></button>` : ""}
      </div>
      ${camHtml ? `<div class="zcams">${camHtml}</div>` : ""}`;
    const right = `<section class="zsec"><div class="zsh"><h2>Licht</h2><small class="zsmall">antippen = an/aus</small></div><div class="zminis">${this._zLights(true)}</div></section>
      <section class="zsec"><div class="zsh"><h2>Heizung</h2><small class="zsmall">abgesenkt</small></div><div class="zheats compact">${this._zHeat(true)}</div></section>`;
    if (!this._camTimer) this._camTimer = setInterval(() => { if (this._page === "zuhause" && this._vacation() && !this._sheet) this._queue(); }, 10000);
    return `${this._zHeader("Urlaub", true)}
      <div class="zcols urlaub"><div class="zside wide">${left}</div><div class="zmain">${right}</div></div>
      <div class="ver">Family App ${VERSION}</div>`;
  }

  _whoSheet() {
    const who = this._whoList();
    const vac = this._vacation();
    const occupied = who.some((p) => p.here);
    const ev = this._famCalEvent();
    const nextVac = ev && !ev.on && /urlaub/i.test(ev.title) && ev.start ? "nächster Urlaub laut Kalender: " + ev.start.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" }) : (vac ? "Heizung abgesenkt, Licht wie bewohnt" : "");
    return `<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="Wer ist da">
      <div class="sheet-head"><h3>Wer ist da</h3><button class="close" data-act="close">Fertig</button></div>
      <div class="zstate ${occupied || vac ? "" : "empty"}">${vac ? "Urlaubsmodus ist an." : occupied ? "Das Haus gilt als <b>bewohnt</b> – Licht und Heizung laufen normal." : this._isOn(this._cfg().away_entity || "input_boolean.niemand_zu_hause") ? "<b>Niemand da</b> – Licht aus, Heizung abgesenkt." : "<b>Niemand da</b> – die Heizung läuft aber noch nach Plan."}</div>
      <div class="list"><div class="row"><span class="zc big zcv"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16v12H4zM9 8V5h6v3M4 13h16"/></svg></span>
        <div class="t"><div class="n">Urlaubsmodus <span class="zst">· ${vac ? "an" : "aus"}</span></div>${nextVac ? `<div class="s">${esc(nextVac)}</div>` : ""}</div>
        <button class="sw ${vac ? "on" : ""}" data-act="zvac" role="switch" aria-checked="${vac}" aria-label="Urlaubsmodus"></button></div></div>
      <div class="list zwholist">${who.map((p) => `<div class="row">${this._circle(p, 38)}
        <div class="t"><div class="n">${esc(p.name)} <span class="zst ${p.here ? "here" : ""}">· ${esc(p.st)}</span></div>${p.info ? `<div class="s">${esc(p.info)}</div>` : ""}</div>
        ${p.auto ? '<span class="zauto">automatisch</span>' : `<button class="sw ${p.here ? "on" : ""}" data-act="zmode" data-id="${esc(p.entity)}" role="switch" aria-checked="${p.here}" aria-label="${esc(p.name)} da"></button>`}</div>`).join("")}</div>
      <div class="hint">Nanny und Putzfrau gehen laut Kalender von selbst an und aus. Die Kinder schalten sich selbst ein, wenn sie allein zu Hause sind – dann laufen Licht und Heizung wieder normal. Von Hand Eingeschaltetes gilt bis zum Ende des Tages.</div>
    </div></div>`;
  }

  async _toggleVacation() {
    const id = this._zCfg().vacation || "input_boolean.urlaubsmodus";
    const on = this._isOn(id);
    const ok = await faAsk(on ? "Urlaubsmodus ausschalten?\nHeizung und Licht laufen dann wieder wie im Alltag." : "Urlaubsmodus einschalten?\nHeizung geht auf 16 °C (Kinderzimmer 18 °C), abends schaltet sich Licht wie bewohnt.", on ? "Ausschalten" : "Einschalten");
    if (!ok) return;
    try { await this._hass.callService("input_boolean", on ? "turn_off" : "turn_on", { entity_id: id }); }
    catch (err) { console.error(err); faAsk("Das hat nicht geklappt.", "OK", null); }
  }

  async _toggleEntity(id) {
    const s = this._st(id);
    if (!s) return;
    const dom = id.split(".")[0];
    try { await this._hass.callService(dom === "automation" ? "automation" : "input_boolean", s.state === "on" ? "turn_off" : "turn_on", { entity_id: id }); }
    catch (err) { console.error(err); faAsk("Das hat nicht geklappt.", "OK", null); }
  }


  _allowCfg() { return this._cfg().allowance || {}; }
  _kids() { return (this._allowCfg().kids || []).filter((k) => k.list); }
  _kidCfg() {
    const kids = this._kids();
    return kids.find((k) => k.name === this._kid) || kids[0] || null;
  }

  // ISO-Woche: Montag zu „2027-W01“, und Wochenschlüssel zu einem Datum
  _isoMonday(key) {
    const m = /^(\d{4})-W(\d{1,2})$/.exec(String(key || ""));
    if (!m) return null;
    const y = Number(m[1]), w = Number(m[2]);
    const jan4 = new Date(y, 0, 4);
    const mon = new Date(jan4); mon.setDate(jan4.getDate() - ((jan4.getDay() + 6) % 7) + (w - 1) * 7);
    mon.setHours(0, 0, 0, 0);
    return mon;
  }
  _isoKey(d) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = (t.getUTCDay() + 6) % 7;
    t.setUTCDate(t.getUTCDate() - day + 3);
    const y = t.getUTCFullYear();
    const first = new Date(Date.UTC(y, 0, 4));
    const w = 1 + Math.round(((t - first) / 864e5 - 3 + ((first.getUTCDay() + 6) % 7)) / 7);
    return `${y}-W${String(w).padStart(2, "0")}`;
  }
  _weekLabel(key) { const m = /^(\d{4})-W(\d+)$/.exec(key); return m ? `KW ${Number(m[2])}/${m[1]}` : key; }

  _euro(v) { return (Math.round(v * 100) / 100).toLocaleString("de-DE", { style: "currency", currency: "EUR" }); }
  _parseEuro(t) { const v = Number(String(t || "").replace(/\s|€/g, "").replace(/\./g, "").replace(",", ".")); return isFinite(v) ? Math.round(v * 100) / 100 : NaN; }

  async _loadLedger(force) {
    if (!this._hass || !this._hass.callWS) return;
    this._ledger = this._ledger || {};
    this._ledgerSeen = this._ledgerSeen || {};
    if (this._ledgerBusy) { if (force) this._ledgerAgain = true; return; }
    this._ledgerBusy = true;
    let changed = false;
    for (const k of this._kids()) {
      const st = this._hass.states[k.list];
      const stamp = st ? st.last_updated : "";
      if (!force && this._ledger[k.list] && this._ledgerSeen[k.list] === stamp) continue;
      this._ledgerSeen[k.list] = stamp;
      try {
        const res = await this._hass.callWS({ type: "todo/item/list", entity_id: k.list });
        this._ledger[k.list] = (res.items || []).map((it) => {
          let d = {};
          try { d = JSON.parse(it.description || "{}"); } catch (_) { d = {}; }
          return { uid: it.uid, summary: it.summary, ...d };
        }).filter((x) => x.t);
        changed = true;
      } catch (err) {
        console.error("Family App: Taschengeld laden fehlgeschlagen", err);
        this._ledgerError = "Das Taschengeld konnte nicht geladen werden.";
        changed = true;
      }
    }
    this._ledgerBusy = false;
    if (changed) this._queue();
    if (this._ledgerAgain) { this._ledgerAgain = false; await this._loadLedger(true); }
  }

  // Salden aus den Buchungen: Wochen + Korrekturen → „Bei den Eltern“; Auszahlen schiebt ins Portemonnaie
  _balances(items) {
    let eltern = 0, porte = 0;
    for (const x of items) {
      const b = Number(x.b) || 0;
      if (x.t === "woche") eltern += b;
      else if (x.t === "auszahlen") { eltern -= b; porte += b; }
      else if (x.t === "ausgabe") porte -= b;
      else if (x.t === "geschenk") porte += b;
      else if (x.t === "korrektur") { if (x.z === "portemonnaie") porte += b; else eltern += b; }
    }
    return { eltern: Math.round(eltern * 100) / 100, porte: Math.round(porte * 100) / 100 };
  }

  _openWeeks(items) {
    const start = this._isoMonday(this._allowCfg().start || "2027-W01");
    if (!start) return [];
    const done = new Set(items.filter((x) => x.t === "woche").map((x) => x.w));
    const out = [];
    const thisMon = this._dayBounds(-((new Date().getDay() + 6) % 7));
    for (let d = new Date(start); d <= thisMon && out.length < 200; d.setDate(d.getDate() + 7)) {
      const key = this._isoKey(d);
      if (!done.has(key)) out.push(key);
    }
    return out.reverse();
  }

  _ymd(d) { const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; }

  async _addBooking(kid, entry, summary) {
    await this._hass.callService("todo", "add_item", { entity_id: kid.list, item: summary, description: JSON.stringify(entry) });
    await this._loadLedger(true);
  }

  async _tickWeek(week) {
    const kid = this._kidCfg();
    if (!kid) return;
    const amount = Number(kid.amount) || 0;
    if (!await faAsk(`${this._weekLabel(week)} für ${kid.name} abhaken? ${this._euro(amount)} kommen zu „Bei den Eltern“.`)) return;
    try {
      await this._addBooking(kid, { t: "woche", w: week, b: amount, d: this._ymd(new Date()) }, `${this._weekLabel(week)} · Taschengeld · ${this._euro(amount)}`);
    } catch (err) { console.error(err); faAsk("Das hat nicht geklappt.", "OK", null); }
  }

  _openBooking(type) {
    const kid = this._kidCfg();
    if (!kid) return;
    const bal = this._balances((this._ledger || {})[kid.list] || []);
    this._sheet = { kind: "book", type, kid: kid.name, preset: type === "auszahlen" && bal.eltern > 0 ? String(bal.eltern).replace(".", ",") : "" };
    this._formOpen = false;
    this._render();
    this._formOpen = true;
    const f = this.shadowRoot.querySelector("#bk-amount");
    if (f) { try { f.focus(); } catch (_) {} }
  }

  _closeForm() { this._formOpen = false; this._sheet = null; this._queue(); }

  async _saveBooking() {
    const kid = this._kidCfg();
    const sh = this._sheet;
    if (!kid || !sh) return;
    const root = this.shadowRoot;
    let amount = this._parseEuro(root.querySelector("#bk-amount").value);
    const text = (root.querySelector("#bk-text") || {}).value || "";
    const err = root.querySelector(".formerr");
    if (!(amount > 0)) { if (err) err.textContent = "Bitte einen Betrag über 0 eingeben."; return; }
    const entry = { t: sh.type, b: amount, d: this._ymd(new Date()) };
    let label = { auszahlen: "Ausgezahlt", ausgabe: "Ausgabe", geschenk: "Geschenk", korrektur: "Korrektur" }[sh.type];
    if (sh.type === "korrektur") {
      entry.z = root.querySelector("#bk-pot").value;
      if (root.querySelector("#bk-sign").value === "minus") entry.b = -amount;
    }
    if (text) entry.x = text;
    const sign = ["auszahlen", "ausgabe"].includes(sh.type) || entry.b < 0 ? "−" : "+";
    try {
      this._formOpen = false;
      this._sheet = null;
      this._queue();
      await this._addBooking(kid, entry, `${label}${text ? ": " + text : ""} · ${sign}${this._euro(Math.abs(entry.b))}`);
    } catch (e) { console.error(e); faAsk("Die Buchung konnte nicht gespeichert werden.", "OK", null); }
  }

  async _deleteBooking(uid) {
    const kid = this._kidCfg();
    if (!kid || !uid) return;
    const item = ((this._ledger || {})[kid.list] || []).find((x) => x.uid === uid);
    if (!await faAsk(`Buchung löschen?\n${item ? item.summary : ""}`)) return;
    try {
      await this._hass.callService("todo", "remove_item", { entity_id: kid.list, item: uid });
      await this._loadLedger(true);
    } catch (e) { console.error(e); faAsk("Die Buchung konnte nicht gelöscht werden.", "OK", null); }
  }

  _bookingSheet() {
    const sh = this._sheet;
    const titles = { auszahlen: "Auszahlen", ausgabe: "Ausgabe", geschenk: "Geschenk", korrektur: "Korrektur" };
    const hints = {
      auszahlen: "Bargeld geht von „Bei den Eltern“ ins Portemonnaie.",
      ausgabe: "Geld, das aus dem Portemonnaie ausgegeben wurde.",
      geschenk: "Geld, das dazukommt, zum Beispiel von Oma.",
      korrektur: "Zum Beispiel das Startguthaben oder ein Fehler.",
    };
    return `<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(titles[sh.type])}">
      <div class="sheet-head"><h3>${esc(titles[sh.type])} · ${esc(sh.kid)}</h3><button class="close" data-act="bookcancel">Abbrechen</button></div>
      <div class="form">
        <div class="s">${esc(hints[sh.type])}</div>
        ${sh.type === "korrektur" ? `<label>Topf<select id="bk-pot"><option value="eltern">Bei den Eltern</option><option value="portemonnaie">Portemonnaie</option></select></label>
          <label>Richtung<select id="bk-sign"><option value="plus">dazu (+)</option><option value="minus">weg (−)</option></select></label>` : ""}
        <label>Betrag in €<input id="bk-amount" inputmode="decimal" autocomplete="off" placeholder="z. B. 4,50" value="${esc(sh.preset)}"></label>
        <label>Wofür (optional)<input id="bk-text" autocomplete="off" placeholder="${sh.type === "ausgabe" ? "z. B. Pokémon-Karten" : sh.type === "geschenk" ? "z. B. von Oma" : ""}"></label>
        <div class="formerr"></div>
        <button class="savebtn" data-act="booksave">Speichern</button>
      </div></div></div>`;
  }

  /* ---------- Pakete (aus dem Paketregister des Assistenten) ---------- */
  async _loadPakete(force) {
    if (!this._aCfg().addon || this._pkBusy) return;
    const st = this._hass && this._hass.states[this._aCfg().sensor || "sensor.familien_assistent"];
    const stand = st && st.attributes && st.attributes.pakete_stand;
    if (!force && this._pakete && this._pkStand === stand && Date.now() - (this._pkAt || 0) < 10 * 60000) return;
    this._pkBusy = true; this._pkStand = stand;
    try {
      const r = await this._svc("/pakete");
      const j = await r.json();
      this._pakete = j.pakete || []; this._pkErr = "";
    } catch (e) { this._pkErr = "Der Assistent ist gerade nicht erreichbar."; if (!this._pakete) this._pakete = []; }
    this._pkAt = Date.now(); this._pkBusy = false;
    this._queue();
  }
  async _pkAction(id, aktion, extra) {
    const p = (this._pakete || []).find((x) => x.id === id);
    if (aktion === "loeschen" && !await faAsk(`Paket ${p ? "„" + this._pkName(p) + "“ " : ""}aus der Liste löschen?`)) return;
    try {
      const r = await this._svc("/pakete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.assign({ aktion, id }, extra || {})) });
      const j = await r.json();
      if (j.ok) this._pakete = j.pakete || [];
    } catch (e) { faAsk("Das hat nicht geklappt.", "OK", null); }
    if (aktion === "loeschen") this._sheet = null;
    this._queue();
  }
  _pkName(p) { return p.artikel || p.shop || (p.dienst ? p.dienst + "-Paket" : "Paket"); }
  _pkStatus(p) {
    return ({ bestellt: "bestellt", versandt: "versandt", unterwegs: "unterwegs", in_zustellung: "in Zustellung", zugestellt: "zugestellt", abholbereit: "zum Abholen", problem: "Problem bei der Zustellung" })[p.status] || "unterwegs";
  }
  _pkWhen(p) {
    if (!p.liefertag) return "";
    const d = new Date(p.liefertag + "T00:00:00"), off = this._offOf(p.liefertag);
    const day = off === 0 ? "heute" : off === 1 ? "morgen" : off === -1 ? "gestern" : d.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" });
    return day + (p.von && p.bis ? `, ${p.von}–${p.bis} Uhr` : "");
  }
  _pkLink(p) {
    const n = encodeURIComponent(p.nummer || "");
    const safe = p.link && /^https:\/\//.test(p.link) ? p.link : "";
    if (!p.nummer) return safe || (p.dienst === "Amazon" ? "https://www.amazon.de/gp/your-account/order-history" : "");
    return ({
      DHL: `https://www.dhl.de/de/privatkunden/pakete-empfangen/verfolgen.html?piececode=${n}`,
      "Deutsche Post": `https://www.dhl.de/de/privatkunden/pakete-empfangen/verfolgen.html?piececode=${n}`,
      DPD: `https://tracking.dpd.de/status/de_DE/parcel/${n}`,
      Hermes: `https://www.myhermes.de/empfangen/sendungsverfolgung/sendungsinformation#${n}`,
      GLS: `https://www.gls-pakete.de/sendungsverfolgung?trackingNumber=${n}`,
      UPS: `https://www.ups.com/track?loc=de_DE&tracknum=${n}`,
    })[p.dienst] || safe;
  }
  _pkDoneDate(p) {
    const d = p.zugestellt_am || p.liefertag; if (!d) return "";
    const off = this._offOf(d);
    return off === 0 ? "heute" : off === -1 ? "gestern" : new Date(d + "T00:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "numeric", year: "2-digit" });
  }
  _pkMatch(p, q) {
    const monate = ["januar", "februar", "märz", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "dezember"];
    const dd = [p.liefertag, p.zugestellt_am, (p.angelegt || "").slice(0, 10)].filter(Boolean).map((d) => monate[Number(d.slice(5, 7)) - 1] + " " + d.slice(0, 4));
    const hay = [p.artikel, p.shop, p.dienst, p.nummer, p.bestellnummer, p.fuer, p.zugestellt_bei, p.abholort, this._pkStatus(p), ...dd, ...(p.verlauf || []).map((v) => v.text + " " + (v.quelle || ""))].filter(Boolean).join(" ").toLowerCase();
    return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
  }
  _pkResults() {
    const all = this._pakete || [];
    const q = (this._pkQ || "").trim();
    if (q) {
      const hits = all.filter((p) => this._pkMatch(p, q));
      return hits.length ? `<div class="s pkn">${hits.length} Treffer</div><div class="hlist">${hits.map((p) => this._pkRow(p)).join("")}</div>` : '<div class="empty">Nichts gefunden.</div>';
    }
    const g = { heute: [], bald: [], abholen: [], unterwegs: [], zu: [], alt: [], unklar: [] };
    for (const p of all) {
      if (p.status === "zugestellt") (this._offOf(p.zugestellt_am || p.liefertag || this._ymd(new Date())) >= -14 ? g.zu : g.alt).push(p);
      else if (p.status === "abholbereit") g.abholen.push(p);
      else if (p.unklar || (p.liefertag && this._offOf(p.liefertag) < -2)) g.unklar.push(p);
      else if (p.liefertag && this._offOf(p.liefertag) <= 0) g.heute.push(p);
      else if (p.liefertag) g.bald.push(p);
      else g.unterwegs.push(p);
    }
    const sec = (t, l) => l.length ? `<section><h2>${t}</h2><div class="hlist">${l.map((p) => this._pkRow(p)).join("")}</div></section>` : "";
    const byMonth = {};
    for (const p of g.alt) { const d = p.zugestellt_am || p.liefertag || ""; const k = d.slice(0, 7); (byMonth[k] = byMonth[k] || []).push(p); }
    const arch = Object.keys(byMonth).sort().reverse().map((k) => sec("Archiv · " + new Date(k + "-01T00:00:00").toLocaleDateString("de-DE", { month: "long", year: "numeric" }), byMonth[k])).join("");
    const body = sec("Heute", g.heute) + sec("Zum Abholen", g.abholen) + sec("Demnächst", g.bald) + sec("Unterwegs", g.unterwegs) + sec("Stand unklar", g.unklar) + sec("Zugestellt", g.zu) + arch;
    return body || (this._pakete ? '<div class="empty">Gerade ist nichts unterwegs.</div>' : '<div class="empty">Lädt …</div>');
  }
  _pkColor(p) { const o = this._people().find((x) => p.fuer && x.name === p.fuer); return (o && o.color) || "var(--fa-accent)"; }
  _pkRow(p) {
    const done = p.status === "zugestellt";
    const sub = [p.dienst, p.fuer ? "für " + p.fuer : "", done ? this._pkDoneDate(p) : this._pkWhen(p), done && p.zugestellt_bei ? p.zugestellt_bei : this._pkStatus(p)].filter(Boolean).join(" · ");
    return `<button class="hev pkrow ${done ? "done" : ""}" data-act="pkopen" data-id="${esc(p.id)}"><span class="pkic">${done ? "✓" : p.status === "abholbereit" ? "📍" : p.status === "problem" ? "⚠️" : "📦"}</span><span class="hbar" style="background:${esc(this._pkColor(p))}"></span>
      <span class="t"><b>${esc(this._pkName(p))}</b><span class="s">${esc(sub)}${p.unklar && !done ? " · Stand unklar" : ""}</span></span></button>`;
  }
  _pkSummary() {
    this._loadPakete();
    const open = (this._pakete || []).filter((p) => p.status !== "zugestellt");
    if (!this._pakete) return "Lädt …";
    const today = open.filter((p) => p.liefertag && this._offOf(p.liefertag) === 0).length;
    const stale = open.filter((p) => p.unklar || (p.liefertag && this._offOf(p.liefertag) < -2)).length;
    const n = open.length - stale;
    return n ? `${n} unterwegs${today ? ` · ${today} heute` : ""}` : stale ? `${stale} mit unklarem Stand` : "nichts unterwegs";
  }
  _pkHeute(off) {
    this._loadPakete();
    const ymd = this._ymd(this._dayBounds(off));
    const list = (this._pakete || []).filter((p) => (p.liefertag === ymd && (p.status !== "zugestellt" || p.zugestellt_am === ymd))
      || (off === 0 && p.status === "abholbereit") || (off === 0 && p.status === "zugestellt" && p.zugestellt_am === ymd));
    const seen = new Set(), uniq = list.filter((p) => !seen.has(p.id) && seen.add(p.id));
    if (!uniq.length) return "";
    return `<section><h2>${off === 0 ? "Heute kommt" : "Pakete"}</h2><div class="hlist">${uniq.map((p) => this._pkRow(p)).join("")}</div></section>`;
  }
  _paketeSeite() {
    this._loadPakete();
    return `<div class="hpage"><header class="dayhead"><div><div class="datehead"><button class="backlink" data-act="module" data-m="">‹ Mehr</button></div><h1>Pakete</h1></div></header>
      <input id="pk-q" class="pksearch" type="search" placeholder="Suchen: Artikel, Shop, Nummer, Person, Monat" value="${esc(this._pkQ || "")}" aria-label="Pakete suchen">
      <div id="pk-res">${this._pkResults()}</div>
      ${this._pkErr ? `<div class="err">${esc(this._pkErr)}</div>` : ""}
      <div class="hint">Pakete kommen automatisch aus den weitergeleiteten Versandmails und bleiben 6 Monate gespeichert. Eine Versandmail eines Shops kannst du auch von Hand an das Postfach des Assistenten weiterleiten.</div>
      <div class="ver">Family App ${VERSION}</div></div>`;
  }
  _pkSheet() {
    const p = (this._pakete || []).find((x) => x.id === this._sheet.id);
    if (!p) { this._sheet = null; return ""; }
    const link = this._pkLink(p);
    const persons = this._people().filter((x) => !x.family);
    const rows = [
      ["🚚", [p.dienst, this._pkStatus(p)].filter(Boolean).join(" · ")],
      p.liefertag ? ["🕒", this._pkWhen(p)] : null,
      p.abholort && p.status !== "zugestellt" ? ["📍", p.abholort] : null,
      p.status === "zugestellt" ? ["✓", "zugestellt " + this._pkDoneDate(p) + (p.zugestellt_bei ? ": " + p.zugestellt_bei : "")] : null,
      p.shop && p.artikel ? ["🛍️", p.shop] : null,
      p.nummer ? ["#", p.nummer] : (p.bestellnummer ? ["#", "Bestellung " + p.bestellnummer] : null),
    ].filter(Boolean);
    const verlauf = (p.verlauf || []).slice().reverse().map((v) => `<div class="pkv"><span>${esc(new Date(v.zeit).toLocaleString("de-DE", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }))}</span><span>${esc(v.text || v.status)}</span></div>`).join("");
    return `<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="Paket">
      <div class="sheet-head"><h3>${esc(this._pkName(p))}</h3><button class="close" data-act="close">Schließen</button></div>
      <div class="evd" style="--pc:${esc(this._pkColor(p))}">${rows.map(([ic, t]) => `<div class="evd-row"><span class="evd-ic">${ic}</span><span>${esc(t)}</span></div>`).join("")}
        ${link ? `<div class="evd-row"><span class="evd-ic">🔗</span><a href="${esc(link)}" target="_blank" rel="noopener">Sendung verfolgen</a></div>` : ""}</div>
      <div class="s" style="margin:12px 0 6px;color:var(--fa-mute);font-size:13px">Für</div>
      <div class="nanpick">${persons.map((x) => `<button class="pkchip ${p.fuer === x.name ? "sel" : ""}" style="--pc:${esc(x.color || "var(--fa-accent)")}" data-act="pkfuer" data-id="${esc(p.id)}" data-v="${esc(x.name)}">${esc(x.name)}</button>`).join("")}</div>
      ${verlauf ? `<div class="s" style="margin:14px 0 6px;color:var(--fa-mute);font-size:13px">Verlauf</div><div class="pkvl">${verlauf}</div>` : ""}
      <div class="nanact" style="margin-top:14px">${p.status !== "zugestellt" ? `<button class="cbtn" data-act="pkdone" data-id="${esc(p.id)}">Zugestellt</button>` : ""}<button class="cbtn danger" data-act="pkdel" data-id="${esc(p.id)}">Löschen</button></div>
      </div></div>`;
  }

  _taschengeld() {
    const kids = this._kids();
    if (!kids.length) return `<header><div><h1>Taschengeld</h1></div></header><div class="empty">Noch nicht eingerichtet.</div>`;
    const kid = this._kidCfg();
    this._kid = kid.name;
    const items = ((this._ledger || {})[kid.list]) || null;
    this._loadLedger();   // lädt nur neu, wenn sich die Liste in HA geändert hat
    const list = items || [];
    const bal = this._balances(list);
    const weeks = this._openWeeks(list);
    const start = this._isoMonday(this._allowCfg().start || "2027-W01");
    const notYet = start && start > new Date();
    const color = (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches && kid.color_dark) || kid.color || "var(--fa-accent)";
    const done = list.filter((x) => x.t === "woche").length;
    const book = list.map((x, i) => ({ x, i })).sort((a, b) => String(b.x.d || "").localeCompare(String(a.x.d || "")) || b.i - a.i).map((o) => o.x).slice(0, 30);
    const fmtD = (d) => { const x = d ? new Date(d + "T00:00:00") : null; return x ? x.toLocaleDateString("de-DE", { day: "numeric", month: "short" }) : ""; };
    const amt = (x) => {
      const b = Number(x.b) || 0;
      const neg = x.t === "ausgabe" || x.t === "auszahlen" || b < 0;
      return `${neg ? "−" : "+"}${this._euro(Math.abs(b))}`;
    };
    const tag = { woche: "Woche", auszahlen: "Ausgezahlt", ausgabe: "Ausgabe", geschenk: "Geschenk", korrektur: "Korrektur" };

    return `
      <header class="dayhead"><div><div class="datehead"><button class="backlink" data-act="module" data-m="">‹ Mehr</button></div><h1>Taschengeld</h1></div></header>
      <div class="fchips">${kids.map((k) => `<button class="fchip ${k.name === kid.name ? "sel" : ""}" data-act="kid" data-k="${esc(k.name)}">${esc(k.name)}</button>`).join("")}</div>
      <div class="pots" style="--pc:${esc(color)}">
        <div class="pot"><div class="s">Bei den Eltern</div><div class="big">${this._euro(bal.eltern)}</div><div class="s">${esc(this._euro(Number(kid.amount) || 0))} pro Woche</div></div>
        <div class="pot"><div class="s">Portemonnaie</div><div class="big">${this._euro(bal.porte)}</div><div class="s">so viel sollte in der Kasse sein</div></div>
      </div>
      <div class="actions">
        <button class="actbtn" data-act="book" data-t="auszahlen">Auszahlen</button>
        <button class="actbtn" data-act="book" data-t="ausgabe">Ausgabe</button>
        <button class="actbtn" data-act="book" data-t="geschenk">Geschenk</button>
        <button class="actbtn ghost" data-act="book" data-t="korrektur">Korrektur</button>
      </div>
      <div class="cols">
        <section><h2>Wochen zum Abhaken</h2>
          <div class="list">${notYet ? `<div class="empty">Die Wochenliste startet mit ${esc(this._weekLabel(this._allowCfg().start || "2027-W01"))} (ab ${start.toLocaleDateString("de-DE", { day: "numeric", month: "long" })}).</div>`
            : weeks.length ? weeks.map((w) => `<div class="row"><div class="t"><div class="n">${esc(this._weekLabel(w))}</div><div class="s">${esc(this._euro(Number(kid.amount) || 0))}</div></div>
                <button class="tick" data-act="tickweek" data-w="${esc(w)}">Abhaken</button></div>`).join("")
            : '<div class="empty">Alle Wochen sind abgehakt.</div>'}</div>
          ${done ? `<div class="hint">${done} ${done === 1 ? "Woche" : "Wochen"} schon abgehakt</div>` : ""}</section>
        <section><h2>Buchungen</h2>
          <div class="list">${book.length ? book.map((x) => `<div class="row"><div class="t"><div class="n">${esc(x.t === "woche" ? this._weekLabel(x.w) : (x.x || tag[x.t]))}</div>
              <div class="s">${esc(fmtD(x.d))} · ${esc(tag[x.t] || "")}${x.t === "korrektur" ? (x.z === "portemonnaie" ? " Portemonnaie" : " Eltern") : ""}</div></div>
              <div class="val sm">${amt(x)}</div><button class="del" data-act="bookdel" data-uid="${esc(x.uid)}" aria-label="Buchung löschen">×</button></div>`).join("")
            : '<div class="empty">Noch keine Buchungen.</div>'}</div></section>
      </div>
      ${this._ledgerError ? `<div class="err">${esc(this._ledgerError)}</div>` : ""}
      ${this._sheet && this._sheet.kind === "book" ? this._bookingSheet() : ""}
      <div class="ver">Family App ${VERSION}</div>`;
  }

  /* ---------- Seite „Woche“ ---------- */
  // Montag der angezeigten Woche als Tages-Offset zu heute
  _weekStart() {
    const dow = (new Date().getDay() + 6) % 7;          // Mo = 0 … So = 6
    return -dow + 7 * (this._weekOffset || 0);
  }

  _loadWeek(force) { return this._loadEvents(force, this._weekStart(), 8); }

  _kw(start) {
    const d = this._dayBounds(start);
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() + 3));
    const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
    return 1 + Math.round(((t - y) / 864e5 - 3 + ((y.getUTCDay() + 6) % 7)) / 7);
  }

  _weekTitle(start) {
    const dow = (new Date().getDay() + 6) % 7;
    const diff = Math.round((start + dow) / 7);
    if (diff === 0) return "Diese Woche";
    if (diff === 1) return "Nächste Woche";
    if (diff === -1) return "Letzte Woche";
    if (diff > 1 && diff <= 8) return `In ${diff} Wochen`;
    return `KW ${this._kw(start)}`;
  }

  // Ferien der nächsten Wochen (für den Hinweis oben), stündlich neu
  async _loadFerien() {
    const cal = this._familyCal();
    if (!cal || !this._hass || !this._hass.callApi || this._ferBusy) return;
    if (this._ferAt && Date.now() - this._ferAt < 3600e3) return;
    this._ferBusy = true; this._ferAt = Date.now();
    const re = new RegExp(this._tCfg().school_free || "ferien", "i");
    const fam = this._people().find((p) => p.calendar === cal);
    try {
      const from = this._dayBounds(0), to = this._dayBounds(120);
      const evs = await this._hass.callApi("GET", `calendars/${cal}?start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(to.toISOString())}`);
      this._ferien = (evs || []).filter((e) => e.start && e.start.date && re.test(e.summary || ""))
        .map((ev) => ({ ev, t: this._evTimes(ev), title: String(ev.summary || ""), person: fam, owner: fam, cal }))
        .sort((x, y) => x.t.s - y.t.s);
    } catch (err) { console.warn("Family App: Ferien nicht geladen", err); }
    this._ferBusy = false;
    this._queue();
  }

  _wNannySheet() {
    const off = this._sheet.off;
    const names = Object.keys((this._cfg().nanny || {}).colors || {});
    const [a, b] = this._nannyTime();
    const label = this._dayBounds(off).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
    const canAdd = !!this._familyCal();
    return `<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="Nanny wählen">
      <div class="sheet-head"><h3>Nanny für ${esc(label)}</h3><button class="close" data-act="close">Schließen</button></div>
      <div class="s" style="margin:0 0 10px;color:var(--fa-mute);font-size:13px">${esc(a)}–${esc(b)} Uhr</div>
      ${canAdd ? `<div class="list">${names.map((nm) => `<button class="row hfrow" data-act="addnanny" data-off="${off}" data-name="${esc(nm)}"><span class="hdot" style="background:${esc(this._nannyColor(nm))}">${esc(nm[0] || "N")}</span><span class="t"><span class="n">${esc(nm)}</span></span></button>`).join("")}
        <button class="row hfrow" data-act="nonanny" data-off="${off}"><span class="hdot" style="background:var(--fa-mute)">–</span><span class="t"><span class="n">${esc(this._noneLabel())}</span></span></button></div>`
        : '<div class="hint">Kein Familienkalender verbunden.</div>'}</div></div>`;
  }

  _isNannyTitle(t) {
    const pre = ((this._cfg().nanny || {}).prefix || "Nanny").toLowerCase();
    const x = String(t || "").trim().toLowerCase();
    return x === pre || x.startsWith(pre + " ");
  }
  _nanList() { return Object.keys((this._cfg().nanny || {}).colors || {}); }

  // Ein Fenster für alle Nanny-Einträge: Nanny nur aus der Liste, Zeit frei
  _nanSheet() {
    const sh = this._sheet, off = sh.off;
    const i = sh.k ? (this._evMap || {})[sh.k] : null;
    const names = this._nanList();
    const cur = i ? this._nannyName(i.title || i.ev.summary || "") : (sh.name || "");
    const sel = names.find((n) => n.toLowerCase() === String(cur).toLowerCase()) || "";
    const [da, db] = this._nannyTime();
    const a = i ? this._fmtTime(i.t.s) : (sh.von || da), b = i ? this._fmtTime(i.t.e) : (sh.bis || db);
    const label = this._dayBounds(off).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
    if (!this._familyCal()) return `<div class="scrim" data-act="scrim"><div class="sheet"><div class="sheet-head"><h3>Nanny</h3><button class="close" data-act="close">Schließen</button></div><div class="hint">Kein Familienkalender verbunden.</div></div></div>`;
    const unknown = cur && !sel ? `<div class="hint">„${esc(cur)}“ steht nicht in der Nanny-Liste (Einstellungen → Nanny). Bitte eine Nanny aus der Liste wählen.</div>` : "";
    return `<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="Nanny">
      <div class="sheet-head"><h3>Nanny für ${esc(label)}</h3><button class="close" data-act="close">Schließen</button></div>
      <div class="form">${unknown}
        <div class="nanpick" role="radiogroup" aria-label="Nanny">${names.map((nm) => `<label class="nanchip" style="--pc:${esc(this._nannyColor(nm))}"><input type="radio" name="nan-who" value="${esc(nm)}" ${nm === sel ? "checked" : ""}><span>${esc(nm)}</span></label>`).join("")}</div>
        <div class="two"><label>Von<input id="nan-von" type="time" value="${esc(a)}"></label><label>Bis<input id="nan-bis" type="time" value="${esc(b)}"></label></div>
        <div class="formerr"></div>
        <button class="savebtn" data-act="nansave">${i ? "Speichern" : "Eintragen"}</button>
        <div class="nanact"><button class="cbtn" data-act="nannone">${esc(this._noneLabel())}</button>${i ? '<button class="cbtn danger" data-act="nandel">Entfernen</button>' : ""}</div>
      </div></div></div>`;
  }

  async _nanDelEv(i) {
    const del = { type: "calendar/event/delete", entity_id: i.cal || this._familyCal(), uid: i.ev.uid };
    if (i.ev.recurrence_id) del.recurrence_id = i.ev.recurrence_id;
    await this._hass.callWS(del);
  }
  _nanDone(off) {
    this._sheet = null; this._formOpen = false;
    delete this._loadedDays[this._dayKey(off)];
    if (this._page === "woche") this._loadWeek(true); else this._loadEvents(true);
    this._queue();
  }

  async _nanSave() {
    const r = this.shadowRoot, sh = this._sheet, off = sh.off, cal = this._familyCal();
    const err = (m) => { const e = r.querySelector(".formerr"); if (e) e.textContent = m; };
    const who = (r.querySelector('input[name="nan-who"]:checked') || {}).value;
    const a = r.querySelector("#nan-von").value, b = r.querySelector("#nan-bis").value;
    if (!who) return err("Bitte eine Nanny wählen.");
    if (!a || !b || b <= a) return err("Bitte eine gültige Zeit eintragen.");
    const i = sh.k ? (this._evMap || {})[sh.k] : null;
    const prefix = (this._cfg().nanny || {}).prefix || "Nanny";
    const ymd = this._ymd(this._dayBounds(off));
    try {
      if (i) await this._nanDelEv(i);
      const ev = { summary: `${prefix} ${who}`, dtstart: `${ymd}T${a}:00`, dtend: `${ymd}T${b}:00` };
      if (i && i.ev.description) ev.description = i.ev.description;
      await this._hass.callWS({ type: "calendar/event/create", entity_id: cal, event: ev });
    } catch (e) {
      console.error("Family App: Nanny speichern", e);
      return err("Das hat nicht geklappt – bitte noch einmal versuchen.");
    }
    this._nanDone(off);
  }

  async _nanNone() {
    const sh = this._sheet, off = sh.off, cal = this._familyCal();
    const i = sh.k ? (this._evMap || {})[sh.k] : null;
    const label = this._dayBounds(off).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
    if (!await faAsk(`${label}: keine Nanny?${i ? " Der Nanny-Eintrag wird entfernt." : ""}`)) return;
    try {
      if (i) await this._nanDelEv(i);
      await this._hass.callWS({ type: "calendar/event/create", entity_id: cal, event: { summary: this._noneLabel(), dtstart: this._ymd(this._dayBounds(off)), dtend: this._ymd(this._dayBounds(off + 1)) } });
    } catch (e) { console.error("Family App: Keine Nanny", e); faAsk("Das hat nicht geklappt.", "OK", null); return; }
    this._nanDone(off);
  }

  async _nanDelete() {
    const sh = this._sheet, i = sh.k ? (this._evMap || {})[sh.k] : null;
    if (!i) return;
    if (!await faAsk(`Nanny-Eintrag „${i.title}“ entfernen?`)) return;
    try { await this._nanDelEv(i); } catch (e) { console.error("Family App: Nanny entfernen", e); faAsk("Das hat nicht geklappt.", "OK", null); return; }
    this._nanDone(sh.off);
  }

  _nannyDays() {
    // Wochentage, an denen Betreuung gebraucht wird (1 = Montag … 7 = Sonntag)
    const d = (this._cfg().nanny || {}).days;
    return Array.isArray(d) && d.length ? d.map(Number) : [1, 2, 3, 4, 5];
  }

  _nannyTime() {
    const t = String((this._cfg().nanny || {}).default_time || "13:00-18:00").split("-");
    return [t[0] || "13:00", t[1] || "18:00"];
  }

  _familyCal() {
    const fam = this._people().find((p) => p.family && p.calendar);
    return fam ? fam.calendar : null;
  }

  async _addNanny(off, name) {
    const cal = this._familyCal();
    if (!cal || !this._hass.callWS) return;
    const day = this._dayBounds(off);
    const label = day.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
    const prefix = (this._cfg().nanny || {}).prefix || "Nanny";
    const [a, b] = this._nannyTime();
    if (!await faAsk(`${prefix} ${name} für ${label}, ${a}–${b} Uhr, im Kalender eintragen?`)) return;
    const pad = (n) => String(n).padStart(2, "0");
    const ymd = `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
    try {
      await this._hass.callWS({ type: "calendar/event/create", entity_id: cal,
        event: { summary: `${prefix} ${name}`, dtstart: `${ymd}T${a}:00`, dtend: `${ymd}T${b}:00` } });
      delete this._loadedDays[this._dayKey(off)];
      this._loadWeek(true);
    } catch (err) {
      console.error("Family App: Nanny eintragen fehlgeschlagen", err);
      faAsk("Der Termin konnte nicht eingetragen werden.", "OK", null);
    }
  }

  _woche() {
    const start = this._weekStart();
    if (!this._loadedDays[this._dayKey(start)]) this._loadWeek();
    const people = this._people();
    const now = new Date();
    const todayKey = this._dayKey(0);
    const loading = !this._loadedDays[this._dayKey(start)] || this._evLoading > 0;
    const match = (owner) => this._fMatch(owner);
    const circles = this._fCircles();
    const tt = this._fTimetable();
    const needDays = this._nannyDays();
    const hol = this._cfg().holidays;
    const reminderRules = (this._cfg().reminders || []).map((r) => String(r.match || "").toLowerCase()).filter(Boolean);
    const house = this._cfg().household_color || "#8a6a3a";
    const wkFrom = this._dayBounds(start), wkTo = this._dayBounds(start + 7);
    const isMulti = (i) => i.t.allDay && (i.t.e - i.t.s) > 864e5 + 3600e3;
    const banners = [], bannerSeen = new Set();
    const days = [];
    for (let k = 0; k < 7; k++) {
      const off = start + k;
      const d = this._dayBounds(off);
      const col = this._collect(off);
      const wd = ((d.getDay() + 6) % 7) + 1;
      const holiday = hol ? (this._events[hol] || []).find((ev) => this._onDay(this._evTimes(ev), d)) : null;
      const items = [];
      const sick = this._sickKids(off).filter((x) => match(x.owner));
      for (const i of col.all) {
        if (col.none.includes(i) || this._isSickEv(i.ev)) continue;
        const nanny = col.nannies.includes(i);
        if (isMulti(i) && !(match(i.owner) || (i.owner && i.owner.family))) continue;
        if (!isMulti(i) && !nanny && !match(i.owner)) continue;
        if (isMulti(i) && this._adQuiet(i)) {
          const key = this._evKey(i);
          if (!bannerSeen.has(key)) { bannerSeen.add(key); banners.push({ i, cur: true }); }
          continue;
        }
        let o = i.owner || {};
        if (nanny) o = { name: i.title, color: this._nannyColor(this._nannyName(i.title)), ini: (this._nannyName(i.title)[0] || "N").toUpperCase() };
        else if (reminderRules.some((m) => i.title.toLowerCase().includes(m))) o = Object.assign({}, o, { color: house });
        items.push({ i, o, nanny });
      }
      if (tt && !this._noSchool(off, col) && !this._sickOn(tt.person, off)) {
        const seenL = new Set();
        for (const l of this._lessons(off)) {
          const lk = (l.ev.uid || l.title) + "|" + l.t.s.getTime();
          if (l.cal === tt.id && !seenL.has(lk)) { seenL.add(lk); items.push({ i: l, o: { color: "var(--fa-mute)" }, lesson: true }); }
        }
      }
      items.sort((a, b) => (a.i.t.allDay === b.i.t.allDay ? a.i.t.s - b.i.t.s : a.i.t.allDay ? -1 : 1));
      const missing = !holiday && !col.none.length && !col.nannies.length && !loading && needDays.includes(wd) && off >= 0 && off < 14;
      days.push({ off, d, items, sick, holiday, none: col.none.length > 0, nannies: col.nannies, missing, today: this._dayKey(off) === todayKey, past: off < 0 });
    }
    const fd = (x) => x.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "").replace(/(\d+)/, "$1.");
    const bannerHtml = banners.map((b) => {
      const t = b.i.t, last = new Date(t.e); last.setDate(last.getDate() - 1);
      const when = t.s < wkFrom ? `bis ${fd(last)}` : `${fd(t.s)} – ${fd(last)}`;
      const c = (b.i.owner && b.i.owner.color) || "var(--fa-accent)";
      return `<button class="wban" data-act="evopen" data-k="${this._evKey(b.i)}" style="--pc:${esc(c)}"><b>${esc(this._plainTitle(b.i))}</b><span>${esc(when)}</span></button>`;
    }).join("");

    const from = this._dayBounds(start), to = this._dayBounds(start + 6);
    const mon = (x) => x.toLocaleDateString("de-DE", { month: "short" }).replace(".", "");
    const range = from.getMonth() === to.getMonth() ? `${from.getDate()}.–${to.getDate()}. ${mon(to)}` : `${from.getDate()}. ${mon(from)} – ${to.getDate()}. ${mon(to)}`;
    const title = this._weekTitle(start);
    const sub = /^KW/.test(title) ? range : `${range} · KW ${this._kw(start)}`;
    const narrow = this._isNarrow(), back = (this._weekOffset || 0) !== 0;
    const head = `<header class="hhead whead"><div class="wht"><h1>${esc(title)}</h1><div class="sub">${esc(sub)}</div>
          ${back && narrow ? '<button class="wback" data-act="week" data-d="0">‹ Zur aktuellen Woche</button>' : ""}</div>
        <div class="hright">
          <button class="hcircles" data-act="hfilter" aria-label="Personen filtern">${circles}</button>
          <span class="hdiv"></span>
          ${back && !narrow ? '<button class="todaybtn" data-act="week" data-d="0">Aktuell</button>' : ""}

          <span class="wnav"><button class="arrow" data-act="week" data-d="-1" aria-label="Vorherige Woche">‹</button>
          <button class="arrow" data-act="week" data-d="1" aria-label="Nächste Woche">›</button></span>
          <button class="arrow wvt" data-act="wview" aria-label="${this._gridMode() ? "Als Liste zeigen" : "Als Raster zeigen"}" title="${this._gridMode() ? "Liste" : "Raster"}">${this._gridMode()
            ? '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>'
            : '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" stroke-width="2" fill="none"/><path d="M9.3 4v16M14.7 4v16M4 10h16" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>'}</button>
        </div></header>`;
    const chip = (x, short) => `<button class="wopen" data-act="wnanny" data-off="${x.off}">${short ? "Nanny offen" : "Nanny offen · wählen"}</button>`;
    const wdShort = (x) => x.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "").toUpperCase();
    const body = this._gridMode() ? this._wGrid(days, chip, wdShort, now) : days.map((x) => {
      const name = x.d.toLocaleDateString("de-DE", { weekday: "long" }) + (x.today ? " · heute" : "");
      let rows = "";
      if (x.holiday) rows += `<div class="wnote">${esc(x.holiday.summary || "Feiertag")}</div>`;
      if (x.none && !x.nannies.length) rows += `<div class="wnote">${esc(this._noneLabel())}</div>`;
      for (const it of x.items) {
        const i = it.i;
        const timeCol = i.t.allDay ? `<span class="ht all">ganzer Tag</span>` : `<span class="ht">${this._fmtTime(i.t.s)}<small>${this._fmtTime(i.t.e)}</small></span>`;
        if (it.lesson) { rows += `<button class="hev wles" data-act="evopen" data-k="${this._evKey(i)}">${timeCol}<span class="t"><span>${esc(i.title)}</span></span><span class="wtag">Schule</span></button>`; continue; }
        const subs = [];
        if (i.t.allDay && this._adDays(i) > 1) {
          const last = new Date(i.t.e); last.setDate(last.getDate() - 1);
          const n = Math.round((x.d - new Date(i.t.s.getFullYear(), i.t.s.getMonth(), i.t.s.getDate())) / 864e5) + 1;
          subs.push(`Tag ${n} von ${this._adDays(i)}`);
        }
        if (this._adSuspicious(i)) subs.push(`⚠︎ über ${this._adDays(i)} Tage – stimmt das?`);
        const loc = this._evLoc(i.ev); if (loc) subs.push(esc(loc));
        const pk = this._evPack(i.ev); if (pk) subs.push(esc(pk));
        rows += `<button class="hev" data-act="evopen" data-k="${this._evKey(i)}">${timeCol}<span class="hbar" style="background:${esc(it.o.color || "var(--fa-accent)")}"></span>
          <span class="t"><b>${esc(it.nanny ? i.title : this._plainTitle(i))}</b>${subs.length ? `<span class="s">${subs.join(" · ")}</span>` : ""}</span>${this._dot(it.o)}</button>`;
      }
      if (!rows) rows = `<div class="wnote">frei</div>`;
      return `<section class="wcard ${x.today ? "today" : ""} ${x.past ? "past" : ""}">
        <div class="wch"><button class="wgo" data-act="wgoday" data-off="${x.off}" aria-label="Tag öffnen"><span class="wbadge"><small>${esc(wdShort(x.d))}</small><b>${x.d.getDate()}</b></span><span class="wname">${esc(name)}</span></button>${x.sick.map((k) => `<button class="wsick" data-act="evopen" data-k="${this._evKey(k)}">${esc(k.person.name)} krank</button>`).join("")}${x.missing ? chip(x) : ""}</div>
        <div class="wrows">${rows}</div></section>`;
    }).join("");

    return `<div class="hpage">${head}
      ${bannerHtml ? `<div class="wbans">${bannerHtml}</div>` : ""}
      ${loading && !days.some((x) => x.items.length) ? '<div class="empty">Lädt …</div>' : `<div class="wlist">${body}</div>`}
      ${this._evError ? `<div class="err">${esc(this._evError)}</div>` : ""}
      <div class="ver">Family App ${VERSION}</div></div>
      <button class="hfab" data-act="evnew" aria-label="Neuer Termin"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>`;
  }

  // Zeitraster nur im Querformat auf breiten Bildschirmen (Tablet quer)
  _gridMode() {
    if (!this._mqGrid) {
      this._mqGrid = window.matchMedia("(orientation: landscape) and (min-width: 960px)");
      const h = () => this._queue();
      this._mqGrid.addEventListener ? this._mqGrid.addEventListener("change", h) : this._mqGrid.addListener(h);
    }
    let pref = this._wView;
    if (!pref) { try { pref = localStorage.getItem("fa-wview-" + (this._isNarrow() ? "p" : "t")) || ""; } catch (_) { pref = ""; } this._wView = pref || "auto"; }
    if (pref === "grid") return true;
    if (pref === "list") return false;
    return this._isNarrow() || this._mqGrid.matches;   // Handy: Raster; Tablet: Raster nur quer
  }

  _wGrid(days, chip, wdShort, now) {
    const hrs = (d) => d.getHours() + d.getMinutes() / 60;
    let H0 = 8, H1 = 20;
    for (const x of days) for (const it of x.items.concat(x.nannies.map((n) => ({ i: n })))) {
      const t = it.i.t; if (t.allDay) continue;
      const a = this._ymd(t.s) === this._ymd(x.d) ? hrs(t.s) : 0, b = this._ymd(t.e) === this._ymd(x.d) ? hrs(t.e) : 24;
      H0 = Math.min(H0, Math.floor(a)); H1 = Math.max(H1, Math.ceil(b));
    }
    const phone = this._isNarrow(), ph = phone ? 40 : 46, H = (H1 - H0) * ph;
    const heads = days.map((x) => `<button class="wgh ${x.today ? "today" : ""} ${x.past ? "past" : ""}" data-act="wgoday" data-off="${x.off}" aria-label="Tag öffnen"><small>${esc(wdShort(x.d))}</small><b>${x.d.getDate()}</b></button>`).join("");
    const lanes = days.map((x) => {
      let h = "";
      if (x.holiday) h += `<div class="wad note">${esc(x.holiday.summary || "Feiertag")}</div>`;
      if (x.none && !x.nannies.length) h += `<div class="wad note">${esc(this._noneLabel())}</div>`;
      for (const n of x.nannies) if (n.t.allDay) h += `<button class="wad" data-act="evopen" data-k="${this._evKey(n)}" style="--pc:${esc(this._nannyColor(this._nannyName(n.title)))}">${esc(n.title)}</button>`;
      for (const k of x.sick) h += `<button class="wad sickad" data-act="evopen" data-k="${this._evKey(k)}">${esc(k.person.name)} krank</button>`;
      if (x.missing) h += chip(x, true);
      return `<div class="wlane">${h}</div>`;
    }).join("");
    const cols = days.map((x) => {
      const evs = x.items.filter((it) => !it.i.t.allDay && !it.nanny).map((it) => {
        const t = it.i.t;
        const a = Math.max(H0, this._ymd(t.s) === this._ymd(x.d) ? hrs(t.s) : 0), b = Math.min(H1, this._ymd(t.e) === this._ymd(x.d) ? hrs(t.e) : 24);
        return { it, a, b: Math.max(b, a + 0.5) };
      }).sort((p, q) => p.a - q.a || q.b - p.b);
      // Überschneidungen nebeneinander
      let cluster = [], ends = [], cEnd = -1;
      const flush = () => { cluster.forEach((e) => { e.n = ends.length; }); cluster = []; ends = []; };
      for (const e of evs) {
        if (e.a >= cEnd) { flush(); cEnd = -1; }
        let lane = ends.findIndex((v) => v <= e.a);
        if (lane < 0) { lane = ends.length; ends.push(e.b); } else ends[lane] = e.b;
        e.lane = lane; cluster.push(e); cEnd = Math.max(cEnd, e.b);
      }
      flush();
      const bands = x.items.filter((it) => it.i.t.allDay && !it.nanny);
      let h = bands.map((it, bi) => {
        const i = it.i, w = 100 / bands.length, warn = this._adSuspicious(i);
        const lab = (warn ? "⚠︎ " : "") + this._plainTitle(i);
        return `<button class="wband ${warn ? "warn" : ""}" data-act="evopen" data-k="${this._evKey(i)}" title="${esc(lab)}" style="left:calc(${bi * w}% + 1px);width:calc(${w}% - 2px);--pc:${esc(it.o.color || "var(--fa-accent)")}"><b>${esc(lab)}</b></button>`;
      }).join("") + x.nannies.filter((n) => !n.t.allDay).map((n) => {
        const a = Math.max(H0, this._ymd(n.t.s) === this._ymd(x.d) ? hrs(n.t.s) : 0), b = Math.min(H1, this._ymd(n.t.e) === this._ymd(x.d) ? hrs(n.t.e) : H1);
        const nm = this._nannyName(n.title) || n.title;
        return `<button class="wnan" data-act="evopen" data-k="${this._evKey(n)}" style="top:${(a - H0) * ph}px;height:${Math.max(ph / 2, (b - a) * ph) - 2}px;--pc:${esc(this._nannyColor(nm))}"><b>${esc(phone ? nm : n.title)}</b>${phone ? "" : `<span>${this._fmtTime(n.t.s)}–${this._fmtTime(n.t.e)}</span>`}</button>`;
      }).join("") + evs.map((e) => {
        const i = e.it.i, top = (e.a - H0) * ph, hgt = (e.b - e.a) * ph - 3;
        const w = 100 / e.n, sm = hgt < 34;
        const inNan = x.nannies.some((n) => !n.t.allDay && n.t.s < i.t.e && n.t.e > i.t.s);
        const ins = inNan ? (phone ? 11 : 20) : 0;
        const who = e.it.lesson ? "Schule" : (e.it.o && e.it.o.name && !e.it.o.family ? e.it.o.name : "");
        return `<button class="wblk ${e.it.lesson ? "les" : ""} ${sm ? "sm" : ""}" data-act="evopen" data-k="${this._evKey(i)}" style="top:${top}px;height:${hgt}px;left:calc(${ins}px + (100% - ${ins}px) * ${e.lane / e.n} + 2px);width:calc((100% - ${ins}px) / ${e.n} - ${phone ? 4 : 9}px);--pc:${esc(e.it.o.color || "var(--fa-accent)")}">
          <b>${esc(e.it.lesson ? i.title : this._plainTitle(i))}</b>${sm ? "" : `<span>${this._fmtTime(i.t.s)}${who ? " · " + esc(who) : ""}</span>`}</button>`;
      }).join("");
      if (x.today && hrs(now) >= H0 && hrs(now) <= H1) h += `<span class="wnow" style="top:${(hrs(now) - H0) * ph}px"></span>`;
      return `<div class="wcol ${x.today ? "today" : ""}" style="height:${H}px">${h}</div>`;
    }).join("");
    let times = "";
    for (let hh = H0; hh <= H1; hh++) times += `<span style="top:${(hh - H0) * ph}px">${phone ? hh : hh + ":00"}</span>`;
    return `<div class="wg ${phone ? "ph" : ""}" style="--ph:${ph}px;${phone ? "grid-template-columns:28px repeat(7, minmax(0,1fr))" : ""}">
      <div></div>${heads}
      <div></div>${lanes}
      <div class="wtimes" style="height:${H}px">${times}</div>${cols}</div>`;
  }

  _adDays(i) { return Math.max(1, Math.round((i.t.e - i.t.s) / 864e5)); }
  _adQuiet(i) { return /ferien|feiertag/i.test(i.title || ""); }
  _adSuspicious(i) { return i.t.allDay && this._adDays(i) > 3 && !/ferien|feiertag|urlaub|reise|ausflug|klassenfahrt|wittenberge|usedom/i.test((i.title || "") + " " + ((i.ev && i.ev.description) || "")); }

  _goDay(delta) {
    this._dayOffset = delta === 0 ? 0 : this._dayOffset + delta;
    this._loadEvents();
    this._queue();
  }

  _dayTitle(off) {
    if (off === 0) return "Heute";
    if (off === -1) return "Gestern";
    if (off === 1) return "Morgen";
    return this._dayBounds(off).toLocaleDateString("de-DE", { weekday: "long" });
  }

  _evTimes(ev) {
    const allDay = !!(ev.start && ev.start.date && !ev.start.dateTime);
    const s = allDay ? new Date(ev.start.date + "T00:00:00") : new Date(ev.start.dateTime);
    const e = allDay ? new Date(ev.end.date + "T00:00:00") : new Date(ev.end.dateTime);
    return { allDay, s, e };
  }

  _fmtTime(d) { return d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }); }

  _fmtRange(t) {
    if (t.allDay) return "ganztägig";
    return `${this._fmtTime(t.s)}–${this._fmtTime(t.e)}`;
  }

  _onDay(t, dayStart) {
    const dayEnd = new Date(dayStart); dayEnd.setDate(dayEnd.getDate() + 1);
    return t.s < dayEnd && t.e > dayStart;
  }

  // Alle Termine von heute (offset 0) bzw. morgen (1), je Person sortiert, ohne Doppelte
  _collect(offset) {
    const dayStart = this._dayBounds(offset);
    const people = this._people();
    const nannyPrefix = ((this._cfg().nanny || {}).prefix || "Nanny").toLowerCase();
    const seen = new Set();
    const noneLabel = this._noneLabel().toLowerCase();
    const byPerson = {}; const nannies = []; const all = []; const none = [];
    // eigene Kalender zuerst, Familienkalender zuletzt
    const order = people.filter((p) => !p.family).concat(people.filter((p) => p.family));
    for (const p of order) {
      if (!p.calendar) continue;
      for (const ev of this._events[p.calendar] || []) {
        const t = this._evTimes(ev);
        if (!this._onDay(t, dayStart)) continue;
        const key = (ev.uid || ev.summary) + "|" + t.s.getTime();
        if (seen.has(key)) continue;
        seen.add(key);
        const title = String(ev.summary || "");
        const item = { ev, t, title, desc: ev.description || "", person: p, cal: p.calendar, owner: p };
        all.push(item);
        if (title.toLowerCase().startsWith(noneLabel)) { none.push(item); continue; }
        if (title.toLowerCase().startsWith(nannyPrefix)) { nannies.push(item); continue; }
        // Familientermin, der mit einem Namen beginnt (z. B. „Lena Turnen“), dieser Person zuordnen
        let owner = p;
        if (p.family) {
          const hit = people.find((q) => !q.family && title.toLowerCase().startsWith(String(q.name).toLowerCase() + " "));
          if (hit) owner = hit;
        }
        item.owner = owner;
        (byPerson[owner.name] = byPerson[owner.name] || []).push(item);
      }
    }
    for (const k of Object.keys(byPerson)) byPerson[k].sort((a, b) => a.t.s - b.t.s);
    nannies.sort((a, b) => a.t.s - b.t.s);
    return { byPerson, nannies, all, none };
  }

  _noneLabel() { return (this._cfg().nanny || {}).none_label || "Keine Nanny"; }

  async _addNone(off) {
    const cal = this._familyCal();
    if (!cal || !this._hass.callWS) return;
    const day = this._dayBounds(off), next = this._dayBounds(off + 1);
    const label = day.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
    if (!await faAsk(`${label}: keine Nanny nötig? Das wird als ganztägiger Termin im Kalender eingetragen.`)) return;
    const pad = (n) => String(n).padStart(2, "0");
    const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    try {
      await this._hass.callWS({ type: "calendar/event/create", entity_id: cal,
        event: { summary: this._noneLabel(), dtstart: ymd(day), dtend: ymd(next) } });
      delete this._loadedDays[this._dayKey(off)];
      this._loadWeek(true);
    } catch (err) {
      console.error("Family App: Eintrag fehlgeschlagen", err);
      faAsk("Der Termin konnte nicht eingetragen werden.", "OK", null);
    }
  }

  _nannyName(title) {
    const prefix = (this._cfg().nanny || {}).prefix || "Nanny";
    const rest = title.slice(prefix.length).trim();
    return rest.split(/[\s·:,-]+/)[0] || "";
  }

  _nannyColor(name) {
    const colors = (this._cfg().nanny || {}).colors || {};
    const k = Object.keys(colors).find((c) => c.toLowerCase() === name.toLowerCase());
    const dark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const darkColors = (this._cfg().nanny || {}).colors_dark || {};
    if (k && dark && darkColors[k]) return darkColors[k];
    return k ? colors[k] : "#7a62b8";
  }

  _reminders(today, tomorrow, isToday) {
    const rules = this._cfg().reminders || [];
    const out = [];
    for (const r of rules) {
      const m = String(r.match || "").toLowerCase();
      if (!m) continue;
      const find = (col) => col.all.find((i) => i.title.toLowerCase().includes(m));
      const tm = find(tomorrow);
      const td = find(today);
      const nextLabel = isToday ? "Morgen" : this._dayBounds(this._dayOffset + 1).toLocaleDateString("de-DE", { weekday: "long" }) + ":";
      if (tm) out.push({ icon: r.icon || "💶", title: `${nextLabel} ${tm.title}`, sub: `${this._fmtRange(tm.t)} · ${r.text || tm.desc}` });
      else if (td) out.push({ icon: r.icon || "💶", title: `${isToday ? "Heute " : ""}${td.title}`, sub: `${this._fmtRange(td.t)} · ${r.text || td.desc}` });
    }
    return out;
  }

  /* ---------- Seite „Heute“ ---------- */
  /* ---------- Stundenplan aus dem Chat ---------- */
  _ttMerge(stunden) {
    const list = (stunden || []).slice().sort((a, b) => a.tag - b.tag || a.stunde - b.stunde);
    const out = [];
    for (const x of list) {
      const last = out[out.length - 1];
      if (last && last.tag === x.tag && last.fach === x.fach && (last.woche || "") === (x.woche || "") && x.stunde === last.bisStunde + 1) {
        last.bisStunde = x.stunde; last.bis = x.bis || last.bis; last.n += 1;
        if (!last.raum && x.raum) last.raum = x.raum;
        continue;
      }
      out.push({ tag: x.tag, stunde: x.stunde, bisStunde: x.stunde, von: x.von, bis: x.bis, fach: x.fach, raum: x.raum || "", woche: x.woche || "", n: 1 });
    }
    return out;
  }

  _ttCard(m) {
    const sp = m.stundenplan, st = sp.status || "offen";
    const who = sp.person || "?";
    const p = this._people().find((x) => x.name === sp.person);
    const color = (p && p.color) || "var(--fa-accent)";
    if (st !== "offen") {
      const by = sp.von ? " · von " + esc(sp.von) : "";
      const txt = st === "uebernommen" ? `✓ im Kalender „Stundenplan ${esc(who)}“${by}` : st === "verworfen" ? `verworfen${by}` : "durch neuen Stundenplan ersetzt";
      const prog0 = this._ttProg && this._ttProg.vid === sp.vid ? this._ttProg : null;
      const again = st === "uebernommen" && this._isAdmin() ? `<button class="cbtn" style="width:auto;padding:0 12px" data-act="tttake" data-v="${esc(sp.vid)}" ${prog0 ? "disabled" : ""}>Neu eintragen</button>` : "";
      return `<div class="cdone ${esc(st)}" style="--pc:${esc(color)}"><span class="bar"></span><span class="t"><b>Stundenplan ${esc(who)}</b>
        <span class="s">${this._ttMerge(sp.stunden).length} Stunden pro Woche</span><span class="st">${prog0 ? (prog0.done < prog0.total ? `Trage ein … ${prog0.done} von ${prog0.total}` : esc(prog0.msg || "")) : txt}</span></span>${again}</div>`;
    }
    const days = ["", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
    const merged = this._ttMerge(sp.stunden);
    const rows = [1, 2, 3, 4, 5, 6].map((d) => {
      const ls = merged.filter((x) => x.tag === d);
      if (!ls.length) return "";
      return `<div class="ttrow"><b>${days[d]}</b><span class="ttl">${ls.map((x) => `<span class="ttc ${x.von ? "" : "miss"}">${x.von ? `<i>${esc(x.von)}</i>` : ""}${esc(x.fach)}${x.n > 1 ? ` <small>(${x.n})</small>` : ""}${x.woche ? ` <em>${esc(x.woche)}</em>` : ""}</span>`).join("")}</span></div>`;
    }).join("");
    const hasAB = merged.some((x) => x.woche);
    const notes = [];
    if (!sp.person) notes.push("Für wen ist der Plan? Schreib es mir kurz.");
    if (sp.fehlende_zeiten > 0) notes.push(`Bei ${sp.fehlende_zeiten} Stunden fehlt die Uhrzeit – schick mir die Klingelzeiten.`);
    if (hasAB && !sp.a_woche) notes.push("Welche Woche ist eine A-Woche? Schreib z. B. „Die Woche ab 11.1. ist A“.");
    const prog = this._ttProg && this._ttProg.vid === sp.vid ? this._ttProg : null;
    const admin = this._isAdmin();
    const ready = !notes.length;
    return `<div class="ccard tt"><div class="tthead"><span class="ttbadge" style="background:${esc(color)}">${esc(this._ini(p) || "?")}</span>
        <span class="t"><b>Stundenplan ${esc(who)}</b><span class="s">${sp.ab ? "ab " + esc(this._fmtD(sp.ab)) : "ab sofort"} · bis zu den Sommerferien${hasAB ? " · A/B-Wochen" : ""}</span></span></div>
      <div class="ttgrid">${rows}</div>
      ${notes.map((n) => `<div class="ttnote">${esc(n)}</div>`).join("")}
      ${prog ? `<div class="ttnote">${prog.done < prog.total ? `Trage ein … ${prog.done} von ${prog.total}` : esc(prog.msg || "")}</div>` : ""}
      <div class="cbtns">${admin ? `<button class="actbtn" data-act="tttake" data-v="${esc(sp.vid)}" ${ready && !prog ? "" : "disabled"}>In Kalender übernehmen</button>` : `<span class="s" style="flex:1;align-self:center">Übernehmen können nur Eltern.</span>`}
        <button class="cbtn" data-act="ttdrop" data-v="${esc(sp.vid)}" aria-label="Verwerfen">✕</button></div></div>`;
  }

  _fmtD(ymd) {
    const d = new Date(String(ymd).slice(0, 10) + "T00:00:00");
    return isFinite(d) ? d.toLocaleDateString("de-DE", { day: "numeric", month: "numeric", year: "numeric" }) : String(ymd);
  }

  _ttFind(vid) {
    for (const m of this._chat || []) if (m.stundenplan && m.stundenplan.vid === vid) return m.stundenplan;
    return null;
  }

  async _ttDrop(vid) {
    const sp = this._ttFind(vid);
    if (!sp || !await faAsk(`Stundenplan ${sp.person || ""} verwerfen?`, "Verwerfen")) return;
    await this._decide({ vid }, "verworfen");
    sp.status = "verworfen";
    this._loadChat(true);
    this._queue();
  }

  // Schulfreie Tage (Ferien, unterrichtsfreie Tage, Feiertage des eigenen Bundeslands) als Menge von JJJJ-MM-TT
  async _schoolFreeDays(fromYmd, toYmd) {
    const free = new Set();
    const from = new Date(fromYmd + "T00:00:00"), to = new Date(toYmd + "T00:00:00"); to.setDate(to.getDate() + 1);
    const q = `?start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(to.toISOString())}`;
    const addRange = (ev) => {
      const t = this._evTimes(ev);
      const d = new Date(t.s); d.setHours(0, 0, 0, 0);
      while (d < t.e) { free.add(this._ymd(d)); d.setDate(d.getDate() + 1); }
    };
    const famRe = new RegExp(this._tCfg().school_free || "ferien|unterrichtsfrei|schulfrei", "i");
    const fam = this._familyCal();
    if (fam) {
      const evs = await this._hass.callApi("GET", `calendars/${fam}${q}`);
      (evs || []).filter((e) => e.start && e.start.date && famRe.test(e.summary || "")).forEach(addRange);
    }
    const hol = this._cfg().holidays;
    const land = this._tCfg().state || "";
    if (hol && this._hass.states[hol]) {
      const evs = await this._hass.callApi("GET", `calendars/${hol}${q}`);
      for (const e of evs || []) {
        const d = String(e.description || ""), s = String(e.summary || "");
        if (/halber Tag/i.test(s)) continue;
        if (/Gesetzlicher Feiertag/i.test(d) || (/^Feiertag in /i.test(d) && d.includes(land))) addRange(e);
      }
    }
    return free;
  }

  // Schulabschnitte zwischen schulfreien Werktagen: [[start, ende], …]
  _schoolSegments(abYmd, untilYmd, free) {
    const segs = [];
    let start = null, last = null;
    const d = new Date(abYmd + "T00:00:00"), end = new Date(untilYmd + "T00:00:00");
    for (; d <= end; d.setDate(d.getDate() + 1)) {
      const wd = d.getDay(), k = this._ymd(d);
      if (wd === 0 || wd === 6) continue;
      if (free.has(k)) { if (start) segs.push([start, last]); start = null; continue; }
      if (!start) start = k;
      last = k;
    }
    if (start) segs.push([start, last]);
    return segs;
  }

  // Wiederkehrender Termin nur in Schulzeiten: eine Serie je Schulabschnitt (Ferien/Feiertage ausgelassen)
  async _schoolSeries(ev) {
    const rule = {};
    String(ev.rrule).split(";").forEach((kv) => { const [k, val] = kv.split("="); if (k) rule[k.toUpperCase()] = val; });
    const startYmd = String(ev.dtstart).slice(0, 10);
    let until = "";
    if (rule.UNTIL) until = `${rule.UNTIL.slice(0, 4)}-${rule.UNTIL.slice(4, 6)}-${rule.UNTIL.slice(6, 8)}`;
    if (!until) {
      try {
        const from = new Date(startYmd + "T00:00:00"), to = new Date(from); to.setDate(to.getDate() + 400);
        const evs = await this._hass.callApi("GET", `calendars/${this._familyCal()}?start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(to.toISOString())}`);
        const so = (evs || []).map((e) => ({ e, t: this._evTimes(e) })).filter((x) => /sommerferien/i.test(x.e.summary || "")).sort((a, b) => a.t.s - b.t.s)[0];
        if (so) { const u = new Date(so.t.s); u.setDate(u.getDate() - 1); until = this._ymd(u); }
      } catch (_) {}
    }
    if (!until) { const u = new Date(startYmd + "T00:00:00"); u.setDate(u.getDate() + 365); until = this._ymd(u); }
    const free = await this._schoolFreeDays(startYmd, until);
    const segs = this._schoolSegments(startYmd, until, free);
    const wd = new Date(startYmd + "T00:00:00").getDay();
    const tStart = String(ev.dtstart).slice(10), tEnd = String(ev.dtend).slice(10);
    const keep = Object.keys(rule).filter((k) => !["UNTIL", "COUNT"].includes(k)).map((k) => `${k}=${rule[k]}`).join(";");
    const out = [];
    for (const [a, b] of segs) {
      const d = new Date(a + "T00:00:00");
      while (d.getDay() !== wd) d.setDate(d.getDate() + 1);
      const first = this._ymd(d);
      if (first > b) continue;
      const e = new Date(b + "T23:59:59");
      const u = e.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
      const dEnd = tStart ? first + tEnd : this._plusDays(first, 1);
      out.push(Object.assign({}, ev, { dtstart: first + tStart, dtend: dEnd, rrule: `${keep};UNTIL=${u}` }));
    }
    return out;
  }

  async _ttTake(vid) {
    const sp = this._ttFind(vid);
    if (!sp || !this._isAdmin()) return;
    const tt = this._ttCals().find((t) => t.person.name === sp.person);
    if (!tt) { faAsk(`Es gibt in Home Assistant noch keinen Kalender „Stundenplan ${sp.person}“. Leg ihn in Google an und teile ihn; danach erscheint er hier.`, "OK", null); return; }
    const lessons = this._ttMerge(sp.stunden);
    if (lessons.some((x) => !x.von || !x.bis)) { faAsk("Bei einigen Stunden fehlt noch die Uhrzeit. Schick mir erst die Klingelzeiten.", "OK", null); return; }
    // Ende: Tag vor den nächsten Sommerferien
    let until = "";
    try {
      const from = new Date(), to = new Date(); to.setDate(to.getDate() + 400);
      const evs = await this._hass.callApi("GET", `calendars/${this._familyCal()}?start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(to.toISOString())}`);
      const so = (evs || []).map((e) => ({ e, t: this._evTimes(e) })).filter((x) => /sommerferien/i.test(x.e.summary || "")).sort((a, b) => a.t.s - b.t.s)[0];
      if (so) { const u = new Date(so.t.s); u.setDate(u.getDate() - 1); until = this._ymd(u); }
    } catch (err) { console.warn("Family App: Sommerferien nicht gefunden", err); }
    this._sheet = { kind: "ttplan", vid, ab: sp.ab || "", until };
    this._formOpen = false;
    this._render();
    this._formOpen = true;
  }

  _ttPlanSheet() {
    const sh = this._sheet, sp = this._ttFind(sh.vid);
    if (!sp) { this._sheet = null; return ""; }
    const n = this._ttMerge(sp.stunden).length;
    return `<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="Stundenplan eintragen">
      <div class="sheet-head"><h3>Stundenplan ${esc(sp.person)}</h3><button class="close" data-act="vcancel">Abbrechen</button></div>
      <div class="form">
        <div class="two"><label>Gilt ab (erster Schultag)<input id="tt-ab" type="date" value="${esc(sh.ab)}"></label><label>bis<input id="tt-bis" type="date" value="${esc(sh.until)}"></label></div>
        <div class="s">${n} Stunden pro Woche. Ferien, unterrichtsfreie Tage und Feiertage bleiben frei. Ein bisheriger Stundenplan in diesem Kalender wird ersetzt. Das dauert ein paar Minuten – bitte die App so lange offen lassen.</div>
        <div class="formerr"></div>
        <button class="savebtn" data-act="ttrun">Eintragen</button>
      </div></div></div>`;
  }

  async _ttRun() {
    const r = this.shadowRoot, sh = this._sheet;
    const sp = sh && this._ttFind(sh.vid);
    if (!sp) return;
    const err = (m) => { const e = r.querySelector(".formerr"); if (e) e.textContent = m; };
    const ab = r.querySelector("#tt-ab").value, until = r.querySelector("#tt-bis").value;
    if (!ab || !until) return err("Bitte beide Daten wählen.");
    if (until < ab) return err("Das Ende liegt vor dem Beginn.");
    const vid = sh.vid;
    const tt = this._ttCals().find((t) => t.person.name === sp.person);
    const lessons = this._ttMerge(sp.stunden);
    let aRef = sp.a_woche;
    if (lessons.some((x) => x.woche) && !aRef) {
      try { const res = await this._svc("/schule"); aRef = (await res.json()).a_woche; } catch (_) {}
      if (!aRef) return err("Ich weiß noch nicht, welche Woche eine A-Woche ist. Schreib es mir kurz im Chat.");
    }
    this._formOpen = false;
    this._sheet = null;
    this._ttProg = { vid, done: 0, total: 1, msg: "Bereite vor …" };
    this._queue();
    const errs = [];
    let free, old = [];
    try {
      free = await this._schoolFreeDays(ab, until);
      // bisherige Stundenplan-Serien in diesem Kalender finden (ganze Serien löschen)
      const from = new Date(ab + "T00:00:00"); from.setDate(from.getDate() - 7);
      const to = new Date(until + "T00:00:00"); to.setDate(to.getDate() + 7);
      const evs = await this._hass.callApi("GET", `calendars/${tt.id}?start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(to.toISOString())}`);
      old = Array.from(new Set((evs || []).filter((e) => e.uid && /^Stundenplan/.test(e.description || "")).map((e) => e.uid)));
    } catch (e) {
      this._ttProg = null; this._queue();
      faAsk("Die Kalender konnten nicht gelesen werden: " + (e.message || e), "OK", null);
      return;
    }
    const segs = this._schoolSegments(ab, until, free);
    const aMon = aRef ? new Date(aRef + "T00:00:00") : null;
    const jobs = [];
    for (const [s, e] of segs) {
      for (const x of lessons) {
        const d = new Date(s + "T00:00:00");
        while (d.getDay() !== x.tag % 7) d.setDate(d.getDate() + 1);
        if (x.woche && aMon) {
          const mon = new Date(d); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
          const isA = ((Math.round((mon - aMon) / (7 * 864e5)) % 2) + 2) % 2 === 0;
          if ((x.woche === "A") !== isA) d.setDate(d.getDate() + 7);
        }
        const day = this._ymd(d);
        if (day > e) continue;
        const untilUtc = new Date(e + "T23:59:59").toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
        const ev = { summary: x.fach, dtstart: `${day}T${x.von}:00`, dtend: `${day}T${x.bis}:00`,
          rrule: `FREQ=WEEKLY;INTERVAL=${x.woche ? 2 : 1};UNTIL=${untilUtc}`,
          description: "Stundenplan" + (x.woche ? `\nNur ${x.woche}-Woche` : "") + (x.n > 1 ? `\n${x.stunde}.–${x.bisStunde}. Stunde` : `\n${x.stunde}. Stunde`) };
        if (x.raum) ev.location = x.raum;
        jobs.push({ ev, label: `${x.fach} (${["", "Mo", "Di", "Mi", "Do", "Fr", "Sa"][x.tag]}, ab ${this._fmtD(s)})` });
      }
    }
    this._ttProg = { vid, done: 0, total: old.length + jobs.length };
    this._queue();
    for (const uid of old) {
      try { await this._hass.callWS({ type: "calendar/event/delete", entity_id: tt.id, uid }); }
      catch (e) { errs.push("alte Serie nicht gelöscht"); }
      this._ttProg.done += 1; this._queue();
    }
    for (const j of jobs) {
      try { await this._hass.callWS({ type: "calendar/event/create", entity_id: tt.id, event: j.ev }); }
      catch (e) { console.error("Family App: Stunde nicht eingetragen", j, e); errs.push(j.label); }
      this._ttProg.done += 1; this._queue();
    }
    if (errs.length) {
      this._ttProg.msg = `Nicht alles hat geklappt (${errs.length}): ` + errs.slice(0, 6).join(", ") + (errs.length > 6 ? " …" : "");
      faAsk(this._ttProg.msg + "\nDie übrigen Stunden stehen im Kalender.", "OK", null);
    } else {
      this._ttProg = null;
      if (sp.status !== "uebernommen") await this._decide({ vid }, "uebernommen");
      sp.status = "uebernommen";
      faAsk(`Fertig: Stundenplan ${sp.person} steht in ${segs.length} Schulabschnitten vom ${this._fmtD(ab)} bis ${this._fmtD(until)} im Kalender.`, "OK", null);
    }
    this._loadedDays = {};
    this._loadChat(true);
    this._queue();
  }

  /* ---------- Kranktage ---------- */
  _sCfg() { return this._cfg().school || {}; }
  _isSickEv(ev) { return /^Krankmeldung/.test(String(ev.description || "")) || /^\S+ krank$/i.test(String(ev.summary || "").trim()); }
  _schoolKids() {
    const t = this._ttCals().map((x) => x.person).filter((p) => p && p.calendar);
    return t.length ? t : this._people().filter((p) => !p.family && p.calendar);
  }
  // Krankmeldung einer Person an einem Tag (aus ihrem eigenen Kalender)
  _sickOn(p, off) {
    if (!p || !p.calendar) return null;
    const day = this._dayBounds(off);
    const ev = (this._events[p.calendar] || []).find((e) => this._isSickEv(e) && this._onDay(this._evTimes(e), day));
    return ev ? { ev, t: this._evTimes(ev), title: String(ev.summary || ""), desc: ev.description || "", person: p, owner: p, cal: p.calendar } : null;
  }
  _sickKids(off) { return this._schoolKids().map((p) => this._sickOn(p, off)).filter(Boolean); }
  _isWeekend(d) { return d.getDay() === 0 || d.getDay() === 6; }
  // erster Schultag in [fromYmd, toYmd] (Wochenende, Ferien, Feiertage übersprungen)
  async _firstSchoolDay(fromYmd, toYmd) {
    let free = new Set();
    try { free = await this._schoolFreeDays(fromYmd, toYmd); } catch (_) {}
    const d = new Date(fromYmd + "T00:00:00"), end = new Date(toYmd + "T00:00:00");
    for (; d <= end; d.setDate(d.getDate() + 1)) if (!this._isWeekend(d) && !free.has(this._ymd(d))) return this._ymd(d);
    return null;
  }
  _fmtShort(ymd) { const d = new Date(ymd + "T00:00:00"); return `${d.getDate()}.${d.getMonth() + 1}.`; }
  _plusDays(ymd, n) { const d = new Date(ymd + "T00:00:00"); d.setDate(d.getDate() + n); return this._ymd(d); }

  _plusSheet() {
    return `<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="Neu">
      <div class="sheet-head"><h3>Neu</h3><button class="close" data-act="close">Abbrechen</button></div>
      <div class="list">
        <button class="row hfrow" data-act="evnewform"><span class="plusic"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg></span><span class="t"><span class="n">Termin</span><span class="s">für eine Person oder die Familie</span></span></button>
        <button class="row hfrow" data-act="sicknew"><span class="plusic sick"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"/></svg></span><span class="t"><span class="n">Krank melden</span><span class="s">ein Kind bleibt zu Hause</span></span></button>
      </div></div></div>`;
  }

  _sickSheet() {
    const sh = this._sheet, kids = this._schoolKids();
    if (!sh.kid && kids.length) sh.kid = kids[0].name;
    return `<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="Krank melden">
      <div class="sheet-head"><h3>Krank melden</h3><button class="close" data-act="vcancel">Abbrechen</button></div>
      <div class="form">
        <div class="kidpick">${kids.map((p) => `<button class="kidbtn ${sh.kid === p.name ? "sel" : ""}" data-act="sickkid" data-n="${esc(p.name)}">${this._dot(p)}<span>${esc(p.name)}</span></button>`).join("")}</div>
        <div class="two"><label>Krank ab<input id="sk-von" type="date" value="${esc(sh.von)}"></label><label>voraussichtlich bis<input id="sk-bis" type="date" value="${esc(sh.bis)}"></label></div>
        <div class="s">Wird in ${esc(sh.kid || "")}s Kalender eingetragen. Ist das Ende offen, gilt es erst einmal für einen Tag – am nächsten Morgen fragt die App nach.</div>
        <div class="formerr"></div>
        <button class="savebtn" data-act="sicksave">Krank melden</button>
      </div></div></div>`;
  }

  async _saveSick() {
    const r = this.shadowRoot, sh = this._sheet;
    const err = (m) => { const e = r.querySelector(".formerr"); if (e) e.textContent = m; };
    const von = r.querySelector("#sk-von").value, bis = r.querySelector("#sk-bis").value || von;
    const p = this._schoolKids().find((k) => k.name === sh.kid);
    if (!p) return err("Bitte ein Kind wählen.");
    if (!von) return err("Bitte ein Datum wählen.");
    if (bis < von) return err("Das Ende liegt vor dem Beginn.");
    const btn = r.querySelector("[data-act=sicksave]");
    if (btn) { btn.disabled = true; btn.textContent = "Trägt ein …"; }
    try {
      await this._hass.callWS({ type: "calendar/event/create", entity_id: p.calendar,
        event: { summary: `${p.name} krank`, dtstart: von, dtend: this._plusDays(bis, 1), description: "Krankmeldung" } });
    } catch (e) {
      if (btn) { btn.disabled = false; btn.textContent = "Krank melden"; }
      return err("Das hat nicht geklappt: " + (e.message || e));
    }
    this._formOpen = false;
    this._sheet = null;
    this._queue();
    await this._sickAfter(p, von, bis);
  }

  async _sickAfter(p, von, bis) {
    await this._sickTasks(p, von, bis);
    this._loadEvents(true, Math.min(0, this._offOf(von)), 8);
    if (this._page === "woche") this._loadWeek(true);
    this._askSickNanny(p, von, bis);
  }

  _offOf(ymd) { return Math.round((new Date(ymd + "T00:00:00") - this._dayBounds(0)) / 864e5); }

  // Aufgaben: in der Schule krankmelden (erster Schultag) und Entschuldigung (erster Schultag danach)
  async _sickTasks(p, von, bis, extend) {
    const list = this._aCfg().tasks;
    if (!list || !this._hass.states[list]) return;
    const today = this._ymd(this._dayBounds(0));
    const first = await this._firstSchoolDay(von < today ? today : von, bis);
    const phone = this._sCfg().phone, by = this._sCfg().sick_deadline || "8:30";
    try {
      if (first && !extend && !this._hasTask(`${p.name} in der Schule krankmelden`, first))
        await this._hass.callService("todo", "add_item", { entity_id: list, item: `${p.name} in der Schule krankmelden (bis ${by})`, due_date: first, description: phone ? "Tel. " + phone : "" });
      const back = await this._firstSchoolDay(this._plusDays(bis, 1), this._plusDays(bis, 30));
      if (back) {
        const old = (this._tasks || []).find((x) => x.summary.startsWith(`Entschuldigung für ${p.name}`));
        const desc = `krank ${von === bis ? this._fmtShort(von) : this._fmtShort(von) + "–" + this._fmtShort(bis)}`;
        if (old) await this._hass.callService("todo", "update_item", { entity_id: list, item: old.uid, due_date: back, description: desc });
        else await this._hass.callService("todo", "add_item", { entity_id: list, item: `Entschuldigung für ${p.name} mitgeben`, due_date: back, description: desc });
      }
      await this._loadTasks(true);
    } catch (e) { console.warn("Family App: Aufgaben zur Krankmeldung", e); }
  }
  // offene Familienaufgaben (für Krankmeldung und Mitgeben), höchstens jede Minute neu
  async _loadTasks(force) {
    const id = this._aCfg().tasks;
    if (!id || !this._hass || !this._hass.callWS || !this._hass.states[id] || this._tBusy) return;
    const stamp = this._hass.states[id].last_updated;
    if (!force && this._tStamp === stamp && Date.now() - (this._tAt || 0) < 60000) return;
    this._tBusy = true; this._tStamp = stamp; this._tAt = Date.now();
    try {
      const t = await this._hass.callWS({ type: "todo/item/list", entity_id: id });
      this._tasks = (t.items || []).filter((x) => x.status === "needs_action");
    } catch (e) { console.warn("Family App: Aufgaben nicht geladen", e); }
    this._tBusy = false;
    this._queue();
  }
  _hasTask(prefix, due) { return (this._tasks || []).some((x) => x.summary.startsWith(prefix) && (!due || x.due === due)); }

  _askSickNanny(p, von, bis) {
    const need = this._nannyDays();
    const today = this._ymd(this._dayBounds(0));
    let any = false;
    for (let d = von < today ? today : von; d <= bis; d = this._plusDays(d, 1)) {
      const wd = ((new Date(d + "T00:00:00").getDay() + 6) % 7) + 1;
      if (need.includes(wd)) any = true;
    }
    if (!any || !this._familyCal()) return;
    this._sheet = { kind: "sicknanny", name: p.name, von: von < today ? today : von, bis };
    this._queue();
  }

  _sickNannySheet() {
    const sh = this._sheet;
    const span = sh.von === sh.bis ? this._fmtShort(sh.von) : `${this._fmtShort(sh.von)}–${this._fmtShort(sh.bis)}`;
    return `<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="Nanny">
      <div class="sheet-head"><h3>Ändert sich etwas bei der Nanny?</h3><button class="close" data-act="close">Schließen</button></div>
      <div class="s" style="margin:0 0 12px;color:var(--fa-mute);font-size:13px">${esc(sh.name)} ist krank (${esc(span)}).</div>
      <div class="list">
        <button class="row hfrow" data-act="close"><span class="t"><span class="n">Bleibt so</span></span></button>
        <div class="row hfrow"><span class="t"><span class="n">Früher kommen ab</span></span><input id="sn-ab" type="time" value="08:00" class="sntime"><button class="pickbtn" style="--pc:var(--fa-accent)" data-act="sicknanny" data-m="early">Ändern</button></div>
        <button class="row hfrow" data-act="sicknanny" data-m="none"><span class="t"><span class="n">${esc(this._noneLabel())}</span><span class="s">Nanny-Termine an diesen Tagen löschen</span></span></button>
      </div></div></div>`;
  }

  async _applySickNanny(mode) {
    const sh = this._sheet, cal = this._familyCal();
    const ab = mode === "early" ? (this.shadowRoot.querySelector("#sn-ab") || {}).value : null;
    if (mode === "early" && !ab) return;
    this._sheet = null; this._queue();
    const prefix = ((this._cfg().nanny || {}).prefix || "Nanny").toLowerCase();
    const need = this._nannyDays();
    const from = new Date(sh.von + "T00:00:00"), to = new Date(this._plusDays(sh.bis, 1) + "T00:00:00");
    let changed = 0;
    try {
      const evs = await this._hass.callApi("GET", `calendars/${cal}?start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(to.toISOString())}`) || [];
      for (let d = sh.von; d <= sh.bis; d = this._plusDays(d, 1)) {
        const day = new Date(d + "T00:00:00");
        const mine = evs.filter((e) => String(e.summary || "").toLowerCase().startsWith(prefix) && e.start && e.start.dateTime && this._onDay(this._evTimes(e), day));
        for (const e of mine) {
          const del = { type: "calendar/event/delete", entity_id: cal, uid: e.uid };
          if (e.recurrence_id) del.recurrence_id = e.recurrence_id;
          if (mode === "early") {
            const end = this._evTimes(e).e;
            if (`${d}T${ab}` >= `${d}T${this._fmtTime(end)}`) continue;
            await this._hass.callWS(del);
            const ev = { summary: e.summary, dtstart: `${d}T${ab}:00`, dtend: `${d}T${this._fmtTime(end)}:00` };
            if (e.description) ev.description = e.description;
            await this._hass.callWS({ type: "calendar/event/create", entity_id: cal, event: ev });
          } else await this._hass.callWS(del);
          changed++;
        }
        const wd = ((day.getDay() + 6) % 7) + 1;
        if (mode === "none" && need.includes(wd) && !evs.some((e) => String(e.summary || "").toLowerCase().startsWith(this._noneLabel().toLowerCase()) && this._onDay(this._evTimes(e), day)))
          await this._hass.callWS({ type: "calendar/event/create", entity_id: cal, event: { summary: this._noneLabel(), dtstart: d, dtend: this._plusDays(d, 1) } });
      }
    } catch (e) {
      console.error("Family App: Nanny ändern", e);
      faAsk("Die Nanny-Termine konnten nicht geändert werden.", "OK", null);
      return;
    }
    if (mode === "early" && !changed) faAsk("An diesen Tagen ist keine Nanny eingetragen – es wurde nichts geändert.", "OK", null);
    this._loadEvents(true, Math.min(0, this._offOf(sh.von)), 8);
    if (this._page === "woche") this._loadWeek(true);
  }

  // „Noch krank?“: Krankmeldung endete vor dem heutigen Schultag
  _sickAsk() {
    const now = new Date();
    if (now.getHours() >= 12) return [];
    const today = this._dayBounds(0);
    if (this._isWeekend(today)) return [];
    const out = [];
    for (const p of this._schoolKids()) {
      if (this._sickOn(p, 0)) continue;
      const key = `fa-sickq-${p.name}-${this._ymd(today)}`;
      try { if (localStorage.getItem(key)) continue; } catch (_) {}
      const ev = (this._events[p.calendar] || []).find((e) => {
        if (!this._isSickEv(e)) return false;
        const t = this._evTimes(e);
        if (t.e > today) return false;
        for (const d = new Date(t.e); d < today; d.setDate(d.getDate() + 1)) if (!this._isWeekend(d)) return false;
        return true;
      });
      if (ev) out.push({ p, ev, key });
    }
    return out;
  }

  async _sickExtend(name) {
    const a = this._sickAsk().find((x) => x.p.name === name);
    if (!a) return;
    const today = this._ymd(this._dayBounds(0));
    const t = this._evTimes(a.ev);
    try {
      await this._hass.callWS({ type: "calendar/event/delete", entity_id: a.p.calendar, uid: a.ev.uid });
      await this._hass.callWS({ type: "calendar/event/create", entity_id: a.p.calendar,
        event: { summary: a.ev.summary, dtstart: this._ymd(t.s), dtend: this._plusDays(today, 1), description: a.ev.description || "Krankmeldung" } });
      await this._sickTasks(a.p, this._ymd(t.s), today, true);
    } catch (e) {
      console.error("Family App: Krankmeldung verlängern", e);
      faAsk("Das hat nicht geklappt.", "OK", null);
      return;
    }
    this._loadEvents(true, -4, 6);
  }
  _sickNo(name) {
    const a = this._sickAsk().find((x) => x.p.name === name);
    if (a) try { localStorage.setItem(a.key, "1"); } catch (_) {}
    this._sickDismiss = Object.assign(this._sickDismiss || {}, { [name]: true });
    this._queue();
  }

  // Karten oben auf „Heute“
  _sickCards(off) {
    if (off !== 0) return "";
    let h = "";
    const today = this._ymd(this._dayBounds(0));
    for (const s of this._sickKids(0)) {
      const task = (this._tasks || []).find((x) => x.summary.startsWith(`${s.person.name} in der Schule krankmelden`) && (!x.due || x.due <= today));
      const phone = this._sCfg().phone;
      h += `<div class="hsick">${this._dot(s.person)}<div class="t"><b>${esc(s.person.name)} ist krank</b>
        ${task ? `<span class="s">${esc(task.summary.replace(`${s.person.name} in der Schule `, "In der Schule "))}</span>` : ""}</div>
        ${task ? `${phone ? `<a class="hsbtn" href="tel:${esc(String(phone).replace(/[^\d+]/g, ""))}">Anrufen</a>` : ""}<button class="hsbtn ok" data-act="taskdone" data-uid="${esc(task.uid)}">Erledigt</button>` : ""}</div>`;
    }
    for (const a of this._sickAsk()) {
      if ((this._sickDismiss || {})[a.p.name]) continue;
      h += `<div class="hsick ask">${this._dot(a.p)}<div class="t"><b>${esc(a.p.name)} noch krank?</b><span class="s">krank gemeldet bis ${esc((() => { const l = new Date(this._evTimes(a.ev).e); l.setDate(l.getDate() - 1); return l.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "numeric" }); })())}</span></div>
        <button class="hsbtn" data-act="sickext" data-n="${esc(a.p.name)}">Ja, heute auch</button><button class="hsbtn ok" data-act="sickno" data-n="${esc(a.p.name)}">Nein</button></div>`;
    }
    return h ? `<div class="hsicks">${h}</div>` : "";
  }


  _tCfg() { return this._cfg().today || {}; }

  // Stundenplan-Kalender: Einstellung today.timetables {Name: calendar.x} oder Kalender namens „Stundenplan <Name>“
  _ttCals() {
    const cfg = this._tCfg().timetables;
    const ppl = this._people();
    const out = [];
    if (cfg && typeof cfg === "object") {
      for (const name of Object.keys(cfg)) if (this._hass.states[cfg[name]]) out.push({ id: cfg[name], person: ppl.find((p) => p.name === name) || { name, color: "var(--fa-accent)" } });
      return out;
    }
    for (const id of Object.keys(this._hass.states)) {
      if (!id.startsWith("calendar.")) continue;
      const fn = String(this._hass.states[id].attributes.friendly_name || "");
      const m = /^stundenplan\s+(.+)$/i.exec(fn.trim());
      if (!m) continue;
      const p = ppl.find((x) => x.name.toLowerCase() === m[1].trim().toLowerCase());
      if (p) out.push({ id, person: p });
    }
    return out;
  }

  // Ferien oder Feiertag: dann gilt der Stundenplan nicht
  _noSchool(off, col) {
    const hol = this._cfg().holidays;
    if (hol && (this._events[hol] || []).some((ev) => this._onDay(this._evTimes(ev), this._dayBounds(off)))) return true;
    const re = new RegExp(this._tCfg().school_free || "ferien|unterrichtsfrei|feiertag", "i");
    return col.all.some((i) => i.t.allDay && re.test(i.title));
  }

  _lessons(off) {
    const day = this._dayBounds(off), out = [];
    for (const tt of this._ttCals()) {
      for (const ev of this._events[tt.id] || []) {
        const t = this._evTimes(ev);
        if (this._onDay(t, day)) out.push({ ev, t, title: String(ev.summary || ""), desc: ev.description || "", person: tt.person, owner: tt.person, cal: tt.id, lesson: true });
      }
    }
    return out.sort((a, b) => a.t.s - b.t.s);
  }

  // Mitgeben: „Einpacken:“ aus Terminen, Regeln (today.pack) und Erinnerungen (reminders)
  _packList(off, col) {
    const rules = this._tCfg().pack || [
      { match: "schwimm", item: "Schwimmsachen" },
      { match: "sport|fußball|fussball|turnen", item: "Sportzeug" },
    ];
    const out = [], seen = new Set();
    const add = (owner, item, sub) => {
      const k = (owner ? owner.name : "") + "|" + String(item).toLowerCase();
      if (seen.has(k)) return;
      seen.add(k);
      out.push({ owner, item, sub, k: this._dayKey(off) + "|" + k });
    };
    const fam = this._people().find((p) => p.family) || { name: "Familie", color: "var(--fa-accent)" };
    const evs = col.all.filter((i) => !col.none.includes(i));
    const lessons = this._noSchool(off, col) ? [] : this._lessons(off).filter((l) => !this._sickOn(l.person, off));
    const ymd = this._ymd(this._dayBounds(off));
    for (const t of this._tasks || []) {
      const m = /^Entschuldigung für (\S+)/.exec(t.summary || "");
      if (!m || t.due !== ymd) continue;
      const kid = this._people().find((p) => p.name === m[1]);
      add(kid || fam, "Entschuldigung für die Schule", t.description || "nach der Krankheit");
    }
    for (const i of evs.concat(lessons)) {
      const title = i.lesson ? i.title : this._plainTitle(i);
      const when = i.t.allDay ? "" : " · " + this._fmtTime(i.t.s);
      const owner = i.owner && !i.owner.family ? i.owner : null;
      const pack = this._evPack(i.ev);
      if (pack) add(owner || fam, pack, "für " + title + when);
      for (const r of rules) {
        const words = String(r.match || "").toLowerCase().split("|").map((x) => x.trim()).filter(Boolean);
        if (!words.length || !r.item) continue;
        if (r.person && (!owner || owner.name !== r.person)) continue;
        if (words.some((w) => title.toLowerCase().includes(w))) add(owner || fam, r.item, "für " + title + when);
      }
    }
    // Erinnerungen mit Vorlauf: Termin liegt „days“ Tage nach dem gezeigten Tag
    for (const r of this._cfg().reminders || []) {
      const m = String(r.match || "").toLowerCase();
      if (!m || !r.text) continue;
      const d = Math.max(0, parseInt(r.days, 10) || 0);
      const c2 = d ? this._collect(off + d) : col;
      for (const i of c2.all.filter((x) => !c2.none.includes(x))) {
        const title = this._plainTitle(i);
        if (!title.toLowerCase().includes(m)) continue;
        const amt = /(\d+(?:[.,]\d{1,2})?)\s*(?:€|euro\b)/i.exec(i.desc || "");
        const tm = i.t.allDay ? "" : " · " + this._fmtTime(i.t.s);
        const day = d === 0 ? "" : d === 1 ? " morgen" : " am " + this._dayBounds(off + d).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" });
        add(fam, r.text + (amt ? " · " + amt[1] + " €" : ""), "für " + title + day + tm);
      }
    }
    return out;
  }

  _ini(p) {
    if (!p) return "?";
    if (p.ini) return p.ini;
    return p.family ? "Fam" : String(p.name || "?").slice(0, 1).toUpperCase();
  }
  _dot(p, cls) {
    if (p && p.family) return `<span class="hdot fam ${cls || ""}" style="background:${esc(p.color || "var(--fa-accent)")}" title="${esc(p.name || "")}" role="img" aria-label="${esc(p.name || "Familie")}">${FAM_ICON}</span>`;
    return `<span class="hdot ${cls || ""} ${String(this._ini(p)).length > 1 ? "sm" : ""}" style="background:${esc((p && p.color) || "var(--fa-accent)")}" title="${esc((p && p.name) || "")}">${esc(this._ini(p))}</span>`;
  }

  // Wetter: Stundenvorhersage, alle 30 Minuten neu
  async _loadWeather() {
    const h = this._hass;
    if (!h || !h.callWS || this._wxBusy) return;
    if (this._wx && Date.now() - this._wxAt < 30 * 60000) return;
    const id = this._tCfg().weather || Object.keys(h.states).find((k) => k.startsWith("weather.") && h.states[k].state !== "unavailable");
    if (!id) return;
    this._wxBusy = true;
    this._wxAt = Date.now();
    try {
      const res = await h.callWS({ type: "call_service", domain: "weather", service: "get_forecasts", service_data: { type: "hourly" }, target: { entity_id: id }, return_response: true });
      const r = (res && res.response) || {};
      this._wx = ((r[id] || {}).forecast) || [];
    } catch (err) {
      console.warn("Family App: Wetter nicht geladen", err);
      this._wx = this._wx || [];
    }
    this._wxBusy = false;
    this._queue();
  }

  _wxPart(off, from, to) {
    const day = this._dayBounds(off);
    const a = new Date(day); a.setHours(from, 0, 0, 0);
    const b = new Date(day); b.setHours(to, 0, 0, 0);
    const hrs = (this._wx || []).filter((x) => { const t = new Date(x.datetime); return t >= a && t < b; });
    if (hrs.length < 2) return null;
    const temp = Math.round(hrs.reduce((s, x) => s + Number(x.temperature || 0), 0) / hrs.length);
    const rain = hrs.reduce((s, x) => s + Number(x.precipitation || 0), 0);
    const probs = hrs.map((x) => x.precipitation_probability).filter((x) => x != null);
    const prob = probs.length ? Math.max.apply(null, probs) : null;
    const count = {};
    hrs.forEach((x) => { count[x.condition] = (count[x.condition] || 0) + 1; });
    let cond = Object.keys(count).sort((p, q) => count[q] - count[p])[0];
    const snowy = hrs.some((x) => /snow/.test(x.condition || ""));
    if (rain >= 0.3) cond = snowy ? "snowy" : "rainy";
    const label = { "clear-night": "klar", sunny: "sonnig", partlycloudy: "teils bewölkt", cloudy: "bewölkt", fog: "Nebel", rainy: "Regen", pouring: "Starkregen",
      snowy: "Schnee", "snowy-rainy": "Schneeregen", lightning: "Gewitter", "lightning-rainy": "Gewitter", windy: "windig", hail: "Hagel" }[cond] || "";
    let extra = label;
    if (cond === "rainy" || cond === "pouring" || cond === "snowy" || cond === "snowy-rainy") extra = label + (prob != null ? ` ${prob} %` : ` ${rain.toFixed(1).replace(".", ",")} mm`);
    const icon = /rain|pour|snow|light|hail/.test(cond) ? "M7 15h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 2A3 3 0 0 0 7 15zM8 19l-1 2M12 19l-1 2M16 19l-1 2"
      : /sunny|clear/.test(cond) ? "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"
      : "M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 2A3 3 0 0 0 7 18z";
    return { temp, extra, icon };
  }

  _wxBoxes(off) {
    this._loadWeather();
    const parts = [["Vormittag", 7, 12], ["Nachmittag", 12, 18]].map(([n, a, b]) => [n, this._wxPart(off, a, b)]).filter((x) => x[1]);
    if (!parts.length) return "";
    return `<div class="hwx">${parts.map(([n, w]) => `<div class="hwxbox"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${w.icon}"/></svg>
      <div><div class="s">${n}</div><div class="v"><b>${w.temp}°</b><span>${esc(w.extra)}</span></div></div></div>`).join("")}</div>`;
  }

  _heute() {
    const off = this._dayOffset;
    if (!this._loadedDays[this._dayKey(off)]) this._loadEvents();
    if (off === 0 && !this._loadedDays[this._dayKey(-4)]) this._loadEvents(false, -4, 4);   // für „Noch krank?“
    const lead = Math.max(0, ...(this._cfg().reminders || []).map((r) => parseInt(r.days, 10) || 0));
    if (lead > 1 && !this._loadedDays[this._dayKey(off + lead)]) this._loadEvents(false, off, lead + 1);   // Erinnerungen mit Vorlauf
    this._loadTasks();
    const people = this._people();
    const now = new Date();
    const isToday = off === 0;
    const col = this._collect(off);
    const loading = !this._loadedDays[this._dayKey(off)] || this._evLoading > 0;
    const match = (owner) => this._fMatch(owner);
    const dateTxt = this._dayBounds(off).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "long" });
    const circles = this._fCircles();

    // Mitgeben
    this._packDone = this._packDone || {};
    const pack = this._packList(off, col).filter((x) => match(x.owner));
    const packHtml = pack.length ? `<section><h2>Mitgeben</h2><div class="hlist">${pack.map((x) => {
      const done = !!this._packDone[x.k];
      const c = (x.owner && x.owner.color) || "var(--fa-accent)";
      return `<button class="hpack ${done ? "done" : ""}" data-act="hpack" data-k="${esc(x.k)}" role="checkbox" aria-checked="${done}" style="--pc:${esc(c)}">
        <span class="hbox">${done ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>` : ""}</span>
        <span class="t"><b>${esc(x.item)}</b><span class="s">${esc(x.sub)}</span></span>${this._dot(x.owner)}</button>`;
    }).join("")}</div></section>` : "";

    // Termine: ganztägig zuerst, dann nach Uhrzeit; Betreuung als eigene Zeile
    const items = col.all.filter((i) => !col.none.includes(i) && (match(i.owner) || col.nannies.includes(i)));
    items.sort((a, b) => (a.t.allDay === b.t.allDay ? a.t.s - b.t.s : a.t.allDay ? -1 : 1));
    let rows = "", nowDone = !isToday, lastAllDay = false;
    for (const i of items) {
      const nanny = col.nannies.includes(i);
      const o = nanny ? { name: i.title, color: this._nannyColor(this._nannyName(i.title)), ini: (this._nannyName(i.title)[0] || "N").toUpperCase() } : i.owner;
      if (lastAllDay && !i.t.allDay) rows += `<div class="hsep"></div>`;
      lastAllDay = i.t.allDay;
      if (!nowDone && !i.t.allDay && i.t.s > now) {
        rows += `<div class="hnow"><span>${this._fmtTime(now)}</span><i></i></div>`;
        nowDone = true;
      }
      const past = isToday && !i.t.allDay && i.t.e < now;
      const multi = i.t.allDay && (i.t.e - i.t.s) > 864e5;
      const timeCol = i.t.allDay ? `<span class="ht all">ganzer Tag</span>` : `<span class="ht">${this._fmtTime(i.t.s)}<small>${this._fmtTime(i.t.e)}</small></span>`;
      const subParts = [];
      if (multi) subParts.push(esc(this._fmtSpan(i.t)));
      const loc = this._evLoc(i.ev);
      if (loc) subParts.push(esc(loc));
      const pk = this._evPack(i.ev);
      if (pk) subParts.push("Einpacken: " + esc(pk));
      if (nanny && i.desc) subParts.push(esc(i.desc.split("\n")[0]));
      if (!i.t.allDay && !nanny && i.owner && !i.owner.family && this._sickOn(i.owner, off)) subParts.unshift("krank – absagen?");
      const important = /klassenarbeit|test|klausur|arbeit\b/i.test(i.title);
      rows += `<button class="hev ${past ? "past" : ""}" data-act="evopen" data-k="${this._evKey(i)}">${timeCol}<span class="hbar" style="background:${esc(o.color || "var(--fa-accent)")}"></span>
        <span class="t"><b>${important ? "❗ " : ""}${esc(nanny ? i.title : this._plainTitle(i))}</b>${subParts.length ? `<span class="s">${subParts.join(" · ")}</span>` : ""}</span>${this._dot(o)}</button>`;
    }
    if (!nowDone && items.length) rows += `<div class="hnow"><span>${this._fmtTime(now)}</span><i></i></div>`;
    const noneCard = col.none.length && !col.nannies.length
      ? `<div class="hint">${esc(this._noneLabel())}: an diesem Tag keine Betreuung.</div>` : "";
    // fehlende Nanny an einem Betreuungstag (wie in der Woche)
    const holC = this._cfg().holidays;
    const dayD = this._dayBounds(off), wdN = ((dayD.getDay() + 6) % 7) + 1;
    const holDay = holC && (this._events[holC] || []).some((ev) => this._onDay(this._evTimes(ev), dayD));
    const nanMissing = !loading && !holDay && !col.none.length && !col.nannies.length && this._nannyDays().includes(wdN) && off >= 0;
    const nanCard = nanMissing ? `<div class="hnan"><b>Noch keine Nanny eingetragen</b><button data-act="wnanny" data-off="${off}">Wählen</button></div>` : "";
    const missing = people.filter((p) => !p.calendar).map((p) => p.name);

    return `
      <div class="hpage">
      <header class="hhead whead"><div class="wht"><h1>${esc(this._dayTitle(off))}</h1><div class="sub">${esc(dateTxt)}</div>
          ${!isToday && this._isNarrow() ? '<button class="wback" data-act="day" data-d="0">‹ Zurück zu heute</button>' : ""}</div>
        <div class="hright">
          <button class="hcircles" data-act="hfilter" aria-label="Personen filtern">${circles}</button>
          <span class="hdiv"></span>
          ${isToday || this._isNarrow() ? "" : '<button class="todaybtn" data-act="day" data-d="0">Heute</button>'}
          <button class="arrow" data-act="day" data-d="-1" aria-label="Vorheriger Tag">‹</button>
          <button class="arrow" data-act="day" data-d="1" aria-label="Nächster Tag">›</button>
        </div></header>
      ${this._sickCards(off)}
      <div class="hgrid">
        <div class="hcol">${this._wxBoxes(off)}${packHtml}</div>
        <div class="hcol">${this._pkHeute(off)}<section><h2>Termine</h2>${nanCard}${noneCard}
          ${rows ? `<div class="hlist">${rows}</div>` : (loading ? '<div class="empty">Lädt …</div>' : `<div class="empty">${isToday ? "Heute stehen" : "An diesem Tag stehen"} keine Termine an.</div>`)}
        </section></div>
      </div>
      ${this._evError ? `<div class="err">${esc(this._evError)}</div>` : ""}
      ${missing.length ? `<div class="hint">Noch kein Kalender verbunden: ${esc(missing.join(", "))}</div>` : ""}
      <div class="ver">Family App ${VERSION}</div>
      </div>
      <button class="hfab" data-act="evnew" aria-label="Neuer Termin"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>`;
  }

  _hFilterSheet() {
    const sel = this._fSel();
    const ppl = this._people();
    const box = (on) => `<span class="hfbox ${on ? "on" : ""}">${on ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>' : ""}</span>`;
    return `<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="Wessen Termine?">
      <div class="sheet-head"><h3>Wessen Termine?</h3><button class="close" data-act="close">Fertig</button></div>
      <div class="list"><button class="row hfrow ${sel.length ? "" : "sel"}" data-act="hpick" role="checkbox" aria-checked="${!sel.length}">${box(!sel.length)}<span class="t"><span class="n">Alles anzeigen</span></span></button>
      ${ppl.map((p) => { const on = sel.includes(p.name); return `<button class="row hfrow ${on ? "sel" : ""}" data-act="htoggle" data-f="${esc(p.name)}" role="checkbox" aria-checked="${on}">${box(on)}${this._dot(p)}<span class="t"><span class="n">${esc(p.name)}</span></span></button>`; }).join("")}</div></div></div>`;
  }

  // Personenfilter: leere Auswahl = alle
  _fSel() { return Array.isArray(this._filter) ? this._filter : []; }
  _fMatch(owner) { const s = this._fSel(); return !s.length || !!(owner && s.includes(owner.name)); }
  _fCircles() {
    const s = this._fSel(), ppl = this._people();
    const shown = s.length ? ppl.filter((p) => s.includes(p.name)) : ppl;
    return shown.map((p) => this._dot(p, "ov")).join("") + (s.length ? '<span class="hfx">×</span>' : "");
  }
  // Stundenplan nur, wenn genau ein Kind mit Stundenplan ausgewählt ist
  _fTimetable() {
    const s = this._fSel();
    if (!s.length) return null;
    const hits = this._ttCals().filter((x) => x.person && s.includes(x.person.name));
    return hits.length === 1 ? hits[0] : null;
  }

  _openSick(kid) {
    const r = this.shadowRoot, prev = this._sheet && this._sheet.kind === "sick" ? this._sheet : null;
    const today = this._ymd(this._dayBounds(this._page === "heute" ? Math.max(0, this._dayOffset) : 0));
    const v = (id, d) => { const e = r.querySelector(id); return (e && e.value) || d; };
    this._sheet = { kind: "sick", kid: kid || (prev && prev.kid) || (this._fSel().length === 1 ? this._fSel()[0] : null),
      von: prev ? v("#sk-von", prev.von) : today, bis: prev ? v("#sk-bis", prev.bis) : today };
    if (this._sheet.kid && !this._schoolKids().some((k) => k.name === this._sheet.kid)) this._sheet.kid = null;
    this._formOpen = false;
    this._render();
    this._formOpen = true;
  }

  _newEvent() {
    this._sheet = { kind: "evnew" };
    this._formOpen = false;
    this._render();
    this._formOpen = true;
  }

  _evNewSheet() {
    const names = this._people().map((p) => p.name);
    const d = this._ymd(this._dayBounds(this._page === "woche" ? Math.max(0, this._weekStart()) : this._dayOffset));
    const pre = this._fSel().length === 1 ? this._fSel()[0] : (names.find((n) => (this._people().find((p) => p.name === n) || {}).family) || names[0]);
    return `<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="Neuer Termin">
      <div class="sheet-head"><h3>Neuer Termin</h3><button class="close" data-act="vcancel">Abbrechen</button></div>
      <div class="form">
        <label>Titel<input id="ed-titel" placeholder="z. B. Zahnarzt"></label>
        <label>Für<select id="ed-person">${names.map((n) => `<option ${n === pre ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>
        <div class="two"><label>Beginn<input id="ed-datum" type="date" value="${esc(d)}"></label><label>Ende<input id="ed-bisdatum" type="date" value="${esc(d)}"></label></div>
        <label class="chk"><input id="ed-ganz" type="checkbox"> ganztägig</label>
        <div class="two" id="ed-zeiten"><label>Von (Uhrzeit)<input id="ed-von" type="time"></label><label>Bis (Uhrzeit)<input id="ed-bis" type="time"></label></div>
        <label>Ort<input id="ed-ort"></label>
        <label>Einpacken (mit Komma getrennt)<input id="ed-ein" placeholder="z. B. Sportzeug, 5 Euro"></label>
        <div class="formerr"></div>
        <button class="savebtn" data-act="evnewsave">Eintragen</button>
      </div></div></div>`;
  }

  async _saveNewEvent() {
    const r = this.shadowRoot;
    const err = (m) => { const e = r.querySelector(".formerr"); if (e) e.textContent = m; };
    const titel = r.querySelector("#ed-titel").value.trim();
    const person = r.querySelector("#ed-person").value;
    const allDay = r.querySelector("#ed-ganz").checked;
    const d = r.querySelector("#ed-datum").value;
    const d2 = r.querySelector("#ed-bisdatum").value || d;
    const t1 = r.querySelector("#ed-von").value, t2 = r.querySelector("#ed-bis").value;
    const ort = r.querySelector("#ed-ort").value.trim();
    const ein = r.querySelector("#ed-ein").value.trim();
    if (!titel) return err("Bitte einen Titel eingeben.");
    if (!d) return err("Bitte ein Datum wählen.");
    if (this._isNannyTitle(titel)) {
      this._formOpen = false;
      this._sheet = { kind: "nan", off: this._offOf(d), name: this._nannyName(titel), von: allDay ? "" : t1, bis: allDay ? "" : t2 };
      this._queue();
      return;
    }
    if (d2 < d) return err("Das Ende liegt vor dem Beginn.");
    if (!allDay && !t1) return err("Bitte eine Uhrzeit wählen oder „ganztägig“ ankreuzen.");
    let dtstart, dtend;
    if (allDay) {
      const e = new Date(d2 + "T00:00:00"); e.setDate(e.getDate() + 1);
      dtstart = d; dtend = this._ymd(e);
    } else {
      dtstart = `${d}T${t1}:00`;
      if (t2) dtend = `${d2}T${t2}:00`;
      else { const e = new Date(`${d2}T${t1}:00`); e.setHours(e.getHours() + 1); dtend = `${this._ymd(e)}T${this._fmtTime(e)}:00`; }
      if (dtend <= dtstart) return err("Das Ende liegt vor dem Beginn.");
    }
    const { cal, viaFamily } = this._personCal(person);
    if (!cal) return err("Für diese Person gibt es keinen Kalender.");
    const ev = { summary: (viaFamily && person && person !== "Familie" ? person + " " : "") + titel, dtstart, dtend };
    if (ort) ev.location = ort;
    if (ein) ev.description = "Einpacken: " + ein;
    const btn = r.querySelector("[data-act=evnewsave]");
    if (btn) { btn.disabled = true; btn.textContent = "Trägt ein …"; }
    try {
      await this._hass.callWS({ type: "calendar/event/create", entity_id: cal, event: ev });
    } catch (e) {
      console.error("Family App: Termin anlegen fehlgeschlagen", e);
      if (btn) { btn.disabled = false; btn.textContent = "Eintragen"; }
      return err("Das hat nicht geklappt: " + (e.message || e));
    }
    this._formOpen = false;
    this._sheet = null;
    this._loadEvents(true);
    this._queue();
  }

  async _toggleMode(id) {
    const st = this._hass.states[id];
    if (!st) return;
    try { await this._hass.callService("input_boolean", st.state === "on" ? "turn_off" : "turn_on", { entity_id: id }); }
    catch (err) { console.error("Family App: Schalter fehlgeschlagen", err); }
  }

  _modesHtml() {
    // Schalter wie Urlaubsmodus oder „Jemand ist da“ (Einstellung „modes“)
    const modes = (this._cfg().modes || []).filter((m) => this._hass.states[m.entity]);
    const status = this._cfg().away_entity && this._hass.states[this._cfg().away_entity];
    if (!modes.length && !status) return "";
    const rows = modes.map((m) => {
      const on = this._hass.states[m.entity].state === "on";
      return `<div class="row"><div class="t"><div class="n">${esc(m.name || this._hass.states[m.entity].attributes.friendly_name)}</div>${m.hint ? `<div class="s">${esc(m.hint)}</div>` : ""}</div>
        <button class="sw ${on ? "on" : ""}" data-act="mode" data-id="${esc(m.entity)}" role="switch" aria-checked="${on}" aria-label="${esc(m.name || "")}"></button></div>`;
    }).join("");
    const away = status && status.state === "on";
    return `<section class="modes"><h2>Modus</h2>${away ? '<div class="info">Niemand zu Hause: Licht aus, Heizung abgesenkt.</div>' : ""}<div class="list">${rows}</div></section>`;
  }

  _render() {
    if (!this._hass) return;
    this._loadSettings();
    if (!this._page) {
      try {
        const sp = new URLSearchParams(location.search), hm = /quelle=([A-Za-z0-9]+)/.exec(location.hash || "");
        const q = sp.get("quelle") || (hm && hm[1]);
        if (q) {
          this._page = "assistent";
          setTimeout(() => this._openSource(q), 0);
          sp.delete("quelle");
          const qs = sp.toString();
          history.replaceState(history.state, "", location.pathname + (qs ? "?" + qs : ""));
        }
      } catch (_) {}
    }
    if (!this._page) {
      const nav = faLoadNav();
      this._page = (nav && nav.page) || this._cfg().start_page || "heute";
      if (nav && nav.module) this._module = nav.module;
      if (this._page === "assistent") { this._chatScroll = true; this._loadAssist(true); }
    }
    faSaveNav(this._page, this._module || null);
    if (!this._refresh) this._refresh = setInterval(() => {
      if (this._page === "heute") this._loadEvents(true);
      if (this._page === "woche") this._loadWeek(true);
    }, 5 * 60 * 1000);
    const narrow = this._isNarrow();
    const oldSheet = this.shadowRoot.querySelector(".sheet");
    const sheetScroll = oldSheet ? oldSheet.scrollTop : null;
    const oldEnd = this.shadowRoot.querySelector(".cend");
    const nearEnd = oldEnd ? oldEnd.getBoundingClientRect().top < window.innerHeight + 160 : false;
    this.shadowRoot.innerHTML = `
      <style>${THEME_CSS}${BASE_CSS}</style>
      <div class="${narrow ? "narrow" : "wide"}" lang="de">
        <div class="app ${this._style}">
          ${this._nav()}
          <main class="${this._page === "assistent" ? "pa" : ""}">${this._page === "heute" ? this._heute() : this._page === "woche" ? this._woche() : this._page === "mehr" ? this._mehr() : this._page === "assistent" ? this._assistent() : this._zuhause()}</main>
          ${this._sheetHtml()}
        </div>
      </div>`;
    if (sheetScroll != null) { const sh = this.shadowRoot.querySelector(".sheet"); if (sh) sh.scrollTop = sheetScroll; }
    const nav = narrow && this.shadowRoot.querySelector(".nav");
    if (nav && nav.offsetHeight) this.style.setProperty("--fa-navh", nav.offsetHeight + "px");
    if (this._page === "assistent") {
      const ta = this.shadowRoot.querySelector("#a-text");
      if (ta && ta.value) { ta.style.height = "auto"; ta.style.height = Math.min(140, Math.max(44, ta.scrollHeight)) + "px"; }
      // kurzer Verlauf: Eingabe trotzdem unten am Daumen (direkt über der Leiste bzw. am Fensterrand)
      const wrap = this.shadowRoot.querySelector(".cwrap"), th = this.shadowRoot.querySelector(".cthread");
      if (wrap && th) {
        const limit = nav ? nav.getBoundingClientRect().top : window.innerHeight;
        const gap = limit - wrap.getBoundingClientRect().bottom;
        if (gap > 2) th.style.minHeight = (th.offsetHeight + gap) + "px";
      }
      const end = this.shadowRoot.querySelector(".cend");
      if (end && !this._sheet && (this._chatScroll || (this._chatGrew && nearEnd))) {
        if (this._chat) this._chatScroll = false;
        this._chatGrew = false;
        requestAnimationFrame(() => { try { end.scrollIntoView({ block: "end" }); } catch (_) {} });
      }
    }
  }
}

/* Dieselbe App als Karte, für ein Dashboard mit Ansicht „Panel“ (ohne YAML) */
class FamilyAppCard extends FamilyAppPanel {
  setConfig(config) { this._config = config || {}; }
  getCardSize() { return 12; }
}

if (!customElements.get("family-app-panel")) customElements.define("family-app-panel", FamilyAppPanel);
if (!customElements.get("family-app-card")) customElements.define("family-app-card", FamilyAppCard);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "family-app-card")) {
  window.customCards.push({ type: "family-app-card", name: "Family App", description: "Familien-App als ganze Seite" });
}

// Same look as the administration panel of misrata.sudaf.ly (copied from its DASH_CSS).
export const DASH_CSS = `:root{--ink:#17212b;--mute:#5d6875;--line:#e4e8ec;--brand:#0f4c5c;--brand2:#0b3944;--deep:#07262e;--gold:#c9a45c;--warn:#b3261e;--ok:#17663a;--bg:#f3f5f7}
*{box-sizing:border-box}
html,body{margin:0;min-height:100%}
body{font-family:"Segoe UI",Tahoma,"Noto Sans Arabic","Geeza Pro",Arial,sans-serif;color:var(--ink);background:var(--bg);font-size:14px;line-height:1.7}
a{color:var(--brand)}
.shell{display:grid;grid-template-columns:248px minmax(0,1fr);min-height:100vh}
.side{background:linear-gradient(180deg,var(--brand) 0%,var(--brand2) 55%,var(--deep) 100%);color:#fff;padding:20px 14px;display:flex;flex-direction:column;gap:4px;position:sticky;top:0;height:100vh;overflow:auto}
.sb{display:flex;align-items:center;gap:10px;padding:4px 8px 16px;margin-bottom:10px;border-bottom:1px solid rgba(255,255,255,.14)}
.sb img{height:40px;background:#fff;border-radius:9px;padding:4px}
.sb b{display:block;font-size:14.5px;line-height:1.4}
.sb span{display:block;font-size:11px;color:rgba(255,255,255,.7)}
.nav{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;color:rgba(255,255,255,.82);text-decoration:none;font-weight:600;font-size:14px;border-inline-start:3px solid transparent}
.nav svg{width:19px;height:19px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.nav:hover{background:rgba(255,255,255,.08);color:#fff}
.nav.on{background:rgba(255,255,255,.13);color:#fff;border-inline-start-color:var(--gold)}
.nav i{margin-inline-start:auto;font-style:normal;font-size:11.5px;font-weight:700;background:var(--gold);color:#1d1606;border-radius:99px;min-width:22px;text-align:center;padding:0 7px;line-height:20px}
.side .sp{flex:1}
.side .out{border-top:1px solid rgba(255,255,255,.14);padding-top:10px;margin-top:10px}
.main{padding:22px 26px 34px;min-width:0}
.head{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:16px}
.head h1{margin:0;font-size:21px;line-height:1.5}
.head p{margin:0;color:var(--mute);font-size:13px}
.head .tm{font-size:12.5px;color:var(--mute);background:#fff;border:1px solid var(--line);border-radius:99px;padding:4px 14px}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:16px}
.kpi{background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px 16px;text-decoration:none;color:inherit;display:block;border-top:3px solid var(--brand)}
.kpi.g{border-top-color:var(--gold)}.kpi.r{border-top-color:var(--warn)}.kpi.k{border-top-color:var(--ok)}
.kpi span{display:block;font-size:12.5px;color:var(--mute)}
.kpi b{display:block;font-size:27px;line-height:1.35;font-weight:700}
.kpi small{display:block;font-size:11.5px;color:var(--mute)}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:14px}
.box{background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px 18px;margin-bottom:14px;min-width:0}
.box h2{margin:0 0 10px;font-size:15.5px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.box h2 a{font-size:12.5px;font-weight:600;text-decoration:none}
.box h2 small{font-weight:400;color:var(--mute);font-size:12.5px}
.tw{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:13px}
th{text-align:right;font-size:11.5px;color:var(--mute);padding:8px 10px;border-bottom:2px solid var(--line);white-space:nowrap;font-weight:600}
td{padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:top}
tr:last-child td{border-bottom:0}
.l{direction:ltr;text-align:right;unicode-bidi:plaintext}
td.l,td.n{white-space:nowrap}
.m{color:var(--mute);font-size:12.5px}
.tag{display:inline-block;padding:1px 10px;border-radius:99px;font-size:11.5px;font-weight:600;background:#eef1f4;color:var(--mute);white-space:nowrap}
.tag.w{background:#fff4d6;color:#8a5a00}.tag.k{background:#e9f6ee;color:var(--ok)}.tag.r{background:#fdecea;color:var(--warn)}.tag.b{background:#e6f1f4;color:var(--brand)}
.b{display:inline-block;height:32px;line-height:29px;padding:0 12px;border:1.5px solid #cfd5db;border-radius:8px;background:#fff;color:var(--ink);font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;text-decoration:none;white-space:nowrap}
.b:hover{border-color:var(--brand)}
.b.ok{background:var(--ok);border-color:var(--ok);color:#fff}.b.pr{background:var(--brand);border-color:var(--brand);color:#fff}.b.no{color:var(--warn);border-color:#f0c4bf}
.acts{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.acts form{display:inline-flex;margin:0}
.item{border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin-bottom:10px;background:#fff}
.item.p{border-inline-start:4px solid var(--gold)}
.it{display:grid;grid-template-columns:minmax(200px,1.5fr) minmax(150px,1fr) minmax(150px,1fr);gap:8px 18px;align-items:start}
.it b.nm{font-size:14.5px}
.it .l{font-size:12.5px;color:var(--mute);display:block;white-space:normal;word-break:break-all}
.it dl{margin:0;font-size:12.5px}.it dt{color:var(--mute);font-size:11.5px}.it dd{margin:0 0 4px}
.item .acts{margin-top:10px;padding-top:10px;border-top:1px dashed var(--line)}
details{margin-top:8px;font-size:12.5px}
details summary{cursor:pointer;color:var(--brand);font-weight:600;list-style-position:inside}
details .in{padding:8px 0 0}
.tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}
.tools input[type=search],.tools select,.f input,.f select{height:36px;padding:0 12px;border:1.5px solid #cfd5db;border-radius:9px;font:inherit;font-size:13px;background:#fff;color:var(--ink);outline:none}
.tools input[type=search]{flex:1;min-width:200px}
.tools input:focus,.f input:focus,.tools select:focus{border-color:var(--brand);box-shadow:0 0 0 3px rgba(15,76,92,.13)}
.chip{height:32px;padding:0 13px;border:1.5px solid var(--line);border-radius:99px;background:#fff;font:inherit;font-size:12.5px;font-weight:600;color:var(--mute);cursor:pointer}
.chip.on{background:var(--brand);border-color:var(--brand);color:#fff}
.f{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px 12px;align-items:end}
.f label{display:block;font-size:12.5px;font-weight:600}
.f label span{display:block;margin-bottom:4px}
.f input,.f select{width:100%}
.f input.ltr{direction:ltr;text-align:left}
.hint{font-size:12.5px;color:var(--mute);margin:8px 0 0}
.msg{border-radius:10px;padding:9px 14px;font-size:13px;margin-bottom:14px;border:1px solid}
.msg.k{background:#e9f6ee;border-color:#b9e0c8;color:var(--ok)}.msg.r{background:#fdecea;border-color:#f5c2bd;color:var(--warn)}
.empty{padding:26px;text-align:center;color:var(--mute)}
.sw{display:flex;align-items:center;gap:10px;font-weight:600;font-size:13.5px}
.sw input{width:18px;height:18px;accent-color:var(--brand)}
.rows{margin:0;padding:0;list-style:none;font-size:13px}
.rows li{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid var(--line)}
.rows li:last-child{border-bottom:0}.rows li span{color:var(--mute)}
.ev{display:inline-block;width:8px;height:8px;border-radius:50%;background:#9aa5b1;margin-inline-end:7px}
.ev.in{background:var(--ok)}.ev.adm{background:var(--gold)}.ev.bad{background:var(--warn)}
.ft{margin-top:18px;font-size:11.5px;color:var(--mute);text-align:center}
.hide{display:none!important}
@media(max-width:900px){.shell{display:block}.side{position:static;height:auto;flex-direction:row;flex-wrap:nowrap;overflow-x:auto;padding:10px;gap:6px;align-items:center}
.sb{border:0;padding:0 4px;margin:0}.sb div{display:none}.side .sp{display:none}.side .out{border:0;padding:0;margin:0;display:flex;gap:6px}
.nav{white-space:nowrap;padding:8px 12px;border-inline-start:0;border-bottom:3px solid transparent}.nav.on{border-bottom-color:var(--gold)}
.main{padding:16px 12px 28px}.it{grid-template-columns:1fr}}`;

import { useState } from "react";
const SAZBY = {
  2026: { km: 5.90, vyhlaska: "č. 573/2025 Sb.", phm: { benzin95: 34.70, benzin98: 39.00, nafta: 34.10, elektrina: 7.20 } },
  2025: { km: 5.80, vyhlaska: "č. 475/2024 Sb.", phm: { benzin95: 35.80, benzin98: 40.50, nafta: 34.70, elektrina: 7.70 } },
  2024: { km: 5.60, vyhlaska: "č. 398/2023 Sb.", phm: { benzin95: 40.40, benzin98: 44.80, nafta: 38.60, elektrina: 7.70 } },
};
const PHM = [
  { value: "benzin95",  label: "Natural 95", unit: "l" },
  { value: "benzin98",  label: "Natural 98", unit: "l" },
  { value: "nafta",     label: "Nafta",      unit: "l" },
  { value: "elektrina", label: "Elektřina",  unit: "kWh" },
];

const getSazby = d => SAZBY[d ? new Date(d).getFullYear() : 2026] || SAZBY[2026];
const todayISO = () => new Date().toISOString().split("T")[0];
const fmtDate = iso => { if (!iso) return ""; const [y,m,d]=iso.split("-"); return `${d}. ${m}. ${y}`; };
const fmtCzk = n => (n||0).toLocaleString("cs-CZ",{minimumFractionDigits:2,maximumFractionDigits:2})+" Kč";
const fmtCzkShort = n => (n||0).toLocaleString("cs-CZ",{minimumFractionDigits:0,maximumFractionDigits:0})+" Kč";
const num = v => parseFloat(String(v).replace(",","."))||0;

let uid = 1;
const newRow = () => ({ id: uid++, km: "", jizdy: 1, phm: "", spotreba: "", cenaOverride: "" });
const calcRow = (row, s) => {
  const km = num(row.km) * row.jizdy;
  const zakon = row.phm ? s.phm[row.phm] : 0;
  const cena = row.cenaOverride !== "" ? num(row.cenaOverride) : zakon;
  const nahrCest = km * s.km;
  const hasPhm = num(row.spotreba) > 0 && !!row.phm;
  const nahrPalivo = hasPhm ? km * (num(row.spotreba) / 100) * cena : 0;
  return { km, nahrCest, nahrPalivo, total: nahrCest + nahrPalivo, zakon, hasPhm };
};

const S = {
  card: { background: "white", borderRadius: 12, boxShadow: "0 1px 4px rgba(0,0,0,0.07)", marginBottom: 14, overflow: "hidden" },
  inp: { display: "block", width: "100%", boxSizing: "border-box", padding: "8px 10px", border: "1.5px solid #e2e8f0", borderRadius: 8, fontSize: 13, color: "#1e293b", background: "white", outline: "none", fontFamily: "inherit" },
  inpGreen: { background: "#f0fdf4", borderColor: "#86efac", color: "#166534", fontWeight: 600 },
  lbl: { display: "block", fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 },
  sublbl: { display: "block", fontSize: 10, color: "#94a3b8", marginTop: 1 },
};

const Label = ({ children, sub }) => (
  <div style={{ marginBottom: 6 }}>
    <span style={S.lbl}>{children}</span>
    {sub && <span style={S.sublbl}>{sub}</span>}
  </div>
);
const Input = ({ green, right, style: extra = {}, ...props }) => (
  <div style={{ position: "relative" }}>
    <input {...props} style={{ ...S.inp, ...(green ? S.inpGreen : {}), paddingRight: right ? 50 : 10, ...extra }}
      onFocus={e => { if (!props.readOnly) e.target.style.borderColor = "#3b82f6"; }}
      onBlur={e => { e.target.style.borderColor = green ? "#86efac" : "#e2e8f0"; }} />
    {right && <span style={{ position: "absolute", right: 9, top: "50%", transform: "translateY(-50%)", fontSize: 11, color: "#94a3b8", pointerEvents: "none", whiteSpace: "nowrap" }}>{right}</span>}
  </div>
);
const Stepper = ({ value, onChange }) => (
  <div style={{ display: "flex", alignItems: "center", border: "1.5px solid #e2e8f0", borderRadius: 8, overflow: "hidden", background: "white", height: 36 }}>
    <button onClick={() => onChange(Math.max(1, value - 1))} style={{ width: 34, border: "none", background: "none", cursor: "pointer", fontSize: 20, color: value <= 1 ? "#cbd5e1" : "#64748b", lineHeight: 1, fontWeight: 300 }}>−</button>
    <span style={{ flex: 1, textAlign: "center", fontSize: 14, fontWeight: 600, color: "#1e293b" }}>{value}</span>
    <button onClick={() => onChange(value + 1)} style={{ width: 34, border: "none", background: "none", cursor: "pointer", fontSize: 20, color: "#64748b", lineHeight: 1, fontWeight: 300 }}>+</button>
  </div>
);
const Chip = ({ label, value, accent }) => (
  <div style={{ display: "flex", flexDirection: "column", padding: "8px 14px", borderRadius: 8, background: accent ? "#fff7ed" : "#f8fafc", border: `1.5px solid ${accent ? "#fed7aa" : "#e2e8f0"}`, minWidth: 120 }}>
    <span style={{ fontSize: 10, fontWeight: 700, color: accent ? "#9a3412" : "#94a3b8", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 2 }}>{label}</span>
    <span style={{ fontSize: 14, fontWeight: 700, color: accent ? "#c2410c" : "#1e293b" }}>{value}</span>
  </div>
);

// ── Vizualizace ───────────────────────────────────────────────────────────────
function Charts({ rows, s, platceDph }) {
  const calcs = rows.map((r, i) => ({ ...calcRow(r, s), km: num(r.km) * r.jizdy }));
  const activeCalcs = calcs.filter(c => c.km > 0);
  if (activeCalcs.length === 0) return null;

  const totalKm = activeCalcs.reduce((a, c) => a + c.nahrCest, 0);
  const totalPhm = activeCalcs.reduce((a, c) => a + c.nahrPalivo, 0);
  const totalBase = totalKm + totalPhm;
  const dph = platceDph ? totalBase * 0.21 : 0;
  const totalKmDist = activeCalcs.reduce((a, c) => a + c.km, 0);
  const hasPhm = activeCalcs.some(c => c.hasPhm);

  return (
    <div style={{ ...S.card, padding: "18px 20px" }} className="no-print">
      <div style={{ fontSize: 13, fontWeight: 700, color: "#1e293b", marginBottom: 14 }}>Přehled</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        {[
          { label: "Celkem km", value: `${totalKmDist.toLocaleString("cs-CZ")} km`, color: "#eff6ff", border: "#bfdbfe", text: "#1d4ed8" },
          { label: "Náhrada km", value: fmtCzkShort(totalKm), color: "#eff6ff", border: "#bfdbfe", text: "#1d4ed8" },
          ...(hasPhm ? [{ label: "Náhrada PHM", value: fmtCzkShort(totalPhm), color: "#fffbeb", border: "#fde68a", text: "#b45309" }] : []),
          ...(platceDph && dph > 0 ? [{ label: "DPH 21 %", value: fmtCzkShort(dph), color: "#fff7ed", border: "#fed7aa", text: "#c2410c" }] : []),
          { label: platceDph ? "Celkem vč. DPH" : "Celkem", value: fmtCzkShort(totalBase + dph), color: "#f0fdf4", border: "#86efac", text: "#15803d" },
        ].map(({ label, value, color, border, text }) => (
          <div key={label} style={{ flex: "1 1 110px", padding: "10px 14px", borderRadius: 10, background: color, border: `1.5px solid ${border}` }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: text, textTransform: "uppercase", letterSpacing: "0.05em", opacity: 0.7, marginBottom: 3 }}>{label}</div>
            <div style={{ fontSize: 15, fontWeight: 800, color: text }}>{value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const today = todayISO();
  const [nazev, setNazev] = useState(`Cestovné – ${fmtDate(today)}`);
  const [datum, setDatum] = useState(today);
  const [platceDph, setPlatceDph] = useState(false);
  const [rows, setRows] = useState([newRow()]);

  const s = getSazby(datum);
  const rok = datum ? new Date(datum).getFullYear() : 2026;

  const setDate = d => { setDatum(d); setNazev(`Cestovné – ${fmtDate(d)}`); };
  const upd = (id, f, v) => setRows(rs => rs.map(r => r.id === id ? { ...r, [f]: v } : r));
  const del = id => setRows(rs => rs.filter(r => r.id !== id));
  const add = () => setRows(rs => [...rs, newRow()]);
  const reset = () => { setRows([newRow()]); setDate(today); };

  const celkem = rows.reduce((acc, r) => acc + calcRow(r, s).total, 0);
  const dph = platceDph ? celkem * 0.21 : 0;

  return (
    <div style={{ fontFamily: "'Inter', system-ui, sans-serif", background: "#f1f5f9", minHeight: "100vh", padding: "24px 16px" }}>
      <style>{`@media print{.no-print{display:none!important}}`}</style>
      <div style={{ maxWidth: 860, margin: "0 auto" }}>

        {/* Hero */}
        <div style={{ background: "linear-gradient(135deg, #1e40af 0%, #2563eb 100%)", borderRadius: 14, padding: "22px 24px 20px", marginBottom: 14, color: "white" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, opacity: 0.7, letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 5 }}>Kalkulačka cestovného · Rok {rok}</div>
              <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 3 }}>Náhrada za použití vlastního vozidla</div>
              <div style={{ fontSize: 11, opacity: 0.6 }}>Vyhláška MPSV {s.vyhlaska} · § 157–158 zákoníku práce</div>
            </div>
            <button className="no-print" onClick={reset} style={{ padding: "6px 14px", border: "1px solid rgba(255,255,255,0.4)", borderRadius: 7, background: "rgba(255,255,255,0.1)", color: "white", fontSize: 13, cursor: "pointer" }}>✕ Zrušit</button>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 14 }}>
            <span style={{ fontSize: 11, opacity: 0.7, alignSelf: "center", marginRight: 2 }}>Platné sazby:</span>
            <span style={{ display: "inline-flex", alignItems: "center", padding: "3px 9px", borderRadius: 99, fontSize: 11, fontWeight: 600, background: "rgba(255,255,255,0.2)", color: "white" }}>{s.km.toFixed(2)} Kč/km</span>
            {PHM.map(o => (
              <span key={o.value} style={{ display: "inline-flex", alignItems: "center", padding: "3px 9px", borderRadius: 99, fontSize: 11, fontWeight: 600, background: "rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.9)" }}>
                {o.label}: {s.phm[o.value].toFixed(2)} Kč/{o.unit}
              </span>
            ))}
          </div>
        </div>

        {/* Název + datum */}
        <div style={{ ...S.card, padding: "18px 20px" }}>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "end" }}>
            <div style={{ flex: "1 1 220px" }}>
              <Label>Název výpočtu</Label>
              <Input value={nazev} onChange={e => setNazev(e.target.value)} placeholder="Název…" />
            </div>
            <div style={{ flex: "0 0 auto" }}>
              <Label sub="určuje zákonné sazby">Právní stav k datu</Label>
              <Input type="date" value={datum} onChange={e => setDate(e.target.value)} style={{ width: 168 }} />
            </div>
          </div>
        </div>

        {/* Jízdy */}
        <div style={S.card}>
          <div style={{ padding: "14px 20px", borderBottom: "1px solid #f1f5f9", display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: "#1e293b" }}>Jízdy</span>
            <span style={{ background: "#f1f5f9", color: "#64748b", fontSize: 12, fontWeight: 600, borderRadius: 99, padding: "1px 8px" }}>{rows.length}</span>
          </div>

          {rows.map((row, idx) => {
            const c = calcRow(row, s);
            const phmInfo = PHM.find(p => p.value === row.phm);
            const vlastni = row.cenaOverride !== "";
            const hasKm = num(row.km) > 0;
            return (
              <div key={row.id} style={{ padding: "18px 20px", borderTop: idx > 0 ? "1px solid #f8fafc" : "none" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em" }}>Jízda {idx + 1}</span>
                  {rows.length > 1 && <button onClick={() => del(row.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#cbd5e1", fontSize: 17, padding: 0, lineHeight: 1 }}>🗑</button>}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-end" }}>
                  <div style={{ flex: "1 1 90px", minWidth: 85 }}>
                    <Label sub="tam i zpět">Počet km</Label>
                    <Input type="number" min="0" value={row.km} onChange={e => upd(row.id, "km", e.target.value)} placeholder="0" right="km" />
                  </div>
                  <div style={{ flex: "0 0 auto" }}>
                    <Label>Počet jízd</Label>
                    <Stepper value={row.jizdy} onChange={v => upd(row.id, "jizdy", v)} />
                  </div>
                  <div style={{ flex: "1 1 120px", minWidth: 110 }}>
                    <Label sub="dle vyhlášky">Náhrada / km</Label>
                    <Input value={`${s.km.toFixed(2).replace(".", ",")} Kč/km`} readOnly green />
                  </div>
                  <div style={{ flex: "1 1 130px", minWidth: 120 }}>
                    <Label>Palivo</Label>
                    <select value={row.phm} onChange={e => { upd(row.id, "phm", e.target.value); upd(row.id, "cenaOverride", ""); }}
                      style={{ ...S.inp, backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath fill='%2364748b' d='M0 0l5 6 5-6z'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "right 10px center", paddingRight: 28, appearance: "none", borderColor: !row.phm ? "#fca5a5" : "#e2e8f0", background: !row.phm ? "#fff5f5" : "white" }}>
                      <option value="">Vyberte…</option>
                      {PHM.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                  <div style={{ flex: "1 1 130px", minWidth: 120 }}>
                    <Label sub={vlastni ? "vlastní doložená" : "průměr dle vyhlášky"}>
                      Cena paliva
                      {vlastni && <button onClick={() => upd(row.id, "cenaOverride", "")} title="Vrátit zákonnou cenu" style={{ marginLeft: 6, background: "none", border: "none", cursor: "pointer", color: "#2563eb", fontSize: 12, padding: 0, fontWeight: 700 }}>↺</button>}
                    </Label>
                    <Input type="number" step="0.01" value={vlastni ? row.cenaOverride : (c.zakon || "")} onChange={e => upd(row.id, "cenaOverride", e.target.value)} placeholder={c.zakon ? c.zakon.toFixed(2) : "—"} right={`Kč/${phmInfo?.unit || "l"}`} green={!vlastni} />
                  </div>
                  <div style={{ flex: "1 1 140px", minWidth: 130 }}>
                    <Label sub="z technického průkazu">Spotřeba</Label>
                    <Input type="number" step="0.1" value={row.spotreba} onChange={e => upd(row.id, "spotreba", e.target.value)} placeholder="0" right={`${phmInfo?.unit || "l"}/100 km`} />
                  </div>
                </div>
                {hasKm && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 14 }}>
                    <Chip label="Náhrada km" value={fmtCzk(c.nahrCest)} />
                    {c.hasPhm && <><span style={{ color: "#cbd5e1", fontSize: 16 }}>+</span><Chip label="Náhrada palivo" value={fmtCzk(c.nahrPalivo)} /></>}
                    <span style={{ color: "#cbd5e1", fontSize: 16 }}>=</span>
                    <Chip label={c.hasPhm ? "Celkem za jízdu" : "Celkem (bez PHM)"} value={fmtCzk(c.total)} accent />
                    {row.phm && !c.hasPhm && <span style={{ fontSize: 11, color: "#f59e0b" }}>⚠ Doplň spotřebu pro náhradu PHM</span>}
                  </div>
                )}
              </div>
            );
          })}

          <div style={{ padding: "12px 20px", borderTop: "1px solid #f1f5f9" }} className="no-print">
            <button onClick={add} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 14px", border: "1.5px dashed #cbd5e1", borderRadius: 8, background: "white", cursor: "pointer", fontSize: 13, fontWeight: 500, color: "#64748b" }}>
              + Přidat jízdu
            </button>
          </div>
        </div>

        {/* Vizualizace */}
        <Charts rows={rows} s={s} platceDph={platceDph} />

        {/* Patička */}
        <div style={{ ...S.card, padding: "16px 20px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {["⬇ Stáhnout PDF", "🖨 Tisk"].map(t => (
            <button key={t} onClick={() => window.print()} style={{ padding: "9px 14px", background: "white", border: "1.5px solid #e2e8f0", borderRadius: 8, color: "#374151", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>{t}</button>
          ))}
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "#374151", cursor: "pointer", marginLeft: 4 }}>
            <input type="checkbox" checked={platceDph} onChange={e => setPlatceDph(e.target.checked)} style={{ accentColor: "#c0392b", width: 16, height: 16 }} />
            Plátce DPH
          </label>
          <div style={{ marginLeft: "auto", textAlign: "right" }}>
            {platceDph && (
              <div style={{ fontSize: 11, color: "#64748b", marginBottom: 2 }}>
                Základ: <strong>{fmtCzk(celkem)}</strong> · DPH 21 %: <strong style={{ color: "#c2410c" }}>{fmtCzk(dph)}</strong>
              </div>
            )}
            <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 3 }}>{platceDph ? "Celková náhrada vč. DPH" : "Celková náhrada"}</div>
            <div style={{ fontSize: 26, fontWeight: 800, color: "#1e293b", lineHeight: 1 }}>{fmtCzk(platceDph ? celkem + dph : celkem)}</div>
          </div>
        </div>

      </div>
    </div>
  );
}
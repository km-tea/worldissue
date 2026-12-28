import { useEffect, useMemo, useState } from "react";
import { GeoJSON, MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import { divIcon, geoJSON } from "leaflet";
import countries from "i18n-iso-countries";
import koLocale from "i18n-iso-countries/langs/ko.json";
countries.registerLocale(koLocale);

// Public country-boundary GeoJSON. The file contains ISO alpha-3 properties.
const GEO_URL = "https://raw.githubusercontent.com/datasets/geo-countries/main/data/countries.geojson";
const TYPES = ["폭염","가뭄","홍수","산불","빙하 감소","태풍·폭풍","생태계 파괴","해수면 상승","기타"];
const DEMO = [
  { id:"demo-1", country_code:"BGD", country_name_ko:"방글라데시", author_name:"예시 학생", climate_type:"홍수", problem:"해수면 상승과 집중호우로 저지대 지역의 침수 위험이 커지고 있습니다.", impact:"주거지와 농경지가 침수되고 식수 확보가 어려워질 수 있습니다.", solution:"홍수 예보 체계와 대피 시설을 강화하고 맹그로브 숲을 보호합니다.", action:"기후 위기와 해안 생태계의 관계를 더 조사합니다.", source_url:"", status:"approved", demo:true },
  { id:"demo-2", country_code:"AUS", country_name_ko:"오스트레일리아", author_name:"예시 학생", climate_type:"산불", problem:"고온과 건조한 날씨가 산불 위험을 높일 수 있습니다.", impact:"숲과 야생동물의 서식지가 피해를 입습니다.", solution:"산불 감시와 조기 경보를 강화하고 숲을 지속적으로 관리합니다.", action:"에너지 절약과 산림 보호의 중요성을 알립니다.", source_url:"", status:"approved", demo:true },
  { id:"demo-3", country_code:"KEN", country_name_ko:"케냐", author_name:"예시 학생", climate_type:"가뭄", problem:"강수량 변화와 긴 건기가 물 부족을 심화시킬 수 있습니다.", impact:"농작물 생산과 가축 사육, 식수 공급에 어려움이 생깁니다.", solution:"빗물 저장 시설과 물 절약형 농업을 확대합니다.", action:"물을 아껴 쓰고 물 부족 지역의 사례를 더 알아봅니다.", source_url:"", status:"approved", demo:true }
];

function getCode(feature) {
  const p = feature.properties || {};
  return p["ISO3166-1-Alpha-3"] || p["ISO3166-1-Alpha-3"]?.toUpperCase()
    || p.ISO_A3 || p.ADM0_A3 || p.iso_a3 || p.ISO3 || p.ADM0_A3_US || "";
}
function getName(feature) {
  const p = feature.properties || {};
  const english = p.ADMIN || p.name || p.NAME || p.ADMIN_EN || "국가";
  const alpha2 = countries.alpha3ToAlpha2(getCode(feature));
  return (alpha2 && countries.getName(alpha2, "ko")) || english;
}
function MapResize({ selected }) {
  const map = useMap();
  useEffect(() => { setTimeout(() => map.invalidateSize(), 100); }, [selected, map]);
  return null;
}
function CountryMap({ geo, reports, selected, onSelect, filterType }) {
  const counts = useMemo(() => {
    const c = {};
    reports.filter(r => r.status === "approved").forEach(r => {
      if (!filterType || r.climate_type === filterType) c[r.country_code] = (c[r.country_code] || 0) + 1;
    });
    return c;
  }, [reports, filterType]);
  const markers = useMemo(() => {
    if (!geo?.features) return [];
    return geo.features.flatMap(feature => {
      const code = getCode(feature);
      const count = counts[code] || 0;
      if (!count) return [];
      try {
        const center = geoJSON(feature).getBounds().getCenter();
        return [{ code, count, position: [center.lat, center.lng] }];
      } catch { return []; }
    });
  }, [geo, counts]);
  const style = f => {
    const code = getCode(f);
    const count = counts[code] || 0;
    return {
      fillColor: count >= 3 ? "#24865d" : count ? "#9bc9a7" : "#e5e9e1",
      weight: selected?.code === code ? 2.5 : 0.7,
      color: selected?.code === code ? "#f0a83a" : "#aab5a7",
      fillOpacity: 0.9
    };
  };
  const onEach = (feature, layer) => {
    const code = getCode(feature);
    layer.bindTooltip(getName(feature), { sticky: true });
    layer.on({ click: () => onSelect({ code, name: getName(feature) }) });
  };
  return <MapContainer center={[18, 8]} zoom={2} minZoom={2} maxZoom={6} scrollWheelZoom>
    <TileLayer
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
    />
    {geo && <GeoJSON key={`${selected?.code || "none"}-${filterType || "all"}-${reports.length}-${geo.features?.length || 0}`} data={geo} style={style} onEachFeature={onEach} />}
    {markers.map(marker => <Marker
      key={marker.code}
      position={marker.position}
      interactive={false}
      icon={divIcon({
        className: "country-count-marker",
        html: `<span>${marker.count}</span>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11]
      })}
    />)}
    <MapResize selected={selected} />
  </MapContainer>;
}

function ReportComments({ report, joinCode, onNotice }) {
  const [comments, setComments] = useState([]);
  const [author, setAuthor] = useState("");
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [aiAdvice, setAiAdvice] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiRemaining, setAiRemaining] = useState(null);
  useEffect(() => {
    let active = true;
    fetch(`/api/comments?report_id=${encodeURIComponent(report.id)}`)
      .then(r => r.ok ? r.json() : Promise.reject(new Error("댓글을 불러오지 못했습니다.")))
      .then(rows => { if (active && Array.isArray(rows)) setComments(rows); })
      .catch(() => {});
    return () => { active = false; };
  }, [report.id]);
  async function requestCommentAdvice() {
    if (!content.trim()) { onNotice("먼저 댓글에 다루고 싶은 문제나 생각을 적어 주세요."); return; }
    setAiLoading(true); setAiAdvice("");
    try {
      const res = await fetch("/api/ai-advice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          country: report.country_name_ko,
          climate_type: report.climate_type === "기타" ? (report.climate_type_detail || "기타") : report.climate_type,
          problem: `${report.problem}\n학생의 추가 생각 또는 질문: ${content}`,
          impact: report.impact || ""
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI 조언을 가져오지 못했습니다.");
      setAiAdvice(data.advice || "조언을 생성하지 못했습니다.");
    } catch (err) { onNotice(err.message); }
    finally { setAiLoading(false); }
  }
  async function submit(e) {
    e.preventDefault();
    if (!author.trim() || !content.trim() || !joinCode.trim()) {
      onNotice("댓글 작성자 이름과 댓글 내용을 입력해 주세요."); return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-class-code": joinCode },
        body: JSON.stringify({ report_id: report.id, author_name: author.trim(), content: content.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "댓글 등록에 실패했습니다.");
      setComments(old => [...old, data]); setAuthor(""); setContent(""); setAiAdvice("");
      onNotice("새로운 해결 방안 댓글을 등록했습니다.");
    } catch (err) { onNotice(err.message); }
    finally { setSending(false); }
  }
  return <div className="comments-area">
    <b className="comments-heading">💬 새로운 해결 방안 나누기</b>
    {comments.length ? <div className="comment-list">{comments.map(c => <div className="comment-item" key={c.id}><p>{c.content}</p><small>{c.author_name} · {new Date(c.created_at).toLocaleDateString("ko-KR")}</small></div>)}</div> : <p className="no-comments">아직 댓글이 없어요. 새로운 해결 방법을 제안해 보세요.</p>}
    <form className="comment-form" onSubmit={submit}>
      <input aria-label="댓글 작성자" value={author} onChange={e=>setAuthor(e.target.value)} placeholder="이름" maxLength="30" required />
      <textarea aria-label="새로운 해결 방안" value={content} onChange={e=>setContent(e.target.value)} placeholder="이 기록을 읽고 생각한 새로운 해결 방법이나 궁금한 점을 적어 보세요." rows="2" maxLength="1000" required />
      <button type="button" className="comment-ai-btn" onClick={requestCommentAdvice} disabled={aiLoading}>{aiLoading ? "AI가 생각하는 중..." : "✨ AI에게 해결 방안 힌트 받기"}</button>
      {aiAdvice && <div className="ai-advice comment-ai-advice"><b>AI가 제안하는 생각거리</b><div>{aiAdvice}</div><button type="button" onClick={()=>setContent(old => `${old}\n\n[AI 힌트를 참고한 생각] ${aiAdvice}`)}>댓글에 힌트 반영하기</button></div>}
      <button type="submit" disabled={sending}>{sending ? "등록 중..." : "댓글 등록"}</button>
    </form>
    <small className="comment-ai-note">AI 답변은 참고용이에요. 사실을 확인하고 내 생각으로 다시 정리해 보세요.</small>
  </div>;
}

export default function App() {
  const [geo, setGeo] = useState(null);
  const [reports, setReports] = useState(DEMO);
  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState("map");
  const [filterType, setFilterType] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState("예시 자료가 표시되고 있습니다. Neon을 연결하면 실제 학급 기록을 불러옵니다.");
  const [joinCode, setJoinCode] = useState("");
  const [classCodeReady, setClassCodeReady] = useState(false);
  const [classCodeInput, setClassCodeInput] = useState("");
  const [classCodeChecking, setClassCodeChecking] = useState(false);
  const [classCodeError, setClassCodeError] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminMode, setAdminMode] = useState(false);
  const [adminRows, setAdminRows] = useState([]);
  const [form, setForm] = useState({ author_name:"", climate_type:"홍수", climate_type_detail:"", problem:"", impact:"", solution:"", action:"", source_url:"" });
  const [aiAdvice, setAiAdvice] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiRemaining, setAiRemaining] = useState(null);

  useEffect(() => {
    fetch(GEO_URL)
      .then(r => { if (!r.ok) throw new Error("지도 데이터 응답 오류"); return r.json(); })
      .then(data => {
        if (data?.type !== "FeatureCollection" || !Array.isArray(data.features)) throw new Error("GeoJSON 형식이 올바르지 않습니다.");
        setGeo(data);
      })
      .catch(() => setNotice("세계 지도 경계 데이터를 불러오지 못했습니다. 잠시 후 새로고침해 주세요."));
    fetch("/api/reports")
      .then(r => r.ok ? r.json() : Promise.reject(new Error("API not ready")))
      .then(rows => {
        if (Array.isArray(rows)) {
          setReports(rows);
          setNotice("Neon 데이터베이스 연결 완료: 학급 조사 기록을 불러왔습니다.");
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const saved = window.localStorage.getItem("climate-world-map-class-code") || "";
    if (!saved) return;
    fetch("/api/verify-class-code", { method:"POST", headers:{ "x-class-code":saved } })
      .then(r => { if (!r.ok) throw new Error("저장된 학급 참여 코드가 만료되었거나 변경되었습니다."); return r.json(); })
      .then(() => { setJoinCode(saved); setClassCodeReady(true); })
      .catch(() => { window.localStorage.removeItem("climate-world-map-class-code"); setClassCodeError("학급 참여 코드가 변경되었어요. 새 코드를 입력해 주세요."); });
  }, []);

  async function verifyAndEnterClass() {
    if (!classCodeInput.trim()) { setClassCodeError("학급 참여 코드를 입력해 주세요."); return; }
    setClassCodeChecking(true); setClassCodeError("");
    try {
      const res = await fetch("/api/verify-class-code", { method:"POST", headers:{ "x-class-code":classCodeInput.trim() } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "학급 참여 코드를 확인해 주세요.");
      window.localStorage.setItem("climate-world-map-class-code", classCodeInput.trim());
      setJoinCode(classCodeInput.trim()); setClassCodeReady(true); setClassCodeError("");
    } catch (err) { setClassCodeError(err.message); }
    finally { setClassCodeChecking(false); }
  }

  const selectedReports = reports.filter(r => r.country_code === selected?.code && r.status === "approved");
  const allVisible = reports.filter(r => r.status === "approved");
  const setField = (k,v) => setForm(old => ({ ...old, [k]:v }));

  async function submitReport(e) {
    e.preventDefault();
    if (!form.author_name.trim() || !form.problem.trim() || (form.climate_type === "기타" && !form.climate_type_detail.trim())) return;
    const payload = { ...form, country_code:selected.code, country_name_ko:selected.name };
    try {
      const res = await fetch("/api/reports", {
        method:"POST",
        headers:{ "Content-Type":"application/json", "x-class-code":joinCode },
        body:JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "등록에 실패했습니다.");
      setNotice(data.message || "조사 기록을 등록했습니다.");
      fetch("/api/reports").then(r=>r.ok?r.json():[]).then(rows=>{if(Array.isArray(rows))setReports(rows);}).catch(()=>{});
    } catch (err) {
      setNotice(err.message.includes("Failed to fetch") ? "서버 연결 전 미리보기입니다. Neon과 학급 참여 코드를 연결하면 저장됩니다." : err.message);
    }
    setShowForm(false);
    setForm({ author_name:"", climate_type:"홍수", climate_type_detail:"", problem:"", impact:"", solution:"", action:"", source_url:"" });
  }

  async function requestAiAdvice() {
    if (!selected || !form.problem.trim()) {
      setNotice("먼저 문제 사례를 입력해 주세요."); return;
    }
    setAiLoading(true); setAiAdvice("");
    try {
      const res = await fetch("/api/ai-advice", {
        method:"POST",
        headers:{ "Content-Type":"application/json" },
        body:JSON.stringify({
          country:selected.name,
          climate_type:form.climate_type === "기타" ? form.climate_type_detail : form.climate_type,
          problem:form.problem,
          impact:form.impact
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI 조언을 가져오지 못했습니다.");
      setAiAdvice(data.advice || "조언을 생성하지 못했습니다.");
    } catch (err) {
      setNotice(err.message);
    } finally { setAiLoading(false); }
  }

  async function loadAdmin() {
    try {
      const res = await fetch("/api/admin-reports", { headers:{ "x-admin-password":adminPassword } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "관리자 인증에 실패했습니다.");
      setAdminRows(data); setAdminMode(true); setTab("admin");
    } catch (e) { setNotice(e.message); }
  }
  async function updateStatus(id, status) {
    const res = await fetch("/api/reports", { method:"PATCH", headers:{ "Content-Type":"application/json", "x-admin-password":adminPassword }, body:JSON.stringify({id,status}) });
    if (res.ok) { setAdminRows(rows => rows.map(r => r.id === id ? {...r,status} : r)); setNotice("기록 상태를 변경했습니다."); }
  }
  async function deleteReport(id) {
    if (!confirm("이 조사 기록을 삭제할까요?")) return;
    const res = await fetch("/api/reports", { method:"DELETE", headers:{ "Content-Type":"application/json", "x-admin-password":adminPassword }, body:JSON.stringify({id}) });
    if (res.ok) { setAdminRows(rows => rows.filter(r => r.id !== id)); setNotice("기록을 삭제했습니다."); }
  }

  const totalCountries = new Set(allVisible.map(r => r.country_code)).size;
  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#" onClick={() => {setTab("map");setAdminMode(false);}}>
        <span className="brand-mark">🌏</span><span><b>지구를 잇다</b><small>세계 기후 위기 지도</small></span>
      </a>
      <nav>
        <button className={tab==="map"?"active":""} onClick={() => setTab("map")}>세계 지도</button>
        <button className={tab==="reports"?"active":""} onClick={() => setTab("reports")}>우리 반 기록</button>
        <button className={tab==="admin"?"active":""} onClick={() => setTab("admin")}>교사용</button>
      </nav>
    </header>

    <main>
      {notice && <div className="notice"><span>💡</span>{notice}<button onClick={() => setNotice("")}>×</button></div>}

      {tab === "map" && <section className="workspace map-first-workspace">
        <div className="map-heading">
          <div><span className="eyebrow">EXPLORE THE WORLD</span><h2>지구의 어느 나라를 살펴볼까요?</h2><p>나라를 누르면 조사 기록을 확인하고 새로운 기록을 남길 수 있어요.</p></div>
          <select value={filterType} onChange={e=>setFilterType(e.target.value)}><option value="">모든 기후 위기</option>{TYPES.map(t=><option key={t}>{t}</option>)}</select>
        </div>
        <div className={`map-layout map-first-layout ${selected ? "has-selection" : ""}`}>
          <div className="map-card map-first-card">
            <div className="map-legend"><span><i className="dot none"></i>기록 없음</span><span><i className="dot one"></i>기록 있음</span><span><i className="dot many"></i>기록 많음</span><span className="legend-note">숫자는 승인된 조사 기록 수</span></div>
            <div className="map-wrap map-first-wrap">
              {geo ? <CountryMap geo={geo} reports={reports} selected={selected} onSelect={setSelected} filterType={filterType}/> : <div className="map-loading">🌍 세계 지도를 불러오는 중...</div>}
            </div>
            <p className="map-hint">지도의 나라를 클릭해 보세요. 숫자를 누르지 않아도 국가 영역을 선택할 수 있어요.</p>
          </div>
          {selected && <aside className="country-panel country-drawer">
            <button className="drawer-close" onClick={()=>setSelected(null)} aria-label="선택 닫기">×</button>
            <div className="country-title"><span className="country-globe">🌐</span><div><small>선택한 나라</small><h3>{selected.name}</h3></div></div>
            <div className="country-count"><b>{selectedReports.length}</b><span>개의 승인된 조사 기록이 있어요.</span></div>
            <div className="country-question">
              <b>{selectedReports.length ? "이 나라의 기록을 살펴볼까요?" : "아직 우리 반의 기록이 없어요."}</b>
              <p>{selectedReports.length ? "친구들의 조사 내용을 읽고 새로운 해결 방법을 보태 보세요." : "이 나라의 기후 위기를 조사해 첫 번째 기록을 남겨 보세요."}</p>
              <button className="primary-btn full" onClick={()=>{setAiAdvice("");setForm({author_name:"",climate_type:"홍수",climate_type_detail:"",problem:"",impact:"",solution:"",action:"",source_url:""});setShowForm(true);}}>＋ 이 나라 기록 남기기</button>
            </div>
            <div className="report-list">
              {selectedReports.map(r=><article className="report-card" key={r.id}>
                <span className="type-pill">{r.climate_type === "기타" ? `기타 · ${r.climate_type_detail || "직접 입력"}` : r.climate_type}</span><h4>{r.problem}</h4>
                {r.impact && <p>{r.impact}</p>}
                <div className="solution"><b>🌿 해결 방법</b><p>{r.solution || "아직 해결 방법이 제시되지 않았어요. 댓글로 새로운 방법을 제안해 보세요."}</p></div>
                {r.action && <p className="action-line">우리의 실천: {r.action}</p>}
                {r.source_url && <p className="source-line">참고 자료: <a href={r.source_url} target="_blank" rel="noreferrer">자료 열기 ↗</a></p>}
                <small>✏️ {r.author_name}</small>
                <ReportComments report={r} joinCode={joinCode} onNotice={setNotice}/>
              </article>)}
            </div>
          </aside>}
        </div>
      </section>}

      {tab === "reports" && <section className="content-section">
        <span className="eyebrow">OUR CLASS COLLECTION</span><h2>우리 반의 세계 기후 기록</h2>
        <p className="section-intro">친구들이 조사한 나라와 기후 위기 해결책을 함께 살펴보세요.</p>
        <div className="filter-row"><select value={filterType} onChange={e=>setFilterType(e.target.value)}><option value="">모든 유형</option>{TYPES.map(t=><option key={t}>{t}</option>)}</select></div>
        <div className="all-reports">{allVisible.filter(r=>!filterType||r.climate_type===filterType).map(r=><article className="report-card" key={r.id}><span className="type-pill">{r.climate_type === "기타" ? `기타 · ${r.climate_type_detail || "직접 입력"}` : r.climate_type}</span><h3>{r.country_name_ko}</h3><h4>{r.problem}</h4>{r.impact && <p>{r.impact}</p>}<div className="solution"><b>🌿 해결 방법</b><p>{r.solution || "아직 해결 방법이 제시되지 않았어요. 댓글로 새로운 방법을 제안해 보세요."}</p></div>{r.action && <p className="action-line">우리의 실천: {r.action}</p>}{r.source_url && <p className="source-line">참고 자료: <a href={r.source_url} target="_blank" rel="noreferrer">자료 열기 ↗</a></p>}<small>✏️ {r.author_name}</small><ReportComments report={r} joinCode={joinCode} onNotice={setNotice}/></article>)}</div>
      </section>}

      {tab === "admin" && <section className="content-section">
        <span className="eyebrow">TEACHER SPACE</span><h2>교사용 관리 화면</h2>
        {!adminMode ? <div className="login-card"><h3>🔐 관리자 로그인</h3><p>교사용 관리자 비밀번호를 입력해 주세요.</p><input type="password" placeholder="관리자 비밀번호" value={adminPassword} onChange={e=>setAdminPassword(e.target.value)}/><button className="primary-btn" onClick={loadAdmin}>관리자 접속</button><div className="divider-text">학생 참여 코드는 기록 등록 시 사용합니다.</div></div> :
        <><div className="teacher-stats">
          <div><small>전체 조사 기록</small><b>{adminRows.length}<i>건</i></b></div>
          <div><small>승인된 기록</small><b>{adminRows.filter(r=>r.status==="approved").length}<i>건</i></b></div>
          <div><small>승인 대기</small><b>{adminRows.filter(r=>r.status==="pending").length}<i>건</i></b></div>
          <div><small>조사 국가</small><b>{new Set(adminRows.map(r=>r.country_code)).size}<i>개국</i></b></div>
          <div><small>해결 방법이 작성된 기록</small><b>{adminRows.filter(r=>String(r.solution||"").trim()).length}<i>건</i></b></div>
        </div><p className="teacher-stats-note">이 통계는 교사용 관리자 로그인 후에만 표시됩니다.</p><div className="admin-summary"><b>전체 {adminRows.length}건</b><span>승인 대기 {adminRows.filter(r=>r.status==="pending").length}건</span></div><div className="admin-list">{adminRows.map(r=><article className="admin-item" key={r.id}><div><span className={`status ${r.status}`}>{r.status==="pending"?"검토 대기":r.status==="approved"?"공개 중":"반려"}</span><b>{r.country_name_ko} · {r.climate_type}{r.climate_type === "기타" && r.climate_type_detail ? ` (${r.climate_type_detail})` : ""}</b><p>{r.problem}</p><small>작성자: {r.author_name}</small></div><div className="admin-actions"><button onClick={()=>updateStatus(r.id,"approved")}>승인</button><button onClick={()=>updateStatus(r.id,"rejected")}>반려</button><button className="danger" onClick={()=>deleteReport(r.id)}>삭제</button></div></article>)}</div></>}
      </section>}
    </main>

    <footer><b>🌏 지구를 잇다</b><span>작은 관심이 모여 지구의 내일을 바꿉니다.</span></footer>

    {!classCodeReady && <div className="class-gate-backdrop">
      <form className="class-gate-card" onSubmit={e=>{e.preventDefault();verifyAndEnterClass();}}>
        <div className="gate-icon">🌏</div>
        <span className="eyebrow">WELCOME TO OUR CLASS</span>
        <h2>우리 반 탐구 공간에 오신 걸 환영해요!</h2>
        <p>선생님이 알려주신 학급 참여 코드를 처음 한 번 입력해 주세요. 이 기기에서는 다음 접속부터 다시 묻지 않아요.</p>
        <input autoFocus value={classCodeInput} onChange={e=>setClassCodeInput(e.target.value)} placeholder="학급 참여 코드" aria-label="학급 참여 코드"/>
        {classCodeError && <div className="gate-error">{classCodeError}</div>}
        <button className="primary-btn full" type="submit" disabled={classCodeChecking}>{classCodeChecking ? "확인하는 중..." : "참여하기"}</button>
        <small>학급 참여 코드는 이 기기의 브라우저에 저장됩니다.</small>
      </form>
    </div>}

    {showForm && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowForm(false);}}>
      <form className="form-modal" onSubmit={submitReport}>
        <button type="button" className="close-btn" onClick={()=>setShowForm(false)}>×</button>
        <span className="eyebrow">ADD YOUR DISCOVERY</span><h2>{selected.name} 조사 기록</h2><p className="section-intro">조사한 내용을 차근차근 입력해 주세요.</p>
        <label>학생 이름<input required value={form.author_name} onChange={e=>setField("author_name",e.target.value)} placeholder="이름을 입력하세요"/></label>
        <label>기후 위기 유형<select value={form.climate_type} onChange={e=>{setField("climate_type",e.target.value);setField("climate_type_detail","");}}>{TYPES.map(t=><option key={t}>{t}</option>)}</select></label>
        {form.climate_type === "기타" && <label>기후 위기 유형 직접 입력<input required value={form.climate_type_detail} onChange={e=>setField("climate_type_detail",e.target.value)} placeholder="예: 해양 산성화" maxLength="60"/></label>}
        <label>어떤 문제가 발생하고 있나요?<textarea required rows="3" value={form.problem} onChange={e=>setField("problem",e.target.value)} placeholder="구체적인 기후 위기 사례를 적어 보세요."/></label>
        <label>어떤 피해가 발생하나요?<textarea rows="2" value={form.impact} onChange={e=>setField("impact",e.target.value)} placeholder="사람과 자연에 미치는 영향을 적어 보세요."/></label>
        <label>해결 방법은 무엇인가요? <span className="optional-label">선택</span><textarea rows="3" value={form.solution} onChange={e=>setField("solution",e.target.value)} placeholder="국가나 지역사회가 할 수 있는 해결 방법을 적어 보세요."/></label>
        <div className="ai-helper">
          <div><b>💡 해결 방법이 잘 떠오르지 않나요?</b><p>AI 선생님에게 이 나라의 문제를 설명하고 초등학생 눈높이의 해결 방법 힌트를 받아 보세요.</p></div>
          <button type="button" className="ai-btn" onClick={requestAiAdvice} disabled={aiLoading}>{aiLoading ? "생각하는 중..." : "✨ AI에게 해결 방법 힌트 받기"}</button>
          {aiAdvice && <div className="ai-advice"><b>AI가 제안하는 생각거리</b><div>{aiAdvice}</div><button type="button" onClick={()=>setField("solution",form.solution ? `${form.solution}\\n\\n${aiAdvice}` : aiAdvice)}>해결 방법 칸에 옮기기</button></div>}
          {typeof aiRemaining === "number" && <small className="ai-remaining">오늘 남은 AI 호출: {aiRemaining}회</small>}
          <small>AI의 답변은 참고용이에요. 자료를 확인하고 내 생각으로 다시 정리해 보세요.</small>
        </div>
        <label>우리가 실천할 수 있는 일<textarea rows="2" value={form.action} onChange={e=>setField("action",e.target.value)} placeholder="우리 생활에서 할 수 있는 일을 적어 보세요."/></label>
        <label>참고 자료 주소 <span className="optional-label">선택</span><input type="url" value={form.source_url} onChange={e=>setField("source_url",e.target.value)} placeholder="https://"/></label>
        <div className="form-note">문제 사례는 필수로 작성해 주세요. 해결 방법과 참고 자료 주소는 모르면 비워 두어도 됩니다. 등록한 기록은 선생님의 검토와 승인 후 공개됩니다.</div>
        <button className="primary-btn full" type="submit">조사 기록 제출하기</button>
      </form>
    </div>}
  </div>;
}
import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Activity, Brain, FileText, ImagePlus, LogOut, ShieldCheck, Upload, Users } from "lucide-react";

const API = "http://localhost:5000/api";
const SERVER = "http://localhost:5000";

function Login({ onLogin }) {
  const [email, setEmail] = useState("doctor@demo.com");
  const [password, setPassword] = useState("Doctor@123");
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      const { data } = await axios.post(`${API}/auth/login`, { email, password });
      onLogin(data);
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="brand large"><div className="brand-icon"><Activity size={24}/></div><div><b>MedAI</b><span>Clinical Intelligence</span></div></div>
        <h1>Welcome back</h1>
        <p className="muted">Secure AI-assisted medical imaging workspace.</p>
        <form onSubmit={submit}>
          <label>Email<input value={email} onChange={e=>setEmail(e.target.value)} /></label>
          <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} /></label>
          {error && <div className="error">{error}</div>}
          <button className="primary full">Sign in</button>
        </form>
        <div className="demo">Demo: doctor@demo.com / Doctor@123</div>
      </div>
    </div>
  );
}

function App() {
  const [session, setSession] = useState(() => JSON.parse(localStorage.getItem("medai_session") || "null"));
  const [images, setImages] = useState([]);
  const [reports, setReports] = useState([]);
  const [selected, setSelected] = useState(null);
  const [view, setView] = useState("dashboard");

  const api = useMemo(() => {
    const instance = axios.create({ baseURL: API });
    if (session?.token) instance.defaults.headers.common.Authorization = `Bearer ${session.token}`;
    return instance;
  }, [session]);

  useEffect(() => {
    if (!session) return;
    load();
  }, [session]);

  async function load() {
    try {
      const [i, r] = await Promise.all([api.get("/images"), api.get("/reports")]);
      setImages(i.data);
      setReports(r.data);
    } catch (e) {
      if (e.response?.status === 401) logout();
    }
  }

  function login(data) {
    localStorage.setItem("medai_session", JSON.stringify(data));
    setSession(data);
  }

  function logout() {
    localStorage.removeItem("medai_session");
    setSession(null);
  }

  if (!session) return <Login onLogin={login} />;

  const stats = {
    total: images.length,
    analyzed: images.filter(x=>x.status === "analyzed" || x.status === "reviewed").length,
    anomalies: images.filter(x=>x.aiResult?.label === "Potential Anomaly").length,
    reports: reports.length
  };

  return (
    <div className="app-shell">
      <aside>
        <div className="brand"><div className="brand-icon"><Activity size={21}/></div><div><b>MedAI</b><span>Clinical Intelligence</span></div></div>
        <nav>
          <button className={view==="dashboard"?"active":""} onClick={()=>setView("dashboard")}><Activity/> Dashboard</button>
          <button className={view==="upload"?"active":""} onClick={()=>setView("upload")}><ImagePlus/> Upload Scan</button>
          <button className={view==="reports"?"active":""} onClick={()=>setView("reports")}><FileText/> Reports</button>
        </nav>
        <div className="side-bottom">
          <div className="secure"><ShieldCheck size={18}/><span><b>Secure workspace</b><small>Role: {session.user.role}</small></span></div>
          <button className="logout" onClick={logout}><LogOut size={17}/> Sign out</button>
        </div>
      </aside>

      <main>
        <header>
          <div><span className="eyebrow">HEALTHCARE AI PLATFORM</span><h1>{view==="dashboard"?"Clinical Dashboard":view==="upload"?"Upload Medical Image":"Clinical Reports"}</h1></div>
          <div className="profile"><div className="avatar">{session.user.name[0]}</div><div><b>{session.user.name}</b><small>{session.user.role}</small></div></div>
        </header>

        {view==="dashboard" && <Dashboard stats={stats} images={images} setSelected={setSelected} />}
        {view==="upload" && <UploadView api={api} onDone={load} />}
        {view==="reports" && <Reports reports={reports} />}

        {selected && <Modal image={selected} api={api} close={()=>setSelected(null)} onSaved={load}/>}
      </main>
    </div>
  );
}

function Dashboard({stats, images, setSelected}) {
  return <div className="content">
    <div className="stat-grid">
      <Stat title="Total scans" value={stats.total} icon={<ImagePlus/>}/>
      <Stat title="AI analyzed" value={stats.analyzed} icon={<Brain/>}/>
      <Stat title="Potential anomalies" value={stats.anomalies} icon={<Activity/>}/>
      <Stat title="Reports" value={stats.reports} icon={<FileText/>}/>
    </div>
    <section className="panel">
      <div className="panel-head"><div><h2>Recent medical images</h2><p className="muted">AI analysis and reporting workflow</p></div><span className="tag"><ShieldCheck size={15}/> Protected</span></div>
      {images.length===0 ? <Empty/> : <div className="table-wrap"><table><thead><tr><th>Patient</th><th>Modality</th><th>AI result</th><th>Confidence</th><th>Status</th><th></th></tr></thead>
      <tbody>{images.map(img=><tr key={img._id}><td><b>{img.patientName}</b><small>{img.patientId}</small></td><td>{img.modality}<small>{img.bodyPart}</small></td><td><span className={img.aiResult?.label==="Potential Anomaly"?"danger-pill":"ok-pill"}>{img.aiResult?.label || "Pending"}</span></td><td>{img.aiResult?.confidence ? Math.round(img.aiResult.confidence*100)+"%" : "—"}</td><td><span className="status">{img.status}</span></td><td><button className="small-btn" onClick={()=>setSelected(img)}>Review</button></td></tr>)}</tbody></table></div>}
    </section>
  </div>
}

function Stat({title,value,icon}) {
  return <div className="stat"><div className="stat-icon">{icon}</div><div><span>{title}</span><strong>{value}</strong></div></div>
}

function UploadView({api,onDone}) {
  const [form,setForm] = useState({patientName:"",patientId:"",modality:"X-Ray",bodyPart:"Chest"});
  const [file,setFile] = useState(null);
  const [busy,setBusy] = useState(false);
  const [msg,setMsg] = useState("");

  async function submit(e) {
    e.preventDefault();
    if(!file) return setMsg("Choose an image first.");
    setBusy(true); setMsg("");
    const data = new FormData();
    Object.entries(form).forEach(([k,v])=>data.append(k,v));
    data.append("image",file);
    try {
      await api.post("/images/upload", data, {headers:{"Content-Type":"multipart/form-data"}});
      setMsg("Upload and AI analysis completed.");
      setForm({patientName:"",patientId:"",modality:"X-Ray",bodyPart:"Chest"});
      setFile(null);
      document.getElementById("fileInput").value="";
      onDone();
    } catch(e) { setMsg(e.response?.data?.message || "Upload failed."); }
    finally { setBusy(false); }
  }

  return <div className="content narrow"><section className="panel">
    <div className="panel-head"><div><h2>New medical image</h2><p className="muted">Upload an image for automated visual analysis.</p></div><Brain/></div>
    <form onSubmit={submit} className="upload-form">
      <div className="form-grid">
        <label>Patient name<input required value={form.patientName} onChange={e=>setForm({...form,patientName:e.target.value})}/></label>
        <label>Patient ID<input required value={form.patientId} onChange={e=>setForm({...form,patientId:e.target.value})}/></label>
        <label>Modality<select value={form.modality} onChange={e=>setForm({...form,modality:e.target.value})}><option>X-Ray</option><option>CT</option><option>MRI</option><option>Ultrasound</option></select></label>
        <label>Body part<input value={form.bodyPart} onChange={e=>setForm({...form,bodyPart:e.target.value})}/></label>
      </div>
      <label className="dropzone"><Upload size={34}/><b>{file ? file.name : "Choose medical image"}</b><span>JPG, PNG or WEBP · max 10 MB</span><input id="fileInput" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setFile(e.target.files[0])}/></label>
      {msg && <div className="notice">{msg}</div>}
      <button className="primary" disabled={busy}>{busy ? "Analyzing..." : "Upload & Analyze"}</button>
    </form>
  </section></div>
}

function Modal({image,api,close,onSaved}) {
  const [findings,setFindings]=useState("");
  const [impression,setImpression]=useState("");
  const [recommendation,setRecommendation]=useState("");
  const [msg,setMsg]=useState("");
  async function save() {
    try {
      await api.post("/reports",{imageId:image._id,findings,impression,recommendation});
      setMsg("Report saved.");
      onSaved();
    } catch(e){setMsg(e.response?.data?.message || "Could not save report");}
  }
  return <div className="overlay" onClick={close}><div className="modal" onClick={e=>e.stopPropagation()}>
    <button className="close" onClick={close}>×</button>
    <div className="modal-grid"><div><img className="medical-preview" src={`${SERVER}${image.imageUrl}`} /><small>{image.originalName}</small></div>
    <div><span className="eyebrow">AI ANALYSIS</span><h2>{image.patientName}</h2><div className="ai-box"><b>{image.aiResult?.label}</b><span>Confidence: {Math.round((image.aiResult?.confidence||0)*100)}%</span><small>{image.aiResult?.explanation}</small></div>
    <label>Findings<textarea value={findings} onChange={e=>setFindings(e.target.value)} placeholder="Enter clinical findings..." /></label>
    <label>Impression<textarea value={impression} onChange={e=>setImpression(e.target.value)} placeholder="Enter impression..." /></label>
    <label>Recommendation<textarea value={recommendation} onChange={e=>setRecommendation(e.target.value)} placeholder="Enter recommendation..." /></label>
    {msg && <div className="notice">{msg}</div>}<button className="primary" onClick={save}>Save clinical report</button></div></div>
  </div></div>
}

function Reports({reports}) {
  return <div className="content"><section className="panel"><div className="panel-head"><div><h2>Clinical reports</h2><p className="muted">Reports created from reviewed scans</p></div><FileText/></div>
  {reports.length===0?<Empty/>:<div className="report-list">{reports.map(r=><article key={r._id}><div className="report-title"><b>{r.patientName}</b><span>{new Date(r.createdAt).toLocaleString()}</span></div><p><strong>Findings:</strong> {r.findings || "—"}</p><p><strong>Impression:</strong> {r.impression || "—"}</p><p><strong>Recommendation:</strong> {r.recommendation || "—"}</p></article>)}</div>}</section></div>
}

function Empty(){return <div className="empty"><ImagePlus size={35}/><b>No records yet</b><span>Upload your first medical image to start the workflow.</span></div>}

export default App;

import { useState, useEffect } from "react";
import axios from "axios";

const API = "http://localhost:8000";

const INDUSTRIES = ["SaaS","FinTech","Healthcare","Retail","Manufacturing","Education","Real Estate","Logistics","Other"];
const SIZES = ["1-10","11-50","51-200","201-500","501-1000","1000+"];
const BUDGETS = ["Under $10k","$10k-$50k","$50k-$100k","$100k-$500k","$500k+","Unknown"];
const TIMELINES = ["Immediate","1-3 months","3-6 months","6-12 months","12+ months","Unknown"];
const SOURCES = ["Website","LinkedIn","Referral","Cold Outreach","Conference","Partner","Other"];

const tierColor = (tier) => ({
  Hot:  "bg-red-100 text-red-700 border-red-200",
  Warm: "bg-orange-100 text-orange-700 border-orange-200",
  Cold: "bg-blue-100 text-blue-700 border-blue-200",
}[tier] || "bg-gray-100 text-gray-600");

const scoreBar = (score) => {
  const color = score >= 70 ? "bg-red-500" : score >= 40 ? "bg-orange-400" : "bg-blue-400";
  return <div className="w-full bg-gray-100 rounded-full h-2 mt-1"><div className={`${color} h-2 rounded-full transition-all`} style={{width:`${score}%`}}/></div>;
};

const emptyForm = {
  name:"", company:"", title:"", email:"",
  industry:"SaaS", company_size:"51-200",
  budget:"Unknown", timeline:"Unknown", source:"Website", notes:""
};

export default function App() {
  const [leads, setLeads] = useState([]);
  const [stats, setStats] = useState({});
  const [form, setForm] = useState(emptyForm);
  const [scoring, setScoring] = useState(false);
  const [selected, setSelected] = useState(null);
  const [view, setView] = useState("dashboard"); // dashboard | add

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    const [l, s] = await Promise.all([
      axios.get(`${API}/leads`).then(r => r.data.leads).catch(() => []),
      axios.get(`${API}/stats`).then(r => r.data).catch(() => ({})),
    ]);
    setLeads(l);
    setStats(s);
  };

  const handleScore = async () => {
    if (!form.name || !form.company || !form.email) return alert("Name, company and email are required.");
    setScoring(true);
    try {
      const res = await axios.post(`${API}/leads/score`, form);
      setLeads(prev => [res.data, ...prev]);
      setSelected(res.data);
      setForm(emptyForm);
      setView("dashboard");
      await fetchData();
    } catch(e) {
      alert("Error: " + (e.response?.data?.detail || e.message));
    } finally { setScoring(false); }
  };

  const handleDelete = async (id) => {
    await axios.delete(`${API}/leads/${id}`);
    setLeads(prev => prev.filter(l => l.id !== id));
    if (selected?.id === id) setSelected(null);
    await fetchData();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center">
            <span className="text-white font-bold">L</span>
          </div>
          <div>
            <h1 className="font-bold text-gray-900 text-lg">AI Lead Scorer</h1>
            <p className="text-xs text-gray-500">OpenAI Function Calling · PostgreSQL</p>
          </div>
        </div>
        <button
          onClick={() => setView(view === "add" ? "dashboard" : "add")}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-medium"
        >
          {view === "add" ? "← Back" : "+ Score New Lead"}
        </button>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-6">
        {/* Stats */}
        <div className="grid grid-cols-5 gap-4 mb-6">
          {[
            { label: "Total Leads", value: stats.total || 0, color: "text-gray-900" },
            { label: "🔥 Hot", value: stats.hot || 0, color: "text-red-600" },
            { label: "🌡️ Warm", value: stats.warm || 0, color: "text-orange-500" },
            { label: "❄️ Cold", value: stats.cold || 0, color: "text-blue-500" },
            { label: "Avg Score", value: stats.avg_score || 0, color: "text-indigo-600" },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-2xl border border-gray-200 p-4 text-center">
              <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-gray-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {view === "add" ? (
          /* ── Add Lead Form ── */
          <div className="bg-white rounded-2xl border border-gray-200 p-6 max-w-2xl mx-auto">
            <h2 className="font-semibold text-gray-900 mb-4 text-lg">Score a New Lead</h2>
            <div className="grid grid-cols-2 gap-4">
              {[
                ["name","Full Name","text"],
                ["company","Company","text"],
                ["title","Job Title","text"],
                ["email","Email","email"],
              ].map(([key,placeholder,type]) => (
                <input key={key} type={type} placeholder={placeholder}
                  className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  value={form[key]} onChange={e => setForm({...form,[key]:e.target.value})} />
              ))}

              {[
                ["industry","Industry",INDUSTRIES],
                ["company_size","Company Size",SIZES],
                ["budget","Budget",BUDGETS],
                ["timeline","Timeline",TIMELINES],
                ["source","Lead Source",SOURCES],
              ].map(([key,label,options]) => (
                <select key={key}
                  className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  value={form[key]} onChange={e => setForm({...form,[key]:e.target.value})}>
                  {options.map(o => <option key={o}>{o}</option>)}
                </select>
              ))}

              <textarea placeholder="Additional notes (optional)" rows={3}
                className="col-span-2 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none"
                value={form.notes} onChange={e => setForm({...form,notes:e.target.value})} />
            </div>

            <button onClick={handleScore} disabled={scoring}
              className="mt-4 w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white py-2.5 rounded-xl font-medium text-sm transition-colors flex items-center justify-center gap-2">
              {scoring ? (
                <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>Scoring with AI...</>
              ) : "✨ Score This Lead"}
            </button>
          </div>
        ) : (
          /* ── Dashboard ── */
          <div className="flex gap-5">
            {/* Leads List */}
            <div className="flex-1">
              <h2 className="font-semibold text-gray-700 mb-3 text-sm uppercase tracking-wide">
                All Leads ({leads.length})
              </h2>
              {leads.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
                  <p className="text-4xl mb-3">🎯</p>
                  <p className="text-gray-500 text-sm">No leads yet. Score your first lead!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {leads.map(lead => (
                    <div key={lead.id}
                      className={`bg-white rounded-2xl border cursor-pointer transition-all p-4 ${selected?.id === lead.id ? "border-indigo-300 shadow-md" : "border-gray-200 hover:border-indigo-200 hover:shadow-sm"}`}
                      onClick={() => setSelected(selected?.id === lead.id ? null : lead)}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-700 font-bold text-sm">
                            {lead.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900 text-sm">{lead.name}</p>
                            <p className="text-xs text-gray-500">{lead.title} @ {lead.company}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className="font-bold text-gray-900">{lead.score}</p>
                            <div className="w-16">{scoreBar(lead.score)}</div>
                          </div>
                          <span className={`text-xs font-medium px-2 py-1 rounded-full border ${tierColor(lead.tier)}`}>
                            {lead.tier}
                          </span>
                          <button onClick={e => { e.stopPropagation(); handleDelete(lead.id); }}
                            className="text-gray-300 hover:text-red-400 text-lg leading-none">✕</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Lead Detail Panel */}
            {selected && (
              <div className="w-80 bg-white rounded-2xl border border-gray-200 p-5 h-fit sticky top-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-gray-900">Lead Detail</h3>
                  <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600">✕</button>
                </div>

                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-700 font-bold">
                    {selected.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-bold text-gray-900">{selected.name}</p>
                    <p className="text-xs text-gray-500">{selected.title}</p>
                    <p className="text-xs text-gray-500">{selected.company}</p>
                  </div>
                </div>

                {/* Score */}
                <div className="bg-gray-50 rounded-xl p-3 mb-4 text-center">
                  <p className="text-4xl font-bold text-indigo-600">{selected.score}</p>
                  <div className="mx-4 mt-1">{scoreBar(selected.score)}</div>
                  <span className={`inline-block mt-2 text-xs font-medium px-3 py-1 rounded-full border ${tierColor(selected.tier)}`}>
                    {selected.tier} Lead
                  </span>
                </div>

                {/* Info */}
                <div className="space-y-2 mb-4 text-xs">
                  {[
                    ["Industry", selected.industry],
                    ["Company Size", selected.company_size],
                    ["Budget", selected.budget],
                    ["Timeline", selected.timeline],
                    ["Est. Deal Value", selected.estimated_deal_value],
                    ["Follow up in", `${selected.follow_up_days} days`],
                  ].map(([k,v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="text-gray-500">{k}</span>
                      <span className="font-medium text-gray-800">{v}</span>
                    </div>
                  ))}
                </div>

                {/* Action */}
                <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 mb-4">
                  <p className="text-xs font-semibold text-indigo-700 mb-1">Recommended Action</p>
                  <p className="text-xs text-indigo-600">{selected.recommended_action}</p>
                </div>

                {/* Reasoning */}
                <div className="mb-3">
                  <p className="text-xs font-semibold text-gray-600 mb-1">AI Reasoning</p>
                  <p className="text-xs text-gray-600 leading-relaxed">{selected.reasoning}</p>
                </div>

                {/* Strengths */}
                {selected.strengths?.length > 0 && (
                  <div className="mb-3">
                    <p className="text-xs font-semibold text-green-700 mb-1">✅ Strengths</p>
                    {selected.strengths.map((s,i) => (
                      <p key={i} className="text-xs text-gray-600">• {s}</p>
                    ))}
                  </div>
                )}

                {/* Weaknesses */}
                {selected.weaknesses?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-red-600 mb-1">⚠️ Risks</p>
                    {selected.weaknesses.map((w,i) => (
                      <p key={i} className="text-xs text-gray-600">• {w}</p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
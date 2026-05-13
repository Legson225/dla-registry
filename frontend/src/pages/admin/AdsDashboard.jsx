// src/pages/admin/AdsDashboard.jsx
// DLA Registry — Dashboard Annonces & Vidéos Publicitaires
import { useState, useRef, useEffect } from "react";

const API = "/api/v1";

const PLATFORMS = [
  { id: "linkedin", label: "LinkedIn", color: "#0A66C2", icon: "in" },
  { id: "twitter", label: "Twitter/X", color: "#1DA1F2", icon: "𝕏" },
  { id: "facebook", label: "Facebook", color: "#1877F2", icon: "f" },
  { id: "instagram", label: "Instagram", color: "#E4405F", icon: "📷" },
  { id: "email", label: "Email", color: "#10B981", icon: "✉" },
];

const LANGUAGES = [
  { id: "fr", label: "Français" },
  { id: "en", label: "English" },
  { id: "es", label: "Español" },
  { id: "pt", label: "Português" },
  { id: "ar", label: "العربية" },
];

const AD_TYPES = [
  { id: "promotion", label: "Promotion", icon: "🎯" },
  { id: "awareness", label: "Notoriété", icon: "📢" },
  { id: "product", label: "Produit", icon: "📦" },
  { id: "event", label: "Événement", icon: "📅" },
];

// ── Composant Badge Statut ────────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const map = {
    draft:     { label: "Brouillon",   color: "#6B7280" },
    improving: { label: "IA en cours", color: "#F59E0B" },
    ready:     { label: "Prêt",        color: "#3B82F6" },
    published:  { label: "Diffusé",    color: "#10B981" },
    failed:    { label: "Échec",       color: "#EF4444" },
  };
  const s = map[status] || map.draft;
  return (
    <span style={{
      background: s.color + "22", color: s.color,
      padding: "2px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600,
      border: `1px solid ${s.color}44`
    }}>{s.label}</span>
  );
};

// ── Carte Annonce ─────────────────────────────────────────────────────────────
const AdCard = ({ ad, onImprove, onPublish, onDelete }) => (
  <div style={{
    background: "#0F172A", border: "1px solid #1E293B",
    borderRadius: 12, padding: 20, marginBottom: 12,
    transition: "border-color .2s"
  }}
    onMouseEnter={e => e.currentTarget.style.borderColor = "#334155"}
    onMouseLeave={e => e.currentTarget.style.borderColor = "#1E293B"}
  >
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <StatusBadge status={ad.status} />
        {ad.platforms?.map(p => {
          const pl = PLATFORMS.find(x => x.id === p);
          return pl ? (
            <span key={p} style={{
              background: pl.color + "22", color: pl.color,
              padding: "2px 8px", borderRadius: 20, fontSize: 11, fontWeight: 700,
              border: `1px solid ${pl.color}44`
            }}>{pl.label}</span>
          ) : null;
        })}
        <span style={{ background: "#1E293B", color: "#94A3B8", padding: "2px 8px", borderRadius: 20, fontSize: 11 }}>
          {LANGUAGES.find(l => l.id === ad.language)?.label || ad.language}
        </span>
      </div>
      <button onClick={() => onDelete(ad.id)} style={{
        background: "transparent", border: "none", color: "#475569",
        cursor: "pointer", fontSize: 16, padding: "0 4px"
      }}>✕</button>
    </div>

    <p style={{ color: "#CBD5E1", fontSize: 14, lineHeight: 1.6, margin: "0 0 12px" }}>
      {ad.content}
    </p>

    {ad.improved_content && (
      <div style={{ background: "#0D9488" + "15", border: "1px solid #0D9488" + "40", borderRadius: 8, padding: 12, marginBottom: 12 }}>
        <p style={{ color: "#5EEAD4", fontSize: 12, fontWeight: 700, margin: "0 0 6px" }}>
          🤖 Version améliorée par CMO IA :
        </p>
        <p style={{ color: "#94A3B8", fontSize: 13, lineHeight: 1.6, margin: 0 }}>
          {ad.improved_content}
        </p>
      </div>
    )}

    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {ad.status === "draft" && (
        <button onClick={() => onImprove(ad.id)} style={{
          background: "linear-gradient(135deg, #7C3AED, #4F46E5)",
          border: "none", borderRadius: 8, color: "#fff",
          padding: "8px 16px", fontSize: 13, cursor: "pointer", fontWeight: 600
        }}>🤖 Améliorer avec IA</button>
      )}
      {(ad.status === "ready" || ad.status === "improved") && (
        <button onClick={() => onPublish(ad.id)} style={{
          background: "linear-gradient(135deg, #059669, #10B981)",
          border: "none", borderRadius: 8, color: "#fff",
          padding: "8px 16px", fontSize: 13, cursor: "pointer", fontWeight: 600
        }}>🚀 Diffuser maintenant</button>
      )}
      {ad.status === "improving" && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#F59E0B", fontSize: 13 }}>
          <span style={{ animation: "spin 1s linear infinite", display: "inline-block" }}>⚙️</span>
          CMO IA en cours d'amélioration...
        </div>
      )}
    </div>
  </div>
);

// ── Formulaire Nouvelle Annonce Texte ─────────────────────────────────────────
const TextAdForm = ({ onSubmit, loading }) => {
  const [form, setForm] = useState({
    content: "", platforms: ["linkedin"], language: "fr", type: "promotion", schedule: ""
  });

  const togglePlatform = (id) => {
    setForm(f => ({
      ...f,
      platforms: f.platforms.includes(id)
        ? f.platforms.filter(p => p !== id)
        : [...f.platforms, id]
    }));
  };

  return (
    <div style={{ background: "#0F172A", border: "1px solid #1E293B", borderRadius: 12, padding: 24 }}>
      <h3 style={{ color: "#E2E8F0", margin: "0 0 20px", fontSize: 16, fontWeight: 700 }}>
        ✏️ Nouvelle annonce texte
      </h3>

      {/* Type d'annonce */}
      <div style={{ marginBottom: 16 }}>
        <label style={{ color: "#94A3B8", fontSize: 12, fontWeight: 600, display: "block", marginBottom: 8 }}>
          TYPE D'ANNONCE
        </label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {AD_TYPES.map(t => (
            <button key={t.id} onClick={() => setForm(f => ({ ...f, type: t.id }))} style={{
              background: form.type === t.id ? "#4F46E5" + "33" : "#1E293B",
              border: `1px solid ${form.type === t.id ? "#4F46E5" : "#334155"}`,
              borderRadius: 8, color: form.type === t.id ? "#818CF8" : "#64748B",
              padding: "6px 14px", fontSize: 13, cursor: "pointer", fontWeight: 600
            }}>{t.icon} {t.label}</button>
          ))}
        </div>
      </div>

      {/* Contenu */}
      <div style={{ marginBottom: 16 }}>
        <label style={{ color: "#94A3B8", fontSize: 12, fontWeight: 600, display: "block", marginBottom: 8 }}>
          CONTENU DE L'ANNONCE
        </label>
        <textarea
          value={form.content}
          onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
          placeholder="Rédigez votre annonce ici... Le CMO IA l'améliorera pour chaque plateforme."
          rows={5}
          style={{
            width: "100%", background: "#1E293B", border: "1px solid #334155",
            borderRadius: 8, color: "#E2E8F0", padding: 12, fontSize: 14,
            lineHeight: 1.6, resize: "vertical", outline: "none", boxSizing: "border-box"
          }}
        />
        <div style={{ color: "#475569", fontSize: 11, textAlign: "right", marginTop: 4 }}>
          {form.content.length} caractères
        </div>
      </div>

      {/* Plateformes */}
      <div style={{ marginBottom: 16 }}>
        <label style={{ color: "#94A3B8", fontSize: 12, fontWeight: 600, display: "block", marginBottom: 8 }}>
          PLATEFORMES DE DIFFUSION
        </label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {PLATFORMS.map(p => (
            <button key={p.id} onClick={() => togglePlatform(p.id)} style={{
              background: form.platforms.includes(p.id) ? p.color + "22" : "#1E293B",
              border: `1px solid ${form.platforms.includes(p.id) ? p.color : "#334155"}`,
              borderRadius: 8, color: form.platforms.includes(p.id) ? p.color : "#64748B",
              padding: "6px 14px", fontSize: 13, cursor: "pointer", fontWeight: 600
            }}>{p.icon} {p.label}</button>
          ))}
        </div>
      </div>

      {/* Langue + Programmation */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
        <div>
          <label style={{ color: "#94A3B8", fontSize: 12, fontWeight: 600, display: "block", marginBottom: 8 }}>
            LANGUE
          </label>
          <select value={form.language} onChange={e => setForm(f => ({ ...f, language: e.target.value }))} style={{
            width: "100%", background: "#1E293B", border: "1px solid #334155",
            borderRadius: 8, color: "#E2E8F0", padding: "8px 12px", fontSize: 13, outline: "none"
          }}>
            {LANGUAGES.map(l => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>
        </div>
        <div>
          <label style={{ color: "#94A3B8", fontSize: 12, fontWeight: 600, display: "block", marginBottom: 8 }}>
            DIFFUSION PROGRAMMÉE (optionnel)
          </label>
          <input type="datetime-local" value={form.schedule}
            onChange={e => setForm(f => ({ ...f, schedule: e.target.value }))}
            style={{
              width: "100%", background: "#1E293B", border: "1px solid #334155",
              borderRadius: 8, color: "#E2E8F0", padding: "8px 12px", fontSize: 13,
              outline: "none", boxSizing: "border-box"
            }}
          />
        </div>
      </div>

      <button
        onClick={() => onSubmit(form)}
        disabled={!form.content.trim() || form.platforms.length === 0 || loading}
        style={{
          width: "100%", background: "linear-gradient(135deg, #7C3AED, #4F46E5)",
          border: "none", borderRadius: 10, color: "#fff",
          padding: "12px", fontSize: 14, cursor: "pointer", fontWeight: 700,
          opacity: (!form.content.trim() || form.platforms.length === 0 || loading) ? 0.5 : 1
        }}
      >
        {loading ? "⏳ Création en cours..." : "➕ Créer l'annonce"}
      </button>
    </div>
  );
};

// ── Formulaire Vidéo Publicitaire ─────────────────────────────────────────────
const VideoAdForm = ({ onSubmit, loading }) => {
  const fileRef = useRef();
  const [form, setForm] = useState({
    title: "", description: "", platforms: ["youtube"], language: "fr",
    type: "promotion", file: null, schedule: ""
  });
  const [preview, setPreview] = useState(null);

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setForm(f => ({ ...f, file }));
    setPreview(URL.createObjectURL(file));
  };

  const togglePlatform = (id) => {
    setForm(f => ({
      ...f,
      platforms: f.platforms.includes(id)
        ? f.platforms.filter(p => p !== id)
        : [...f.platforms, id]
    }));
  };

  const VIDEO_PLATFORMS = [
    { id: "youtube", label: "YouTube", color: "#FF0000", icon: "▶" },
    { id: "linkedin", label: "LinkedIn", color: "#0A66C2", icon: "in" },
    { id: "twitter", label: "Twitter/X", color: "#1DA1F2", icon: "𝕏" },
    { id: "facebook", label: "Facebook", color: "#1877F2", icon: "f" },
    { id: "instagram", label: "Instagram", color: "#E4405F", icon: "📷" },
  ];

  return (
    <div style={{ background: "#0F172A", border: "1px solid #1E293B", borderRadius: 12, padding: 24 }}>
      <h3 style={{ color: "#E2E8F0", margin: "0 0 20px", fontSize: 16, fontWeight: 700 }}>
        🎬 Nouvelle vidéo publicitaire
      </h3>

      {/* Upload vidéo */}
      <div style={{ marginBottom: 16 }}>
        <label style={{ color: "#94A3B8", fontSize: 12, fontWeight: 600, display: "block", marginBottom: 8 }}>
          FICHIER VIDÉO
        </label>
        <div
          onClick={() => fileRef.current.click()}
          style={{
            border: "2px dashed #334155", borderRadius: 10, padding: 32,
            textAlign: "center", cursor: "pointer", transition: "border-color .2s",
            background: form.file ? "#0D9488" + "10" : "transparent"
          }}
          onMouseEnter={e => e.currentTarget.style.borderColor = "#4F46E5"}
          onMouseLeave={e => e.currentTarget.style.borderColor = "#334155"}
        >
          {form.file ? (
            <div>
              <div style={{ fontSize: 32 }}>🎬</div>
              <p style={{ color: "#10B981", fontWeight: 700, margin: "8px 0 4px" }}>{form.file.name}</p>
              <p style={{ color: "#475569", fontSize: 12, margin: 0 }}>
                {(form.file.size / 1024 / 1024).toFixed(1)} MB
              </p>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: 40 }}>📹</div>
              <p style={{ color: "#64748B", margin: "8px 0 4px", fontWeight: 600 }}>
                Cliquez pour uploader une vidéo
              </p>
              <p style={{ color: "#475569", fontSize: 12, margin: 0 }}>MP4, MOV, AVI — Max 500MB</p>
            </div>
          )}
        </div>
        <input ref={fileRef} type="file" accept="video/*" onChange={handleFile} style={{ display: "none" }} />
      </div>

      {/* Aperçu */}
      {preview && (
        <div style={{ marginBottom: 16 }}>
          <video src={preview} controls style={{ width: "100%", borderRadius: 8, maxHeight: 200 }} />
        </div>
      )}

      {/* Titre */}
      <div style={{ marginBottom: 16 }}>
        <label style={{ color: "#94A3B8", fontSize: 12, fontWeight: 600, display: "block", marginBottom: 8 }}>
          TITRE DE LA VIDÉO
        </label>
        <input
          type="text"
          value={form.title}
          onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
          placeholder="Ex: DLA Registry - Le Stripe des licences logicielles"
          style={{
            width: "100%", background: "#1E293B", border: "1px solid #334155",
            borderRadius: 8, color: "#E2E8F0", padding: "10px 12px", fontSize: 14,
            outline: "none", boxSizing: "border-box"
          }}
        />
      </div>

      {/* Description */}
      <div style={{ marginBottom: 16 }}>
        <label style={{ color: "#94A3B8", fontSize: 12, fontWeight: 600, display: "block", marginBottom: 8 }}>
          DESCRIPTION / SCRIPT
        </label>
        <textarea
          value={form.description}
          onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
          placeholder="Description ou script de la vidéo... Le CMO IA optimisera le texte pour chaque plateforme."
          rows={4}
          style={{
            width: "100%", background: "#1E293B", border: "1px solid #334155",
            borderRadius: 8, color: "#E2E8F0", padding: 12, fontSize: 14,
            lineHeight: 1.6, resize: "vertical", outline: "none", boxSizing: "border-box"
          }}
        />
      </div>

      {/* Plateformes vidéo */}
      <div style={{ marginBottom: 16 }}>
        <label style={{ color: "#94A3B8", fontSize: 12, fontWeight: 600, display: "block", marginBottom: 8 }}>
          PLATEFORMES DE DIFFUSION
        </label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {VIDEO_PLATFORMS.map(p => (
            <button key={p.id} onClick={() => togglePlatform(p.id)} style={{
              background: form.platforms.includes(p.id) ? p.color + "22" : "#1E293B",
              border: `1px solid ${form.platforms.includes(p.id) ? p.color : "#334155"}`,
              borderRadius: 8, color: form.platforms.includes(p.id) ? p.color : "#64748B",
              padding: "6px 14px", fontSize: 13, cursor: "pointer", fontWeight: 600
            }}>{p.icon} {p.label}</button>
          ))}
        </div>
      </div>

      {/* Langue + Programmation */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
        <div>
          <label style={{ color: "#94A3B8", fontSize: 12, fontWeight: 600, display: "block", marginBottom: 8 }}>
            LANGUE
          </label>
          <select value={form.language} onChange={e => setForm(f => ({ ...f, language: e.target.value }))} style={{
            width: "100%", background: "#1E293B", border: "1px solid #334155",
            borderRadius: 8, color: "#E2E8F0", padding: "8px 12px", fontSize: 13, outline: "none"
          }}>
            {LANGUAGES.map(l => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>
        </div>
        <div>
          <label style={{ color: "#94A3B8", fontSize: 12, fontWeight: 600, display: "block", marginBottom: 8 }}>
            DIFFUSION PROGRAMMÉE (optionnel)
          </label>
          <input type="datetime-local" value={form.schedule}
            onChange={e => setForm(f => ({ ...f, schedule: e.target.value }))}
            style={{
              width: "100%", background: "#1E293B", border: "1px solid #334155",
              borderRadius: 8, color: "#E2E8F0", padding: "8px 12px", fontSize: 13,
              outline: "none", boxSizing: "border-box"
            }}
          />
        </div>
      </div>

      <button
        onClick={() => onSubmit(form)}
        disabled={!form.file || !form.title.trim() || loading}
        style={{
          width: "100%", background: "linear-gradient(135deg, #DC2626, #EF4444)",
          border: "none", borderRadius: 10, color: "#fff",
          padding: "12px", fontSize: 14, cursor: "pointer", fontWeight: 700,
          opacity: (!form.file || !form.title.trim() || loading) ? 0.5 : 1
        }}
      >
        {loading ? "⏳ Upload en cours..." : "🎬 Soumettre la vidéo au CMO IA"}
      </button>
    </div>
  );
};

// ── Dashboard Principal ────────────────────────────────────────────────────────
export default function AdsDashboard() {
  const [tab, setTab] = useState("text");
  const [ads, setAds] = useState([]);
  const [videoAds, setVideoAds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ total: 0, published: 0, pending: 0, improving: 0 });
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Charger les annonces
  useEffect(() => {
    fetchAds();
  }, [tab]);

  const fetchAds = async () => {
    try {
      const token = localStorage.getItem("token");
      const endpoint = tab === "text" ? "ads/text" : "ads/video";
      const res = await fetch(`${API}/${endpoint}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (tab === "text") setAds(data.ads || []);
        else setVideoAds(data.ads || []);

        // Stats
        const all = data.ads || [];
        setStats({
          total: all.length,
          published: all.filter(a => a.status === "published").length,
          pending: all.filter(a => a.status === "ready").length,
          improving: all.filter(a => a.status === "improving").length,
        });
      }
    } catch {}
  };

  const handleCreateTextAd = async (form) => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/ads/text`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(form)
      });
      if (res.ok) {
        showToast("✅ Annonce créée avec succès !");
        fetchAds();
      } else showToast("❌ Erreur lors de la création", "error");
    } catch { showToast("❌ Erreur réseau", "error"); }
    setLoading(false);
  };

  const handleCreateVideoAd = async (form) => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      formData.append("file", form.file);
      formData.append("title", form.title);
      formData.append("description", form.description);
      formData.append("platforms", JSON.stringify(form.platforms));
      formData.append("language", form.language);
      formData.append("schedule", form.schedule);

      const res = await fetch(`${API}/ads/video`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      if (res.ok) {
        showToast("✅ Vidéo soumise au CMO IA !");
        fetchAds();
      } else showToast("❌ Erreur lors de l'upload", "error");
    } catch { showToast("❌ Erreur réseau", "error"); }
    setLoading(false);
  };

  const handleImprove = async (id) => {
    try {
      const token = localStorage.getItem("token");
      await fetch(`${API}/ads/text/${id}/improve`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      showToast("🤖 CMO IA améliore votre annonce...");
      setAds(prev => prev.map(a => a.id === id ? { ...a, status: "improving" } : a));
      setTimeout(fetchAds, 5000);
    } catch { showToast("❌ Erreur", "error"); }
  };

  const handlePublish = async (id) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/ads/text/${id}/publish`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) { showToast("🚀 Annonce diffusée !"); fetchAds(); }
      else showToast("❌ Erreur de diffusion", "error");
    } catch { showToast("❌ Erreur réseau", "error"); }
  };

  const handleDelete = async (id) => {
    if (!confirm("Supprimer cette annonce ?")) return;
    try {
      const token = localStorage.getItem("token");
      await fetch(`${API}/ads/text/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchAds();
    } catch {}
  };

  return (
    <div style={{ minHeight: "100vh", background: "#020817", padding: "24px", fontFamily: "'Segoe UI', sans-serif" }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {/* Toast */}
      {toast && (
        <div style={{
          position: "fixed", top: 20, right: 20, zIndex: 9999,
          background: toast.type === "error" ? "#7F1D1D" : "#064E3B",
          border: `1px solid ${toast.type === "error" ? "#EF4444" : "#10B981"}`,
          color: "#fff", padding: "12px 20px", borderRadius: 10,
          fontSize: 14, fontWeight: 600, boxShadow: "0 8px 32px rgba(0,0,0,.4)"
        }}>{toast.msg}</div>
      )}

      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ color: "#E2E8F0", fontSize: 24, fontWeight: 800, margin: "0 0 4px" }}>
          📣 Gestion des Annonces Publicitaires
        </h1>
        <p style={{ color: "#64748B", margin: 0, fontSize: 14 }}>
          Créez vos annonces — le CMO IA les améliore et les diffuse automatiquement
        </p>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 24 }}>
        {[
          { label: "Total annonces", value: stats.total, color: "#6366F1", icon: "📋" },
          { label: "Diffusées", value: stats.published, color: "#10B981", icon: "✅" },
          { label: "Prêtes", value: stats.pending, color: "#3B82F6", icon: "🎯" },
          { label: "IA en cours", value: stats.improving, color: "#F59E0B", icon: "🤖" },
        ].map((s, i) => (
          <div key={i} style={{
            background: "#0F172A", border: "1px solid #1E293B",
            borderRadius: 10, padding: "16px 20px"
          }}>
            <div style={{ color: "#475569", fontSize: 11, fontWeight: 700, marginBottom: 6 }}>
              {s.icon} {s.label.toUpperCase()}
            </div>
            <div style={{ color: s.color, fontSize: 28, fontWeight: 800 }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, marginBottom: 24, background: "#0F172A", padding: 4, borderRadius: 10, width: "fit-content", border: "1px solid #1E293B" }}>
        {[
          { id: "text", label: "✏️ Annonces texte" },
          { id: "video", label: "🎬 Vidéos publicitaires" },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            background: tab === t.id ? "linear-gradient(135deg, #4F46E5, #7C3AED)" : "transparent",
            border: "none", borderRadius: 8, color: tab === t.id ? "#fff" : "#64748B",
            padding: "8px 20px", fontSize: 14, cursor: "pointer", fontWeight: 600,
            transition: "all .2s"
          }}>{t.label}</button>
        ))}
      </div>

      {/* Contenu */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, alignItems: "start" }}>
        {/* Formulaire */}
        <div>
          {tab === "text"
            ? <TextAdForm onSubmit={handleCreateTextAd} loading={loading} />
            : <VideoAdForm onSubmit={handleCreateVideoAd} loading={loading} />
          }
        </div>

        {/* Liste des annonces */}
        <div>
          <h3 style={{ color: "#94A3B8", fontSize: 13, fontWeight: 700, margin: "0 0 16px", textTransform: "uppercase", letterSpacing: 1 }}>
            {tab === "text" ? "Annonces texte" : "Vidéos"} ({tab === "text" ? ads.length : videoAds.length})
          </h3>

          {tab === "text" ? (
            ads.length === 0
              ? <div style={{ textAlign: "center", padding: 48, color: "#334155" }}>
                  <div style={{ fontSize: 40 }}>✏️</div>
                  <p style={{ marginTop: 12, fontSize: 14 }}>Aucune annonce texte créée</p>
                </div>
              : ads.map(ad => (
                  <AdCard key={ad.id} ad={ad}
                    onImprove={handleImprove}
                    onPublish={handlePublish}
                    onDelete={handleDelete}
                  />
                ))
          ) : (
            videoAds.length === 0
              ? <div style={{ textAlign: "center", padding: 48, color: "#334155" }}>
                  <div style={{ fontSize: 40 }}>🎬</div>
                  <p style={{ marginTop: 12, fontSize: 14 }}>Aucune vidéo soumise</p>
                </div>
              : videoAds.map(ad => (
                  <AdCard key={ad.id} ad={ad}
                    onImprove={handleImprove}
                    onPublish={handlePublish}
                    onDelete={handleDelete}
                  />
                ))
          )}
        </div>
      </div>

      {/* Note IA */}
      <div style={{
        marginTop: 24, background: "#4F46E5" + "15",
        border: "1px solid #4F46E5" + "40", borderRadius: 10, padding: 16,
        display: "flex", gap: 12, alignItems: "flex-start"
      }}>
        <span style={{ fontSize: 20 }}>🤖</span>
        <div>
          <p style={{ color: "#818CF8", fontWeight: 700, margin: "0 0 4px", fontSize: 14 }}>
            CMO IA — Fonctionnement automatique
          </p>
          <p style={{ color: "#64748B", fontSize: 13, margin: 0, lineHeight: 1.6 }}>
            Le CMO IA améliore automatiquement vos annonces pour chaque plateforme (ton adapté, hashtags, emojis, longueur optimale).
            La diffusion automatique programmée continue en arrière-plan sans interrompre les autres agents IA.
          </p>
        </div>
      </div>
    </div>
  );
}

"use client";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

const BASE_URL = "http://localhost:5000";

/* ═══════════════════════════════════════════
   ANIMATION VARIANTS
═══════════════════════════════════════════ */
const fadeInUp = {
  hidden: { opacity: 0, y: 40, scale: 0.94 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 75, damping: 13 } },
  exit: { opacity: 0, scale: 0.88, y: -15, transition: { duration: 0.3 } },
};
const stagger = { visible: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } } };
const topBarAnim = { hidden: { y: -60, opacity: 0 }, visible: { y: 0, opacity: 1, transition: { delay: 0.15, type: "spring" } } };
const modalAnim = {
  hidden: { opacity: 0, scale: 0.84, y: 35 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { type: "spring", stiffness: 135, damping: 18 } },
  exit: { opacity: 0, scale: 0.9, y: 20, transition: { duration: 0.22 } },
};
const heartPop = { rest: { scale: 1 }, pop: { scale: [1, 1.6, 0.85, 1.15, 1], transition: { duration: 0.45 } } };

/* ═══════════════════════════════════════════
   THEME COLORS
═══════════════════════════════════════════ */
const darkTheme = {
  bg: "#18191a", cardBg: "#242526", text: "#e4e6eb",
  textSec: "#b0b3b8", hover: "#3a3b3c", border: "#3a3b3c",
  accent: "#2d88ff", danger: "#ff4d4d", success: "#42b883",
  inputBg: "#3a3b3c", navBg: "#242526",
};
const lightTheme = {
  bg: "#f0f2f5", cardBg: "#ffffff", text: "#1c1e21",
  textSec: "#606770", hover: "#e4e6eb", border: "#dddfe2",
  accent: "#1877f2", danger: "#fa3e3e", success: "#28a745",
  inputBg: "#e4e6eb", navBg: "#ffffff",
};

/* ═══════════════════════════════════════════
   TOAST COMPONENT
═══════════════════════════════════════════ */
function Toast({ toasts }) {
  return (
    <div style={{ position: "fixed", bottom: "30px", right: "30px", zIndex: 9999, display: "flex", flexDirection: "column", gap: "10px" }}>
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id}
            initial={{ opacity: 0, x: 80, scale: 0.85 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 80, scale: 0.85 }}
            transition={{ type: "spring", stiffness: 200, damping: 20 }}
            style={{
              background: t.type === "error" ? "#ff4d4d" : t.type === "warning" ? "#f59e0b" : "#42b883",
              color: "#fff", padding: "13px 22px", borderRadius: "14px",
              fontWeight: "700", fontSize: "14px", boxShadow: "0 8px 30px rgba(0,0,0,0.25)",
              display: "flex", alignItems: "center", gap: "10px", minWidth: "220px",
            }}>
            <span style={{ fontSize: "18px" }}>
              {t.type === "error" ? "❌" : t.type === "warning" ? "⚠️" : "✅"}
            </span>
            {t.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ═══════════════════════════════════════════
   SKELETON CARD
═══════════════════════════════════════════ */
function SkeletonCard({ c }) {
  return (
    <div style={{ background: c.cardBg, borderRadius: "22px", marginBottom: "28px", overflow: "hidden", border: `1px solid ${c.border}` }}>
      <div style={{ padding: "15px 20px", display: "flex", alignItems: "center", gap: "12px" }}>
        <motion.div animate={{ opacity: [0.4, 0.9, 0.4] }} transition={{ duration: 1.5, repeat: Infinity }}
          style={{ width: "42px", height: "42px", borderRadius: "50%", background: c.hover }} />
        <div>
          <motion.div animate={{ opacity: [0.4, 0.9, 0.4] }} transition={{ duration: 1.5, repeat: Infinity, delay: 0.1 }}
            style={{ width: "120px", height: "14px", borderRadius: "6px", background: c.hover, marginBottom: "6px" }} />
          <motion.div animate={{ opacity: [0.4, 0.9, 0.4] }} transition={{ duration: 1.5, repeat: Infinity, delay: 0.2 }}
            style={{ width: "80px", height: "10px", borderRadius: "6px", background: c.hover }} />
        </div>
      </div>
      <motion.div animate={{ opacity: [0.4, 0.9, 0.4] }} transition={{ duration: 1.5, repeat: Infinity, delay: 0.15 }}
        style={{ width: "100%", height: "380px", background: c.hover }} />
      <div style={{ padding: "18px 20px" }}>
        <motion.div animate={{ opacity: [0.4, 0.9, 0.4] }} transition={{ duration: 1.5, repeat: Infinity, delay: 0.25 }}
          style={{ width: "60%", height: "16px", borderRadius: "6px", background: c.hover }} />
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════ */
export default function Page() {

  /* ── State ── */
  const [darkMode, setDarkMode] = useState(true);
  const c = darkMode ? darkTheme : lightTheme;

  const [user, setUser] = useState(null);
  const [guestMode, setGuestMode] = useState(false);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);

  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("General");
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [brightness, setBrightness] = useState(100);
  const [grayscale, setGrayscale] = useState(0);
  const [contrast, setContrast] = useState(100);

  const [selectedImg, setSelectedImg] = useState(null);
  const [portfolioUser, setPortfolioUser] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  // Comments
  const [commentInputs, setCommentInputs] = useState({});
  const [openComments, setOpenComments] = useState({});

  // Liked posts tracking
  const [likedPosts, setLikedPosts] = useState(new Set());
  const [likingId, setLikingId] = useState(null);

  // Profile Edit
  const [profileModal, setProfileModal] = useState(false);
  const [bio, setBio] = useState("Digital Artist | Creative Soul");
  const [editBio, setEditBio] = useState("");
  const [editName, setEditName] = useState("");

  // Toast
  const [toasts, setToasts] = useState([]);
  const toastId = useRef(0);

  const categories = ["All", "General", "Landscape", "Portrait", "Digital Art", "Abstract", "Photography"];

  /* ── Toast helper ── */
  const toast = (message, type = "success") => {
    const id = ++toastId.current;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500);
  };

  /* ── Auth + Fetch on mount ── */
  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) setUser(JSON.parse(savedUser));
    else {
      const urlParams = new URLSearchParams(window.location.search);
      const userParam = urlParams.get("user");
      if (userParam) {
        try {
          const userData = JSON.parse(decodeURIComponent(userParam));
          setUser(userData);
          localStorage.setItem("user", JSON.stringify(userData));
          window.history.replaceState({}, document.title, "/");
        } catch (e) { console.error(e); }
      }
    }
    const savedBio = localStorage.getItem("userBio");
    if (savedBio) setBio(savedBio);
    fetchPhotos();
  }, []);

  /* ── Fetch Photos ── */
  const fetchPhotos = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/get-photos`);
      const data = await res.json();
      setImages(data);
    } catch (e) { console.log(e); }
    finally { setLoading(false); }
  };

  /* ── Filtered images ── */
  const filteredImages = images.filter((img) => {
    const matchSearch =
      img.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      img.artist_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCat = activeCategory === "All" || img.category === activeCategory;
    return matchSearch && matchCat;
  });

  /* ── Logout ── */
  const logout = () => {
    localStorage.removeItem("user");
    setUser(null); setGuestMode(false);
    window.location.href = "/";
  };

  /* ── Portfolio ── */
  const openPortfolio = (email) => {
    const arts = images.filter((img) => img.user_email === email);
    const info = images.find((img) => img.user_email === email);
    setPortfolioUser({ email, name: info?.artist_name || "Artist", picture: info?.artist_pic || "", arts });
  };

  /* ── Like (animated) ── */
  const handleLike = async (photoId) => {
    if (guestMode) return toast("Login করুন like করতে!", "warning");
    setLikingId(photoId);
    try {
      const res = await fetch(`${BASE_URL}/like-photo/${photoId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user?.email }),
      });
      if (res.ok) {
        const data = await res.json();
        setLikedPosts((prev) => {
          const next = new Set(prev);
          data.action === "liked" ? next.add(photoId) : next.delete(photoId);
          return next;
        });
        setImages((prev) =>
          prev.map((img) =>
            img.id === photoId
              ? { ...img, likesCount: data.action === "liked" ? (img.likesCount || 0) + 1 : Math.max(0, (img.likesCount || 0) - 1) }
              : img
          )
        );
      }
    } catch (e) { console.error(e); }
    finally { setLikingId(null); }
  };

  /* ── Comment ── */
  const handleComment = async (photoId) => {
    if (guestMode) return toast("Login করুন comment করতে!", "warning");
    const text = commentInputs[photoId]?.trim();
    if (!text) return toast("Comment লিখুন!", "warning");
    try {
      const res = await fetch(`${BASE_URL}/comment-photo/${photoId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user: user.displayName, text }),
      });
      if (res.ok) {
        setCommentInputs((prev) => ({ ...prev, [photoId]: "" }));
        fetchPhotos();
        toast("Comment করা হয়েছে! 💬");
      }
    } catch (e) { console.error(e); }
  };

  /* ── Upload ── */
  const getDeviceName = () => {
    const ua = navigator.userAgent;
    if (/android/i.test(ua)) return "Android";
    if (/iPad|iPhone|iPod/.test(ua)) return "iPhone/iPad";
    if (/Windows/i.test(ua)) return "Windows PC";
    if (/Mac/i.test(ua)) return "MacBook";
    return "Unknown";
  };

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (f) { setFile(f); setPreviewUrl(URL.createObjectURL(f)); }
  };

  const handleUpload = async () => {
    if (!title || !file) return toast("Title এবং Photo দিন!", "error");
    setUploading(true);
    const fd = new FormData();
    fd.append("image", file);
    fd.append("title", title);
    fd.append("category", category);
    fd.append("device_name", getDeviceName());
    fd.append("user_email", user?.email);
    fd.append("artist_name", user?.displayName);
    fd.append("artist_pic", user?.picture);
    try {
      const res = await fetch(`${BASE_URL}/upload`, { method: "POST", body: fd });
      if (res.ok) {
        setTitle(""); setFile(null); setPreviewUrl(null); setCategory("General");
        fetchPhotos();
        toast("Art পোস্ট হয়েছে! 🚀");
      }
    } catch (e) { console.error(e); }
    finally { setUploading(false); }
  };

  /* ── Delete ── */
  const handleDelete = async (photoId) => {
    if (!window.confirm("এই পোস্টটি ডিলিট করবেন?")) return;
    setDeletingId(photoId);
    try {
      const res = await fetch(`${BASE_URL}/delete-photo/${photoId}`, { method: "DELETE" });
      if (res.ok) {
        setImages((prev) => prev.filter((img) => img.id !== photoId));
        if (portfolioUser) {
          const updated = portfolioUser.arts.filter((a) => a.id !== photoId);
          updated.length === 0 ? setPortfolioUser(null) : setPortfolioUser((p) => ({ ...p, arts: updated }));
        }
        toast("ডিলিট হয়েছে! 🗑️");
      } else toast("ডিলিট করতে সমস্যা!", "error");
    } catch (e) { toast("Server error!", "error"); }
    finally { setDeletingId(null); }
  };

  /* ── Profile Save ── */
  const handleProfileSave = () => {
    const updatedUser = { ...user, displayName: editName || user.displayName };
    setUser(updatedUser);
    localStorage.setItem("user", JSON.stringify(updatedUser));
    localStorage.setItem("userBio", editBio || bio);
    setBio(editBio || bio);
    setProfileModal(false);
    toast("প্রোফাইল আপডেট হয়েছে! ✨");
  };

  /* ══════════════════════════════════
     LOGIN PAGE
  ══════════════════════════════════ */
  if (!user && !guestMode) {
    return (
      <div style={{ height: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", background: "linear-gradient(135deg,#0f0c29 0%,#302b63 50%,#24243e 100%)", color: "#fff", overflow: "hidden", position: "relative" }}>
        <motion.div animate={{ scale: [1, 1.25, 1], opacity: [0.2, 0.4, 0.2] }} transition={{ duration: 7, repeat: Infinity }}
          style={{ position: "absolute", width: "700px", height: "700px", background: "radial-gradient(circle,rgba(45,136,255,0.25) 0%,transparent 70%)", borderRadius: "50%", filter: "blur(60px)", zIndex: 0 }} />
        <motion.h1 initial={{ y: -60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 80 }}
          style={{ fontSize: "5rem", fontWeight: "900", zIndex: 1, letterSpacing: "8px", textShadow: "0 8px 30px rgba(0,0,0,0.5)" }}>
          CANVAS HUB
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
          style={{ color: "rgba(255,255,255,0.5)", zIndex: 1, marginBottom: "10px", letterSpacing: "3px", fontSize: "13px" }}>
          Share Your Art With The World
        </motion.p>
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.6 }}
          style={{ display: "flex", flexDirection: "column", gap: "15px", width: "320px", marginTop: "40px", zIndex: 1 }}>
          <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
            onClick={() => (window.location.href = `${BASE_URL}/auth/google`)}
            style={{ padding: "18px", borderRadius: "14px", border: "none", background: "#fff", color: "#000", fontWeight: "900", cursor: "pointer", fontSize: "15px", display: "flex", alignItems: "center", justifyContent: "center", gap: "12px" }}>
            <img src="https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_Logo.svg" width="20" alt="" />
            Continue with Google
          </motion.button>
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            onClick={() => setGuestMode(true)}
            style={{ padding: "16px", borderRadius: "14px", border: "2px solid rgba(255,255,255,0.2)", background: "transparent", color: "#fff", cursor: "pointer", fontWeight: "600" }}>
            Explore as Guest 👀
          </motion.button>
        </motion.div>
      </div>
    );
  }

  /* ══════════════════════════════════
     MAIN APP
  ══════════════════════════════════ */
  return (
    <div style={{ background: c.bg, color: c.text, minHeight: "100vh", fontFamily: "sans-serif", transition: "background 0.3s,color 0.3s" }}>

      {/* Toast */}
      <Toast toasts={toasts} />

      {/* ── Fullscreen Image Viewer ── */}
      <AnimatePresence>
        {selectedImg && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setSelectedImg(null)}
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.93)", backdropFilter: "blur(18px)", zIndex: 1000, display: "flex", justifyContent: "center", alignItems: "center", cursor: "zoom-out" }}>
            <motion.img initial={{ scale: 0.75 }} animate={{ scale: 1 }} exit={{ scale: 0.75 }}
              transition={{ type: "spring", stiffness: 120 }}
              src={selectedImg} style={{ maxWidth: "90%", maxHeight: "90%", borderRadius: "16px", boxShadow: "0 30px 80px rgba(0,0,0,0.7)" }} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Portfolio Modal ── */}
      <AnimatePresence>
        {portfolioUser && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setPortfolioUser(null)}
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", backdropFilter: "blur(14px)", zIndex: 998, display: "flex", justifyContent: "center", alignItems: "center" }}>
            <motion.div variants={modalAnim} initial="hidden" animate="visible" exit="exit"
              onClick={(e) => e.stopPropagation()}
              style={{ background: c.cardBg, borderRadius: "24px", padding: "30px", width: "92%", maxWidth: "760px", maxHeight: "85vh", overflowY: "auto", border: `1px solid ${c.border}`, boxShadow: "0 40px 100px rgba(0,0,0,0.6)" }}>
              {/* Header */}
              <div style={{ display: "flex", alignItems: "center", gap: "15px", marginBottom: "20px" }}>
                {portfolioUser.picture
                  ? <img src={portfolioUser.picture} style={{ width: "68px", height: "68px", borderRadius: "50%", border: `3px solid ${c.accent}`, objectFit: "cover" }} />
                  : <div style={{ width: "68px", height: "68px", borderRadius: "50%", background: c.hover, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "28px" }}>🎨</div>
                }
                <div style={{ flex: 1 }}>
                  <h2 style={{ fontWeight: "800", margin: 0 }}>{portfolioUser.name}</h2>
                  <div style={{ display: "flex", gap: "20px", marginTop: "6px" }}>
                    <span style={{ fontSize: "13px", color: c.textSec }}>🖼️ {portfolioUser.arts.length} artworks</span>
                    <span style={{ fontSize: "13px", color: c.textSec }}>
                      ❤️ {portfolioUser.arts.reduce((sum, a) => sum + (a.likesCount || 0), 0)} total likes
                    </span>
                  </div>
                </div>
                <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                  onClick={() => setPortfolioUser(null)}
                  style={{ background: c.hover, border: "none", color: c.text, borderRadius: "50%", width: "36px", height: "36px", cursor: "pointer", fontSize: "18px", display: "flex", alignItems: "center", justifyContent: "center" }}>×</motion.button>
              </div>

              {/* Arts grid */}
              {portfolioUser.arts.length === 0
                ? <div style={{ textAlign: "center", color: c.textSec, padding: "40px" }}>No artworks yet 🎨</div>
                : <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(170px,1fr))", gap: "14px" }}>
                  <AnimatePresence>
                    {portfolioUser.arts.map((art) => (
                      <motion.div key={art.id} variants={fadeInUp} layout
                        exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.25 } }}
                        style={{ position: "relative", borderRadius: "14px", overflow: "hidden", background: c.hover, boxShadow: "0 4px 18px rgba(0,0,0,0.3)" }}>
                        <img src={art.imageUrl} onClick={() => setSelectedImg(art.imageUrl)}
                          style={{ width: "100%", height: "170px", objectFit: "cover", cursor: "zoom-in", display: "block" }} />
                        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: "linear-gradient(transparent,rgba(0,0,0,0.85))", padding: "20px 10px 10px" }}>
                          <p style={{ fontSize: "12px", fontWeight: "600", color: "#fff", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{art.title}</p>
                          <p style={{ fontSize: "11px", color: "rgba(255,255,255,0.6)", margin: "3px 0 0" }}>❤️ {art.likesCount || 0}</p>
                        </div>
                        {!guestMode && user?.email === portfolioUser.email && (
                          <motion.button whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.85 }}
                            onClick={() => handleDelete(art.id)} disabled={deletingId === art.id}
                            style={{ position: "absolute", top: "8px", right: "8px", background: "rgba(255,50,50,0.88)", border: "none", borderRadius: "50%", width: "32px", height: "32px", cursor: "pointer", fontSize: "13px", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 3px 10px rgba(0,0,0,0.4)" }}>
                            {deletingId === art.id
                              ? <motion.span animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}>⏳</motion.span>
                              : "🗑️"}
                          </motion.button>
                        )}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              }
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Profile Edit Modal ── */}
      <AnimatePresence>
        {profileModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setProfileModal(false)}
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", backdropFilter: "blur(12px)", zIndex: 997, display: "flex", justifyContent: "center", alignItems: "center" }}>
            <motion.div variants={modalAnim} initial="hidden" animate="visible" exit="exit"
              onClick={(e) => e.stopPropagation()}
              style={{ background: c.cardBg, borderRadius: "24px", padding: "35px", width: "90%", maxWidth: "460px", border: `1px solid ${c.border}` }}>
              <h2 style={{ fontWeight: "800", marginBottom: "25px", textAlign: "center" }}>✏️ Edit Profile</h2>
              {user && <div style={{ textAlign: "center", marginBottom: "20px" }}>
                <img src={user.picture} style={{ width: "80px", height: "80px", borderRadius: "50%", border: `3px solid ${c.accent}` }} />
              </div>}
              <label style={{ fontSize: "12px", color: c.textSec, display: "block", marginBottom: "6px" }}>Display Name</label>
              <input value={editName} onChange={(e) => setEditName(e.target.value)}
                placeholder={user?.displayName || "Your name"}
                style={{ width: "100%", background: c.inputBg, border: `1px solid ${c.border}`, borderRadius: "10px", padding: "11px 14px", color: c.text, outline: "none", marginBottom: "16px", boxSizing: "border-box", fontSize: "14px" }} />
              <label style={{ fontSize: "12px", color: c.textSec, display: "block", marginBottom: "6px" }}>Bio</label>
              <textarea value={editBio} onChange={(e) => setEditBio(e.target.value)}
                placeholder={bio}
                rows={3}
                style={{ width: "100%", background: c.inputBg, border: `1px solid ${c.border}`, borderRadius: "10px", padding: "11px 14px", color: c.text, outline: "none", resize: "none", marginBottom: "22px", boxSizing: "border-box", fontSize: "14px" }} />
              <div style={{ display: "flex", gap: "12px" }}>
                <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                  onClick={() => setProfileModal(false)}
                  style={{ flex: 1, padding: "12px", borderRadius: "10px", background: c.hover, border: "none", color: c.text, cursor: "pointer", fontWeight: "600" }}>
                  Cancel
                </motion.button>
                <motion.button whileHover={{ scale: 1.03, boxShadow: `0 6px 20px ${c.accent}55` }} whileTap={{ scale: 0.97 }}
                  onClick={handleProfileSave}
                  style={{ flex: 1, padding: "12px", borderRadius: "10px", background: c.accent, border: "none", color: "#fff", cursor: "pointer", fontWeight: "700" }}>
                  Save ✨
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Top Bar ── */}
      <motion.div variants={topBarAnim} initial="hidden" animate="visible"
        style={{ background: c.navBg, padding: "12px 30px", position: "fixed", top: 0, width: "100%", zIndex: 100, display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: `1px solid ${c.border}`, boxSizing: "border-box", boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
        <motion.h2 whileHover={{ scale: 1.04 }} style={{ color: c.accent, fontWeight: "900", fontSize: "22px", letterSpacing: "1px" }}>
          🎨 CanvasHub
        </motion.h2>

        {/* Search Bar */}
        <div style={{ flex: 1, maxWidth: "380px", margin: "0 30px", position: "relative" }}>
          <span style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", fontSize: "16px" }}>🔍</span>
          <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search art or artist..."
            style={{ width: "100%", background: c.inputBg, border: `1px solid ${c.border}`, borderRadius: "50px", padding: "10px 16px 10px 42px", color: c.text, outline: "none", fontSize: "14px", boxSizing: "border-box" }} />
        </div>

        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          {/* Dark/Light Toggle */}
          <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
            onClick={() => setDarkMode(!darkMode)}
            style={{ background: c.hover, border: "none", borderRadius: "50%", width: "38px", height: "38px", cursor: "pointer", fontSize: "18px", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {darkMode ? "☀️" : "🌙"}
          </motion.button>

          {user && (
            <motion.img whileHover={{ scale: 1.12 }} src={user.picture}
              onClick={() => openPortfolio(user.email)}
              style={{ width: "38px", height: "38px", borderRadius: "50%", border: `2px solid ${c.accent}`, cursor: "pointer" }} title="My Portfolio" />
          )}
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.92 }}
            onClick={logout}
            style={{ background: c.hover, color: c.text, border: "none", padding: "8px 16px", borderRadius: "10px", cursor: "pointer", fontWeight: "600", fontSize: "13px" }}>
            Logout
          </motion.button>
        </div>
      </motion.div>

      {/* ── Main Layout ── */}
      <div style={{ display: "flex", maxWidth: "1260px", margin: "0 auto", gap: "30px", padding: "88px 20px 40px" }}>

        {/* Left Sidebar */}
        <motion.div initial={{ x: -80, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 90, damping: 18 }}
          style={{ width: "240px", flexShrink: 0, position: "sticky", top: "90px", height: "fit-content" }}>

          {[{ icon: "🏠", label: "Feed" }, { icon: "🖼️", label: "My Gallery" }, { icon: "🔥", label: "Trending" }, { icon: "⚙️", label: "Settings" }].map((item, i) => (
            <motion.div key={i} whileHover={{ x: 5, backgroundColor: c.hover }} whileTap={{ scale: 0.97 }}
              style={{ padding: "13px 18px", borderRadius: "12px", cursor: "pointer", marginBottom: "4px", display: "flex", alignItems: "center", gap: "10px", background: i === 0 ? c.hover : "transparent", fontWeight: i === 0 ? "700" : "400" }}>
              <span style={{ fontSize: "18px" }}>{item.icon}</span>
              <span style={{ fontSize: "14px" }}>{item.label}</span>
            </motion.div>
          ))}

          {/* Profile Card */}
          {user && (
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
              style={{ marginTop: "24px", background: c.cardBg, borderRadius: "18px", padding: "20px", textAlign: "center", border: `1px solid ${c.border}` }}>
              <img src={user.picture} style={{ width: "62px", borderRadius: "50%", border: `3px solid ${c.accent}` }} />
              <p style={{ fontWeight: "700", margin: "10px 0 2px", fontSize: "14px" }}>{user.displayName}</p>
              <p style={{ color: c.textSec, fontSize: "11px", margin: "0 0 8px" }}>{bio}</p>
              <div style={{ display: "flex", justifyContent: "center", gap: "20px", marginBottom: "14px" }}>
                <div style={{ textAlign: "center" }}>
                  <p style={{ fontWeight: "800", fontSize: "16px", margin: 0, color: c.accent }}>{images.filter(i => i.user_email === user.email).length}</p>
                  <p style={{ fontSize: "10px", color: c.textSec, margin: 0 }}>Posts</p>
                </div>
                <div style={{ textAlign: "center" }}>
                  <p style={{ fontWeight: "800", fontSize: "16px", margin: 0, color: c.accent }}>
                    {images.filter(i => i.user_email === user.email).reduce((s, i) => s + (i.likesCount || 0), 0)}
                  </p>
                  <p style={{ fontSize: "10px", color: c.textSec, margin: 0 }}>Likes</p>
                </div>
              </div>
              <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                onClick={() => { setEditName(user.displayName); setEditBio(bio); setProfileModal(true); }}
                style={{ width: "100%", padding: "8px", borderRadius: "8px", background: c.hover, border: `1px solid ${c.border}`, color: c.text, fontWeight: "600", cursor: "pointer", fontSize: "12px", marginBottom: "8px" }}>
                ✏️ Edit Profile
              </motion.button>
              <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                onClick={() => openPortfolio(user.email)}
                style={{ width: "100%", padding: "9px", borderRadius: "10px", background: c.accent, border: "none", color: "#fff", fontWeight: "700", cursor: "pointer", fontSize: "13px" }}>
                My Portfolio
              </motion.button>
            </motion.div>
          )}
        </motion.div>

        {/* Center Feed */}
        <div style={{ flex: 1, minWidth: 0 }}>

          {/* Category Filter */}
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "20px" }}>
            {categories.map((cat) => (
              <motion.button key={cat} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                onClick={() => setActiveCategory(cat)}
                style={{
                  padding: "7px 16px", borderRadius: "50px", border: `1px solid ${activeCategory === cat ? c.accent : c.border}`,
                  background: activeCategory === cat ? c.accent : c.cardBg,
                  color: activeCategory === cat ? "#fff" : c.textSec,
                  cursor: "pointer", fontWeight: "600", fontSize: "12px", transition: "all 0.2s",
                }}>
                {cat}
              </motion.button>
            ))}
          </div>

          {/* Upload Panel */}
          {!guestMode && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              style={{ background: c.cardBg, padding: "22px", borderRadius: "20px", marginBottom: "28px", border: `1px solid ${c.border}` }}>
              <h3 style={{ color: c.accent, marginBottom: "16px", fontSize: "17px", fontWeight: "800" }}>🎨 Post Your Art</h3>
              <div style={{ display: "flex", gap: "20px", marginBottom: "16px", flexWrap: "wrap" }}>
                <div style={{ flex: "1", minWidth: "180px" }}>
                  <AnimatePresence mode="wait">
                    {previewUrl
                      ? <motion.img key="prev" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                          src={previewUrl} style={{ width: "100%", borderRadius: "14px", border: `1px solid ${c.border}`, filter: `brightness(${brightness}%) grayscale(${grayscale}%) contrast(${contrast}%)` }} />
                      : <motion.div key="ph" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                          style={{ height: "150px", background: c.hover, borderRadius: "14px", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", border: `2px dashed ${c.border}`, color: c.textSec, gap: "8px" }}>
                          <span style={{ fontSize: "30px" }}>🖼️</span>
                          <span style={{ fontSize: "13px" }}>No image selected</span>
                        </motion.div>
                    }
                  </AnimatePresence>
                </div>
                <div style={{ flex: "1", minWidth: "190px", display: "flex", flexDirection: "column", gap: "10px" }}>
                  <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title your masterpiece..."
                    style={{ background: c.inputBg, border: `1px solid ${c.border}`, borderRadius: "10px", padding: "10px 14px", color: c.text, outline: "none", fontSize: "14px" }} />
                  <select value={category} onChange={(e) => setCategory(e.target.value)}
                    style={{ background: c.inputBg, border: `1px solid ${c.border}`, borderRadius: "10px", padding: "10px 14px", color: c.text, outline: "none", fontSize: "14px", cursor: "pointer" }}>
                    {categories.filter(c => c !== "All").map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                  {[{ label: "Brightness", val: brightness, set: setBrightness, min: 50, max: 200 },
                    { label: "Contrast", val: contrast, set: setContrast, min: 50, max: 200 },
                    { label: "Grayscale", val: grayscale, set: setGrayscale, min: 0, max: 100 }
                  ].map(({ label, val, set, min, max }) => (
                    <div key={label}>
                      <label style={{ fontSize: "11px", color: c.textSec }}>{label}: {val}%</label>
                      <input type="range" min={min} max={max} value={val} onChange={(e) => set(Number(e.target.value))} style={{ width: "100%", accentColor: c.accent }} />
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", borderTop: `1px solid ${c.border}`, paddingTop: "14px", alignItems: "center" }}>
                <motion.label whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                  style={{ cursor: "pointer", color: c.textSec, background: c.hover, padding: "9px 16px", borderRadius: "10px", fontSize: "14px", fontWeight: "600" }}>
                  📷 {file ? "Change Art" : "Add Art"}
                  <input type="file" onChange={handleFileChange} style={{ display: "none" }} accept="image/*" />
                </motion.label>
                <motion.button whileHover={{ scale: 1.05, boxShadow: `0 6px 20px ${c.accent}55` }} whileTap={{ scale: 0.95 }}
                  onClick={handleUpload} disabled={uploading}
                  style={{ background: uploading ? "#555" : c.accent, color: "#fff", border: "none", padding: "10px 26px", borderRadius: "10px", fontWeight: "800", cursor: uploading ? "not-allowed" : "pointer", fontSize: "14px" }}>
                  {uploading ? <motion.span animate={{ opacity: [1, 0.4, 1] }} transition={{ duration: 1, repeat: Infinity }}>Posting...</motion.span> : "Post Art 🚀"}
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* Feed */}
          {loading
            ? [1, 2, 3].map((k) => <SkeletonCard key={k} c={c} />)
            : (
              <AnimatePresence>
                {filteredImages.length === 0
                  ? <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ textAlign: "center", color: c.textSec, padding: "60px 0" }}>
                      <div style={{ fontSize: "48px", marginBottom: "16px" }}>🔍</div>
                      <p>No results found</p>
                    </motion.div>
                  : filteredImages.map((img) => (
                    <motion.div key={img.id} variants={fadeInUp} initial="hidden" animate="visible" exit="exit" layout
                      style={{ background: c.cardBg, borderRadius: "22px", marginBottom: "28px", overflow: "hidden", border: `1px solid ${c.border}` }}>

                      {/* Card Header */}
                      <div style={{ padding: "14px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <motion.div whileHover={{ x: 3 }} onClick={() => openPortfolio(img.user_email)} style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "10px" }}>
                          {img.artist_pic && <img src={img.artist_pic} style={{ width: "38px", height: "38px", borderRadius: "50%", objectFit: "cover", border: `2px solid ${c.accent}` }} />}
                          <div>
                            <span style={{ fontWeight: "700", display: "block", color: c.accent, fontSize: "14px" }}>{img.artist_name || "Artist"}</span>
                            <span style={{ fontSize: "11px", color: c.textSec }}>📱 {img.device_name} · {img.category || "General"}</span>
                          </div>
                        </motion.div>
                        {!guestMode && user?.email === img.user_email && (
                          <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                            onClick={() => handleDelete(img.id)} disabled={deletingId === img.id}
                            style={{ background: "rgba(255,77,77,0.12)", border: "1px solid rgba(255,77,77,0.3)", borderRadius: "10px", padding: "6px 12px", cursor: "pointer", fontSize: "14px", color: c.danger, display: "flex", alignItems: "center", gap: "5px" }}>
                            {deletingId === img.id
                              ? <motion.span animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}>⏳</motion.span>
                              : <><span>🗑️</span><span style={{ fontSize: "12px", fontWeight: "600" }}>Delete</span></>}
                          </motion.button>
                        )}
                      </div>

                      {/* Image */}
                      <motion.img whileHover={{ scale: 1.01 }} transition={{ duration: 0.3 }}
                        src={img.imageUrl} onClick={() => setSelectedImg(img.imageUrl)}
                        style={{ width: "100%", maxHeight: guestMode ? "260px" : "580px", objectFit: "cover", cursor: "zoom-in", display: "block" }} />

                      {/* Footer */}
                      <div style={{ padding: "16px 20px" }}>
                        <h4 style={{ fontSize: "1rem", margin: "0 0 12px", fontWeight: "700" }}>{img.title}</h4>

                        <div style={{ display: "flex", gap: "10px", marginBottom: "14px" }}>
                          {!guestMode ? (
                            <>
                              {/* ❤️ Like with animation */}
                              <motion.button
                                variants={heartPop} initial="rest"
                                animate={likingId === img.id ? "pop" : "rest"}
                                whileTap={{ scale: 0.85 }}
                                onClick={() => handleLike(img.id)}
                                style={{
                                  background: likedPosts.has(img.id) ? "rgba(255,77,77,0.2)" : "rgba(255,77,77,0.08)",
                                  border: `1px solid ${likedPosts.has(img.id) ? c.danger : "rgba(255,77,77,0.25)"}`,
                                  color: c.danger, cursor: "pointer", padding: "8px 14px", borderRadius: "10px",
                                  fontWeight: "700", fontSize: "13px", display: "flex", alignItems: "center", gap: "6px",
                                }}>
                                {likedPosts.has(img.id) ? "❤️" : "🤍"} {img.likesCount || 0}
                              </motion.button>

                              {/* 💬 Comment toggle */}
                              <motion.button whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.9 }}
                                onClick={() => setOpenComments((prev) => ({ ...prev, [img.id]: !prev[img.id] }))}
                                style={{ background: "rgba(255,255,255,0.05)", border: `1px solid ${c.border}`, color: c.textSec, cursor: "pointer", padding: "8px 14px", borderRadius: "10px", fontWeight: "600", fontSize: "13px", display: "flex", alignItems: "center", gap: "6px" }}>
                                💬 {img.comments?.length || 0}
                              </motion.button>

                              {/* ⬇️ Download */}
                              <motion.a whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.9 }}
                                href={img.imageUrl} download target="_blank" rel="noreferrer"
                                style={{ background: `rgba(45,136,255,0.1)`, border: `1px solid rgba(45,136,255,0.25)`, color: c.accent, padding: "8px 14px", borderRadius: "10px", fontWeight: "600", fontSize: "13px", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "5px" }}>
                                ⬇️ Download
                              </motion.a>
                            </>
                          ) : (
                            <p style={{ color: c.textSec, fontSize: "13px", margin: 0 }}>🔒 Login to interact · ❤️ {img.likesCount || 0}</p>
                          )}
                        </div>

                        {/* 💬 Comment Section */}
                        <AnimatePresence>
                          {openComments[img.id] && (
                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }}
                              style={{ overflow: "hidden", borderTop: `1px solid ${c.border}`, paddingTop: "14px" }}>

                              {/* Comments list */}
                              <div style={{ marginBottom: "12px", maxHeight: "200px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "8px" }}>
                                {img.comments && img.comments.length > 0
                                  ? img.comments.map((cm, i) => (
                                    <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                                      style={{ background: c.hover, borderRadius: "10px", padding: "10px 14px" }}>
                                      <span style={{ fontWeight: "700", fontSize: "12px", color: c.accent }}>{cm.user}</span>
                                      <p style={{ margin: "4px 0 0", fontSize: "13px", color: c.text }}>{cm.text}</p>
                                    </motion.div>
                                  ))
                                  : <p style={{ fontSize: "13px", color: c.textSec, textAlign: "center", margin: "8px 0" }}>No comments yet. Be first! 👋</p>
                                }
                              </div>

                              {/* Comment input */}
                              {!guestMode && (
                                <div style={{ display: "flex", gap: "8px" }}>
                                  <input
                                    value={commentInputs[img.id] || ""}
                                    onChange={(e) => setCommentInputs((prev) => ({ ...prev, [img.id]: e.target.value }))}
                                    onKeyDown={(e) => e.key === "Enter" && handleComment(img.id)}
                                    placeholder="Write a comment..."
                                    style={{ flex: 1, background: c.inputBg, border: `1px solid ${c.border}`, borderRadius: "10px", padding: "9px 14px", color: c.text, outline: "none", fontSize: "13px" }}
                                  />
                                  <motion.button whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.92 }}
                                    onClick={() => handleComment(img.id)}
                                    style={{ background: c.accent, color: "#fff", border: "none", borderRadius: "10px", padding: "9px 16px", cursor: "pointer", fontWeight: "700", fontSize: "13px" }}>
                                    Send
                                  </motion.button>
                                </div>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  ))
                }
              </AnimatePresence>
            )
          }
        </div>
      </div>
    </div>
  );
}
import { useState, useEffect, useCallback } from "react";

// ==============================================================================
// CONFIGURATION: PASTE YOUR APP SCRIPT WEB APP URL HERE
// ==============================================================================
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyyIe2O-zXZ4ogWxqZ7EdiU9G560etqzpkN6LSI4wPBGPU8aI4u1J1AvL99sXRbMIjX8g/exec";

import "./styles/global.css";
import { LOGO_URL } from "./data/logo.js";
import { POSTS } from "./data/posts.js";
import { GALLERY, HERO_PHOTO, KIST_PHOTOS, LECTURE_PHOTOS } from "./data/gallery.js";
import POSTER_2021 from "./assets/events/nwmlds2021-poster.jpg";
import POSTER_2019 from "./assets/events/nwmlds2019-poster.jpg";
import { EVENTS, TEAM, STATS, MISSION_ITEMS, TIMELINE, TIMELINE_COLORS } from "./data/siteData.js";

const ACADEMY_URL = "https://mountech.com.np/";
const FACEBOOK_URL = "https://www.facebook.com/groups/217595548832685";

// ─── Logo Component ───────────────────────────────────────────────────────────
function Logo({ size = 36 }) {
  if (LOGO_URL) {
    const w = Math.round(size * 2.2);
    const h = Math.round(size * 0.72);
    return (
      <img
        src={LOGO_URL}
        alt="MLDSN Nepal"
        style={{ width: w, height: h, objectFit: "contain", flexShrink: 0, borderRadius: 3 }}
      />
    );
  }
  return (
    <div style={{
      width: size, height: size, borderRadius: 8, flexShrink: 0,
      background: "linear-gradient(135deg,var(--accent),var(--accent2))",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "var(--ff-body)", fontWeight: 700,
      fontSize: Math.round(size * 0.36), color: "#fff", letterSpacing: ".04em",
    }}>ML</div>
  );
}

// ─── Shared UI Elements ───────────────────────────────────────────────────────
function Tag({ children, color = "var(--accent)" }) {
  return (
    <span style={{
      display: "inline-block", padding: "2px 10px", borderRadius: 4,
      fontSize: 12, fontFamily: "var(--ff-mono)", letterSpacing: ".08em",
      fontWeight: 500, textTransform: "uppercase",
      background: `${color}18`, border: `1px solid ${color}44`, color,
    }}>
      {children}
    </span>
  );
}

// Section label module element
function SectionLabel({ children }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
      <div style={{ width: 24, height: 1, background: "var(--accent)" }} />
      <span style={{ fontFamily: "var(--ff-mono)", fontSize: 12, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--accent)" }}>
        {children}
      </span>
    </div>
  );
}

function Btn({ children, href, onClick, primary, small, type = "button", disabled, style: extra = {} }) {
  const base = {
    display: "inline-block", borderRadius: 10, fontWeight: 600, transition: "all .2s",
    fontSize: small ? 13 : 15, padding: small ? "8px 18px" : "13px 28px",
    cursor: "pointer", border: "none", fontFamily: "var(--ff-body)", textDecoration: "none",
    textAlign: "center",
    ...(primary
      ? { background: "linear-gradient(135deg,var(--accent),#2563eb)", color: "#fff", boxShadow: "0 8px 32px rgba(79,156,249,0.3)" }
      : { background: "transparent", border: "1px solid var(--border2)", color: "var(--text)" }),
    ...extra,
  };
  const enter = e => { e.currentTarget.style.transform = "translateY(-2px)"; if (primary) e.currentTarget.style.boxShadow = "0 12px 40px rgba(79,156,249,0.45)"; else e.currentTarget.style.borderColor = "rgba(79,156,249,0.4)"; };
  const leave = e => { e.currentTarget.style.transform = "none"; if (primary) e.currentTarget.style.boxShadow = "0 8px 32px rgba(79,156,249,0.3)"; else e.currentTarget.style.borderColor = "var(--border2)"; };
  if (href) return <a href={href} target="_blank" rel="noreferrer" style={base} onMouseEnter={enter} onMouseLeave={leave}>{children}</a>;
  return <button type={type} disabled={disabled} onClick={onClick} style={disabled ? { ...base, opacity: .6, cursor: "wait" } : base} onMouseEnter={enter} onMouseLeave={leave}>{children}</button>;
}

// ─── Navbar ───────────────────────────────────────────────────────────────────
function Navbar({ page, navigate }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", h);
    return () => window.removeEventListener("scroll", h);
  }, []);

  const scrollToSection = useCallback((id) => {
    if (page === "home") {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    } else {
      navigate("home");
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
  }, [page, navigate]);

  const links = [
    { label: "Home",    action: () => { navigate("home"); window.scrollTo({ top: 0, behavior: "smooth" }); } },
    { label: "About",   action: () => scrollToSection("about") },
    { label: "Mission", action: () => scrollToSection("mission") },
    { label: "Team",    action: () => navigate("team") },
    { label: "Events",  action: () => navigate("events") },
    { label: "Blog",    action: () => navigate("blog") },
    { label: "Contact", action: () => scrollToSection("contact") },
  ];

  return (
    <nav style={{
      position: "fixed", top: 0, left: 0, right: 0, zIndex: 200, height: 64,
      padding: "0 clamp(16px,4vw,60px)", display: "flex", alignItems: "center", justifyContent: "space-between",
      background: scrolled ? "rgba(8,12,16,0.95)" : "transparent",
      backdropFilter: scrolled ? "blur(20px)" : "none",
      borderBottom: scrolled ? "1px solid var(--border)" : "1px solid transparent",
      transition: "all .3s ease",
    }}>
      <button onClick={() => { navigate("home"); window.scrollTo({ top: 0, behavior: "smooth" }); }}
        style={{ background: "none", border: "none", display: "flex", alignItems: "center", gap: 10, padding: 0, flexShrink: 0, cursor: "pointer" }} >
        <Logo size={36} />
        <div style={{ textAlign: "left" }}>
          <div style={{ fontFamily: "var(--ff-body)", fontWeight: 600, fontSize: 15, color: "var(--text)", lineHeight: 1.1 }}>MLDSN Nepal</div>
          <div style={{ fontSize: 12, color: "var(--muted)", letterSpacing: ".05em" }}>ML & Data Science Network</div>
        </div>
      </button>

      <div className="desktop-nav" style={{ display: "flex", gap: 2, alignItems: "center" }}>
        {links.map(l => (
          <button key={l.label} onClick={l.action}
            style={{ padding: "7px 14px", borderRadius: 6, fontSize: 13, fontWeight: 500, border: "none", fontFamily: "var(--ff-body)", transition: "color .2s", cursor: "pointer",
              background: (page === l.label.toLowerCase() || (l.label === "Home" && page === "research-career")) ? "rgba(79,156,249,0.08)" : "transparent",
              color:      (page === l.label.toLowerCase() || (l.label === "Home" && page === "research-career")) ? "var(--accent)" : "var(--sub)",
            }}
            onMouseEnter={e => e.currentTarget.style.color = "var(--text)"}
            onMouseLeave={e => e.currentTarget.style.color = (page === l.label.toLowerCase()) ? "var(--accent)" : "var(--sub)"}
          >{l.label}</button>
        ))}
        <Btn onClick={() => navigate("join")} primary small style={{ marginLeft: 8 }}>Join Network</Btn>
      </div>

      <button className="hamburger" onClick={() => setMenuOpen(v => !v)}
        style={{ background: "none", border: "none", color: "var(--text)", fontSize: 24, padding: "6px 8px", lineHeight: 1, cursor: "pointer" }}>
        {menuOpen ? "✕" : "☰"}
      </button>

      {menuOpen && (
        <div style={{ position: "fixed", top: 64, left: 0, right: 0, bottom: 0, background: "rgba(8,12,16,0.98)", backdropFilter: "blur(20px)", padding: "20px 24px 40px", display: "flex", flexDirection: "column", zIndex: 199, overflowY: "auto" }}>
          {links.map(l => (
            <button key={l.label} onClick={() => { l.action(); setMenuOpen(false); }}
              style={{ padding: "16px 0", fontSize: 17, fontFamily: "var(--ff-body)", fontWeight: 600, color: "var(--text)", background: "none", border: "none", borderBottom: "1px solid var(--border)", textAlign: "left", cursor: "pointer" }}>
              {l.label}
            </button>
          ))}
          <div style={{ marginTop: 28 }}>
            <Btn onClick={() => { navigate("join"); setMenuOpen(false); }} primary style={{ width: "100%", display: "block", textAlign: "center" }}>
              Join Network — It's Free
            </Btn>
          </div>
        </div>
      )}
    </nav>
  );
}

// ─── Hero ─────────────────────────────────────────────────────────────────────
function Hero({ navigate }) {
  return (
    <section id="home" className="mountain-grid sec" style={{ minHeight: "100vh", display: "flex", alignItems: "center", padding: "120px clamp(16px,6vw,80px) 80px", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", top: "15%", right: "8%", width: 480, height: 480, borderRadius: "50%", background: "radial-gradient(circle,rgba(79,156,249,0.09) 0%,transparent 70%)", animation: "drift 12s ease-in-out infinite", pointerEvents: "none" }} />
      <div style={{ position: "absolute", bottom: "10%", left: "5%", width: 320, height: 320, borderRadius: "50%", background: "radial-gradient(circle,rgba(167,139,250,0.07) 0%,transparent 70%)", animation: "drift 16s ease-in-out infinite reverse", pointerEvents: "none" }} />
      <svg style={{ position: "absolute", bottom: 0, left: 0, width: "100%", opacity: .04, pointerEvents: "none" }} viewBox="0 0 1440 220" preserveAspectRatio="none">
        <polygon points="0,220 180,80 320,160 480,40 620,130 760,20 900,110 1080,50 1260,120 1440,60 1440,220" fill="white" />
      </svg>
      <div className="hero-grid" style={{ maxWidth: 1200, margin: "0 auto", position: "relative", zIndex: 1, width: "100%" }}>
        <div>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 8, marginBottom: 28, padding: "6px 14px", borderRadius: 20, background: "rgba(79,156,249,0.08)", border: "1px solid rgba(79,156,249,0.25)", animation: "fade-up .5s ease both" }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--green)", animation: "pulse-dot 2s ease-in-out infinite", flexShrink: 0 }} />
          <span style={{ fontFamily: "var(--ff-mono)", fontSize: 12, letterSpacing: ".12em", color: "var(--accent)", textTransform: "uppercase" }}>Est. 2018 · Kathmandu, Nepal</span>
        </div>
        <h1 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "clamp(1.9rem,5vw,3.8rem)", lineHeight: 1.15, letterSpacing: "-0.02em", marginBottom: 24, animation: "fade-up .6s .1s ease both" }}>
          Machine Learning &{" "}
          <span style={{ background: "linear-gradient(90deg,var(--accent),var(--accent2))", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Data Science</span>
          {" "}Network Nepal
        </h1>
        <p style={{ fontSize: "clamp(.95rem,1.8vw,1.15rem)", color: "var(--sub)", maxWidth: 620, lineHeight: 1.75, marginBottom: 40, animation: "fade-up .6s .2s ease both" }}>
          A non-profit community dedicated to advancing AI, machine learning and data science in Nepal — through education, research, networking and rural digital inclusion.
        </p>
        <div className="hero-ctas" style={{ display: "flex", gap: 12, flexWrap: "wrap", animation: "fade-up .6s .3s ease both" }}>
          <Btn onClick={() => navigate("join")} primary style={{ flex: "1 1 auto", minWidth: 160 }}>Become a Member</Btn>
          <Btn onClick={() => document.getElementById("about")?.scrollIntoView({ behavior: "smooth" })} style={{ flex: "1 1 auto", minWidth: 140 }}>Learn More ↓</Btn>
        </div>
        </div>
        <figure style={{ animation: "fade-up .6s .2s ease both" }}>
          <img src={HERO_PHOTO.src} alt={HERO_PHOTO.alt} width="960" height="720" style={{ display: "block", width: "100%", height: "auto", borderRadius: 20, border: "1px solid var(--border2)", boxShadow: "0 24px 60px rgba(0,0,0,0.5)" }} />
          <figcaption style={{ color: "var(--muted)", fontSize: ".85rem", marginTop: 10 }}>National Workshop at KIST College, Kathmandu</figcaption>
        </figure>
      </div>
    </section>
  );
}

// ─── Stats Ticker ─────────────────────────────────────────────────────────────
function StatsTicker() {
  return (
    <div style={{ borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)", background: "var(--surface)", padding: "0 clamp(16px,5vw,60px)" }}>
      <div className="stats-grid" style={{ maxWidth: 1100, margin: "0 auto", display: "grid" }}>
        {STATS.map((s, i) => (
          <div key={i} className="stat-cell" style={{ padding: "24px 16px", textAlign: "center" }}>
            <div style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "clamp(1.5rem,2.8vw,2.2rem)", letterSpacing: "-0.02em", color: i % 2 === 0 ? "var(--accent)" : "var(--accent2)", lineHeight: 1 }}>
              {s.value}<span style={{ fontSize: "60%" }}>{s.suffix}</span>
            </div>
            <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 6, letterSpacing: ".04em" }}>{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── In-person Photos ─────────────────────────────────────────────────────────
function KistPhotos() {
  return (
    <section className="sec" style={{ padding: "80px clamp(16px,6vw,80px) 0" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <SectionLabel>In Person</SectionLabel>
        <h2 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "clamp(1.45rem,2.4vw,2.1rem)", marginBottom: 28 }}>Learning together</h2>
        <div className="lecture-row">
          {LECTURE_PHOTOS.map(p => (
            <img key={p.src} src={p.src} alt={p.alt} width="1200" height="556" loading="lazy" style={{ display: "block", width: "100%", height: "auto", borderRadius: 14, border: "1px solid var(--border)" }} />
          ))}
        </div>
        <div className="photo-row">
          {KIST_PHOTOS.map(p => (
            <img key={p.src} src={p.src} alt={p.alt} width="960" height="720" loading="lazy" style={{ display: "block", width: "100%", height: "auto", borderRadius: 14, border: "1px solid var(--border)" }} />
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Workshop Gallery ─────────────────────────────────────────────────────────
function Gallery({ full = false }) {
  return (
    <section className="sec" style={{ padding: "80px clamp(16px,6vw,80px) 0" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <SectionLabel>National Workshop 2021</SectionLabel>
        <h2 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "clamp(1.45rem,2.4vw,2.1rem)", marginBottom: 28 }}>From the talks</h2>
        <img src={POSTER_2021} width="1400" height="788" loading="lazy"
          alt="Poster for the 4th National Workshop on Machine Learning and Data Science, 15–19 September 2021, online. Keynote speakers: Prof. Dr. Danda B. Rawat, Prof. Dr. Manish Pokharel, Dr. Sameer Maskey and Prof. Dr. Shashidhar Ram Joshi."
          style={{ display: "block", width: "100%", height: "auto", borderRadius: 16, border: "1px solid var(--border)", marginBottom: 24 }} />
        <div className="gallery-grid">
          {(full ? GALLERY : GALLERY.slice(0, 4)).map(g => (
            <figure key={g.name} style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 16, overflow: "hidden" }}>
              {g.src ? (
                <img src={g.src} alt={g.name} width="960" height="540" loading="lazy" style={{ display: "block", width: "100%", height: "auto" }} />
              ) : (
                <div aria-hidden="true" style={{ aspectRatio: "16 / 9", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: "2rem", color: "var(--accent)", borderBottom: "1px solid var(--border)" }}>{g.initials}</div>
              )}
              <figcaption style={{ padding: "14px 18px" }}>
                <div style={{ fontWeight: 600 }}>{g.name}</div>
                <div style={{ color: "var(--sub)", fontSize: ".85rem" }}>{g.note}</div>
              </figcaption>
            </figure>
          ))}
        </div>
        {full && (
          <div style={{ marginTop: 56 }}>
            <SectionLabel>National Workshop 2019</SectionLabel>
            <img src={POSTER_2019} width="1600" height="800" loading="lazy"
              alt="Poster for the 2nd National Workshop on Machine Learning and Data Science, 10–14 July 2019, KIST College, Kathmandu, showing instructors, guest speakers and topics."
              style={{ display: "block", width: "100%", height: "auto", borderRadius: 16, border: "1px solid var(--border)", marginTop: 20 }} />
          </div>
        )}
      </div>
    </section>
  );
}

// ─── About ────────────────────────────────────────────────────────────────────
function About({ navigate }) {
  return (
    <section id="about" className="sec" style={{ padding: "100px clamp(16px,6vw,80px)" }}>
      <div className="about-grid" style={{ maxWidth: 1100, margin: "0 auto", display: "grid", gap: "clamp(32px,6vw,80px)", alignItems: "center" }}>
        <div>
          <SectionLabel>Who We Are</SectionLabel>
          <h2 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "clamp(1.45rem,2.4vw,2.1rem)", lineHeight: 1.25, letterSpacing: "-0.02em", marginBottom: 20 }}>
            Nepal's leading community for <span style={{ color: "var(--accent)" }}>AI & Data Science</span>
          </h2>
          <p style={{ color: "var(--sub)", lineHeight: 1.8, marginBottom: 16, fontSize: ".97rem" }}>
            Though machine learning and artificial intelligence existed from the 1960s, data science wasn't widely known until 2012. Within a decade it became one of the most demanded skillsets in industry and academia worldwide.
          </p>
          <p style={{ color: "var(--sub)", lineHeight: 1.8, fontSize: ".97rem" }}>
            Understanding this growing demand, we founded MLDSN Nepal in 2018 — a non-profit community where students, entrepreneurs, researchers and digital experts share knowledge, organise events, write blogs and collectively advance the field across Nepal.
          </p>
        </div>
        <div style={{ position: "relative", width: "100%" }}>
          <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 20, padding: "28px clamp(16px,4vw,24px)", position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: "linear-gradient(90deg,var(--accent),var(--accent2))" }} />
            <div style={{ fontFamily: "var(--ff-mono)", fontSize: 12, color: "var(--muted)", marginBottom: 20, letterSpacing: ".08em" }}>// community.profile</div>
            {[["Founded","2018"],["Type","Non-Profit Community"],["Focus","ML · DS · AI"],["Location","Nepal (Global Network)"],["Contact","aimldsn@gmail.com"]].map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "10px 0", borderBottom: "1px solid var(--border)", fontSize: ".9rem", gap: 12 }}>
                <span style={{ color: "var(--muted)", fontFamily: "var(--ff-mono)", fontSize: 12, flexShrink: 0 }}>{k}</span>
                <span style={{ color: "var(--text)", fontWeight: 500, textAlign: "right", wordBreak: "break-all" }}>{v}</span>
              </div>
            ))}
            <div style={{ marginTop: 20, display: "flex", gap: 10, flexWrap: "wrap" }}>
              <a href={FACEBOOK_URL} target="_blank" rel="noreferrer"
                style={{ flex: "1 1 130px", padding: "12px 8px", borderRadius: 8, textAlign: "center", background: "rgba(79,156,249,0.08)", border: "1px solid rgba(79,156,249,0.2)", color: "var(--accent)", fontSize: 13, fontWeight: 600, transition: "opacity .2s", textDecoration: "none" }}
                onMouseEnter={e => e.currentTarget.style.opacity = ".75"}
                onMouseLeave={e => e.currentTarget.style.opacity = "1"}>Facebook Group</a>
              <button onClick={() => navigate("research-career")}
                style={{ flex: "1 1 130px", padding: "12px 8px", borderRadius: 8, textAlign: "center", background: "rgba(167,139,250,0.08)", border: "1px solid rgba(167,139,250,0.2)", color: "var(--accent2)", fontSize: 13, fontWeight: 600, transition: "opacity .2s", cursor: "pointer", fontFamily: "var(--ff-body)" }}
                onMouseEnter={e => e.currentTarget.style.opacity = ".75"}
                onMouseLeave={e => e.currentTarget.style.opacity = "1"}>Research & Career</button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Mission ──────────────────────────────────────────────────────────────────
function Mission() {
  const accents = ["rgba(79,156,249,.15)","rgba(167,139,250,.15)","rgba(52,211,153,.15)","rgba(251,146,60,.15)"];
  const borders = ["rgba(79,156,249,.25)","rgba(167,139,250,.25)","rgba(52,211,153,.25)","rgba(251,146,60,.25)"];
  const colors  = ["var(--accent)","var(--accent2)","var(--green)","var(--orange)"];
  return (
    <section id="mission" className="sec" style={{ padding: "100px clamp(16px,6vw,80px)", background: "var(--surface)", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <SectionLabel>Our Mission</SectionLabel>
        <h2 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "clamp(1.45rem,2.4vw,2.1rem)", lineHeight: 1.25, letterSpacing: "-0.02em", marginBottom: 40, maxWidth: 480 }}>
          Connecting Minds, Empowering Nepal Through AI, ML and DS
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(250px,1fr))", gap: 16 }}>
          {MISSION_ITEMS.map((item, i) => (
            <div key={i} style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 16, padding: "24px 20px", transition: "border-color .25s,transform .25s" }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(79,156,249,0.35)"; e.currentTarget.style.transform = "translateY(-4px)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.transform = "none"; }}>
              <div style={{ width: 44, height: 44, borderRadius: 10, marginBottom: 16, background: `linear-gradient(135deg,${accents[i % accents.length]},transparent)`, border: `1px solid ${borders[i % borders.length]}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, color: colors[i % colors.length] }}>{item.icon}</div>
              <h3 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "1.05rem", marginBottom: 10 }}>{item.title}</h3>
              <p style={{ color: "var(--sub)", fontSize: ".88rem", lineHeight: 1.7 }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── History ──────────────────────────────────────────────────────────────────
function History() {
  return (
    <section className="sec" style={{ padding: "100px clamp(16px,6vw,80px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <SectionLabel>A Bit of History</SectionLabel>
        <h2 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "clamp(1.45rem,2.4vw,2.1rem)", lineHeight: 1.25, letterSpacing: "-0.02em", marginBottom: 48 }}>Our journey since 2018</h2>
        <div style={{ position: "relative" }}>
          <div style={{ position: "absolute", left: 12, top: 0, bottom: 0, width: 1, background: "linear-gradient(180deg,var(--accent),var(--accent2),transparent)" }} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            {TIMELINE.map((item, i) => (
              <div key={i} style={{ display: "flex", gap: "clamp(12px,3vw,24px)", paddingBottom: i < TIMELINE.length - 1 ? 40 : 0 }}>
                <div style={{ flexShrink: 0 }}>
                  <div style={{ width: 26, height: 26, borderRadius: "50%", background: "var(--bg)", border: `2px solid ${TIMELINE_COLORS[i % TIMELINE_COLORS.length]}`, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", zIndex: 1, left: -1 }}>
                    <div style={{ width: 6, height: 6, borderRadius: "50%", background: TIMELINE_COLORS[i % TIMELINE_COLORS.length] }} />
                  </div>
                </div>
                <div style={{ paddingTop: 2 }}>
                  <Tag color={TIMELINE_COLORS[i % TIMELINE_COLORS.length]}>{item.year}</Tag>
                  <h3 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "1.05rem", margin: "10px 0 8px" }}>{item.title}</h3>
                  <p style={{ color: "var(--sub)", fontSize: ".9rem", lineHeight: 1.75, maxWidth: 560 }}>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Home Events Preview ──────────────────────────────────────────────────────
function HomeEventsPreview({ navigate }) {
  return (
    <section id="events" className="sec" style={{ padding: "100px clamp(16px,6vw,80px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <SectionLabel>Events</SectionLabel>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 40, flexWrap: "wrap", gap: 14 }}>
          <h2 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "clamp(1.45rem,2.4vw,2.1rem)", lineHeight: 1.25, letterSpacing: "-0.02em" }}>News & Events</h2>
          <button onClick={() => navigate("events")}
            style={{ background: "none", padding: "9px 20px", borderRadius: 8, border: "1px solid var(--border2)", color: "var(--sub)", fontSize: 13, fontWeight: 500, transition: "all .2s", whiteSpace: "nowrap", cursor: "pointer" }}
            onMouseEnter={e => { e.currentTarget.style.color = "var(--accent)"; e.currentTarget.style.borderColor = "rgba(79,156,249,0.35)"; }}
            onMouseLeave={e => { e.currentTarget.style.color = "var(--sub)"; e.currentTarget.style.borderColor = "var(--border2)"; }}>All Events →</button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 18 }}>
          {EVENTS.slice(0, 4).map((ev, i) => (
            <div key={i} style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 16, overflow: "hidden", transition: "all .25s" }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = `${ev.accent}44`; e.currentTarget.style.transform = "translateY(-4px)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.transform = "none"; }}>
              <div style={{ height: 4, background: `linear-gradient(90deg,${ev.accent},transparent)` }} />
              <div style={{ padding: "22px 20px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <Tag color={ev.accent}>{ev.type}</Tag>
                  <span style={{ fontFamily: "var(--ff-mono)", fontSize: 12, color: "var(--muted)" }}>{ev.date}</span>
                </div>
                <h3 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "1rem", marginBottom: 10, lineHeight: 1.35 }}>{ev.title}</h3>
                <p style={{ color: "var(--sub)", fontSize: ".87rem", lineHeight: 1.7 }}>{ev.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── DEDICATED FULL EVENTS CHRONOLOGY PAGE (WHOLE CARD LINK UPGRADE) ──────────
function DedicatedEventsPage({ navigate }) {
  useEffect(() => { window.scrollTo({ top: 0, behavior: "smooth" }); }, []);
  return (
    <div style={{ paddingTop: 64 }}>
      <div className="mountain-grid" style={{ padding: "72px clamp(16px,6vw,80px) 64px", position: "relative", overflow: "hidden", borderBottom: "1px solid var(--border)" }}>
        <div style={{ position: "absolute", top: "20%", right: "5%", width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle,rgba(167,139,250,0.06) 0%,transparent 70%)", pointerEvents: "none" }} />
        <div style={{ maxWidth: 1100, margin: "0 auto", position: "relative" }}>
          <SectionLabel>Events</SectionLabel>
          <h1 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "clamp(1.8rem,4vw,3.2rem)", lineHeight: 1.15, letterSpacing: "-0.02em", marginBottom: 16 }}>
            News & <span style={{ background: "linear-gradient(90deg,var(--accent2),var(--accent))", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Events</span>
          </h1>
          <p style={{ color: "var(--sub)", fontSize: "1rem", maxWidth: 560, lineHeight: 1.75 }}>
            Our national workshops, symposiums and webinars since 2018, many of them organised with MounTech Solution.
          </p>
        </div>
      </div>
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "56px clamp(16px,6vw,80px) 80px" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {EVENTS.map((ev, i) => (
            <a key={i}
              href={ev.url || undefined}
              target="_blank" 
              rel="noreferrer"
              style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 18, padding: "28px clamp(18px,4vw,32px)", transition: "all .25s", display: "block", textDecoration: "none", cursor: ev.url ? "pointer" : "default" }}
              className="event-row-card"
              onMouseEnter={e => { e.currentTarget.style.borderColor = `${ev.accent}55`; e.currentTarget.style.boxShadow = "0 12px 40px rgba(0,0,0,0.3)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.boxShadow = "none"; }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12, flexWrap: "wrap" }}>
                  <Tag color={ev.accent}>{ev.type}</Tag>
                  <span style={{ fontFamily: "var(--ff-mono)", fontSize: 12, fontWeight: 600, color: "var(--text)" }}>{ev.date}{ev.location ? ` · ${ev.location}` : ""}</span>
                </div>
                <h3 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "clamp(1.1rem,1.8vw,1.35rem)", lineHeight: 1.3, marginBottom: 10, color: "var(--text)", display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  {ev.title} 
                  {ev.url && <span style={{ fontSize: "85%", color: ev.accent, opacity: 0.8 }}>↗</span>}
                </h3>
                <p style={{ color: "var(--sub)", fontSize: ".92rem", lineHeight: 1.7, maxWidth: 780, margin: 0 }}>{ev.desc}</p>
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Dedicated Team Page ──────────────────────────────────────────────────────
function DedicatedTeamPage() {
  useEffect(() => { window.scrollTo({ top: 0, behavior: "smooth" }); }, []);

  return (
    <div style={{ paddingTop: 64 }}>
      <div className="mountain-grid" style={{ padding: "72px clamp(16px,6vw,80px) 64px", position: "relative", overflow: "hidden", borderBottom: "1px solid var(--border)" }}>
        <div style={{ position: "absolute", bottom: "-10%", left: "10%", width: 440, height: 440, borderRadius: "50%", background: "radial-gradient(circle,rgba(79,156,249,0.08) 0%,transparent 70%)", pointerEvents: "none" }} />
        <div style={{ maxWidth: 1100, margin: "0 auto", position: "relative" }}>
          <SectionLabel>Team</SectionLabel>
          <h1 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "clamp(1.8rem,4vw,3.2rem)", lineHeight: 1.15, letterSpacing: "-0.02em", marginBottom: 16 }}>
            Meet the <span style={{ background: "linear-gradient(90deg,var(--accent),var(--accent2))", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Core Team</span>
          </h1>
          <p style={{ color: "var(--sub)", fontSize: "1.02rem", maxWidth: 640, lineHeight: 1.8 }}>
            We are volunteers: researchers, lecturers and engineers in Nepal and abroad. We run workshops, share what we know and help newcomers get started.
          </p>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "48px clamp(16px,6vw,80px) 100px" }}>
        
        <div style={{ marginBottom: 40 }}>
          <div style={{ fontSize: 12, fontFamily: "var(--ff-mono)", color: "var(--muted)", letterSpacing: ".1em", textTransform: "uppercase", marginBottom: 20 }}>Core members</div>
          <div className="team-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(240px,1fr))", gap: 20 }}>
            {TEAM.map((m, i) => (
              <a key={i} href={m.url || "#"} target="_blank" rel="noreferrer"
                style={{ display: "flex", flexDirection: "column", background: "var(--card)", border: "1px solid var(--border)", borderRadius: 20, overflow: "hidden", transition: "all .25s", textDecoration: "none" }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = `${m.color}50`; e.currentTarget.style.transform = "translateY(-4px)"; e.currentTarget.style.boxShadow = `0 16px 36px ${m.color}12`; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "none"; }}>
                
                <div style={{
                  width: "100%", height: 130,
                  background: `linear-gradient(135deg, ${m.color}15 0%, rgba(15,23,42,0.8) 100%)`,
                  borderBottom: "1px solid var(--border)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  position: "relative", overflow: "hidden"
                }}>
                  <div style={{ position: "absolute", width: "150%", height: "150%", border: "1px solid rgba(255,255,255,0.02)", transform: "rotate(45deg)" }} />
                  {m.photo ? (
                    <img src={m.photo} alt={m.name} width="104" height="104" loading="lazy"
                      style={{ borderRadius: "50%", objectFit: "cover", border: `2px solid ${m.color}66`, zIndex: 1 }} />
                  ) : (
                  <div style={{
                    width: 72, height: 72, borderRadius: "50%",
                    background: `linear-gradient(135deg, ${m.color}33, ${m.color}11)`,
                    border: `2px solid ${m.color}66`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontFamily: "var(--ff-body)", fontWeight: 700, fontSize: 20, color: m.color,
                    boxShadow: `0 8px 24px ${m.color}20`, zIndex: 1
                  }}>
                    {m.initials || (m.name ? m.name.split(" ").map(w => w[0]).join("").slice(0,2) : "ML")}
                  </div>
                  )}
                </div>

                <div style={{ padding: "20px 18px", flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "1rem", color: "var(--text)", lineHeight: 1.3, marginBottom: 4 }}>{m.name}</div>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 14, fontWeight: 500 }}>{m.role}</div>
                  </div>
                  <div>
                    <div style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, color: m.color, fontFamily: "var(--ff-mono)", background: `${m.color}12`, border: `1px solid ${m.color}25`, padding: "4px 10px", borderRadius: 6 }}>
                      📍 {m.location || "Nepal"}
                    </div>
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

// ─── Dedicated Research & Career Page ────────────────────────────────────────
function DedicatedResearchCareerPage({ navigate }) {
  useEffect(() => { window.scrollTo({ top: 0, behavior: "smooth" }); }, []);

  const tracks = [
    { title: "Language technology", subtitle: "Nepali NLP", color: "var(--accent)",
      desc: "Datasets, translation and language models for Nepali and other low-resource languages." },
    { title: "Agriculture", subtitle: "Computer vision", color: "var(--green)",
      desc: "Lightweight models that help farmers spot crop disease from phone or drone images." },
    { title: "Rural health", subtitle: "Predictive analytics", color: "var(--accent2)",
      desc: "Data tools that could help health posts track and respond to illness early." }
  ];

  return (
    <div style={{ paddingTop: 64 }}>
      <div className="mountain-grid" style={{ padding: "72px clamp(16px,6vw,80px) 64px", position: "relative", overflow: "hidden", borderBottom: "1px solid var(--border)" }}>
        <div style={{ position: "absolute", top: "-10%", right: "10%", width: 420, height: 420, borderRadius: "50%", background: "radial-gradient(circle,rgba(167,139,250,0.08) 0%,transparent 70%)", pointerEvents: "none" }} />
        <div style={{ maxWidth: 1100, margin: "0 auto", position: "relative" }}>
          <SectionLabel>Research</SectionLabel>
          <h1 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "clamp(1.8rem,4vw,3.2rem)", lineHeight: 1.15, letterSpacing: "-0.02em", marginBottom: 16 }}>
            Research & <span style={{ background: "linear-gradient(90deg,var(--accent2),var(--accent))", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Career Hub</span>
          </h1>
          <p style={{ color: "var(--sub)", fontSize: "1.02rem", maxWidth: 640, lineHeight: 1.8 }}>
            We connect students in Nepal with researchers and professionals at home and abroad, so they can learn, collaborate and build a career.
          </p>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "56px clamp(16px,6vw,80px) 100px" }}>
        
        <div style={{ marginBottom: 64 }}>
          <div style={{ fontSize: 12, fontFamily: "var(--ff-mono)", color: "var(--muted)", letterSpacing: ".1em", textTransform: "uppercase", marginBottom: 24 }}>Research interests</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
            {tracks.map((t, i) => (
              <div key={i} style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 20, padding: 28, position: "relative", overflow: "hidden" }}>
                <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: t.color }} />
                <div style={{ marginBottom: 14 }}>
                  <Tag color={t.color}>{t.subtitle}</Tag>
                </div>
                <h3 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "1.2rem", marginBottom: 10, color: "var(--text)" }}>{t.title}</h3>
                <p style={{ color: "var(--sub)", fontSize: "0.9rem", lineHeight: 1.7, margin: 0 }}>{t.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 20, padding: 28 }}>
          <h3 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "1.2rem", marginBottom: 10 }}>Work with us</h3>
          <p style={{ color: "var(--sub)", lineHeight: 1.7, marginBottom: 20, maxWidth: 640 }}>
            Are you a researcher, student group or company interested in one of these areas? Email us at <a href="mailto:aimldsn@gmail.com" style={{ color: "var(--accent)" }}>aimldsn@gmail.com</a>, or join the network.
          </p>
          <Btn onClick={() => navigate("join")} primary>Join the network</Btn>
        </div>

      </div>
    </div>
  );
}

// ─── Home Blog ────────────────────────────────────────────────────────────────
function HomeBlog({ navigate }) {
  return (
    <section id="blog" className="sec" style={{ padding: "100px clamp(16px,6vw,80px)", background: "var(--surface)", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <SectionLabel>Knowledge Hub</SectionLabel>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 40, flexWrap: "wrap", gap: 14 }}>
          <h2 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "clamp(1.45rem,2.4vw,2.1rem)", lineHeight: 1.25, letterSpacing: "-0.02em" }}>Recent Blog Posts</h2>
          <button onClick={() => navigate("blog")} style={{ padding: "9px 20px", borderRadius: 8, border: "1px solid var(--border2)", color: "var(--sub)", fontSize: 13, fontWeight: 500, transition: "all .2s", background: "none", whiteSpace: "nowrap", cursor: "pointer" }}
            onMouseEnter={e => { e.currentTarget.style.color = "var(--accent)"; e.currentTarget.style.borderColor = "rgba(79,156,249,0.35)"; }}
            onMouseLeave={e => { e.currentTarget.style.color = "var(--sub)"; e.currentTarget.style.borderColor = "var(--border2)"; }}>All Posts →</button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 18 }}>
          {POSTS.slice(0, 4).map((p, i) => (
            <div key={i} onClick={() => navigate("article", p)}
              style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 16, overflow: "hidden", cursor: "pointer", display: "flex", flexDirection: "column", transition: "all .25s" }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = `${p.tagColor}44`; e.currentTarget.style.transform = "translateY(-4px)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.transform = "none"; }}>
              
              <div style={{ width: "100%", height: 140, background: "rgba(255,255,255,0.02)", overflow: "hidden", position: "relative", borderBottom: "1px solid var(--border)" }}>
                {p.heroImage ? (
                  <img src={p.heroImage} alt={p.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  <div style={{ width: "100%", height: "100%", background: `linear-gradient(135deg, ${p.tagColor}15, transparent)`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--ff-mono)", fontSize: 14, color: p.tagColor }}>{p.tag}</div>
                )}
              </div>

              <div style={{ padding: "20px", flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <div>
                  <div style={{ marginBottom: 10 }}><Tag color={p.tagColor}>{p.tag}</Tag></div>
                  <h3 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "1rem", marginBottom: 8, lineHeight: 1.4, color: "var(--text)" }}>{p.title}</h3>
                  <p style={{ color: "var(--sub)", fontSize: ".87rem", lineHeight: 1.6, marginBottom: 16, display: "-webkit-box", WebkitLineClamp: "3", WebkitBoxOrient: "vertical", overflow: "hidden" }}>{p.excerpt}</p>
                </div>
                <span style={{ color: p.tagColor, fontSize: 13, fontWeight: 600 }}>Read post →</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Join CTA ─────────────────────────────────────────────────────────────────
function JoinCTA({ navigate }) {
  return (
    <section className="sec" style={{ padding: "100px clamp(16px,6vw,80px)" }}>
      <div style={{ maxWidth: 780, margin: "0 auto", textAlign: "center", background: "var(--card)", border: "1px solid var(--border)", borderRadius: 24, padding: "clamp(36px,6vw,72px) clamp(16px,5vw,64px)", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 0%,rgba(79,156,249,0.08) 0%,transparent 60%)", pointerEvents: "none" }} />
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: "linear-gradient(90deg,transparent,var(--accent),var(--accent2),transparent)" }} />
        <div style={{ position: "relative", zIndex: 1 }}>
          <Tag>Community</Tag>
          <h2 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "clamp(1.5rem,2.8vw,2.4rem)", margin: "20px 0 16px", lineHeight: 1.2, letterSpacing: "-0.02em" }}>
            Become a Member of<br /><span style={{ color: "var(--accent)" }}>MLDSN Nepal</span>
          </h2>
          <p style={{ color: "var(--sub)", fontSize: ".97rem", lineHeight: 1.75, maxWidth: 480, margin: "0 auto 36px" }}>
            Join the network to receive updates on events, workshops, research opportunities and connect with Nepal's growing ML & DS community.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <Btn onClick={() => navigate("join")} primary style={{ width: "100%", smWidth: "auto" }}>Register Now — It's Free</Btn>
            <Btn href={FACEBOOK_URL} style={{ width: "100%", smWidth: "auto" }}>Facebook Group</Btn>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Footer ───────────────────────────────────────────────────────────────────
function Footer({ navigate }) {
  return (
    <footer id="contact" style={{ background: "var(--surface)", borderTop: "1px solid var(--border)", padding: "56px clamp(16px,6vw,80px) 28px" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <div className="footer-grid" style={{ display: "grid", gap: "clamp(24px,4vw,40px)", marginBottom: 48 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <Logo size={36} />
              <div style={{ fontFamily: "var(--ff-body)", fontWeight: 600, fontSize: 15 }}>MLDSN Nepal</div>
            </div>
            <p style={{ color: "var(--muted)", fontSize: ".87rem", lineHeight: 1.75, maxWidth: 260, marginBottom: 20 }}>A non-profit community advancing machine learning and data science education across Nepal since 2018, working with MounTech Solution.</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <a href="mailto:aimldsn@gmail.com" style={{ color: "var(--sub)", fontSize: ".85rem", transition: "color .2s", textDecoration: "none" }} onMouseEnter={e => e.currentTarget.style.color = "var(--accent)"} onMouseLeave={e => e.currentTarget.style.color = "var(--sub)"}>✉ aimldsn@gmail.com</a>
              <span style={{ color: "var(--sub)", fontSize: ".85rem" }}>📞 +977 9851158281</span>
            </div>
          </div>
          <div>
            <div style={{ fontFamily: "var(--ff-body)", fontWeight: 600, fontSize: ".85rem", marginBottom: 14, color: "var(--text)" }}>Quick Links</div>
            <a href="https://sites.google.com/view/mldsnorg/news-and-events/events/nwmlds-2021" target="_blank" rel="noreferrer" style={{ display: "block", color: "var(--muted)", fontSize: ".85rem", marginBottom: 10, transition: "color .2s", textDecoration: "none" }} onMouseEnter={e => e.currentTarget.style.color = "var(--accent)"} onMouseLeave={e => e.currentTarget.style.color = "var(--muted)"}>NWMLDS 2021</a>
            <a href="https://sites.google.com/view/mldsnorg/news-and-events/events/nwmlds-2020" target="_blank" rel="noreferrer" style={{ display: "block", color: "var(--muted)", fontSize: ".85rem", marginBottom: 10, transition: "color .2s", textDecoration: "none" }} onMouseEnter={e => e.currentTarget.style.color = "var(--accent)"} onMouseLeave={e => e.currentTarget.style.color = "var(--muted)"}>NWMLDS 2020</a>
            <button onClick={() => navigate("research-career")} 
              style={{ display: "block", background: "none", border: "none", padding: 0, color: "var(--muted)", fontSize: ".85rem", marginBottom: 10, transition: "color .2s", cursor: "pointer", textAlign: "left", fontFamily: "var(--ff-body)" }} 
              onMouseEnter={e => e.currentTarget.style.color = "var(--accent)"} 
              onMouseLeave={e => e.currentTarget.style.color = "var(--muted)"}>Research & Career</button>
            <button onClick={() => navigate("join")} style={{ display: "block", background: "none", border: "none", padding: 0, color: "var(--muted)", fontSize: ".85rem", marginBottom: 10, transition: "color .2s", cursor: "pointer" }} onMouseEnter={e => e.currentTarget.style.color = "var(--accent)"} onMouseLeave={e => e.currentTarget.style.color = "var(--muted)"}>Become a Member</button>
          </div>
          <div>
            <div style={{ fontFamily: "var(--ff-body)", fontWeight: 600, fontSize: ".85rem", marginBottom: 14, color: "var(--text)" }}>Recent Blogs</div>
            {POSTS.slice(0, 4).map((p) => (
              <button key={p.id} onClick={() => navigate("article", p)}
                style={{ display: "block", background: "none", border: "none", textAlign: "left", color: "var(--muted)", fontSize: ".83rem", marginBottom: 10, lineHeight: 1.4, transition: "color .2s", cursor: "pointer", padding: 0 }}
                onMouseEnter={e => e.currentTarget.style.color = "var(--accent)"}
                onMouseLeave={e => { e.currentTarget.style.color = "var(--muted)"; }}>{p.title}</button>
            ))}
          </div>
          <div>
            <div style={{ fontFamily: "var(--ff-body)", fontWeight: 600, fontSize: ".85rem", marginBottom: 14, color: "var(--text)" }}>Community</div>
            <a href={FACEBOOK_URL} target="_blank" rel="noreferrer"
              style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", borderRadius: 8, marginBottom: 10, background: "rgba(79,156,249,0.07)", border: "1px solid rgba(79,156,249,0.18)", color: "var(--accent)", fontSize: ".85rem", fontWeight: 600, transition: "all .2s", textDecoration: "none" }}
              onMouseEnter={e => { e.currentTarget.style.background = "rgba(79,156,249,0.15)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "rgba(79,156,249,0.07)"; }}>
              👥 Facebook Group
            </a>
            <a href={ACADEMY_URL} target="_blank" rel="noreferrer"
              style={{ display: "block", padding: "10px 14px", borderRadius: 8, marginBottom: 10, border: "1px solid var(--border2)", color: "var(--text)", fontSize: ".85rem", fontWeight: 600 }}>
              🎓 MounTech Academy
            </a>
            <button onClick={() => navigate("events")}
              style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", borderRadius: 8, marginBottom: 10, background: "rgba(167,139,250,0.07)", border: "1px solid rgba(167,139,250,0.18)", color: "var(--accent2)", fontSize: ".85rem", fontWeight: 600, transition: "all .2s", width: "100%", textDecoration: "none", textAlign: "left", cursor: "pointer" }}
              onMouseEnter={e => { e.currentTarget.style.background = "rgba(167,139,250,0.15)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "rgba(167,139,250,0.07)"; }}>
              📅 Events
            </button>
          </div>
        </div>
        <div style={{ borderTop: "1px solid var(--border)", paddingTop: 20, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <span style={{ color: "var(--muted)", fontSize: ".82rem" }}>© 2026 MLDSN Nepal. Non-profit community.</span>
          <span style={{ color: "var(--muted)", fontSize: ".82rem", fontFamily: "var(--ff-mono)" }}>mldsnnepal.org</span>
        </div>
      </div>
    </footer>
  );
}

// ─── Blog List ────────────────────────────────────────────────────────────────
function BlogList({ navigate }) {
  const [filter, setFilter] = useState("All");
  const tags = ["All", ...Array.from(new Set(POSTS.map(p => p.tag)))];
  const filtered = filter === "All" ? POSTS : POSTS.filter(p => p.tag === filter);

  return (
    <div style={{ paddingTop: 64 }}>
      <div className="mountain-grid" style={{ padding: "72px clamp(16px,6vw,80px) 64px", position: "relative", overflow: "hidden", borderBottom: "1px solid var(--border)" }}>
        <div style={{ position: "absolute", top: "20%", right: "5%", width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle,rgba(79,156,249,0.07) 0%,transparent 70%)", pointerEvents: "none" }} />
        <div style={{ maxWidth: 1100, margin: "0 auto", position: "relative" }}>
          <SectionLabel>Knowledge Hub</SectionLabel>
          <h1 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "clamp(1.8rem,4vw,3.2rem)", lineHeight: 1.15, letterSpacing: "-0.02em", marginBottom: 16 }}>
            Blog on{" "}
            <span style={{ background: "linear-gradient(90deg,var(--accent),var(--accent2))", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Machine Learning</span>
            {" "}& Data Science
          </h1>
          <p style={{ color: "var(--sub)", fontSize: "1rem", maxWidth: 520, lineHeight: 1.75, marginBottom: 28 }}>Articles on ML foundations, practical guides and research insights.</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {tags.map(t => (
              <button key={t} onClick={() => setFilter(t)}
                style={{ padding: "7px 16px", borderRadius: 20, fontSize: 13, fontWeight: 500, transition: "all .2s", border: "1px solid", cursor: "pointer",
                  background: filter === t ? "rgba(79,156,249,0.15)" : "transparent",
                  borderColor: filter === t ? "rgba(79,156,249,0.5)" : "var(--border2)",
                  color: filter === t ? "var(--accent)" : "var(--sub)",
                }}>{t}</button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "48px clamp(16px,6vw,80px)" }}>
        {filter === "All" && POSTS.length > 0 && (
          <div style={{ marginBottom: 40 }}>
            <div style={{ fontSize: 12, fontFamily: "var(--ff-mono)", color: "var(--muted)", letterSpacing: ".1em", textTransform: "uppercase", marginBottom: 14 }}>Featured Post</div>
            <div className="featured-grid" onClick={() => navigate("article", POSTS[0])}
              style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 20, overflow: "hidden", cursor: "pointer", display: "grid", transition: "all .25s" }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(79,156,249,0.35)"; e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = "0 20px 60px rgba(0,0,0,0.4)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "none"; }}>
              
              <div className="featured-visual" style={{ background: "rgba(255,255,255,0.01)", display: "flex", alignItems: "center", justifyContent: "center", minHeight: 200, position: "relative", overflow: "hidden" }}>
                {POSTS[0].heroImage ? (
                  <img src={POSTS[0].heroImage} alt={POSTS[0].title} style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0 }} />
                ) : (
                  <div style={{ fontFamily: "var(--ff-head)", fontSize: "5rem", color: "rgba(79,156,249,0.15)", fontWeight: 700 }}>ML</div>
                )}
              </div>

              <div style={{ padding: "24px clamp(16px,4vw,28px)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <div>
                  <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap", alignItems: "center" }}>
                    <Tag color={POSTS[0].tagColor}>{POSTS[0].tag}</Tag>
                    <span style={{ fontFamily: "var(--ff-mono)", fontSize: 12, color: "var(--muted)" }}>{POSTS[0].readTime}</span>
                  </div>
                  <h2 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "clamp(1.1rem,2vw,1.55rem)", lineHeight: 1.3, letterSpacing: "-0.02em", marginBottom: 12, color: "var(--text)" }}>{POSTS[0].title}</h2>
                  <p style={{ color: "var(--sub)", fontSize: ".9rem", lineHeight: 1.75, marginBottom: 20 }}>{POSTS[0].excerpt}</p>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: "50%", background: `${POSTS[0].tagColor}22`, border: `1.5px solid ${POSTS[0].tagColor}44`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--ff-body)", fontWeight: 600, fontSize: 12, color: POSTS[0].tagColor, flexShrink: 0 }}>
                      {POSTS[0].author ? POSTS[0].author.split(" ").map(w => w[0]).join("").slice(0, 2) : "AU"}
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text)" }}>{POSTS[0].author}</div>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>{POSTS[0].date}</div>
                    </div>
                  </div>
                  <span style={{ color: "var(--accent)", fontSize: 13, fontWeight: 600 }}>Read →</span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 18 }}>
          {(filter === "All" ? POSTS.slice(1) : filtered).map(post => (
            <div key={post.id} onClick={() => navigate("article", post)}
              style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 16, overflow: "hidden", cursor: "pointer", display: "flex", flexDirection: "column", transition: "all .25s" }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = `${post.tagColor}44`; e.currentTarget.style.transform = "translateY(-4px)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.transform = "none"; }}>
              
              <div style={{ width: "100%", height: 150, background: "rgba(255,255,255,0.01)", overflow: "hidden", position: "relative", borderBottom: "1px solid var(--border)" }}>
                {post.heroImage ? (
                  <img src={post.heroImage} alt={post.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  <div style={{ width: "100%", height: "100%", background: `linear-gradient(135deg, ${post.tagColor}10, transparent)`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--ff-mono)", fontSize: 13, color: post.tagColor }}>{post.tag}</div>
                )}
              </div>

              <div style={{ padding: "20px", flex: 1, display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", gap: 8, marginBottom: 12, alignItems: "center", flexWrap: "wrap" }}>
                  <Tag color={post.tagColor}>{post.tag}</Tag>
                  <span style={{ fontFamily: "var(--ff-mono)", fontSize: 12, color: "var(--muted)" }}>{post.readTime}</span>
                </div>
                <h3 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "1.02rem", lineHeight: 1.35, letterSpacing: "-0.01em", marginBottom: 10, color: "var(--text)" }}>{post.title}</h3>
                <p style={{ color: "var(--sub)", fontSize: ".87rem", lineHeight: 1.7, marginBottom: 16, display: "-webkit-box", WebkitLineClamp: "3", WebkitBoxOrient: "vertical", overflow: "hidden" }}>{post.excerpt}</p>
                
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 12, borderTop: "1px solid var(--border)", marginTop: "auto" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ width: 26, height: 26, borderRadius: "50%", background: `${post.tagColor}20`, border: `1.5px solid ${post.tagColor}44`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--ff-body)", fontWeight: 600, fontSize: 12, color: post.tagColor, flexShrink: 0 }}>
                      {post.author ? post.author.split(" ").map(w => w[0]).join("").slice(0, 2) : "AU"}
                    </div>
                    <span style={{ fontSize: 12, color: "var(--muted)" }}>{post.date}</span>
                  </div>
                  <span style={{ color: post.tagColor, fontSize: 12, fontWeight: 600 }}>Read →</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 56, background: "var(--card)", border: "1px solid var(--border)", borderRadius: 20, padding: "36px clamp(16px,4vw,48px)", textAlign: "center", position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: "linear-gradient(90deg,transparent,var(--accent2),transparent)" }} />
          <Tag color="var(--accent2)">Community</Tag>
          <h3 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "clamp(1.1rem,2vw,1.5rem)", letterSpacing: "-0.02em", margin: "14px 0 10px" }}>Want to contribute a blog post?</h3>
          <p style={{ color: "var(--sub)", fontSize: ".92rem", maxWidth: 460, margin: "0 auto 24px" }}>MLDSN Nepal welcomes well-written articles on ML, data science, AI and their applications.</p>
          <Btn onClick={() => navigate("join")} primary>Join & Contribute</Btn>
        </div>
      </div>
    </div>
  );
}

// ─── Individual Article Viewer Panel ──────────────────────────────────────────
function ArticleView({ post, navigate }) {
  const others = POSTS.filter(p => p.id !== post.id);
  useEffect(() => { window.scrollTo({ top: 0, behavior: "smooth" }); }, [post.id]);

  return (
    <div style={{ paddingTop: 64 }}>
      <div style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)", padding: "48px clamp(16px,6vw,80px) 40px", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse at 20% 50%,${post.tagColor}08 0%,transparent 60%)`, pointerEvents: "none" }} />
        <div style={{ maxWidth: 800, margin: "0 auto", position: "relative" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
            <button onClick={() => navigate("blog")} style={{ background: "none", border: "none", padding: 0, color: "var(--muted)", fontSize: 13, display: "flex", alignItems: "center", gap: 4, cursor: "pointer", transition: "color .2s" }}
              onMouseEnter={e => e.currentTarget.style.color = "var(--accent)"}
              onMouseLeave={e => { e.currentTarget.style.color = "var(--muted)"; }}>← Blog</button>
            <span style={{ color: "var(--border2)", fontSize: 13 }}>/</span>
            <span style={{ color: "var(--sub)", fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "min(260px,50vw)" }}>{post.title}</span>
          </div>
          <div style={{ display: "flex", gap: 10, marginBottom: 18, flexWrap: "wrap", alignItems: "center" }}>
            <Tag color={post.tagColor}>{post.tag}</Tag>
            <span style={{ fontFamily: "var(--ff-mono)", fontSize: 12, color: "var(--muted)" }}>{post.readTime}</span>
            <span style={{ fontFamily: "var(--ff-mono)", fontSize: 12, color: "var(--muted)" }}>· {post.date}</span>
          </div>
          <h1 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "clamp(1.5rem,3.5vw,2.6rem)", lineHeight: 1.2, letterSpacing: "-0.025em", marginBottom: 16, color: "var(--text)" }}>{post.title}</h1>
          <p style={{ color: "var(--sub)", fontSize: "clamp(.92rem,1.5vw,1.05rem)", lineHeight: 1.7, marginBottom: 24, maxWidth: 680 }}>{post.excerpt}</p>
          <div className="author-row" style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div style={{ width: 40, height: 40, borderRadius: "50%", background: `${post.tagColor}22`, border: `1.5px solid ${post.tagColor}55`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--ff-body)", fontWeight: 700, fontSize: 13, color: post.tagColor, flexShrink: 0 }}>
              {post.author ? post.author.split(" ").map(w => w[0]).join("").slice(0, 2) : "AU"}
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: ".9rem", color: "var(--text)" }}>{post.author}</div>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>{post.authorRole || "Contributor"}</div>
            </div>
            {post.url && post.url !== "#" && (
              <a href={post.url} target="_blank" rel="noreferrer" className="view-orig"
                style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 5, padding: "7px 14px", borderRadius: 8, fontSize: 12, fontWeight: 500, background: "rgba(255,255,255,0.04)", border: "1px solid var(--border2)", color: "var(--sub)", transition: "all .2s", whiteSpace: "nowrap", textDecoration: "none" }}
                onMouseEnter={e => { e.currentTarget.style.color = "var(--accent)"; e.currentTarget.style.borderColor = "rgba(79,156,249,0.3)"; }}
                onMouseLeave={e => { e.currentTarget.style.color = "var(--sub)"; e.currentTarget.style.borderColor = "var(--border2)"; }}>View original ↗</a>
            )}
          </div>
        </div>
      </div>

      <div className="article-grid" style={{ maxWidth: 1100, margin: "0 auto", padding: "48px clamp(16px,6vw,80px)", display: "grid", gap: "clamp(28px,5vw,56px)", alignItems: "start" }}>
        <article className="article-body" dangerouslySetInnerHTML={{ __html: post.content }} style={{ minWidth: 0 }} />
        <aside className="article-sidebar">
          <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 14, padding: "18px", marginBottom: 18 }}>
            <div style={{ fontFamily: "var(--ff-mono)", fontSize: 12, color: "var(--accent)", letterSpacing: ".1em", textTransform: "uppercase", marginBottom: 12 }}>About this post</div>
            {[["Category", post.tag], ["Author", post.author], ["Read time", post.readTime], ["Published", post.date]].map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "7px 0", borderBottom: "1px solid var(--border)", fontSize: ".83rem", gap: 8 }}>
                <span style={{ color: "var(--muted)", flexShrink: 0 }}>{k}</span>
                <span style={{ color: "var(--text)", fontWeight: 500, textAlign: "right", wordBreak: "break-word" }}>{v}</span>
              </div>
            ))}
          </div>
          <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 14, padding: "18px", marginBottom: 18 }}>
            <div style={{ fontFamily: "var(--ff-mono)", fontSize: 12, color: "var(--accent)", letterSpacing: ".1em", textTransform: "uppercase", marginBottom: 14 }}>More Posts</div>
            {others.map((p, i) => (
              <div key={p.id} onClick={() => navigate("article", p)}
                style={{ paddingBottom: i < others.length - 1 ? 14 : 0, marginBottom: i < others.length - 1 ? 14 : 0, borderBottom: i < others.length - 1 ? "1px solid var(--border)" : "none", cursor: "pointer" }}>
                <div style={{ marginBottom: 5 }}><Tag color={p.tagColor}>{p.tag}</Tag></div>
                <div style={{ fontSize: ".85rem", color: "var(--sub)", lineHeight: 1.4, fontWeight: 500, transition: "color .2s" }}
                  onMouseEnter={e => e.currentTarget.style.color = "var(--text)"}
                  onMouseLeave={e => { e.currentTarget.style.color = "var(--sub)"; }}>{p.title}</div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

// ─── Membership Form Component ────────────────────────────────────────────────
function MembershipForm({ navigate }) {
  const [status, setStatus] = useState("idle"); 
  const [selectedInterests, setSelectedInterests] = useState([]);
  const [honeypot, setHoneypot] = useState("");

  const interestsList = [
    "Natural Language Processing (NLP)",
    "Computer Vision",
    "Generative AI & LLMs",
    "Data Engineering & Pipelines",
    "MLOps & Production Systems",
    "AI Ethics & Policy"
  ];

  const handleCheckboxChange = (interest) => {
    setSelectedInterests(prev => 
      prev.includes(interest) ? prev.filter(i => i !== interest) : [...prev, interest]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (honeypot) {
      setStatus("awaiting_verification");
      return;
    }

    setStatus("loading");
    const form = e.currentTarget;
    const formData = new FormData(form);
    
    const searchParams = new URLSearchParams();
    searchParams.append("FullName", formData.get("FullName"));
    searchParams.append("Email", formData.get("Email"));
    searchParams.append("Phone", formData.get("Phone"));
    searchParams.append("Organization", formData.get("Organization"));
    searchParams.append("Role", formData.get("Role"));
    searchParams.append("ProfileURL", formData.get("ProfileURL"));
    searchParams.append("Interests", selectedInterests.join(", "));
    searchParams.append("DataAgreement", formData.get("DataAgreement") ? "Agreed" : "No");

    try {
      const response = await fetch(APPS_SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: searchParams.toString()
      });
      
      const data = await response.json();
      
      if (data.result === "duplicate") {
        setStatus("duplicate");
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      
      if (data.result === "awaiting_verification") {
        setStatus("awaiting_verification");
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      
      setStatus("error");
    } catch (err) {
      console.error(err);
      setStatus("error");
    }
  };

  const inputStyle = {
    width: "100%", padding: "10px 14px", borderRadius: 8, background: "var(--surface)",
    border: "1px solid var(--border)", color: "var(--text)", outline: "none",
    fontFamily: "var(--ff-body)", fontSize: 14, marginTop: 6, transition: "all 0.2s"
  };

  if (status === "awaiting_verification") {
    return (
      <div style={{ paddingTop: 100, paddingBottom: 100, maxWidth: 600, margin: "0 auto", paddingLeft: 16, paddingRight: 16, textAlign: "center" }}>
        <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 20, padding: 40 }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>✉️</div>
          <h2 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "1.8rem", color: "var(--text)", marginBottom: 12 }}>Check Your Inbox</h2>
          <p style={{ color: "var(--sub)", fontSize: "0.95rem", lineHeight: 1.6, marginBottom: 24 }}>
            We have emailed you a confirmation link. Click it to complete your registration.
          </p>
          <Btn onClick={() => navigate("home")} primary>Return Home</Btn>
        </div>
      </div>
    );
  }

  if (status === "duplicate") {
    return (
      <div style={{ paddingTop: 100, paddingBottom: 100, maxWidth: 600, margin: "0 auto", paddingLeft: 16, paddingRight: 16, textAlign: "center" }}>
        <div style={{ background: "var(--card)", border: "1px solid rgba(245,158,11,0.3)", borderRadius: 20, padding: 40 }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>⚠️</div>
          <h2 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "1.8rem", color: "var(--text)", marginBottom: 12 }}>Already Registered!</h2>
          <p style={{ color: "var(--sub)", fontSize: "0.95rem", lineHeight: 1.6, marginBottom: 24 }}>
            This email address is already registered. To change your details or interests, write to aimldsn@gmail.com.
          </p>
          <Btn onClick={() => navigate("home")} primary>Return Home</Btn>
        </div>
      </div>
    );
  }

  return (
    <div style={{ paddingTop: 100, paddingBottom: 100, maxWidth: 700, margin: "0 auto", paddingLeft: 16, paddingRight: 16 }}>
      <div style={{ marginBottom: 32, textAlign: "center" }}>
        <SectionLabel>Membership</SectionLabel>
        <h1 style={{ fontFamily: "var(--ff-head)", fontWeight: 700, fontSize: "2.2rem", color: "var(--text)" }}>Join MLDSN Nepal</h1>
        <p style={{ color: "var(--sub)", marginTop: 8 }}>Join free to hear about workshops, research projects and events.</p>
      </div>

      {status === "error" && (
        <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 12, padding: 16, color: "#f87171", fontSize: 14, marginBottom: 24 }}>
          Something went wrong. Please try again, or email us at aimldsn@gmail.com.
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 20, padding: "32px 24px", display: "flex", flexDirection: "column", gap: 24 }}>
        <input type="text" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} style={{ display: "none" }} tabIndex="-1" autoComplete="off" />

        <div>
          <h3 style={{ fontFamily: "var(--ff-head)", fontWeight: 600, fontSize: "1.1rem", borderBottom: "1px solid var(--border)", paddingBottom: 8, marginBottom: 16, color: "var(--accent)" }}>1. About you</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
            <label style={{ fontSize: 13, color: "var(--sub)", fontWeight: 500 }}>Full Name *
              <input type="text" name="FullName" required style={inputStyle} placeholder="e.g. John Doe" />
            </label>
            <label style={{ fontSize: 13, color: "var(--sub)", fontWeight: 500 }}>Email Address *
              <input type="email" name="Email" required style={inputStyle} placeholder="john@example.com" />
            </label>
            <label style={{ fontSize: 13, color: "var(--sub)", fontWeight: 500 }}>Contact Number *
              <input type="tel" name="Phone" required style={inputStyle} placeholder="+977 98XXXXXXXX" />
            </label>
            <label style={{ fontSize: 13, color: "var(--sub)", fontWeight: 500 }}>Institution / Organization *
              <input type="text" name="Organization" required style={inputStyle} placeholder="University or Company name" />
            </label>
          </div>
        </div>

        <div>
          <h3 style={{ fontFamily: "var(--ff-head)", fontWeight: 600, fontSize: "1.1rem", borderBottom: "1px solid var(--border)", paddingBottom: 8, marginBottom: 16, color: "var(--accent)" }}>2. Your work</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
            <label style={{ fontSize: 13, color: "var(--sub)", fontWeight: 500 }}>Primary Current Role *
              <select name="Role" required style={{ ...inputStyle, appearance: "none", WebkitAppearance: "none", background: "var(--surface) url('data:image/svg+xml;utf8,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"%2364748b\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><polyline points=\"6 9 12 15 18 9\"></polyline></svg>') no-repeat right 12px center", backgroundSize: "16px" }}>
                <option value="" disabled selected>Select option</option>
                <option value="Student">Undergraduate / Graduate Student</option>
                <option value="Researcher">Academic Researcher / Professor</option>
                <option value="Data Scientist">Data Scientist</option>
                <option value="ML Engineer">Machine Learning / AI Engineer</option>
                <option value="Software Engineer">Software Engineer / Tech Professional</option>
                <option value="Executive">Executive / Startup Founder</option>
                <option value="Other">Other Profession</option>
              </select>
            </label>
            <label style={{ fontSize: 13, color: "var(--sub)", fontWeight: 500 }}>Professional Profile Link (Optional)
              <input type="url" name="ProfileURL" style={inputStyle} placeholder="LinkedIn or GitHub address" />
            </label>
          </div>
        </div>

        <div>
          <h3 style={{ fontFamily: "var(--ff-head)", fontWeight: 600, fontSize: "1.1rem", borderBottom: "1px solid var(--border)", paddingBottom: 8, marginBottom: 12, color: "var(--accent)" }}>3. Your interests</h3>
          <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 14 }}>Pick any topics you would like to hear about.</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
            {interestsList.map(interest => (
              <label key={interest} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: 12, border: "1px solid var(--border)", borderRadius: 8, cursor: "pointer", background: "var(--surface)" }}>
                <input type="checkbox" checked={selectedInterests.includes(interest)} onChange={() => handleCheckboxChange(interest)} style={{ marginTop: 2, accentColor: "var(--accent)" }} />
                <span style={{ fontSize: 13, color: "var(--text)" }}>{interest}</span>
              </label>
            ))}
          </div>
        </div>

        <div style={{ paddingTop: 20, borderTop: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 20 }}>
          <label style={{ display: "flex", alignItems: "flex-start", gap: 12, cursor: "pointer", fontSize: 13, color: "var(--sub)", lineHeight: 1.5, userSelect: "none" }}>
            <input type="checkbox" name="DataAgreement" required style={{ marginTop: 3, accentColor: "var(--accent)", cursor: "pointer" }} />
            <span>I agree that MLDSN may store my details and email me about its events *</span>
          </label>
          
          <div style={{ paddingTop: 8 }}>
            <Btn primary type="submit" disabled={status === "loading"} style={{ minWidth: 160 }}>
              {status === "loading" ? "Processing..." : "Submit Application"}
            </Btn>
          </div>
        </div>
      </form>
    </div>
  );
}

// ─── Root App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [hash, setHash] = useState(window.location.hash);

  useEffect(() => {
    const onChange = () => { setHash(window.location.hash); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  const [section, postId] = hash.replace(/^#\/?/, "").split("/");
  const activePost = section === "blog" ? POSTS.find(p => p.id === postId) : null;
  const pages = ["team", "research-career", "events", "blog", "join"];
  const page = activePost ? "article" : pages.includes(section) ? section : "home";

  const navigate = useCallback((target, post = null) => {
    window.location.hash = post ? `/blog/${post.id}` : target === "home" ? "/" : `/${target}`;
  }, []);

  return (
    <div style={{ minHeight: "100vh" }}>
      {/* ─── GUARANTEED RESPONSIVE LAYOUT ENGINE OVERRIDES ─── */}
      <style dangerouslySetInnerHTML={{ __html: `
        .desktop-nav { display: flex; }
        .hamburger { display: none; }
        .stats-grid { grid-template-columns: repeat(4, 1fr); }
        .about-grid { grid-template-columns: 1fr 1fr; }
        .featured-grid { grid-template-columns: 1.1fr 0.9fr; }
        .article-grid { grid-template-columns: 1fr 280px; }
        .footer-grid { grid-template-columns: 2fr 1fr 1fr 1fr; }

        @media (max-width: 960px) {
          .featured-grid { grid-template-columns: 1fr !important; }
          .article-grid { grid-template-columns: 1fr !important; }
        }

        @media (max-width: 768px) {
          .desktop-nav { display: none !important; }
          .hamburger { display: block !important; }
          .stats-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .about-grid { grid-template-columns: 1fr !important; }
          .footer-grid { grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)) !important; }
          .hero-ctas button, .hero-ctas a { width: 100% !important; }
        }

        @media (max-width: 480px) {
          .stats-grid { grid-template-columns: 1fr !important; }
          .stat-cell { border-right: none !important; border-bottom: 1px solid var(--border); }
          .stat-cell:last-child { border-bottom: none !important; }
        }
      `}} />

      <Navbar page={page} navigate={navigate} />
      {page === "home" && (
        <>
          <Hero navigate={navigate} />
          <StatsTicker />
          <KistPhotos />
          <Gallery />
          <About navigate={navigate} />
          <Mission />
          <History />
          <HomeEventsPreview navigate={navigate} />
          <HomeBlog navigate={navigate} />
          <JoinCTA navigate={navigate} />
          <Footer navigate={navigate} />
        </>
      )}
      {page === "team"             && <><DedicatedTeamPage /><Footer navigate={navigate} /></>}
      {page === "research-career"  && <><DedicatedResearchCareerPage navigate={navigate} /><Footer navigate={navigate} /></>}
      {page === "events"           && <><DedicatedEventsPage navigate={navigate} /><KistPhotos /><Gallery full /><Footer navigate={navigate} /></>}
      {page === "blog"             && <><BlogList           navigate={navigate} /><Footer navigate={navigate} /></>}
      {page === "article"          && <><ArticleView post={activePost} navigate={navigate} /><Footer navigate={navigate} /></>}
      {page === "join"             && <><MembershipForm    navigate={navigate} /><Footer navigate={navigate} /></>}
    </div>
  );
}

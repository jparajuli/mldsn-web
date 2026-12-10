import { LOGO_URL } from "../data/logo.js";
import { ACCOUNT_LINK_ON } from "../lib/supabase.js";
import MOUNTECH_LOGO from "../assets/mountech-logo.png";
import { ACADEMY_URL, FACEBOOK_URL, MOUNTECH_URL, EMAIL, PHONE } from "../links.js";

const NAV = [
  ["events", "Events"],
  ["blog", "Blog"],
  ["people", "People"],
  ["about", "About"],
];

export function Header({ section }) {
  const current = name => (section === name ? "page" : undefined);
  return (
    <header className="wrap site-header">
      <a className="wordmark" href="/">MLDSN Nepal</a>
      <nav className="site-nav" aria-label="Main">
        {NAV.map(([name, label]) => (
          <a key={name} href={`/${name}`} aria-current={current(name)}>{label}</a>
        ))}
        {ACCOUNT_LINK_ON && <a href="/account" aria-current={current("account")}>Account</a>}
        <a className="button" href="/join" aria-current={current("join")}>Join us</a>
      </nav>
    </header>
  );
}

export function JoinBand() {
  return (
    <section className="join-band">
      <div className="wrap">
        <div>
          <h2>Come and join us</h2>
          <p>Membership is free. Join to hear about workshops, research projects and events.</p>
        </div>
        <a className="button on-pine" href="/join">Join the community</a>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="wrap site-footer">
      <div className="footer-cols">
        <div>
          {LOGO_URL && <img className="mldsn-logo" src={LOGO_URL} alt="MLDSN logo" />}
          <ul>
            <li><a href={`mailto:${EMAIL}`}>{EMAIL}</a></li>
            <li>{PHONE}</li>
            <li><a href={FACEBOOK_URL} target="_blank" rel="noreferrer">MLDSN on Facebook</a></li>
            {ACCOUNT_LINK_ON && <li><a href="/announcements">Announcements</a></li>}
            <li><a href="/research-career">Research and careers</a></li>
            <li><a href="/code-of-conduct">Code of conduct</a></li>
            <li><a href="/privacy">Privacy</a></li>
            <li><a href="/terms">Terms of service</a></li>
          </ul>
        </div>
        <div className="partner">
          <a href={MOUNTECH_URL} target="_blank" rel="noreferrer">
            <img src={MOUNTECH_LOGO} alt="MounTech Solution" width="150" height="95" loading="lazy" />
          </a>
          <p>The community page of <a href={MOUNTECH_URL} target="_blank" rel="noreferrer">MounTech Solution</a>. <a href={ACADEMY_URL} target="_blank" rel="noreferrer">MounTech Academy</a></p>
        </div>
      </div>
      <p>© 2026 MLDSN Nepal. A non-profit community, started with our first workshop in 2018.</p>
    </footer>
  );
}

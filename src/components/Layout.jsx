import { LOGO_URL } from "../data/logo.js";
import { ACADEMY_URL, FACEBOOK_URL, EMAIL, PHONE } from "../links.js";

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
      <a className="wordmark" href="#/">MLDSN Nepal</a>
      <nav className="site-nav" aria-label="Main">
        {NAV.map(([name, label]) => (
          <a key={name} href={`#/${name}`} aria-current={current(name)}>{label}</a>
        ))}
        <a className="button" href="#/join" aria-current={current("join")}>Join us</a>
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
        <a className="button on-pine" href="#/join">Join the community</a>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="wrap site-footer">
      {LOGO_URL && <img src={LOGO_URL} alt="MLDSN logo" />}
      <ul>
        <li><a href={`mailto:${EMAIL}`}>{EMAIL}</a></li>
        <li>{PHONE}</li>
        <li><a href={FACEBOOK_URL} target="_blank" rel="noreferrer">Facebook group</a></li>
        <li><a href={ACADEMY_URL} target="_blank" rel="noreferrer">MounTech Academy</a></li>
        <li><a href="#/research-career">Research and careers</a></li>
      </ul>
      <p>© 2026 MLDSN Nepal. A non-profit community, working with MounTech Solution since 2018.</p>
    </footer>
  );
}

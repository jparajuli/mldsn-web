import { EMAIL, MOUNTECH_URL } from "../links.js";

export default function Terms() {
  return (
    <div className="wrap page">
      <div className="prose">
        <h1>Terms of service</h1>
        <p className="muted">Draft, waiting for approval by the organisers.</p>
        <p>These terms apply when you use mldsnnepal.org or a member account. The site is run by MLDSN Nepal, a non-profit community and the community page of <a href={MOUNTECH_URL} target="_blank" rel="noreferrer">MounTech Solution</a>. If you do not agree with them, please do not create an account.</p>

        <h2>Membership and accounts</h2>
        <ul>
          <li>Membership is free.</li>
          <li>Use your own account and give accurate details.</li>
          <li>Do not share your sign-in or use someone else's.</li>
          <li>You can delete your account at any time on <a href="/account">your account page</a>.</li>
        </ul>

        <h2>How to behave</h2>
        <p>Our <a href="/code-of-conduct">code of conduct</a> applies. Also, do not try to break into the site, reach other people's data, copy member details or disrupt the service.</p>
        <p>If you break these terms or the code of conduct, organisers may remove your posts, ask you to leave an event or end your membership.</p>

        <h2>What is on the site</h2>
        <p>Articles, talks and event material are shared for learning. They can contain mistakes and are not professional advice. Check anything important before you rely on it.</p>
        <p>Articles and other material belong to their authors or the people credited. Ask before you republish them. You are welcome to link to them.</p>
        <p>We link to other websites. We do not control them and are not responsible for what they contain.</p>

        <h2>The service</h2>
        <p>The site is run by volunteers and provided as it is. It may be unavailable at times, and we may change or stop parts of it. Event dates and details can change.</p>

        <h2>Your data</h2>
        <p>Our <a href="/privacy">privacy page</a> explains what we store and the choices you have.</p>

        <h2>Changes and questions</h2>
        <p>We may update these terms, and the current version is always on this page. Questions go to <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
      </div>
    </div>
  );
}

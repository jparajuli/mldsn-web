import { EMAIL } from "../links.js";

export default function Privacy() {
  return (
    <div className="wrap page">
      <div className="prose">
        <h1>Privacy</h1>
        <p className="muted">Draft, waiting for approval by the organisers.</p>
        <p>MLDSN Nepal stores only what it needs to run the community. You can read the public pages without an account.</p>

        <h2>If you use the Join form</h2>
        <p>Your name, email, phone, organisation, role, profile link, interests and agreement are stored in a Google Sheet kept by the organisers.</p>

        <h2>If you create a member account</h2>
        <ul>
          <li>Your email address, and your name if Google gives it to us.</li>
          <li>Anything you add yourself: phone, organisation, role or study, profile link and interests.</li>
          <li>Whether you agreed to email about events, and when you changed that.</li>
          <li>Your role on the site: member, organiser or admin.</li>
        </ul>
        <p>Accounts are stored with Supabase, and the website is hosted by Vercel. Your browser keeps you signed in until you sign out.</p>

        <h2>Who can see it</h2>
        <p>You, and the MLDSN admins. We do not sell it.</p>

        <h2>Your choices</h2>
        <p>On <a href="/account">your account page</a> you can change your details, stop event email, download your data or delete your account. After deletion we keep a record that an account, shown only by an ID number, was deleted.</p>
        <p>To change or remove a Join form entry, or for any question, write to <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
      </div>
    </div>
  );
}

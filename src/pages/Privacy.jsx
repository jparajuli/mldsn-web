import { EMAIL } from "../links.js";

export default function Privacy() {
  return (
    <div className="wrap page">
      <div className="prose">
        <h1>Privacy policy</h1>
        <p className="muted">Last updated: 11 December 2026</p>
        <p>MLDSN Nepal stores only what it needs to run the community. You can read the public pages without an account.</p>

        <h2>If you used our earlier Join form</h2>
        <p>That form no longer takes entries; you now join by creating a member account. Earlier entries (name, email, phone, organisation, role, profile link, interests and agreement) are still in a Google Sheet kept by the organisers. Creating an account does not change or remove an entry there.</p>

        <h2>If you create a member account</h2>
        <ul>
          <li>Your email address, and your name if the service you sign in with gives it to us.</li>
          <li>Anything you add yourself: phone, organisation, role or study, profile link and interests.</li>
          <li>Whether you agreed to email about events, and when you changed that.</li>
          <li>Your role on the site: member, organiser or admin.</li>
        </ul>
        <p>Accounts are stored with Supabase, and the website is hosted by Vercel. Your browser keeps you signed in until you sign out.</p>

        <h2>If you agree to email</h2>
        <p>We send announcements with Resend, which receives your email address and first name. Every announcement has an unsubscribe link. If you untick email, delete your account or are removed, your address is deleted from Resend's contact list when the next announcement is sent.</p>

        <h2>If you write for the blog</h2>
        <p>Your drafts are visible to you and the organisers. Published posts and their pictures are public, with the author name you give. Pictures can be opened by anyone with their address as soon as you upload them. Deleting your account deletes your drafts; published posts stay online unless you ask us to remove them.</p>

        <h2>If you register for an event</h2>
        <p>We keep your name, email, whether you join online or in the room, and any question you add. The organisers and that event's hosts and moderators can see them. We email you about that event, even if you have not agreed to announcements; Resend sends these emails.</p>
        <p>Without an account, we hold your seat only after you confirm by email. Unconfirmed requests are deleted after about a week, and other guest details 12 months after the event. A Cloudflare check on the form tells people from programs, and Cloudflare receives technical details about your browser to do it. If you have an account, deleting it deletes your registrations.</p>

        <h2>Attendance and certificates</h2>
        <p>When you press Join now for an event, we record that you attended; the hosts can also mark or correct this. A certificate shows your name, the event, its date, the speakers and who signed it. Anyone who has its address can see it. Nothing goes to LinkedIn unless you choose to add or share it there. Deleting your account deletes your certificates. A guest's certificate, with their name, stays after their other details are deleted; write to us to remove it.</p>

        <h2>Backups</h2>
        <p>We keep encrypted copies of the member database, in GitHub and Google Drive. Details you delete leave these copies within about 8 weeks.</p>

        <h2>If you sign in with Google</h2>
        <p><strong>What MLDSN Nepal receives.</strong> Only your basic Google profile: your name, email address, profile picture link and Google account ID. We do not receive your password, and we do not ask for access to your email, contacts, calendar or files.</p>
        <p><strong>How we use it.</strong> To create your member account, sign you in and fill in your name. We use your email address to identify your account, and to email you about events only if you agree.</p>
        <p><strong>How we store it.</strong> In our database at Supabase, over encrypted connections, with rules that limit who can read it. We keep it until you delete your account.</p>
        <p><strong>How we share it.</strong> Supabase stores it, Vercel hosts the website and, if you agree to email, Resend sends it, on our behalf. We do not sell it, use it for advertising or use it to train AI models.</p>
        <p><strong>How to remove it.</strong> Delete your account on <a href="/account">your account page</a>, or write to us. You can also remove our access in your <a href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer">Google Account settings</a>.</p>

        <h2>If you sign in with GitHub or LinkedIn</h2>
        <p><strong>What MLDSN Nepal receives.</strong> Your basic profile from the one you choose: your name, email address, profile picture link and account ID, and from GitHub also your username. We do not receive your password, we do not ask for access to your code, connections or messages, and we cannot post for you.</p>
        <p><strong>How we use, store, share and remove it.</strong> In the same way as Google sign-in details, described above. If you use more than one way to sign in with the same email address, they open the same account. You can also remove our access in your <a href="https://github.com/settings/applications" target="_blank" rel="noreferrer">GitHub settings</a> or <a href="https://www.linkedin.com/psettings/permitted-services" target="_blank" rel="noreferrer">LinkedIn settings</a>.</p>

        <h2 id="past-events">Past event pages</h2>
        <p>Pages for our past events show the names, job titles, organisations, short biographies and photos of the people who spoke, mentored or helped organise them. We copy these from our earlier event websites, where they were already public, and keep them as a record of the event. We collect nothing from you for this. If you would like your name, photo or biography changed or removed, email <a href={`mailto:${EMAIL}`}>{EMAIL}</a> with the page and what to change, and we will update it.</p>

        <h2>Who can see your details</h2>
        <p>You, and the MLDSN admins, who can also export the member list. We do not sell your details.</p>

        <h2>Your choices</h2>
        <p>On <a href="/account">your account page</a> you can change your details, stop event email, download your data or delete your account. After deletion we keep a record that an account, shown only by an ID number, was deleted.</p>
        <p>To change or remove a Join form entry, or for any question, write to <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
      </div>
    </div>
  );
}

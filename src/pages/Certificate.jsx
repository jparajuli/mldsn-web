import { useEffect, useRef, useState } from "react";
import { MEMBERS_ON, getClient } from "../lib/supabase.js";
import { certificateHtml, certificateCss } from "../lib/certificate.js";
import { addToProfile, sharePost, certificateNumber, eventDates } from "../lib/linkedin.js";
import mldsn from "../assets/logo_mldsn.png";
import mountech from "../assets/mountech-logo.png";

const WORDS = { webinar: "webinar", workshop: "workshop", hybrid: "meet-up" };

// The public page of one certificate, at /certificate/<code>.
export default function Certificate({ code }) {
  const [found, setFound] = useState(undefined); // undefined while loading, null when there is none
  const [copied, setCopied] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (!code) return;
    let live = true;
    if (!MEMBERS_ON) { setFound(null); return; }
    getClient().then(supabase => supabase.rpc("certificate", { code }))
      .then(({ data, error }) => live && setFound(error ? false : data))
      .catch(() => live && setFound(false));
    return () => { live = false; };
  }, [code]);

  // The certificate is a fixed A4 sheet; shrink it to the width of the screen.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => el.style.setProperty("--fit", Math.min(1, el.clientWidth / 1123));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [found]);

  if (!found) {
    return (
      <div className="wrap page">
        <h1>Certificate</h1>
        <p className={found === undefined ? "muted" : "lede"} role="status">
          {found === undefined ? "Loading…" : found === null ? "No certificate has this address." : "We could not check this certificate. Reload the page to try again."}
        </p>
      </div>
    );
  }

  const url = `${window.location.origin}/certificate/${code}`;
  const html = certificateHtml({
    ...found, format: WORDS[found.format], date: eventDates(found.starts, found.ends),
    number: certificateNumber(code), logos: { mldsn, mountech },
  });
  return (
    <div className="wrap page certificate-page">
      <style>{certificateCss}</style>
      <h1 className="no-print">Certificate of attendance</h1>
      <p className="lede no-print">Issued by MLDSN Nepal to {found.participant}. This page confirms it is genuine.</p>
      <p className="actions no-print">
        <a className="button" href={addToProfile(found, url, code)} target="_blank" rel="noreferrer">Add to my LinkedIn profile</a>
        <a className="button quiet" href={sharePost(url)} target="_blank" rel="noreferrer">Share as a LinkedIn post</a>
        <button type="button" className="button quiet" onClick={() => window.print()}>Download PDF</button>
        <button type="button" className="button quiet" onClick={() => navigator.clipboard.writeText(url).then(() => setCopied(true))}>{copied ? "Link copied" : "Copy link"}</button>
      </p>
      <p className="muted no-print">To download, choose “Save as PDF” in the window that opens. Anyone with this page's address can see it.</p>
      <div className="certificate-box" ref={box}><div className="certificate-sheet" dangerouslySetInnerHTML={{ __html: html }} /></div>
    </div>
  );
}

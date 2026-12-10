import { useState } from "react";
import { EMAIL } from "../links.js";

// Sign-ups are sent to a Google Apps Script web app, which stores them in a Google Sheet.
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyyIe2O-zXZ4ogWxqZ7EdiU9G560etqzpkN6LSI4wPBGPU8aI4u1J1AvL99sXRbMIjX8g/exec";

export default function Join() {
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
        window.scrollTo(0, 0);
        return;
      }
      
      if (data.result === "awaiting_verification") {
        setStatus("awaiting_verification");
        window.scrollTo(0, 0);
        return;
      }
      
      setStatus("error");
    } catch (err) {
      console.error(err);
      setStatus("error");
    }
  };

  if (status === "awaiting_verification" || status === "duplicate") {
    const done = status === "duplicate"
      ? { title: "You are already registered", text: `This email address is already registered. To change your details or interests, write to ${EMAIL}.` }
      : { title: "Check your inbox", text: "We have emailed you a confirmation link. Click it to complete your registration." };
    return (
      <div className="wrap page" role="status">
        <h1>{done.title}</h1>
        <p className="lede">{done.text}</p>
        <a className="button" href="#/">Back to the home page</a>
      </div>
    );
  }

  return (
    <div className="wrap page">
      <h1>Join MLDSN Nepal</h1>
      <p className="lede">Join free to hear about workshops, research projects and events. Fields marked * are required.</p>

      {status === "error" && (
        <p className="error" role="alert">Something went wrong. Please try again, or email us at {EMAIL}.</p>
      )}

      <form className="form" onSubmit={handleSubmit}>
        <input type="text" value={honeypot} onChange={e => setHoneypot(e.target.value)} style={{ display: "none" }} tabIndex="-1" autoComplete="off" />

        <fieldset>
          <legend>About you</legend>
          <div className="fields">
            <label>Full name *<input type="text" name="FullName" required autoComplete="name" /></label>
            <label>Email address *<input type="email" name="Email" required autoComplete="email" /></label>
            <label>Contact number *<input type="tel" name="Phone" required autoComplete="tel" placeholder="+977 98XXXXXXXX" /></label>
            <label>Institution or organisation *<input type="text" name="Organization" required autoComplete="organization" /></label>
          </div>
        </fieldset>

        <fieldset>
          <legend>Your work</legend>
          <div className="fields">
            <label>Current role *
              <select name="Role" required defaultValue="">
                <option value="" disabled>Select one</option>
                <option value="Student">Undergraduate / Graduate Student</option>
                <option value="Researcher">Academic Researcher / Professor</option>
                <option value="Data Scientist">Data Scientist</option>
                <option value="ML Engineer">Machine Learning / AI Engineer</option>
                <option value="Software Engineer">Software Engineer / Tech Professional</option>
                <option value="Executive">Executive / Startup Founder</option>
                <option value="Other">Other Profession</option>
              </select>
            </label>
            <label>Profile link (optional)<input type="url" name="ProfileURL" placeholder="LinkedIn or GitHub address" /></label>
          </div>
        </fieldset>

        <fieldset>
          <legend>Your interests</legend>
          <p className="muted" style={{ marginBottom: 12 }}>Pick any topics you would like to hear about.</p>
          <div className="fields">
            {interestsList.map(interest => (
              <label key={interest} className="check">
                <input type="checkbox" checked={selectedInterests.includes(interest)} onChange={() => handleCheckboxChange(interest)} />
                <span>{interest}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <label className="check" style={{ marginBottom: 20 }}>
            <input type="checkbox" name="DataAgreement" required />
            <span>I agree that MLDSN may store my details and email me about its events *</span>
          </label>
          <button className="button" type="submit" disabled={status === "loading"}>
            {status === "loading" ? "Sending…" : "Join"}
          </button>
        </fieldset>
      </form>
    </div>
  );
}

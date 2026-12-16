"use client";
import { useState, type FormEvent } from "react";
import { areas, categories, times } from "./content";

export function InterestPreview() {
  const [area, setArea] = useState("");
  const [interest, setInterest] = useState("");
  const [time, setTime] = useState("");
  const [summary, setSummary] = useState<{area: string; interest: string; time: string} | null>(null);
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (area && interest && time) setSummary({ area, interest, time });
  }
  function reset() { setArea(""); setInterest(""); setTime(""); setSummary(null); }
  return <section className="interest-section" id="early-access" aria-labelledby="interest-title">
    <div className="interest-copy"><p className="overline">04 / Start local</p><h2 id="interest-title">Make room<br/> for more <em>life.</em></h2><p>We’re building Noxu for the Tri-City first. Choose the kind of activity you’d like to try when we launch.</p><p className="interest-small">Chandigarh, Mohali, Panchkula and Kharar · Adults 18+</p></div>
    <div className="interest-panel">
      <p className="overline">Early-access preview</p>
      <h3>What are you up for?</h3>
      <p className="panel-note">Try the preference flow. It doesn’t register an account or send anything yet.</p>
      {summary ? <div className="summary" role="status">
        <h4>Your ideal first plan</h4><dl><div><dt>Area</dt><dd>{summary.area}</dd></div><div><dt>Activity</dt><dd>{summary.interest}</dd></div><div><dt>When</dt><dd>{summary.time}</dd></div></dl><p>This is a preview, not a registration. Nothing has been saved or submitted.</p><button className="button button-dark" type="button" onClick={reset}>Try another preference</button>
      </div> : <form onSubmit={handleSubmit}>
        <label htmlFor="area">Where are you based?</label><select id="area" required value={area} onChange={e => setArea(e.target.value)}><option value="" disabled>Choose an area</option>{areas.map(a => <option key={a}>{a}</option>)}</select>
        <label htmlFor="interest">What sounds good?</label><select id="interest" required value={interest} onChange={e => setInterest(e.target.value)}><option value="" disabled>Choose an activity</option>{categories.slice(1).map(c => <option key={c}>{c}</option>)}</select>
        <label htmlFor="time">When do you usually go out?</label><select id="time" required value={time} onChange={e => setTime(e.target.value)}><option value="" disabled>Choose a time</option>{times.map(t => <option key={t}>{t}</option>)}</select>
        <button type="submit" className="button button-dark">Preview my preferences</button>
        <p className="form-footnote">No email or personal details required for this preview.</p>
      </form>}
    </div>
  </section>;
}

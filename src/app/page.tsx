import Link from "next/link";
import { getOptionalAccount } from "@/lib/session";
import ProductPreview from "@/components/landing/ProductPreview";

function Arrow({ className = "" }: { className?: string }) {
  return <svg className={className} width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

const steps = [
  { number: "01", title: "Find or create a plan.", description: "See what people nearby are up for, or host something yourself." },
  { number: "02", title: "Join the group.", description: "Request to join a small group. Your host decides." },
  { number: "03", title: "Go out.", description: "Meet in real life. Leave feedback and make your next plan." },
];

export const dynamic = "force-dynamic";
export default async function Home() {
  const account = await getOptionalAccount();
  const destination = account?.destination ?? "/register";
  const label = account ? (destination === "/onboarding" ? "Complete profile" : "Open Noxu") : "Get started";
  return (
    <main className="landing" id="top">
      <header className="site-header wrap">
        <a className="wordmark" href="#top" aria-label="Noxu home">noxu<span>.</span></a>
        <nav aria-label="Main navigation"><a href="#how">How it works</a><a href="#safety">Safety</a></nav>
        <div className="landing-auth-actions">{!account && <Link href="/login" className="text-link">Log in</Link>}<Link href={destination} className="header-cta">{label} <Arrow /></Link></div>
      </header>

      <section className="hero wrap" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="launch-label"><span className="location-indicator"/> Starting in Chandigarh &amp; Tri-City</div>
          <h1 id="hero-title">Your friends<br className="desktop-break"/> are busy.<br/><span>The city isn’t.</span></h1>
          <p className="hero-description">Find people nearby for coffee, movies, sports and whatever you feel like doing.</p>
          <div className="hero-actions"><Link className="primary-button" href={destination}>{label} <Arrow/></Link><a className="text-link" href="#preview">Try the demo <span aria-hidden="true">↓</span></a></div>
          <p className="hero-note">More real life. Less scrolling.</p>
        </div>
        <ProductPreview />
      </section>

      <section className="activity-band" aria-label="Things to do on Noxu"><div className="wrap activity-inner"><span>Coffee</span><span>Movies</span><span>Badminton</span><span>Board games</span><span>Weekend plans</span></div></section>

      <section id="how" className="how-section wrap" aria-labelledby="how-title">
        <div className="section-heading"><div><p className="eyebrow">How it works</p><h2 id="how-title">From “anyone up?”<br/>to <span>“see you there.”</span></h2></div><p>No swiping. No endless DMs. Just a plan worth leaving the house for.</p></div>
        <div className="steps">{steps.map(step=><article className="step" key={step.number}><span className="step-number">{step.number}</span><h3>{step.title}</h3><p>{step.description}</p></article>)}</div>
      </section>

      <section id="safety" className="safety-section wrap" aria-labelledby="safety-title">
        <div className="safety-panel"><div><p className="eyebrow">Designed for real life</p><h2 id="safety-title">Good company.<br/>Better boundaries.</h2><p className="safety-description">We&apos;re building safety into Noxu from the start.</p></div><div className="safety-list"><div><span className="check-icon" aria-hidden="true">✓</span><div><h3>You choose who joins.</h3><p>Hosts approve requests. Only small groups at host-confirmed public places.</p></div></div><div><span className="check-icon" aria-hidden="true">✓</span><div><h3>Your location stays yours.</h3><p>Review the public venue before joining. No personal GPS is shared.</p></div></div><div><span className="check-icon" aria-hidden="true">✓</span><div><h3>Community accountability.</h3><p>Report and block members. Staff review concerns manually.</p></div></div></div></div>
      </section>

      <section className="closing wrap"><div><p className="eyebrow">Coming to the Tri-City</p><h2>See you <span>out there.</span></h2></div><Link href={destination} className="primary-button">{account ? label : "Join Noxu"} <Arrow/></Link></section>
      <footer className="site-footer wrap"><a className="wordmark" href="#top" aria-label="Noxu home">noxu<span>.</span></a><p>Made for life outside your screen.</p><span className="site-policy-links"><Link href="/privacy">Privacy</Link><Link href="/terms">Beta rules</Link></span></footer>
    </main>
  );
}

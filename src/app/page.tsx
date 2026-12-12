import Link from "next/link";
const concepts = [
  { n: "01", title: "Coffee after class.", detail: "A low-key catch-up, a new face, and no elaborate plans.", category: "Coffee & conversation", style: "coffee" },
  { n: "02", title: "One more for doubles.", detail: "Find someone for your next game without chasing group chats.", category: "Sports & outdoors", style: "sports" },
  { n: "03", title: "A film worth leaving home for.", detail: "Make the plan first. Find the company second.", category: "Films & culture", style: "film" },
];
export default function Home() {
  return <main className="site">
    <header className="masthead"><Link className="wordmark" href="/" aria-label="Noxu home">noxu<span>.</span></Link><div className="edition">CHANDIGARH / TRI-CITY<br/>CONCEPT EDITION 01</div><a className="navlink" href="#how">How it works ↗</a></header>
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-copy"><p className="eyebrow"><span className="dot"/> Made for life outside your screen.</p><h1 id="hero-title">Your friends<br className="desktop-break"/> are busy.<br/><em>The city isn’t.</em></h1><p className="intro">Coffee after class. A movie tonight. Badminton on Sunday. Find people who are up for the same things you are.</p><a className="cta" href="#ideas">See what Noxu is about <span aria-hidden="true">↗</span></a></div>
      <div className="poster" aria-hidden="true"><div className="poster-top"><span>THE GOOD KIND<br/>OF GOING OUT.</span><span>30.73° N<br/>76.78° E</span></div><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orbit orbit-three"/><div className="poster-type">OUT<br/><i>OF</i><br/>OFFICE<span>.</span></div><div className="poster-bottom"><span>LESS SCROLLING.</span><span>MORE REAL LIFE.</span></div></div>
    </section>
    <div className="strip"><span>SMALL GROUPS</span><span>LOCAL PLANS</span><span>REAL COMPANY</span><span>NO SWIPING</span></div>
    <section className="ideas" id="ideas"><div className="section-head"><p className="eyebrow">01 / THE EVERYDAY</p><h2>Good plans don’t<br/>need a big occasion.</h2><p>Examples of what you could do on Noxu. These are concepts, not live events.</p></div><div className="concept-grid">{concepts.map(c=><article className="concept" key={c.n}><div className={`concept-art ${c.style}`} aria-hidden="true"><span>{c.n}</span><div className="shape"/></div><p className="eyebrow">{c.category}</p><h3>{c.title}</h3><p>{c.detail}</p></article>)}</div></section>
    <section className="how" id="how"><p className="eyebrow">02 / FROM SCREEN TO STREET</p><h2>Make the plan.<br/>Meet the people.</h2><div className="how-grid">{[["01","Find a plan","Choose something nearby that suits your time and budget."],["02","Join in","Request a spot. The host confirms who is coming."],["03","Actually go","Coordinate privately and meet in a public place."]].map(([n,t,d])=><div key={n}><span className="number">{n}</span><h3>{t}</h3><p>{d}</p></div>)}</div></section>
    <footer><div><Link className="wordmark" href="/">noxu<span>.</span></Link><p>More real life. Less scrolling.</p></div><div className="footer-note">Day 1 concept preview · Not a live service.{process.env.NODE_ENV === "development" && <><br/><Link href="/setup">Development setup ↗</Link></>}</div></footer>
  </main>;
}

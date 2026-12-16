"use client";
import { useState } from "react";
import { categories, plans, type Category, type Plan } from "./content";

function PlanCard({ plan }: { plan: Plan }) {
  return <article className="plan-card">
    <div className={`plan-art art-${plan.palette}`}>
      <div className="art-top"><span>noxu.</span><span>{plan.category}</span></div>
      <p className="art-headline">{plan.headline}</p>
      <div className="art-bottom"><span>{plan.area}</span><span>Plan idea</span></div>
    </div>
    <div className="plan-description">
      <p className="plan-kicker">{plan.timing} <span aria-hidden="true">·</span> {plan.company}</p>
      <h3>{plan.title}</h3>
      <p className="plan-note">{plan.note}</p>
      <div className="plan-meta"><span>Example budget</span><strong>{plan.budget}</strong></div>
    </div>
  </article>;
}

export function PlanExplorer() {
  const [active, setActive] = useState<Category>("All plans");
  const visible = active === "All plans" ? plans : plans.filter(p => p.category === active);
  return <section className="section explore" id="explore" aria-labelledby="explore-title">
    <div className="section-heading">
      <div><p className="overline">01 / Make time for something good</p><h2 id="explore-title">What’s your<br className="wide-only"/> kind of plan?</h2></div>
      <p>Big weekends, little breaks, and everything in between. Explore the kinds of activities we’re building Noxu around.</p>
    </div>
    <div className="filter-row" role="group" aria-label="Filter example plans">
      {categories.map(category => <button type="button" key={category} aria-pressed={active === category} onClick={() => setActive(category)}>{category}</button>)}
    </div>
    <div className="plan-grid" aria-live="polite">{visible.map(plan => <PlanCard key={plan.id} plan={plan}/>)}</div>
    <p className="sample-caption">Illustrative plans and budgets only. These are not live listings or bookable events.</p>
  </section>;
}

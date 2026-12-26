export type TrustSummary={rating:number|string|null;reviewers:number;hosted_groups:number};
export function HostTrust({trust}:{trust:TrustSummary|null}){
 if(!trust)return null;
 const rated=trust.rating!==null&&trust.reviewers>=3;
 return <section className="trust-summary" aria-label="Host participation history"><div><span className="venue-result-label">Host history</span><strong>{rated?Number(trust.rating).toFixed(1)+' / 5':'New to host feedback'}</strong><p>{rated?trust.reviewers+' distinct guest ratings':'Ratings appear after three guests across two meetups.'}</p></div><div className="trust-count"><strong>{trust.hosted_groups}</strong><span>group check-ins</span></div><p className="field-note">Self-recorded participation and guest feedback, not identity or safety verification.</p></section>;
}

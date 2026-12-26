import {CITIES} from './account';
import {contactPattern} from './safety';

export const VENUE_KINDS=['Cafe or restaurant','Cinema','Shopping centre','Sports venue','Museum or gallery','Public event venue','Staffed recreation centre','Other staffed public venue'] as const;
export type VenueInput={name:string;city:string;locality:string;address:string;kind:string};
export type PublicVenue=VenueInput&{id:string;source:'legacy_reviewed'|'host_added';active?:boolean};
export type VenueSearchResult={saved:PublicVenue[];suggestions:VenueInput[];provider:'available'|'not_configured'|'limited'|'unavailable'|'skipped'};
const privateLocation=/(^|[^a-z0-9])(private residence|private home|my home|house no|flat\s*\d|apartment\s*\d|hotel room|room\s*\d|isolated location|residential address)([^a-z0-9]|$)/i;
export function validVenue(v:VenueInput){
 return v.name.trim().length>=2&&v.name.length<=100&&(CITIES as readonly string[]).includes(v.city)&&v.locality.trim().length>=2&&v.locality.length<=100&&v.address.trim().length>=5&&v.address.length<=200&&(VENUE_KINDS as readonly string[]).includes(v.kind)&&!contactPattern.test([v.name,v.locality,v.address].join(' '))&&!privateLocation.test([v.name,v.locality,v.address].join(' '));
}
export function mapUrl(name:string,address:string,city:string){
 return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([name,address,city,'India'].filter(Boolean).join(', '));
}
const categories=['catering.cafe','catering.restaurant','entertainment.cinema','commercial.shopping_mall','sport.stadium','sport.sports_centre','entertainment.museum','entertainment.culture','entertainment.bowling_alley','entertainment.amusement_arcade','entertainment.escape_game','sport.sports_hall','sport.fitness.fitness_centre'];
const rect='rect:76.58,30.56,76.99,30.86';
export function providerUrl(query:string){
 const url=new URL('https://api.geoapify.com/v2/places');
 url.search=new URLSearchParams({categories:categories.join(','),filter:rect,name:query,limit:'10',lang:'en'}).toString();
 return url;
}
function kindFor(categories:string[]):string{
 const has=(s:string)=>categories.some(c=>c===s||c.startsWith(s+'.'));
 if(has('catering'))return VENUE_KINDS[0];
 if(has('entertainment.cinema'))return VENUE_KINDS[1];
 if(has('commercial.shopping_mall'))return VENUE_KINDS[2];
 if(has('sport'))return VENUE_KINDS[3];
 if(has('entertainment.museum')||has('entertainment.culture'))return VENUE_KINDS[4];
 return VENUE_KINDS[6];
}
export function parsePlaces(body:unknown,city:string):VenueInput[]{
 if(!body||typeof body!=='object'||!('features' in body)||!Array.isArray(body.features))return [];
 const result:VenueInput[]=[];
 for(const item of body.features.slice(0,20)){
  if(!item||typeof item!=='object'||!item.properties||typeof item.properties!=='object')continue;
  const p=item.properties as Record<string,unknown>;
  const string=(x:unknown)=>typeof x==='string'?x.trim():'';
  const name=string(p.name),address=string(p.formatted),locality=string(p.suburb)||string(p.district)||string(p.neighbourhood)||string(p.city)||city;
  const cats=Array.isArray(p.categories)?p.categories.filter((c):c is string=>typeof c==='string'):[];
  // Only named public-place candidates, never residential/address results.
  if(!cats.some(c=>categories.some(k=>c===k||c.startsWith(k+'.')))||string(p.country_code).toLowerCase()!=='in')continue;
  const actual=string(p.city);
  const normalized=actual.toLowerCase();
  const selected=city.toLowerCase();
  if(actual&&!normalized.includes(selected)&&!(city==='Mohali'&&['sahibzada ajit singh nagar','sas nagar','s.a.s. nagar','ajitgarh'].some(alias=>normalized.includes(alias))))continue;
  const venue={name,city,locality:locality.slice(0,100),address,kind:kindFor(cats)};
  if(validVenue(venue)&&!result.some(v=>v.name===name&&v.address===address))result.push(venue);
 }
 return result.slice(0,10);
}

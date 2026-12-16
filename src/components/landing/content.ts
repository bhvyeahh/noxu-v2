export const categories = ["All plans", "Coffee & food", "Sports", "Culture", "Outdoors", "Games"] as const;
export type Category = (typeof categories)[number];
export type Plan = { id: string; category: Exclude<Category, "All plans">; title: string; headline: string; area: string; timing: string; budget: string; company: string; note: string; palette: string };
export const plans: Plan[] = [
  { id: "coffee", category: "Coffee & food", title: "Coffee, no agenda.", headline: "Coffee\nfor company.", area: "Chandigarh", timing: "After class", budget: "₹100–250", company: "3–5 people", note: "An hour, a good coffee and a few new faces.", palette: "coffee" },
  { id: "sport", category: "Sports", title: "One more for doubles.", headline: "Anyone\nfor doubles?", area: "Mohali", timing: "Weekend morning", budget: "₹100–200", company: "4 people", note: "Find someone for a casual game, whatever your skill level.", palette: "sport" },
  { id: "film", category: "Culture", title: "A film worth going out for.", headline: "See you\nat the movies.", area: "Panchkula", timing: "Evening", budget: "₹200–400", company: "3–6 people", note: "A shared film and a conversation on the way out.", palette: "film" },
  { id: "walk", category: "Outdoors", title: "A walk before the world wakes.", headline: "A little\nfresh air.", area: "Chandigarh", timing: "Morning", budget: "Free", company: "3–6 people", note: "A relaxed public-place walk and an easy way to meet people.", palette: "walk" },
  { id: "games", category: "Games", title: "The good kind of game night.", headline: "Your\nnext move.", area: "Kharar", timing: "Weekend evening", budget: "₹100–300", company: "4–6 people", note: "Learn a new board game or bring an old favourite.", palette: "games" },
];
export const areas = ["Chandigarh", "Mohali", "Panchkula", "Kharar"] as const;
export const times = ["Today / tomorrow", "This weekend", "Whenever I'm free"] as const;

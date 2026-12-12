# Product charter — provisional Day 1 decisions

Noxu: activity-first social discovery for adults. Original headline: Your friends are busy. The city isn't. Primary segment: 18+ students living away from home, newcomers and young professionals in Chandigarh, Mohali, Panchkula and Kharar. Initial launch concentration: one locality/campus-adjacent cluster, not the whole region. No dating, no swiping, no private-home meetups in initial hosted experiences.

## Core jobs
I have time today/this weekend and want company for something affordable. I need a few trustworthy people for a specific plan. I want to find recurring activities without joining dozens of chats.

## MVP journey
Explore public safe summaries → verify email → profile (18+, display name, area, interests) → create/request a plan → host approves atomically → accepted participants get venue and private plan chat → attend → optional feedback/report → return. Hosts must be able to cancel; participants can withdraw. Browsing never reveals precise home location. Public display of exact venue is withheld for community plans until approval; curated public events may show public venue when appropriate.

## Prior product inheritance (source: original Noxu-Life.zip)
HeroText.tsx: preserve original headline, remove stale launch date and unsupported scarcity. Beacon.ts: keep scheduling, capacity, categories, private venue and expiry concept; no destructive TTL. Request.ts: keep unique plan/user request and host approval; defer hold status. User.ts: retain interests, bio, privacy, adult eligibility; do not copy immutable gender/age or public arbitrary score. review.ts: retain attendance and feedback but enforce eligible participants, time and uniqueness; no punitive automatic shadowbans. Chat: plan-scoped authorization, archiving and retention policy. Trips deferred. Waitlist records may be imported only after lawful purpose/consent review, deduplication and backup; never use fake counts.

## MVP exclusions
Map, GPS tracking, matching algorithms, native apps, public direct messages, payments, public popularity scores, mandatory membership, private-home events, and multi-city expansion.

## Measures
Completed real-world plans, attendance, fill rate, median time to first approval, repeat attendance within 30 days, report resolution, and actual paid demand. Initial target 100 genuine registrations, 3 manually hosted public events, 15 paid reservations and 30 completed attendances; hypotheses only. Do not invent metrics or show sample cards as live events.

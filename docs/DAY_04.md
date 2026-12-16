# Day 4: real discovery

- Session-aware marketing page, proxy refresh on `/` and `/saved`, guest route redirects, homepage revalidation after login/logout/profile save.
- Responsive Explore layout; actual future published plans; title, city, category and IST date filters; paginated feed; details and private bookmarks.
- Migration introduces plans and saved_plans; profile-completed users can read only upcoming published plans, no authenticated write grants to plans until Day 5. Bookmarks owner-only. No exact location or host identity fields exposed via the API.
- Day 5: host creation, edit, cancellation, public host identity with a distinct privacy-safe model; Day 6: join approvals and atomic capacity.
- No automatic seed data. Optional, explicitly marked development fixtures and cleanup supplied.
- Delivered source, pending full local acceptance and live policy testing.

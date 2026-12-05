# Working lessons (owner-approved, 5 Dec 2026)

Short summary of the videos Emmanuel shared, plus how he wants agents to work. Read this instead of the source PDFs; never re-read or attach the PDFs (tens of thousands of words, wasted credits).

## How to work with Emmanuel (saves his credits)
- Don't read the code up front. Grep for the exact spot and open only that.
- Mid-size model and medium effort for small edits.
- When a new chat would save credits (long chat, new feature or screen group, or he was away over an hour), end the message with a copy-paste handoff prompt that includes this section and the lessons below. Don't suggest a new chat otherwise.
- Releases are silent (`scripts/release.sh "summary" --quiet`); report what shipped in chat.
- Update the whole journey: every screen reached from a changed screen gets the same look in the same pass (see AGENTS.md).

## Design lessons
1. References beat descriptions. Work from screenshots and named apps he likes, not long text prompts.
2. Mockup first, real build second: a throwaway page with 2-3 directions at 390x844; he picks; only then touch the app.
3. Design first, animation second, in separate passes.
4. Avoid the stock AI look (same grey, radius, font everywhere). Set own colors, radius and type once, apply everywhere. No component library; the app is plain JS.
5. Specific feedback only ("bubble 8px higher, text darker"). If he can't say what is wrong, describe what is on screen so he can name it.
6. Big redesigns: independent review pass (not by the builder) against a target score, only when he asks.
7. From the founder interviews: simple design that copies what already works; first 5 seconds must show what the app is and what he gets; small delight on tap (the companion); a good first-time onboarding drives retention.
8. Credit habits: one topic per chat; handoff notes instead of long chats; don't resume a chat after an hour idle.

## Open UI problem (5 Dec 2026)
The app looks like several apps: light underwater Home, dark navy glass screens, black-and-gold serif Kitchen/Workout Lab, rainbow Scan sheet, a different Studio layout. Five primary-button styles, two fonts, changing back button, clipped cards, overlaps, an unlabeled orb on Home, and "ghost" screens still reachable in old styling. Plan: mockup (Home + Water + Kitchen) -> one shared token layer -> scripted inventory of screens/sheets, owner marks keep/delete -> one screen group per chat.

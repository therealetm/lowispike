-- Creator School seed, 29 Dec 2026. School is FREE and OPEN (Emmanuel): all lessons public,
-- pricing lives at the Creator door. Safe to run twice: replaces all school_lessons.
-- Does not touch price/selling settings.
begin;
delete from public.school_lessons;
insert into public.school_lessons (pos, module, title, body, video, secs, steps) values (1, 'Module 1 · Start clean', 'Stop inventing content ideas', 'Stop inventing content ideas.

Steal one proven recurring series. Introduce yourself in every episode. Show the work. Give people a way to buy. Repeat tomorrow.

This is not something you try once. This is the daily format.

Every video is someone''s first video. Most people watching have never seen you. They do not know who you are, what you do, or why they should stay. Your followers hear a familiar recap. New viewers finally get the context.

I learned this the hard way. I built frameworks for years and kept starting again. The format that works is boring on purpose: same opening, same promise, new proof every day.', 'https://lowispike.com/studio/school-audio/lesson-1.mp3', 42, '["Pick one recurring series you can repeat daily", "Write your one-line intro: name, what you do, goal", "Open Creator Studio and choose today''s proof"]'::jsonb);
insert into public.school_lessons (pos, module, title, body, video, secs, steps) values (2, 'Module 1 · Start clean', 'Clean identity, clean start', 'You are not building a social account. You are building a media asset.

Old followers, friends and family know you in a different context. The platform tests your video on them first. If they do not engage, your reach dies before strangers ever see it.

So start clean. Fresh account. Do not sync contacts. Do not follow friends. Do not announce it to your group chat.

Your bio is not about you. It is the transformation, in one clear sentence. No life story. No quotes. No emoji everywhere.

I archived 53 reels and started again. Zero is powerful, because then the only thing that decides your growth is execution.', 'https://lowispike.com/studio/school-audio/lesson-2.mp3', 43, '["Create the fresh account, no contact sync", "Write the bio as one transformation sentence", "Set a clean profile photo, black and white if it fits you"]'::jsonb);
insert into public.school_lessons (pos, module, title, body, video, secs, steps) values (3, 'Module 1 · Start clean', 'One audience, one offer, one door', 'Find your stage first. Are you invisible, inconsistent, or visible but not selling? The fix is different at each stage, and most people use the wrong one.

Then lock three things for 30 days: one audience, one offer, one door. One door means one call to action that never changes. Mine is simple: DM the word APP.

Views without a door are just dopamine. If you do not direct people, they leave.

I broke this rule for years: many accounts, many offers, many keywords. Nothing compounded. Repetition builds recognition. Recognition builds trust.', 'https://lowispike.com/studio/school-audio/lesson-3.mp3', 40, '["Name your stage in one sentence", "Write your one audience and one offer", "Pick your one door and put it in your bio"]'::jsonb);
insert into public.school_lessons (pos, module, title, body, video, secs, steps) values (4, 'Module 2 · The daily series', 'Introduce yourself in every episode', 'Different niches. Same video. The business changes, the skeleton does not.

Beat one, identity: hi, I am your name. Beat two, what you do. Beat three, the public goal: this is part X of the goal. Beat four, today: today I am doing this. Beat five, proof: show the work or the result. Beat six, the door: buy, book, download, message, or follow.

Keep identity, thing and goal the same every day. Only change what you did today.

My version is the Day X diary. The hook is the intro, the day number sits in the short outro, and the food visual carries the advert while the voice carries the thought.', 'https://lowispike.com/studio/school-audio/lesson-4.mp3', 41, '["Fill in the six beats for your series", "Record today''s proof, not a promise", "Post it with the same intro as tomorrow"]'::jsonb);
insert into public.school_lessons (pos, module, title, body, video, secs, steps) values (5, 'Module 2 · The daily series', 'Steal the structure, add your truth', 'Scripts are never invented from zero. Find a video that already worked, keep 70 to 80 percent of the hook and structure, and remix it in your own words.

Sound like a real person thinking out loud. Never like an ad. If your product appears, it appears like a casual thought, then you go straight back to the topic. But anyway.

Check the comments of the original. What did viewers miss, argue about, or ask for? That is your twist.

In Creator Studio, the swipe file is your source. Pick the proven script first, then make it yours. Source before scripting, every time.', 'https://lowispike.com/studio/school-audio/lesson-5.mp3', 36, '["Pick one proven video from the swipe file", "Keep the hook structure, change the truth to yours", "Read the comments and add the missing angle"]'::jsonb);
insert into public.school_lessons (pos, module, title, body, video, secs, steps) values (6, 'Module 2 · The daily series', 'The craft locks: hook, one idea, loop', 'Hook in the first three seconds. No slow intro, no hey guys. The hook creates tension, breaks a belief, or exposes a mistake.

Then one idea. Not three, not five. Clarity beats density. Fifteen to eighteen short lines is enough for a minute. Every line carries an image, a number, a shock, a hope, or an action.

Close by looping back to the hook, so the end feels like the beginning and people watch again.

Write for reposts. Comments are the key metric. If nobody has anything to say, the thought was too safe or too vague.', 'https://lowispike.com/studio/school-audio/lesson-6.mp3', 37, '["Write the hook first, under twelve words", "Cut the script to one idea", "Make the last line echo the first"]'::jsonb);
insert into public.school_lessons (pos, module, title, body, video, secs, steps) values (7, 'Module 3 · Make it in the Studio', 'Brain and delivery are separate', 'Your AI is the brain. The clone, the voice, the visual: that is delivery. You supervise. You never hand over the thinking.

Clean input, clean output. Write intent, not essays: who is this for, what is the tension, what should shift? Pick the strongest hook. Regenerate the hook only, never the whole script. Five minutes from idea to script, or you are procrastinating.

And count before you spend. Preview first, approve, then generate. One take where you can, fixes in the edit. That is how you create daily without burning money or burning out.', 'https://lowispike.com/studio/school-audio/lesson-7.mp3', 39, '["Give the Studio a clear intent, not an essay", "Make the free preview first", "Approve it yourself before any generation"]'::jsonb);
insert into public.school_lessons (pos, module, title, body, video, secs, steps) values (8, 'Module 3 · Make it in the Studio', 'Words are the content, visual is the advert', 'The spoken words are the content. The visual is the advertisement for your world, your product, your app.

So do not describe the sentence. Make its meaning visible. A metaphor people understand without language beats a pretty picture that says nothing.

Keep it clean. No burned-in captions unless they earn their place. Real screens, real proof, never fake interface pictures. End on the action you want remembered: for me, the phone scan and the verdict.

Calm cuts. Real sounds. It should feel like a person, not a render.', 'https://lowispike.com/studio/school-audio/lesson-8.mp3', 35, '["Choose the visual that shows the meaning", "Use real screens and real proof only", "End on the one action people should remember"]'::jsonb);
insert into public.school_lessons (pos, module, title, body, video, secs, steps) values (9, 'Module 4 · Sell without pitching', 'Give them a door, not a pitch', 'Attention is not enough. Give them a door.

The video stays clean and valuable. The bio and the store do the selling. One keyword, never changing, so people remember it without thinking. Mine is APP.

When someone messages you, that small action is commitment. They are no longer a passive viewer. Answer with clarity, not hype: here is the breakdown, here is the link, here is the next step.

No video without a door. But also no pitch inside the video. Both rules, at the same time. That is the whole trick.', 'https://lowispike.com/studio/school-audio/lesson-9.mp3', 33, '["Put your one door in the bio today", "Prepare the one clear reply message", "Check your messages and answer with clarity"]'::jsonb);
insert into public.school_lessons (pos, module, title, body, video, secs, steps) values (10, 'Module 4 · Sell without pitching', 'Master first, then multiply', 'Once the loop runs, you can multiply it. If someone asks how you do this, do not explain for thirty minutes. Send them into the same system. They learn, they post, their audience asks, and the distribution is no longer only you.

But only after you are consistent, and you understand positioning, retention and conversion. Most people try to scale before they master. Master first. Expand later.

You are not a content creator chasing trends. You are a system operator building infrastructure. Run it daily. Refine it weekly. Scale it yearly.

No income is promised here. You learn the steps. What you build with them is yours.', 'https://lowispike.com/studio/school-audio/lesson-10.mp3', 43, '["Run the loop daily for 30 days first", "Share your door when people ask how", "Review weekly: keep what worked, cut the rest"]'::jsonb);
commit;

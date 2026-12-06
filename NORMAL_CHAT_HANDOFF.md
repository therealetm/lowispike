# LOWiSPIKE: handoff for a planning chat

Paste this whole text into a new chat. Attach these pictures with it:
- the Home picture (`stream-home.jpg`: the jellyfish on the rock by the glowing stream);
- the cat focus app screenshots;
- the penguin runner clip, if you still have it.

---

## Who I am and what I need from you

I'm Emmanuel, founder of LOWiSPIKE. I've built a first version over 3 months, and I'm now starting a **new, simpler
app** from a clean codebase. This chat is for **deciding what the new app is**: the concept, the screens, the
game loop, the shop, the words. A separate coding chat will build it later from what we decide here.

**How I like to work**
- I think in pictures. Show me with short descriptions, simple sketches or screen-by-screen walkthroughs, not
  long essays.
- Give me a clear recommendation when I ask "what should I do". Don't give me a list of options with no opinion.
- Keep it simple. The old app grew too big and buggy. The new one should do one thing very well.

At the end of our planning, write me a **build brief** for the coding chat (section 7).

---

## 1. What LOWiSPIKE is

A mobile health and food app that turns everyday metabolic habits (the gap between meals, water, movement, food
choices) into a cosy game.

**Audience:** people who want gentle support around food, blood sugar and energy, without shame or medical language.
Often tired, mostly on iPhone, some on older Android phones.

**Languages:** English, German and Spanish.

---

## 2. Decided for the new app

1. **One companion for everyone:** a see-through **jelly cell** (a glowing glass jellyfish-cell), looking exactly
   like the one in my Home picture. Like the cat app, everyone gets the same creature. No per-person creatures and
   no star-sign versions.
2. **The only way to make it yours is to buy things:**
   - looks for the jelly (colours, glows, small accessories);
   - backgrounds for its corner of the world;
   - small objects around it.

   This works like the cat app's wardrobe:
   - coins (the cat app's "fish") earned by using the app;
   - or a small in-app payment per item;
   - perhaps a Pro membership with seasonal sets.
3. **Home is the jelly's corner of a glowing metabolic world:**
   - the jelly rests on a dark rock beside a glowing turquoise and gold stream;
   - vessel-trees arch overhead and open into a galaxy;
   - it's dark mode only: navy-black, turquoise light and silver, with gold only as a small accent;
   - it's cellular and never human: no furniture, rooms or people.
4. **Home must also work as a wallpaper:** beautiful when nobody touches it, gently alive (the stream flows, the
   jelly pulses, sparks rise), so people screenshot and share it.
5. **Home is also a runner game,** in the style of the penguin clip, Temple Run or Subway Surfers: tap the jelly and
   it glides down the stream toward the galaxy. You swipe between lanes and up or down to collect light and dodge
   things.
6. **There's a countdown, like the cat app's focus timer.** My natural version is the **meal gap**: the time since
   your last meal, with a timer you can start.
   - While it runs, the jelly rests in its corner.
   - When it ends, you get a small gift to trade for coins.
7. **Distribution is short-form video** (TikTok, Reels). Every screen must look great screen-recorded.

---

## 3. Rules that still hold

**Health**
- Education only, gentle and general. No invented glucose numbers, no diagnosis, no treatment promises, no
  fertility claims.
- The game can *show* ideas (steady water keeps the stream calm, a sugar rush makes it wild), but must never claim
  that a player has insulin resistance, PCOS and so on.

**Rewards**
- **Never reward longer fasting.** Countdown rewards stop at a fixed cap (my old rule: nothing past 16 hours).
- Rewards come only from completed real actions, and each action pays once. Taps and opening screens earn nothing.

**Tone**
- No guilt, no alarm. Short, warm, playful words.
- **The grandma test:** would a tired grandma understand a screen in two seconds, and see what she gets by
  tapping?
- No emojis in the interface; use drawn symbols. The companion only speaks after something real happens, never on
  every tap or page change.

**Look**
- Clear glass bubbles that squish when tapped.
- Silver 3D bubbles for tabs.
- Liquid only inside bubbles that track something.
- Nothing covers the jelly or the food.

**Business**
- The jelly levels up with use. My old app had 25 levels, with evolutions at certain points; we can simplify that.
- Existing members and their accounts move to the new app; the backend (Supabase) stays the same.

---

## 4. What my old app had

These are candidates. We decide what stays.
- Home ring of bubbles around the companion.
- Meal gap (fasting timer).
- Water.
- Scan (barcode and meal photo).
- Kitchen (fridge, pantry, receipts, a kitchen game).
- Workout Lab (gym, guided workouts).
- Sleep.
- Community: chat, feed, a ranking and a family tree.
- A creator Studio for making videos.

**My worry:** it got too big, so the new app should launch with very little.

---

## 5. What I learned from successful app founders

From 92 Starter Story interviews:
- Many winners rebuilt their first version before launch.
- "Every app is simple, sometimes it's just one main killer feature." Pick one core value and defend it.
- Ship early. If you're not embarrassed by your first version, you launched too late.
- Short-form video is the main growth channel.

---

## 6. Help me decide

1. **The core loop in one sentence.** My draft: *meal-gap countdown, then a gift, then the shop, then a jelly that
   looks like yours.* Is that the killer feature, or is it the runner?
2. **Runner and countdown together:** how do they fit on one Home without clutter? For example: the wallpaper by
   default, the countdown as one bubble, the runner when you tap the jelly?
3. **What does the runner teach,** in a gentle, non-medical way, and what does playing it earn?
4. **The shop:** item categories, prices in coins, what's free and what's paid, and whether to have a Pro membership.
5. **Version 1 scope:** the fewest screens that still make people come back daily. Which old features come later or
   never?
6. **Coins:** how they're earned (countdown, water, scanning, the runner) with daily caps, so nobody farms them.
7. **Onboarding:** the first 60 seconds, as charming as the cat app's ("Hi, I'm …, wanna give me a nickname?").
8. **A name for the jelly** that everyone shares (people can give it a nickname, like the cat app).

---

## 7. What I want at the end

A **build brief** for the coding chat:
- the core loop;
- the screen list for version 1, with what each screen shows and does;
- the shop items and prices;
- coin rules with caps;
- the runner's rules;
- the onboarding copy in English, German and Spanish;
- the open questions.

Short, clear, and decided.

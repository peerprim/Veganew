# Veganew: build brief (prep only, nothing built yet)

## One line
A clean, 2027-style phone app that helps people new to veganism cook simple meals from what they already have, and learn a little more every time they cook.

## The hidden idea (never shown in the UI)
Every feature quietly connects three things: **making food, food systems, and spending less**. The user never sees a "save money" screen. It just happens because:
- Recipes start from the pantry, so less is bought and less is wasted.
- Swaps and substitutes replace expensive or missing items with cheap staples.
- Skills carry over between recipes, so the user needs fewer recipes over time.
- Cheap staples (rice, beans, lentils, oats) are always the easy path.

## What the old app (Larder) already proved, from the screen recording
Keep these; they work.
- **3 tabs:** Pantry / Explore / Create, with a floating "Ask chef" button on every screen.
- **Pantry:** chip toggles grouped by category (Grains & starch, Legumes & protein, Veg & fruit, Nuts & seeds, Flavour shelf, Baking & sweet, Kitchen gear). Tapped chips turn green with a check. It remembers them. "Clear everything" resets. A counter shows "12 in your pantry · 1 thing you can cook" and a "See what I can make" button.
- **Explore:** sub-tabs Recipes / Pairs / Skills. Recipe cards show "Missing 1–2 things" with a swap hint. Pairs works by ingredient or by sauce.
- **Skill tags** (purple "Loosen with water · new", "Salt & acid balance · new") appear inside recipe steps. This is the hidden learning layer.
- **Recipe screen:** numbered steps, a "Goes on" row, **Add to prep** and **I cooked this**.
- **Create:** quick combos (Rice + tahini sauce + crispy chickpeas), then pick a base, a main and a sauce.
- **Chef chat:** knows your pantry, suggests starter questions ("What should I buy first?", "Why does my tahini sauce go clumpy?").
- **Look:** dark forest green, mint accent, rounded chips, floating pill nav.

## What Veganew changes
| Area | Larder | Veganew |
|---|---|---|
| Audience | Per himself | People new to veganism: plain words, no assumed knowledge |
| Ingredient lookup | Pantry search only | Tap any ingredient to see **substitutes, what it does, and what goes with it** |
| Categories | Sauces and mains | Add **Sauces, Protein (tofu, tempeh, seitan), Snacks, Desserts, Smoothies** as their own learning tracks |
| Skills | Tags inside recipes | A visible but quiet **Skills list** that fills in as you cook (the "experience" counter, shown lightly) |
| Chef | Floating helper | Same, plus "I have X, what can replace Y?" as a first-class question |
| Menus | Save multi-dish menus (Per's wish) | Keep for phase 2 |

## Decisions so far
- Fresh app on Netlify, English only, live on the public web (open by link, no install needed).
- **Reuse all Larder recipes, images included.** They are imported once into Veganew's own data, not rebuilt.
- **Every recipe has real measurements and a portion control** (for example 1 / 2 / 4 / 6 servings). Changing servings rescales all amounts and rounds them sensibly (1.5 tsp, not 1.4837).
- Metric and US units toggle, since beginners think in both.
- The chef can search the web live, on top of the pantry context.

## Screens (v1)
1. **Pantry:** as above, plus "Find an ingredient".
2. **Ingredient sheet:** opens from any chip. Shows what it is, 3 substitutes, 3 good pairings, 2 recipes using it.
3. **Explore:** Recipes / Pairs / Skills, plus the new tracks (Sauces, Protein, Snacks, Dessert, Smoothies).
4. **Recipe:** steps with skill tags, missing items with swaps, Add to prep, I cooked this.
5. **Create:** base + main + sauce builder.
6. **Chef:** chat, with the pantry as context.
7. **Prep list:** what to cook now, what to buy (small, plain, no prices shown).

## Data model (simple)
- `ingredients`: id, name, category, role (base, protein, sauce, flavour…), cheap_staple (true/false)
- `pantry`: ingredient_id, on_hand (toggle), updated_at
- `substitutes`: ingredient_id, substitute_id, note ("use half as much")
- `recipes`: id, track, time, image, base_servings, steps, skills[]
- `recipe_ingredients`: recipe_id, ingredient_id, amount, unit (g, ml, tsp, tbsp, cup, piece), optional
- `skills`: id, name, short explanation, times_practiced
- `cooked_log`: recipe_id, date (this feeds the hidden experience count)

## Build approach (matches how Per works)
- **Fresh app**, built from scratch. Larder is only a reference for what worked.
- One phone web app (installable to the home screen), **hosted on Netlify**. A local copy is saved in his Finder folder too.
- Plain static front end plus one Netlify Function for the AI chef, so the API key stays off the phone.
- Pantry and cooked log saved on the device first; accounts and sync only if others start using it.
- AI chef uses the pantry as context and lives behind one small endpoint, so it is easy to swap later.
- Order: (1) new project, Netlify deploy and the 3-tab shell in the new style, (2) ingredient sheet with substitutes, (3) new tracks, (4) skills counter, (5) menus and prep.

## Open questions (answer whenever, none block prep)
1. ~~New app or Larder renamed?~~ Decided: fresh app on Netlify.
2. ~~Old recipes~~ Decided: reuse them, with images.
3. ~~Language~~ Decided: English only.
4. ~~Chef internet~~ Decided: yes, live web.
5. Is this just for you for now, or will others use it soon? (This changes whether accounts are needed.)

## Kickoff prompt for the build session
> Build Veganew as a fresh app and deploy it on Netlify. Read `Veganew_Build_Brief.md` first. Use the Pantry / Explore / Create tabs, a floating Ask chef button and a clean dark green 2027 look, with my Larder screenshots as reference. Start with step 1 (project, Netlify deploy, 3-tab shell) and step 2 (ingredient sheet with substitutes). Import my existing Larder recipes and images (I will provide the Larder project files), and add amounts, units and a servings scaler to every recipe. Give me the live link to open on my phone before going further.

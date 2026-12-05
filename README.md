# Veganew
Phone-first app for people new to veganism. Cook from what you have, learn as you go.

- Hosted on Netlify. Every push to `main` deploys automatically.
- `public/` is the app (plain HTML/CSS/JS). `public/data.js` holds ingredients, swaps, skills and recipes.
- `netlify/functions/chef.mjs` is the Ask chef endpoint. It needs `ANTHROPIC_API_KEY` set in Netlify (Site configuration > Environment variables). Optional: `CHEF_MODEL`.
- Plan and decisions: `Veganew_Build_Brief.md`

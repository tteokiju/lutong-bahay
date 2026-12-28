# Kusina Letters 🍚💌

A cozy 3D web cooking & letter-sending experience inspired by *Loaf Letters* — featuring classic Filipino dishes (**Adobo**, **Sinigang**, and **Leche Flan**).

Cook warm dishes step-by-step in a soft matte-clay diorama kitchen, plate them with pre-made Filipino garnishes, slip a typewriter letter and doodle into a stamped envelope, and send a **shareable link** that anyone can open right in their browser to eat bite-by-bite.

## Features
- **3 Filipino Classics with Twists:**
  - **Adobo** (*Chicken Adobo*, *Pork Belly Adobo*, *Spicy Coconut Adobo*)
  - **Sinigang** (*Sinigang na Baboy*, *Sinigang na Hipon*, *Extra Asim Twist*)
  - **Leche Flan** (*Classic Caramel*, *Ube Halaya Flan*, *Calamansi Zest*)
- **Tactile Interactive 3D Steps (Three.js):** Chop garlic/veggies, tilt & pour soy sauce/tamarind/caramel, drop ingredients into the terracotta *palayok*, stir/whisk with swirling bubbles, turn the pastel-blue dial to steam, and flip & wobble the tin *llanera*!
- **Pre-Made Plating Studio:** Drag, rotate, and arrange Filipino garnishes (*steamed rice, boiled egg halves, toasted garlic chips, kangkong, shrimp, calamansi, siling labuyo, langka, macapuno, ube cream,* and more).
- **Zero-Backend Shareable Links:** Letters, doodles, stamps, dish choices, and garnish placements are compressed straight into the URL hash (`#gift=...`) with `lz-string`. Works 100% statically on GitHub Pages — no database or login required.
- **Recipient Mode:** Sealed stamped envelope → unseal & read the typewriter letter → tap the dish to take bites/spoonfuls with particle bursts and WebAudio foley.
- **Kusina Ref (Virtual Fridge):** Decorate your fridge door with draggable magnets & crayon doodles, and open it to revisit saved dishes.
- **Cozy WebAudio Foley:** Synthesized chop, pour, plop, swirl, simmer, ceramic clink, paper fold, bite, and kalimba chimes (zero external audio files).

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Deploy to GitHub Pages

This repo already includes a relative Vite `base: './'` config and a ready-to-run GitHub Actions workflow at [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).

1. Push this folder to a new GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Kusina Letters"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. On GitHub, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. Wait ~1 minute for the workflow to finish — your live site will appear at `https://<your-username>.github.io/<your-repo>/`.

You can also deploy in seconds to **Vercel** or **Netlify** with the default Vite build (`npm run build`, output folder `dist`).

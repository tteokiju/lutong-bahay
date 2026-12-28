# lutong bahay 🍲💌

A cozy 3D web cooking & letter-sending experience inspired by *Loaf Letters* — featuring classic Filipino dishes (**Adobo**, **Sinigang**, and **Leche Flan**).

Cook warm dishes step-by-step in a clean muted-blue, muted-orange, and white miniature kitchen, plate them with illustrated pre-made Filipino garnishes, slip a typewriter letter and doodle into an envelope with **vintage Republika ng Pilipinas stamps**, and send a **shareable link** that anyone can open right in their browser to eat bite-by-bite.

## Highlights
- **8 Filipino Classics with Authentic Simplified Steps:**
  - **Adobo** (*Chicken, Pork Belly, Spicy Gata*) — mince garlic, sear meat, pour toyo & suka, add laurel & peppercorns, simmer.
  - **Sinigang** (*Baboy, Hipon, Extra Asim*) — slice veggies, tear & pour *Sinigang Mix* foil sachet, add *gulay*, stir.
  - **Leche Flan** (*Classic, Ube Halaya, Calamansi*) — crack eggs, pour condensed milk, whisk gently, caramelize sugar, unmold *llanera*.
  - **Halo-Halo** (*Classic, Ube Special, Extra Flan*) — layer sweets in tall glass, crank ice shaver, pour evap milk, crown with ube, flan & scoop.
  - **Bulalo** (*Classic, Spicy*) — drop marrow beef shanks, skim foam off broth with slotted ladle, add corn & greens, slow simmer.
  - **Kare-Kare** (*Oxtail, Crispy Pork*) — add meat, pour peanut butter & atsuete sauce, stir thick, add *talong, sitaw & pechay* (served with *bagoong*).
  - **Lumpia** (*Shanghai, Veggie*) — mince filling, mix bowl, roll wrappers tight, deep-fry golden in wok.
  - **Sisig** (*Classic Pork, Extra Chili*) — grill pork slab, chop fine, crack egg onto cast-iron sizzling skillet, squeeze fresh calamansi.
- **Glossy Toy-Food 3D Diorama:** Studio `RoomEnvironment` PBR reflections, gradient custard & dripping caramel, sculpted corn rounds, ruffled cabbage/pechay, bone-in marrow shank, blue-speckled ceramic plates, cast-iron sizzling plate, and 2048×2048 soft shadows.
- **Physically-Modelled Kitchen Foley:** Real-time synthesized impacts (wood board chop, eggshell crack, porcelain clink), Minnaert liquid bubbles, Poisson frying crackles, foil tear, ice scraping, and dish-matched eating sounds — no synthetic beeps.
- **Vintage Filipino Stamps & Zero-Backend Sharing:** Perforated *PILIPINAS* stamps, typewriter notes, doodles, bite marks & disappearing toppings, all compressed into `#gift=...`.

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

# lutong bahay 🍲💌

A cozy 3D web cooking & letter-sending experience inspired by *Loaf Letters* — featuring classic Filipino dishes (**Adobo**, **Sinigang**, and **Leche Flan**).

Cook warm dishes step-by-step in a clean muted-blue, muted-orange, and white miniature kitchen, plate them with illustrated pre-made Filipino garnishes, slip a typewriter letter and doodle into an envelope with **vintage Republika ng Pilipinas stamps**, and send a **shareable link** that anyone can open right in their browser to eat bite-by-bite.

## Highlights
- **3 Filipino Classics with Twists:** Adobo (*Chicken, Pork Belly, Spicy Coconut*), Sinigang (*Baboy, Hipon, Extra Asim*), and Leche Flan (*Classic Caramel, Ube Halaya, Calamansi Zest*).
- **Direct Pointer-Following 3D Controls:** Knife follows your cursor over sculpted garlic cloves, pouring bottles drain precisely from their spout opening with splash ripples, whisk/wooden spoon track your touch inside the bowl/pot, burner dial rotates with your drag, and the brushed tin *llanera* lifts to reveal a jiggly flan.
- **Detailed Realistic Textures & Shadows:** Procedural bump maps for wood grain, clay pores, backsplash grout, rice grains, citrus segments, braised adobo glaze, and glossy caramel drips with 2048×2048 soft shadows.
- **Custom 3D-Matched Topping Icons:** Clean illustrated SVG icons matching exactly how each garnish looks on the plate.
- **Bite Marks & Eaten Toppings:** When recipients eat, food portions leave crumbs and nearby toppings visibly get nibbled before disappearing cleanly.
- **Vintage Filipino Postage Stamps:** Perforated heritage stamps (*Sampaguita, Pilipinas Sun, Calamansi, Mayon Post, Sulat Air, Jeepney*) with Manila postmarks.
- **Zero-Backend Share Links:** Everything compresses into `#gift=...` via `lz-string` and deploys statically on GitHub Pages.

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

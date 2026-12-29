# Deploying **Lutong Bahay** to Cloudflare Pages

This guide walks through deploying `tteokiju/lutong-bahay` to **Cloudflare Pages**, connecting a custom **"lutong bahay"** domain, updating Supabase Auth redirects, and verifying clean `/g/<code>` gift links.

---

## 1. Connect GitHub Repo to Cloudflare Pages

1. Sign in to the **Cloudflare Dashboard** → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Authorize GitHub and select **`tteokiju/lutong-bahay`**.
3. Configure the build settings:
   - **Project name:** `lutongbahay` *(gives you `https://lutongbahay.pages.dev` immediately)*
   - **Production branch:** `main`
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Under **Environment variables (Production & Preview)**, add:
   - `NODE_VERSION` = `22`
   - *(Optional, once your custom domain is live)* `VITE_PUBLIC_ORIGIN` = `https://lutongbahay.com` *(otherwise share links use `window.location.origin` automatically)*
   - `VITE_SUPABASE_URL` = `https://iipzvjywxeyunftmssco.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = *(your Supabase publishable / anon key)*
5. Click **Save and Deploy**.

> **CLI alternative (Wrangler):**  
> This repo includes `wrangler.toml`. You can also deploy directly from your terminal:
> ```bash
> npm run build
> npx wrangler pages deploy dist --project-name lutongbahay
> ```

### What is Already Configured for Cloudflare Pages
- **`vite.config.ts`**: Defaults to `base: '/'` and outputs cleanly to `dist/` (while GitHub Actions still sets `VITE_BASE_PATH='./'` so GitHub Pages continues working).
- **`public/_redirects`**: Routes `/g/*`, `/eat/*`, and `/*` to `/index.html` (`200`), so opening a shared `/g/<code>` gift link directly never returns a 404.
- **`public/_headers`**: Sets 1-year `immutable` caching for hashed `/assets/*`, `.glb`, `.gltf`, `.ktx2`, `.wasm`, `.webp`, and `/audio/*` with proper `model/gltf-binary` & `application/wasm` MIME types, and `max-age=0, must-revalidate` for `/index.html`.

---

## 2. Connect a Custom "Lutong Bahay" Domain

You can use `https://lutongbahay.pages.dev` right away while choosing a domain (for example, `lutongbahay.com`, `lutongbahay.ph`, `lutongbahay.site`, or `lutongbahay.app`).

### Option A — Buy via Cloudflare Registrar (Fastest, Auto-DNS)
1. In Cloudflare Dashboard, open **Domain Registration** → **Register Domains** and search for `lutongbahay` (`.com`, `.site`, `.app`, etc.).
2. Purchase the domain (Cloudflare charges at-cost wholesale pricing with free WHOIS privacy).
3. Go to **Workers & Pages** → **`lutongbahay`** → **Custom domains** → **Set up a custom domain**.
4. Enter `lutongbahay.<tld>` (and optionally `www.lutongbahay.<tld>`), then click **Activate domain**. Cloudflare automatically creates the CNAME record and provisions free HTTPS SSL within ~1–2 minutes.

### Option B — Connect an External Registrar (Namecheap, Porkbun, GoDaddy, dotPH)
1. In Cloudflare Dashboard, click **Add a site**, enter your purchased `lutongbahay.<tld>`, select the **Free** plan, and copy the two Cloudflare nameservers.
2. Paste those two nameservers into your registrar's DNS/Nameserver settings and wait for activation.
3. Go to **Workers & Pages** → **`lutongbahay`** → **Custom domains** → **Set up a custom domain** → enter `lutongbahay.<tld>` → **Activate domain**.

### Update Supabase Auth Redirect URLs (Required for Confirmation Emails!)
Once `lutongbahay.pages.dev` and/or your custom domain is live:
1. Open **Supabase Dashboard** → **Authentication** → **URL Configuration**.
2. Set **Site URL** to your primary domain (e.g. `https://lutongbahay.com` or `https://lutongbahay.pages.dev`).
3. Add both to **Redirect URLs**:
   - `https://lutongbahay.pages.dev/**`
   - `https://lutongbahay.<tld>/**`

---

## 3. Update Open Graph / Social Share Preview Tags

Shared `/g/<code>` gift links use the Open Graph & Twitter tags in `index.html` to show a clean preview card in Messenger, Discord, iMessage, and Instagram:

1. In `index.html`, once your custom domain is active, update these two URLs from `https://lutongbahay.pages.dev` to your domain:
   ```html
   <meta property="og:url" content="https://lutongbahay.com/" />
   <meta property="og:image" content="https://lutongbahay.com/og-preview.jpg" />
   <meta name="twitter:image" content="https://lutongbahay.com/og-preview.jpg" />
   ```
2. Replace `public/og-preview.jpg` (16:9 social preview card) anytime you want to refresh the social card artwork.
3. After deploying, test your preview card using Facebook Sharing Debugger or Discord/Messenger by pasting a live `https://lutongbahay.<tld>/g/<code>` link.

---

## 4. Short Gift Link Format & Backwards Compatibility

- **New format (Cloudflare Pages & custom domains):** `https://lutongbahay.<tld>/g/<code>`
  - Uses compact numeric dictionary indices (`ID_MAP` in `src/utils/share.ts`) + quantized garnish coordinates + Base64url encoding.
- **Backwards compatible:** Existing `/eat/<code>`, `#g=<code>`, legacy `#gift=<lz>` links, and legacy `?mode=gift&dish=...` query links all continue to decode and open cleanly.
- **Future ultra-short 5–6 char links:** See the `createShortKvGiftLink` stub in `src/utils/share.ts` and the commented `[[kv_namespaces]]` binding in `wrangler.toml` if you later want 6-character Cloudflare KV/D1 links for long notes and doodles.

---

## 5. Private Admin Console (`/admin`) & Security Checklist

- **Private URLs:** `/admin`, `/admin/analytics`, `/admin/gallery`, `/admin/settings` (all lazy-loaded in a separate chunk so regular players never download admin or 3D gallery code).
- **Single-email lock:** Enforced in Postgres RLS (`public.is_lutong_admin()` checking `auth.jwt() ->> 'email' = 'jaeda.iral@gmail.com'`) AND in `AdminGuard.tsx`.
- **Cloudflare Pages Environment Variables:**
  1. Go to **Workers & Pages → `lutongbahay` → Settings → Environment variables**.
  2. Add **`VITE_SUPABASE_URL`** and **`VITE_SUPABASE_ANON_KEY`** (public anon/publishable key ONLY).
  3. **NEVER** add or paste the Supabase `service_role` key in Cloudflare Pages frontend env vars or Git commits.
- **Database Migration:** `supabase/migrations/admin_analytics.sql` defines `game_sessions`, `analytics_events`, `app_settings`, clamped write-only RPCs (`log_session_heartbeat`, `log_analytics_event`), and admin-only `get_admin_dashboard_stats`.

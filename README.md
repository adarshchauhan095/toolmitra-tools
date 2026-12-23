# ToolMitra — Free Tools Website (Phase 1)

30 working free tools, static site (HTML/CSS/JS), sab browser me chalta hai — file server par nahi jaati.
BillBook AI app se bilkul alag project hai; iska asar app par nahi padega.

## Chalana
- Local: `python3 -m http.server 8000` phir http://localhost:8000
- Pages dobara banana: `python3 build.py` (tool list build.py me hai)

## Deploy (free)
### Option A — Cloudflare Pages (recommended)
1. cloudflare.com par free account → Workers & Pages → Create → Pages → Upload assets
2. Is folder ki saari files upload karo (build.py chhod sakte ho)
3. Site `toolmitra.pages.dev` jaisi free subdomain par live hogi, SSL free

### Option B — GitHub Pages
1. GitHub par naya repo `toolmitra-tools` banao, files push karo
2. Settings → Pages → Deploy from branch (main, root)
3. Site `adarshchauhan095.github.io/toolmitra-tools/` par live hogi
   Note: sub-path par `/assets/...` absolute links ke liye Cloudflare zyada sahi hai.

## Domain — sach baat
- Free subdomain (pages.dev / github.io): shuruaat ke liye theek, ₹0
- is-a.dev / js.org: developers ke liye free subdomain, approval lagta hai, brand tumhara nahi hota
- Freenom (.tk/.ml free domain): band/risky hai, mat lo — domain chhin sakta hai, AdSense risk
- **AdSense se pehle apna .in domain lo (~₹800/saal)** — approval ke liye lagbhag zaroori hai
- Domain lene ke baad: build.py me `BASE` badlo, `python3 build.py` chalao, Cloudflare me custom domain jodo

## Earning setup (order me)
1. Site live karo (free subdomain) → Google Search Console me sitemap submit
2. Domain lo → site domain par lagao
3. 2-4 hafte content/traffic ke baad AdSense apply → approval par:
   - `ads.txt` me apni pub- line lagao
   - build.py me ADSENSE comment wali jagah apna code lagao, ad-slot me ad unit
4. Razorpay KYC (PAN, bank, Udyam) → Pro checkout pricing page par lagega
   (abhi pricing page par fake checkout NAHI hai, sirf "jald aa raha hai" hai)

## Security / quality
- CSP meta tag, koi eval nahi, input escape hota hai
- File type + size check har tool me, galti par Hindi/English friendly message
- Mobile-first responsive (phone/tablet/desktop), dark mode, Hindi/English toggle
- PWA manifest, favourites/recent localStorage, WhatsApp share
- Har tool ka alag SEO page: title, description, guide, FAQ schema, related tools

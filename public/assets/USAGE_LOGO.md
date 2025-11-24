Logo assets (two options) — usage notes

Files added:
- /assets/logo-lock.svg — clean lock emblem, blue gradient
- /assets/logo-shield.svg — shield/key style, green gradient

How to preview:
- Start your dev server and open `http://localhost:3000/assets/logo-lock.svg` or `/assets/logo-shield.svg`.

How to use in your pages:

1) Replace the emoji logo in your pages with an <img> tag. Example (put inside the `.logo` div):

   <img src="/assets/logo-lock.svg" alt="Simple Auth logo" width="56" height="56" />

2) Or use the SVG as an inline background in CSS:

   .logo { width:64px; height:64px; }
   .logo img { display:block; }

3) Favicon (optional): create a small PNG or reference an SVG in your <head>:

   <link rel="icon" href="/assets/logo-lock.svg" type="image/svg+xml">

Accessibility:
- Ensure `alt` text is meaningful (e.g., `alt="Simple Auth logo"`).

Next steps I can take for you:
- Replace the emoji logo across all pages automatically (I can update `index.html`, `login.html`, `register.html`, `profile.html`).
- Generate a PNG favicon from chosen SVG for broader browser support.
- Tweak colors to match your brand palette.

Tell me which logo you prefer ("lock" or "shield") and if you want me to replace the emoji logo across the site now.
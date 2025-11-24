# Simple Auth App (HTML/CSS/JavaScript + Node + MongoDB)

This is a minimal registration/login example using only HTML, CSS and vanilla JavaScript for the frontend, and Node.js + Express + MongoDB on the backend.

Features
- Registration with password hashing (bcrypt)
- Login with password verification
- Server-side & client-side password validation (length, upper/lower, number, symbol)
- Lock account after repeated failed attempts
- Single MongoDB collection `users`

Setup (Windows PowerShell)

1. Copy `.env.example` to `.env` and set `MONGO_URI` and `SESSION_SECRET`.

2. Install dependencies:

```powershell
cd "c:\HTML ws\networksec"
npm install
```

3. Run the server:

```powershell
npm run dev
# or
npm start
```

4. Open `http://localhost:3000` in your browser.

Notes
- The app stores sessions in MongoDB via `connect-mongo`.
- This is a learning/demo project; if you deploy publicly, enable HTTPS, set secure cookies, and tune session/cors settings.

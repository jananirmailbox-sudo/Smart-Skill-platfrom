# Smart Skills Platform

A full-stack web app for campus placement prep: aptitude MCQs, a typing speed
test, a coding round with an in-browser judge, and a certificate that
unlocks once a student clears all three rounds. Includes an admin panel to
add questions and review users/results.

**Stack:** Plain HTML/CSS/JS frontend, Node.js + Express backend, JSON-file
storage (no database server to install).

## Project structure

```
smart-skills-platform/
├── backend/
│   ├── server.js              Express app entry point
│   ├── package.json
│   ├── data/                  JSON "database" (auto-created/updated)
│   │   ├── users.json
│   │   ├── results.json
│   │   ├── aptitudeQuestions.json
│   │   ├── typingParagraphs.json
│   │   └── codingQuestions.json
│   ├── middleware/
│   │   └── auth.js            JWT verification + admin guard
│   ├── routes/
│   │   ├── auth.js            register / login
│   │   ├── aptitude.js        MCQ test
│   │   ├── typing.js          typing speed test
│   │   ├── coding.js          coding test + sandboxed judge
│   │   ├── certificate.js     eligibility check
│   │   └── admin.js           add questions, view users/results
│   └── utils/
│       └── db.js              tiny JSON read/write helper
└── frontend/
    ├── index.html              Login
    ├── register.html           Sign up
    ├── dashboard.html          Progress overview ("readiness passport")
    ├── aptitude-test.html
    ├── typing-test.html
    ├── coding-test.html
    ├── certificate.html
    ├── admin.html
    ├── css/style.css
    └── js/                     one script per page + shared api.js
```

## Setup

You'll need [Node.js](https://nodejs.org) (v18+) installed.

```bash
cd smart-skills-platform/backend
npm install
npm start
```

The server starts on **http://localhost:4000** and also serves the frontend
directly, so you don't need a separate static server — just open
`http://localhost:4000` in your browser.

On first run, the server automatically seeds an admin account:

- **Email:** `admin@placement.com`
- **Password:** `Admin@123`

Log in with those credentials to reach `/admin.html`. Change or remove this
account before using the app for anything real.

## How it works

- **Register/Login** — passwords are hashed with bcrypt; sessions use a JWT
  stored in the browser's `localStorage` and sent as a Bearer token.
- **Aptitude Test** — 10 MCQs, 10-minute timer, auto-submits on timeout.
  Passing mark: 60%.
- **Typing Test** — types a random passage; WPM and accuracy are computed
  server-side from the submitted text and elapsed time. Passing mark: 20+
  WPM and 85%+ accuracy.
- **Coding Test** — pick a problem, write a JS function in the editor, and
  submit. The backend runs your function against hidden test cases inside a
  sandboxed `vm` context with a timeout. Passing mark: 60% of test cases.
- **Certificate** — unlocks once a student has at least one passing attempt
  in all three rounds. Printable via the browser's print dialog (styled for
  print/PDF export).
- **Admin Panel** — add new aptitude questions, typing paragraphs, and
  coding problems; view all registered users; view every test attempt.

## Notes & limitations (by design, to keep this a simple learning project)

- **Storage:** JSON files under `backend/data/` act as the database. This is
  fine for a class project or demo, but isn't safe for concurrent writes at
  scale — swap in a real database (MongoDB, PostgreSQL, etc.) if you need to
  deploy this for real use.
- **Code sandbox:** the coding round uses Node's built-in `vm` module, which
  isolates variables but is **not a hardened sandbox**. It's appropriate for
  a local/trusted classroom setting, not for running arbitrary code from the
  public internet.
- **Secrets:** the JWT signing secret defaults to a placeholder string. Set
  a real one before any non-local use:
  ```bash
  export JWT_SECRET="something-long-and-random"
  ```

## Extending it

- Add more aptitude questions, typing paragraphs, or coding problems any
  time from the Admin panel — no code changes needed.
- Want a results leaderboard, negative marking, or multiple coding
  languages? Those are natural next additions to `routes/coding.js` and
  `routes/admin.js`.

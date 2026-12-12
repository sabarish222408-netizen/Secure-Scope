# SecureScope

SecureScope is a defensive cybersecurity web application built with React,
TypeScript, Vite, Express, and Supabase authentication.

## Features

- Separate Home, Explore Dashboard, URL Scam Checker, Learning, Tools, and About
  pages.
- Existing login, registration, password-reset, and protected workspace flows
  backed by HTTP-only authentication cookies.
- URL analysis through `POST /api/url-check`.
- A practical security checklist and cybersecurity learning guides.

The URL checker validates and analyzes the submitted URL structure only. It
does not visit the destination, follow redirects, download content, or query an
external reputation provider. Results are preliminary heuristic assessments,
not proof that a website is safe or malicious. Recent scan history is kept in
memory for the current app visit and stores hostnames rather than full URLs.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Configure

Set the frontend API base URL in the root `.env` file:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Configure the backend `.env` with `PORT`, `FRONTEND_URL`, `SUPABASE_URL`, and
`SUPABASE_ANON_KEY`. Keep backend credentials in the backend environment only;
never put Supabase keys or passwords in the frontend `.env`.

## Run locally

Install dependencies in the project root and backend:

```sh
npm install
npm --prefix backend install
```

Start the backend in one terminal:

```sh
npm --prefix backend run dev
```

Start the frontend from the project root in another terminal:

```sh
npm run dev
```

Open the local Vite URL printed in the terminal.

## Verify

```sh
npm run lint
npm run build
npm --prefix backend run build
```

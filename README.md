# Kaveri AI, website

The website and dashboard of Kaveri AI. Next.js 16, React 19, TypeScript, Tailwind 4. It runs on Vercel. The API is a separate repository, [File_Tune_It](https://github.com/Sree6301/File_Tune_It).

## Run it on your computer

You need Node.js 20.9 or newer, and the API running on port 8000.

```powershell
npm install
npm run dev
```

Open http://localhost:3000. Check a change with `npm run check`.

## Put it on Vercel

Import this repository, keep the build settings, and add three variables. The first build works without them; sign-in does not. Redeploy after adding or changing one.

| Name | Value |
| --- | --- |
| `BACKEND_URL` | Address of the API on Render, without a slash at the end |
| `KAVERI_PROXY_SECRET` | The same value as on Render |
| `NEXT_PUBLIC_SITE_URL` | Address of this website |

The full guide is [DEPLOYMENT.md](https://github.com/Sree6301/File_Tune_It/blob/main/DEPLOYMENT.md) in the API repository.

## Where things are

`src/app/(site)` public pages, `(auth)` sign-in, `app` dashboard, `admin` owner page. Colours and type are in `src/app/globals.css`, the policies in `src/content/legal.json`. The browser only talks to this site; `/api/...` is passed on to the API.

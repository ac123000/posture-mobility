# AI-Guided Posture and Mobility Training

Mobile-first web app: a short chat about how your body feels, a quick safety check, a one-minute movement check, then a mat routine built in four phases (Release, Stretch, Activate, Integrate), a follow-along session with a "This hurts" button, and a progress page. The landing page also has the confidential equipment section with an access-request form.

No account, no backend: everything is saved in the visitor's browser.

## Run it locally

```bash
npm install
npm run dev
```

## Put it online (GitHub → Vercel)

1. Create a new GitHub repository and upload this folder (everything except `node_modules` and `dist`).
2. In Vercel: **Add New → Project**, pick the repository. Vercel detects Vite; keep the defaults (build `npm run build`, output `dist`).
3. In Vercel → Settings → Environment Variables:
   - `DEEPSEEK_API_KEY` (needed for the AI chat): create one at platform.deepseek.com. Note: DeepSeek processes and stores API data in China and its policy says it is not designed for sensitive personal data, so use it for testing only and switch providers before real users.
   - `DEEPSEEK_MODEL` (optional): defaults to `deepseek-chat`.
   - `VITE_ACCESS_FORM_ENDPOINT`: where equipment access requests go (for example a free Formspree form, which emails you). Without it, the form shows the thank-you message but sends nothing.
   - `VITE_HARDWARE_CODE`: the code that unlocks the equipment preview (default `HW-PREVIEW`). This is a showcase gate only; send truly confidential material after the NDA is signed.

## Where things live

- `src/pages/`: one file per screen
- `src/lib/library.js`: the move library (add `animation` URLs here when the animations are ready)
- `src/lib/coach/`
  - `intakeSpec.js`: the intake agent's prompt, 3 tools, slot rules and safety pre-filter (shared by everything below)
  - `api/intake.js` (repo root): the agent loop on Vercel, using DeepSeek function calling (OpenAI-style API)
  - `intakeClient.js`: runs one chat turn; uses DeepSeek on Vercel, Claude in the hosted prototype. If no model is reachable, the chat says the coach is unavailable and offers Try again (no offline fallback, on purpose)
  - `buildPlan.js` / `reviewPlan.js`: rule-based plan (decided: no AI here for now)
- `src/lib/flow.jsx`: browser storage (session state and history)

Without `DEEPSEEK_API_KEY` the chat shows "the coach isn't available right now".

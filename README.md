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
   - `GEMINI_API_KEY` (needed for the AI chat): create one free at Google AI Studio. Before real users try it, turn on billing for that Google Cloud project so their messages are handled under the paid terms and not used for training; the free quota still applies.
   - `GEMINI_MODEL` (optional): defaults to `gemini-2.5-flash`. Change it if Google renames or retires the model.
   - `VITE_ACCESS_FORM_ENDPOINT`: where equipment access requests go (for example a free Formspree form, which emails you). Without it, the form shows the thank-you message but sends nothing.
   - `VITE_HARDWARE_CODE`: the code that unlocks the equipment preview (default `HW-PREVIEW`). This is a showcase gate only; send truly confidential material after the NDA is signed.

## Where things live

- `src/pages/`: one file per screen
- `src/lib/library.js`: the move library (add `animation` URLs here when the animations are ready)
- `src/lib/coach/`
  - `intakeSpec.js`: the intake agent's prompt, 3 tools, slot rules and safety pre-filter (shared by everything below)
  - `api/intake.js` (repo root): the agent loop on Vercel, using Gemini function calling
  - `intakeClient.js`: runs one chat turn; uses Gemini on Vercel, Claude in the hosted prototype, and `intakeStub.js` (keyword rules) if no model is reachable
  - `buildPlan.js` / `reviewPlan.js`: rule-based plan (decided: no AI here for now)
- `src/lib/flow.jsx`: browser storage (session state and history)

Without `GEMINI_API_KEY` the chat still works, using the keyword fallback.

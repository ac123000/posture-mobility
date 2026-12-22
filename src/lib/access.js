// Hardware access requests. Set VITE_ACCESS_FORM_ENDPOINT (for example a
// Formspree form) to receive them by email. Without it, nothing is sent.
const ENDPOINT = import.meta.env.VITE_ACCESS_FORM_ENDPOINT;
export const HARDWARE_CODE = (import.meta.env.VITE_HARDWARE_CODE || "HW-PREVIEW").trim();

export async function sendAccessRequest({ name, email, note }) {
  if (!ENDPOINT) {
    console.info("Access request (no endpoint set, not sent):", { name, email, note });
    return { sent: false };
  }
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ name, email, note, source: "hardware-access" }),
  });
  if (!res.ok) throw new Error("Request failed");
  return { sent: true };
}

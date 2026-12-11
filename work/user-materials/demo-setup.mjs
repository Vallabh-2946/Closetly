// Creates (or logs into) a demo account and loads the built-in sample wardrobe.
// Usage: API_URL=http://localhost:5000/api node scripts/demo-setup.mjs
// Works against a deployed API too. Needs Node 18+ (built-in fetch).
// NOTE: adjust the register body below if your /auth/register expects different field names.
const API = process.env.API_URL || "http://localhost:5000/api";
const demo = { name: "Demo User", email: "demo@closetly.app", password: "Demo@12345" };

const call = async (path, opts = {}, token) => {
  const res = await fetch(API + path, {
    ...opts,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
  });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, body };
};

let r = await call("/auth/register", { method: "POST", body: JSON.stringify(demo) });
if (!r.ok) r = await call("/auth/login", { method: "POST", body: JSON.stringify(demo) });
if (!r.ok) { console.error("Auth failed:", r.status, r.body); process.exit(1); }

const token = r.body.token;
const seed = await call("/demo/seed", { method: "POST" }, token);
console.log(seed.ok ? "Sample data loaded." : `Seed skipped (${seed.status}): ${JSON.stringify(seed.body)}`);
console.log(`\nDemo login -> ${demo.email} / ${demo.password}`);

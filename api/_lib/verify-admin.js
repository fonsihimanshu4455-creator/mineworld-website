// Server-side admin verification used by every privileged /api/* endpoint.
//
// Order of checks:
//   1. Authorization: Bearer <firebase-id-token>   → 401 if missing
//   2. firebase-admin verifies the token           → 401 if invalid
//   3. Caller is admin via custom claim OR         → 403 if not
//      email in ADMIN_EMAILS (comma-separated env)
//
// Secrets expected in env (server only, NEVER prefix with VITE_):
//   FIREBASE_PROJECT_ID
//   FIREBASE_CLIENT_EMAIL
//   FIREBASE_PRIVATE_KEY           (escaped \n, standard Vercel secret format)
//   ADMIN_EMAILS                   (comma-separated list, e.g. "owner@x.com,ops@x.com")

import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = (process.env.FIREBASE_PRIVATE_KEY || "").replace(/\\n/g, "\n");
const adminEmails = (process.env.ADMIN_EMAILS || "")
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

export const verifierConfigured = Boolean(
  projectId && clientEmail && privateKey && adminEmails.length
);

function ensureInit() {
  if (!getApps().length) {
    initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
  }
}

// Test hook: the self-check swaps this to a stub. In production, verifyIdToken
// always goes through firebase-admin.
let verifyIdToken = (token) => {
  ensureInit();
  return getAuth().verifyIdToken(token);
};
export function __setVerifierForTests(fn) {
  verifyIdToken = fn;
}

// Writes a JSON error + returns a sentinel so the caller can `if (!ok) return`.
function deny(res, status, message) {
  res.status(status).json({ error: message });
  return null;
}

// Returns the decoded token on success, null on failure (response already sent).
export async function requireAdmin(req, res) {
  if (!verifierConfigured) {
    return deny(
      res,
      503,
      "Admin verification is not configured on the server. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY, and ADMIN_EMAILS."
    );
  }

  const header = req.headers.authorization || req.headers.Authorization || "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) return deny(res, 401, "Missing bearer token.");

  let decoded;
  try {
    decoded = await verifyIdToken(match[1]);
  } catch {
    return deny(res, 401, "Invalid or expired token.");
  }

  const email = (decoded.email || "").toLowerCase();
  const isAdmin = decoded.admin === true || adminEmails.includes(email);
  if (!isAdmin) return deny(res, 403, "Not an admin.");

  return decoded;
}

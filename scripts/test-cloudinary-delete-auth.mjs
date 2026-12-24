// Offline self-check for api/cloudinary-delete.js auth gate.
//
// We import the handler, call it with three fake requests, and assert
// 401 (no token), 403 (verified non-admin), 200 (verified admin). We
// never hit live Cloudinary — cloudinary.uploader.destroy is stubbed,
// and firebase-admin's verifyIdToken is stubbed too.
//
// Run: node scripts/test-cloudinary-delete-auth.mjs

process.env.CLOUDINARY_CLOUD_NAME = "test-cloud";
process.env.CLOUDINARY_API_KEY = "test-key";
process.env.CLOUDINARY_API_SECRET = "test-secret";
process.env.FIREBASE_PROJECT_ID = "p";
process.env.FIREBASE_CLIENT_EMAIL = "x@y.iam.gserviceaccount.com";
process.env.FIREBASE_PRIVATE_KEY = "-----BEGIN PRIVATE KEY-----\\nabc\\n-----END PRIVATE KEY-----\\n";
process.env.ADMIN_EMAILS = "admin@example.com";

// Stub verifyIdToken so we never hit Google. Token "admin-tok" → admin claim;
// "user-tok" → signed-in non-admin.
const { __setVerifierForTests } = await import("../api/_lib/verify-admin.js");
__setVerifierForTests(async (token) => {
  if (token === "admin-tok") return { uid: "a1", email: "admin@example.com" };
  if (token === "user-tok")  return { uid: "u1", email: "user@example.com" };
  throw new Error("invalid");
});

// Stub cloudinary so no network call happens.
const { v2 } = await import("cloudinary");
v2.uploader.destroy = async () => ({ result: "ok" });

const { default: handler } = await import("../api/cloudinary-delete.js");

function fakeRes() {
  return {
    statusCode: 200,
    body: null,
    headers: {},
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
    setHeader(k, v) { this.headers[k] = v; },
  };
}
function fakeReq(authHeader) {
  return {
    method: "POST",
    headers: authHeader ? { authorization: authHeader } : {},
    body: { publicId: "demo/pid", resourceType: "image" },
  };
}

const cases = [
  { label: "no token",     req: fakeReq(null),                   expect: 401 },
  { label: "bad token",    req: fakeReq("Bearer nope"),          expect: 401 },
  { label: "non-admin",    req: fakeReq("Bearer user-tok"),      expect: 403 },
  { label: "admin",        req: fakeReq("Bearer admin-tok"),     expect: 200 },
];

let failed = 0;
for (const c of cases) {
  const res = fakeRes();
  await handler(c.req, res);
  const ok = res.statusCode === c.expect;
  console.log(
    `${ok ? "PASS" : "FAIL"}  ${c.label.padEnd(10)}  got ${res.statusCode}  expected ${c.expect}  body=${JSON.stringify(res.body)}`
  );
  if (!ok) failed += 1;
}

if (failed) {
  console.error(`\n${failed} case(s) failed.`);
  process.exit(1);
}
console.log("\nAll 4 cases passed.");

# Firestore Security Rules

> **Status:** draft. Do NOT deploy from here. Test in the Firebase Rules
> Playground / emulator first, then the repo owner publishes via the
> Firebase Console. See "Deployment" at the bottom.

The current live rules (test-mode remnant) allow **any signed-in user**
to write every public collection — that is not admin-only. The draft
below locks writes to a server-managed allow-list, read-only for the
public on content that the website needs.

## Draft rules

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Admin allow-list. KEEP THIS IN SYNC with the ADMIN_EMAILS env
    // on Vercel and with VITE_ADMIN_EMAILS. If you prefer, set a
    // custom claim `admin: true` on each admin user instead (see
    // "How to make yourself admin" below) and this helper will also
    // accept that.
    function isAdmin() {
      return request.auth != null && (
        request.auth.token.admin == true ||
        request.auth.token.email in [
          'fonsihimanshu4455@gmail.com'
          // add more admin emails here, lowercase
        ]
      );
    }

    // Public content the website renders.
    match /content/{docId} {
      allow read: if true;
      allow write: if isAdmin();
    }
    match /site_content/{docId} {
      allow read: if true;
      allow write: if isAdmin();
    }
    match /assets/{docId} {
      allow read: if true;
      allow write: if isAdmin();
    }

    // Visitor-submitted testimonials: create-only for anyone, read /
    // update / delete admin-only. Keep fields minimal and validated so
    // the public form cannot inject arbitrary data.
    match /content/userSubmissions/{docId} {
      allow read, update, delete: if isAdmin();
      allow create: if request.auth == null
        && request.resource.data.keys().hasOnly([
             'name','role','company','body','rating','email','createdAt'
           ])
        && request.resource.data.name is string
        && request.resource.data.name.size() > 0
        && request.resource.data.name.size() < 120
        && request.resource.data.body is string
        && request.resource.data.body.size() > 0
        && request.resource.data.body.size() < 2000;
    }

    // Admin-only audit trail (writes from the admin panel).
    match /activity_log/{docId} {
      allow read, write: if isAdmin();
    }

    // Deny everything else.
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

## How to make yourself admin (do this FIRST, before publishing)

So you don't lock yourself out. Pick ONE of the two.

### Option A — email allow-list (simpler)

1. Firebase Console → Authentication → Users: your own account
   (`fonsihimanshu4455@gmail.com`) already exists. Good.
2. Vercel → mineworld-website → Settings → Environment Variables:
   add `ADMIN_EMAILS=fonsihimanshu4455@gmail.com` and
   `VITE_ADMIN_EMAILS=fonsihimanshu4455@gmail.com`. Scope: Production +
   Preview. Redeploy.
3. The `isAdmin()` function in the rules above already lists that
   email. If you add more admins later, add them in **both** envs AND
   this file.

### Option B — Firebase custom claim (stronger)

1. Install the Firebase CLI locally once: `npm i -g firebase-tools`
2. From the repo:

   ```bash
   firebase login
   node -e "
     const admin = require('firebase-admin');
     admin.initializeApp({ credential: admin.credential.cert({
       projectId: process.env.FIREBASE_PROJECT_ID,
       clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
       privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\\\n/g,'\n'),
     })});
     admin.auth().getUserByEmail('fonsihimanshu4455@gmail.com')
       .then(u => admin.auth().setCustomUserClaims(u.uid, { admin: true }))
       .then(() => console.log('OK')).catch(e => { console.error(e); process.exit(1); });
   "
   ```

3. Sign out and back in on `/admin` so the ID token picks up the claim.

## Deployment

1. **Backup current live rules.** Firebase Console → Firestore →
   Rules → copy the current block into a file (`firestore.rules.backup`
   with today's date) and keep it locally.
2. **Test in the Playground.** Paste the draft, then simulate:
   - Unauthenticated read of `content/hero` → allow.
   - Unauthenticated write to `content/hero` → deny.
   - Signed-in (non-admin) write to `content/hero` → deny.
   - Signed-in admin write to `content/hero` → allow.
   - Unauthenticated create of `content/userSubmissions/test` with
     the fields above → allow. Extra keys → deny.
3. **Publish only after Himanshu's explicit OK.** This repo must not
   publish rules automatically.

## Known gaps still open after these rules

- Firestore Storage rules are separate and not touched here.
- Rate-limiting / spam protection on the public testimonial endpoint
  belongs with App Check + Cloud Functions, not plain rules. Covered
  separately in PR B (B9).

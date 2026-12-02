# Paystack order verification

Orders are created only by the Vercel API after Paystack confirms a successful NGN transaction. The browser public key is not a secret; the Paystack secret and Firebase Admin service-account key must remain server-side.

## Vercel environment variables

- `VITE_PAYSTACK_PUBLIC_KEY`: Paystack public key for the deployed environment.
- `PAYSTACK_SECRET_KEY`: matching Paystack secret key. Never prefix this with `VITE_`.
- `FIREBASE_SERVICE_ACCOUNT_JSON`: the complete Firebase service-account JSON, stored as a Vercel secret/environment variable.

Set these for the same deployment environment. Use Paystack test keys for Preview, and live keys only for Production. The Firebase service account must belong to the `bilmascent` project and have permission to verify Firebase ID tokens and read/write Firestore.

## Local development and test payments

Local payment development does not require the Vercel CLI or a linked Vercel project. `npm run dev` now starts Vite and a small local Node API together, and Vite proxies `/api/paystack/*` calls to that API.

```sh
npm run dev
```

Open the Vite URL printed in the terminal, normally `http://localhost:5173`. Add the following values to the git-ignored `.env.local` in the project root:

```dotenv
VITE_PAYSTACK_PUBLIC_KEY=pk_test_your_public_key
PAYSTACK_SECRET_KEY=sk_test_your_secret_key
FIREBASE_SERVICE_ACCOUNT_JSON='{"type":"service_account","project_id":"bilmascent","private_key_id":"...","private_key":"-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n","client_email":"...","client_id":"..."}'
```

The local API also accepts `FIREBASE_SERVICE_ACCOUNT` as an alias if that is already the variable name in your local file, but `FIREBASE_SERVICE_ACCOUNT_JSON` is recommended and is required in Vercel. The service-account key must come from the same Firebase project as the web app: for this app, that is `bilmascent`. A key from another project causes Firebase to reject the signed-in user's ID token. In Firebase Console, switch to the `bilmascent` project, open **Project settings → Service accounts**, generate a private key, and replace the old local service-account value. Use the matching Paystack test public/secret key pair. Keep the Firebase private key and Paystack secret out of all `VITE_` variables. Restart `npm run dev` after editing `.env.local`.

Sign in with a Firebase Auth user, add an available product, and use Paystack's test payment details. The API verifies against Paystack's test environment because the test secret key is configured server-side. Do not use live Paystack keys for local tests.

In the Paystack dashboard, register a webhook at `https://your-production-domain/api/paystack/webhook`. The endpoint validates Paystack's HMAC signature and verifies the transaction with Paystack before finalizing the order. The browser callback uses the same finalizer, so the two delivery paths are safe to retry.

## Firestore rules deployment

The included `firestore.rules` makes orders read-only to browser clients and limits order reads to the owner or an admin. It also limits product writes to an account whose `customers/{uid}.role` is `admin`. Review the rules against any additional collections used by your Firebase project, then deploy them from an authenticated Firebase CLI session:

```sh
firebase deploy --only firestore:rules --project bilmascent
```

Do not grant client write access to `orders` or `paymentIntents`. Admin accounts must be assigned their `role: "admin"` in Firestore through a trusted administrative process.

## Production payments

For production, set the three environment variables in Vercel's Production environment, replacing the test Paystack keys with the matching live public/secret pair. Redeploy after changing variables. Verify a small real transaction, confirm the verified order appears once in Firestore/admin, then refund it from Paystack if appropriate. Register the webhook against the production domain as described above.

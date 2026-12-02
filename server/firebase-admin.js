import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

export const getFirebaseAdmin = () => {
  const serviceAccountJson =
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON ||
    process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!serviceAccountJson) {
    const error = new Error(
      "Set FIREBASE_SERVICE_ACCOUNT_JSON in the linked Vercel project's Development environment.",
    );
    error.status = 503;
    throw error;
  }

  let serviceAccount;
  try {
    serviceAccount = JSON.parse(serviceAccountJson);
  } catch {
    const error = new Error(
      "FIREBASE_SERVICE_ACCOUNT_JSON must contain valid service-account JSON.",
    );
    error.status = 503;
    throw error;
  }

  if (
    !serviceAccount.project_id ||
    !serviceAccount.client_email ||
    !serviceAccount.private_key
  ) {
    const error = new Error(
      "FIREBASE_SERVICE_ACCOUNT_JSON is missing required service-account fields.",
    );
    error.status = 503;
    throw error;
  }

  const app =
    getApps()[0] ||
    initializeApp({
      credential: cert({
        projectId: serviceAccount.project_id,
        clientEmail: serviceAccount.client_email,
        privateKey: serviceAccount.private_key,
      }),
    });

  return { auth: getAuth(app), db: getFirestore(app) };
};

export const authenticateRequest = async (request, auth) => {
  const authorization = request.headers.authorization || "";
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];

  if (!token) {
    const error = new Error("Authentication required.");
    error.status = 401;
    throw error;
  }

  return auth.verifyIdToken(token);
};

export const sendError = (response, error) => {
  const projectMismatch =
    error.code === "auth/argument-error" &&
    /aud(?:ience)?/i.test(error.message || "");
  const status = projectMismatch ? 503 : error.status || 500;
  if (status === 500) console.error("Payment API error:", error);
  response.status(status).json({
    error: projectMismatch
      ? "Firebase Admin credentials belong to a different Firebase project. Use a service-account key from the Bilma Scents project (bilmascent) in .env.local, then restart npm run dev."
      : status === 500
        ? "Payment service is temporarily unavailable."
        : error.message,
  });
};

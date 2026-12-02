import {
  authenticateRequest,
  getFirebaseAdmin,
  sendError,
} from "../../server/firebase-admin.js";
import { completePayment } from "../../server/complete-payment.js";

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ error: "Method not allowed." });
  }

  try {
    if (!process.env.PAYSTACK_SECRET_KEY) {
      const error = new Error(
        "Set PAYSTACK_SECRET_KEY in the linked Vercel project's Development environment.",
      );
      error.status = 503;
      throw error;
    }

    const { auth, db } = getFirebaseAdmin();
    const user = await authenticateRequest(request, auth);
    const reference = request.body?.reference;

    if (typeof reference !== "string" || !/^BS-[\w-]{36}$/.test(reference)) {
      return response.status(400).json({ error: "Invalid payment reference." });
    }

    const result = await completePayment(db, reference, user.uid);
    return response.status(200).json(result);
  } catch (error) {
    return sendError(response, error);
  }
}

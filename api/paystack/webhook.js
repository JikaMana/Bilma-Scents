import { createHmac, timingSafeEqual } from "node:crypto";
import { completePayment } from "../../server/complete-payment.js";
import { getFirebaseAdmin, sendError } from "../../server/firebase-admin.js";

export const config = { api: { bodyParser: false } };

const readRawBody = async (request) => {
  const chunks = [];
  let size = 0;

  for await (const chunk of request) {
    size += chunk.length;
    if (size > 1024 * 1024) {
      const error = new Error("Request body is too large.");
      error.status = 413;
      throw error;
    }
    chunks.push(Buffer.from(chunk));
  }

  return Buffer.concat(chunks);
};

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ error: "Method not allowed." });
  }

  try {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) throw new Error("PAYSTACK_SECRET_KEY is not configured.");

    const rawBody = await readRawBody(request);
    const signature = request.headers["x-paystack-signature"];
    const expected = createHmac("sha512", secret).update(rawBody).digest();
    const received =
      typeof signature === "string" && /^[a-f\d]{128}$/i.test(signature)
        ? Buffer.from(signature, "hex")
        : Buffer.alloc(0);

    if (
      received.length !== expected.length ||
      !timingSafeEqual(received, expected)
    ) {
      return response.status(401).json({ error: "Invalid webhook signature." });
    }

    const event = JSON.parse(rawBody.toString("utf8"));
    if (event.event !== "charge.success") {
      return response.status(200).json({ received: true });
    }

    const reference = event.data?.reference;
    if (typeof reference !== "string" || !/^BS-[\w-]{36}$/.test(reference)) {
      return response.status(200).json({ received: true, processed: false });
    }

    const { db } = getFirebaseAdmin();
    await completePayment(db, reference);
    return response.status(200).json({ received: true, processed: true });
  } catch (error) {
    return sendError(response, error);
  }
}

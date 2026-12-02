import { randomUUID } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import {
  authenticateRequest,
  getFirebaseAdmin,
  sendError,
} from "../../server/firebase-admin.js";

const SHIPPING_FEE_NAIRA = 1000;
const MAX_QUANTITY = 10;

const cleanText = (value, maxLength) =>
  typeof value === "string" ? value.trim().slice(0, maxLength) : "";

const validateContact = (value) => {
  const contactInfo = {
    name: cleanText(value?.name, 120),
    email: cleanText(value?.email, 254).toLowerCase(),
    number: cleanText(value?.number, 40),
    address: cleanText(value?.address, 500),
    note: cleanText(value?.note, 500),
  };

  if (
    !contactInfo.name ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactInfo.email) ||
    !contactInfo.number ||
    !contactInfo.address
  ) {
    const error = new Error(
      "Enter a valid name, email, phone number, and delivery address.",
    );
    error.status = 400;
    throw error;
  }

  return contactInfo;
};

const validateItems = (items) => {
  if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
    const error = new Error(
      "Your cart is empty or contains too many products.",
    );
    error.status = 400;
    throw error;
  }

  const quantities = new Map();
  for (const item of items) {
    if (
      typeof item?.id !== "string" ||
      item.id.length > 150 ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > MAX_QUANTITY
    ) {
      const error = new Error(
        "The cart contains an invalid product or quantity.",
      );
      error.status = 400;
      throw error;
    }
    quantities.set(item.id, (quantities.get(item.id) || 0) + item.quantity);
  }

  if ([...quantities.values()].some((quantity) => quantity > MAX_QUANTITY)) {
    const error = new Error("A product quantity exceeds the checkout limit.");
    error.status = 400;
    throw error;
  }

  return quantities;
};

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
    const quantities = validateItems(request.body?.items);
    const contactInfo = validateContact(request.body?.contactInfo);
    const itemSnapshots = await Promise.all(
      [...quantities.keys()].map((id) =>
        db.collection("perfumes").doc(id).get(),
      ),
    );

    const items = itemSnapshots.map((snapshot) => {
      const product = snapshot.data();
      const quantity = quantities.get(snapshot.id);
      const priceKobo = Math.round(Number(product?.price) * 100);

      if (
        !snapshot.exists ||
        !product ||
        product.inStock === false ||
        !Number.isSafeInteger(priceKobo) ||
        priceKobo <= 0
      ) {
        const error = new Error(
          "A product in your cart is no longer available.",
        );
        error.status = 400;
        throw error;
      }

      return {
        id: snapshot.id,
        name: cleanText(product.name, 200),
        imageUrl: cleanText(product.imageUrl, 2048),
        size: cleanText(product.size, 80),
        quantity,
        unitPriceKobo: priceKobo,
      };
    });

    const subtotalKobo = items.reduce(
      (sum, item) => sum + item.unitPriceKobo * item.quantity,
      0,
    );
    const shippingFeeKobo = SHIPPING_FEE_NAIRA * 100;
    const amountKobo = subtotalKobo + shippingFeeKobo;
    if (!Number.isSafeInteger(amountKobo) || amountKobo <= 0) {
      const error = new Error("The order total is invalid.");
      error.status = 400;
      throw error;
    }
    const reference = `BS-${randomUUID()}`;
    const expiresAt = Timestamp.fromDate(new Date(Date.now() + 30 * 60 * 1000));

    await db.collection("paymentIntents").doc(reference).create({
      userId: user.uid,
      items,
      contactInfo,
      subtotalKobo,
      shippingFeeKobo,
      amountKobo,
      status: "pending",
      createdAt: Timestamp.now(),
      expiresAt,
    });

    return response.status(200).json({
      reference,
      amountKobo,
      items: items.map((item) => ({
        id: item.id,
        name: item.name,
        imageUrl: item.imageUrl,
        size: item.size,
        quantity: item.quantity,
        price: item.unitPriceKobo / 100,
      })),
      email: contactInfo.email,
      metadata: { fullName: contactInfo.name, phone: contactInfo.number },
    });
  } catch (error) {
    return sendError(response, error);
  }
}

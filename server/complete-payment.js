import { FieldValue } from "firebase-admin/firestore";

const fail = (message, status = 400) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

export const completePayment = async (db, reference, expectedUserId = null) => {
  if (!process.env.PAYSTACK_SECRET_KEY) {
    const error = new Error(
      "Set PAYSTACK_SECRET_KEY in the linked Vercel project's Development environment.",
    );
    error.status = 503;
    throw error;
  }

  const intentRef = db.collection("paymentIntents").doc(reference);
  const intentSnapshot = await intentRef.get();
  const intent = intentSnapshot.data();

  if (
    !intentSnapshot.exists ||
    (expectedUserId && intent?.userId !== expectedUserId)
  ) {
    throw fail("Payment session not found.", 404);
  }

  const orderRef = db.collection("orders").doc(reference);
  const existingOrder = await orderRef.get();
  if (existingOrder.exists) {
    if (existingOrder.data().userId !== intent.userId) {
      throw fail("Payment session not found.", 404);
    }
    return { orderNumber: reference, order: existingOrder.data() };
  }

  if (intent.status !== "pending") {
    throw fail("Payment session has already been processed.");
  }

  const paystackResponse = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } },
  );
  if (!paystackResponse.ok)
    throw fail("Unable to verify payment with Paystack.", 502);

  const paystackResult = await paystackResponse.json();
  const transaction = paystackResult.data;
  if (
    intent.expiresAt?.toMillis() < Date.now() &&
    transaction?.status !== "success"
  ) {
    throw fail(
      "This payment session has expired. Please start checkout again.",
    );
  }
  if (
    !paystackResult.status ||
    transaction?.status !== "success" ||
    transaction.reference !== reference ||
    transaction.amount !== intent.amountKobo ||
    transaction.currency !== "NGN" ||
    transaction.customer?.email?.toLowerCase() !== intent.contactInfo.email
  ) {
    throw fail(
      "Payment could not be verified. Your order has not been placed.",
    );
  }

  const createdOrder = await db.runTransaction(async (transactionWriter) => {
    const [orderSnapshot, currentIntent, customerSnapshot] = await Promise.all([
      transactionWriter.get(orderRef),
      transactionWriter.get(intentRef),
      transactionWriter.get(db.collection("customers").doc(intent.userId)),
    ]);

    if (orderSnapshot.exists) {
      if (orderSnapshot.data().userId !== intent.userId) {
        throw fail("Payment session not found.", 404);
      }
      return orderSnapshot.data();
    }

    const currentIntentData = currentIntent.data();
    if (
      !currentIntent.exists ||
      currentIntentData?.userId !== intent.userId ||
      currentIntentData.status !== "pending"
    ) {
      throw fail("Payment session has already been processed.");
    }

    const order = {
      orderNumber: reference,
      paymentReference: reference,
      paymentStatus: "verified",
      userId: intent.userId,
      items: currentIntentData.items.map((item) => ({
        id: item.id,
        name: item.name,
        imageUrl: item.imageUrl,
        size: item.size,
        quantity: item.quantity,
        price: item.unitPriceKobo / 100,
      })),
      subtotal: currentIntentData.subtotalKobo / 100,
      total: currentIntentData.amountKobo / 100,
      shippingFee: currentIntentData.shippingFeeKobo / 100,
      contactInfo: currentIntentData.contactInfo,
      createdAt: new Date(),
    };

    transactionWriter.create(orderRef, {
      ...order,
      createdAt: FieldValue.serverTimestamp(),
    });
    transactionWriter.update(intentRef, {
      status: "paid",
      paidAt: FieldValue.serverTimestamp(),
      orderNumber: reference,
    });
    transactionWriter.set(
      db.collection("customers").doc(intent.userId),
      {
        numberOfOrders: (customerSnapshot.data()?.numberOfOrders || 0) + 1,
        lastActive: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    transactionWriter.set(
      db.collection("carts").doc(intent.userId),
      {
        userId: intent.userId,
        items: [],
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    return order;
  });

  return {
    orderNumber: reference,
    order: { ...createdOrder, createdAt: new Date().toISOString() },
  };
};

import { useCart } from "../contexts/CartContext";
import { useOrder } from "../contexts/OrderContext";
import { useNavigate } from "react-router";
import { useAuth } from "../contexts/AuthContext";
import PayButton from "../components/PayButton";
import { useState } from "react";
import { toast } from "sonner";
import { readApiResponse } from "../lib/api";

const Checkout = () => {
  const { formData, setFormData, saveOrderToFireStore } = useOrder();
  const { shippingFee, total, cartItems } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [paymentIntent, setPaymentIntent] = useState(null);
  const [preparingPayment, setPreparingPayment] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    setPaymentIntent(null);
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setPreparingPayment(true);
    setPaymentIntent(null);

    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: cartItems.map(({ id, quantity }) => ({ id, quantity })),
          contactInfo: formData,
        }),
      });
      const result = await readApiResponse(response);
      localStorage.setItem("pendingPaymentReference", result.reference);
      setPaymentIntent(result);
    } catch (error) {
      toast.error(
        error.message || "Could not prepare payment. Please try again.",
      );
    } finally {
      setPreparingPayment(false);
    }
  };

  const handlePaymentSuccess = async (payment) => {
    const reference =
      typeof payment === "string" ? payment : payment?.reference;
    if (!reference || reference !== paymentIntent?.reference) {
      toast.error("Payment reference did not match this checkout.");
      return;
    }

    setProcessingPayment(true);
    try {
      const result = await saveOrderToFireStore(reference);
      navigate(
        `/order-successful?order=${encodeURIComponent(result.orderNumber)}`,
      );
    } catch (error) {
      toast.error(
        error.message ||
          "Payment verification failed. Contact support before retrying.",
      );
      setProcessingPayment(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <main className="mx-auto grid min-h-[55vh] max-w-4xl place-items-center px-5 pt-28 text-center text-[#35291f]">
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#92744f]">
            Checkout
          </p>
          <h1 className="font-display text-4xl">Your cart is waiting</h1>
          <p className="mt-3 text-[#71675d]">
            Add a fragrance before continuing to payment.
          </p>
          <button
            type="button"
            onClick={() => navigate("/store")}
            className="mt-7 border-b border-[#35291f] pb-1 text-sm font-semibold">
            Explore the collection
          </button>
        </div>
      </main>
    );
  }

  const displayedTotal = paymentIntent
    ? paymentIntent.amountKobo / 100
    : total + shippingFee;
  const displayedItems = paymentIntent?.items || cartItems;

  return (
    <main className="mx-auto max-w-6xl px-5 pb-20 pt-32 text-[#35291f] sm:px-8">
      <header className="mb-10 border-b border-[#ded6ca] pb-7">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#92744f]">
          Bilma Scents · Secure checkout
        </p>
        <h1 className="font-display text-4xl sm:text-5xl">Make it yours</h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-[#71675d]">
          Add your delivery details. Your final total is confirmed against our
          live product prices before payment.
        </p>
      </header>

      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-20">
        <form
          onSubmit={handleContactSubmit}
          className="space-y-8">
          <section aria-labelledby="delivery-heading">
            <div className="mb-6 flex items-baseline gap-3">
              <span className="font-display text-xl text-[#92744f]">01</span>
              <h2
                id="delivery-heading"
                className="font-display text-2xl">
                Delivery details
              </h2>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="space-y-2 text-sm font-medium sm:col-span-2">
                Full name
                <input
                  className="w-full border border-[#d8d0c4] bg-white/70 px-4 py-3 outline-none transition focus:border-[#92744f]"
                  name="name"
                  autoComplete="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </label>
              <label className="space-y-2 text-sm font-medium">
                Email address
                <input
                  className="w-full border border-[#d8d0c4] bg-white/70 px-4 py-3 outline-none transition focus:border-[#92744f]"
                  type="email"
                  name="email"
                  autoComplete="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </label>
              <label className="space-y-2 text-sm font-medium">
                Phone number
                <input
                  className="w-full border border-[#d8d0c4] bg-white/70 px-4 py-3 outline-none transition focus:border-[#92744f]"
                  type="tel"
                  name="number"
                  autoComplete="tel"
                  value={formData.number}
                  onChange={handleChange}
                  required
                />
              </label>
              <label className="space-y-2 text-sm font-medium sm:col-span-2">
                Delivery address
                <textarea
                  className="w-full resize-y border border-[#d8d0c4] bg-white/70 px-4 py-3 outline-none transition focus:border-[#92744f]"
                  name="address"
                  autoComplete="street-address"
                  rows="3"
                  value={formData.address}
                  onChange={handleChange}
                  required
                />
              </label>
              <label className="space-y-2 text-sm font-medium sm:col-span-2">
                Delivery note{" "}
                <span className="font-normal text-[#84796d]">(optional)</span>
                <textarea
                  className="w-full resize-y border border-[#d8d0c4] bg-white/70 px-4 py-3 outline-none transition focus:border-[#92744f]"
                  name="note"
                  rows="2"
                  value={formData.note}
                  onChange={handleChange}
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={preparingPayment || processingPayment}
              className="mt-6 w-full border border-[#35291f] px-5 py-3 text-sm font-semibold transition hover:bg-[#35291f] hover:text-white disabled:cursor-wait disabled:opacity-50 sm:w-auto">
              {preparingPayment
                ? "Confirming your total..."
                : "Confirm details & prepare payment"}
            </button>
          </section>
        </form>

        <aside className="h-max border-t border-[#35291f] pt-5 lg:sticky lg:top-32">
          <div className="mb-6 flex items-baseline justify-between gap-3">
            <h2 className="font-display text-2xl">Your order</h2>
            <span className="text-xs text-[#71675d]">
              {cartItems.length} {cartItems.length === 1 ? "item" : "items"}
            </span>
          </div>
          <div className="mb-6 max-h-64 space-y-4 overflow-y-auto pr-1">
            {displayedItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3">
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="size-14 shrink-0 bg-[#f0ece5] object-contain"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{item.name}</p>
                  <p className="mt-1 text-xs text-[#71675d]">
                    Qty {item.quantity}
                  </p>
                </div>
                <p className="text-sm">
                  ₦{(item.price * item.quantity).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
          <div className="space-y-3 border-t border-[#ded6ca] py-5 text-sm">
            <div className="flex justify-between gap-4 text-[#71675d]">
              <span>Subtotal</span>
              <span>₦{(displayedTotal - shippingFee).toLocaleString()}</span>
            </div>
            <div className="flex justify-between gap-4 text-[#71675d]">
              <span>Delivery</span>
              <span>₦{shippingFee.toLocaleString()}</span>
            </div>
            <div className="flex justify-between gap-4 border-t border-[#ded6ca] pt-4 text-base font-semibold">
              <span>Total</span>
              <span>₦{displayedTotal.toLocaleString()}</span>
            </div>
          </div>
          {paymentIntent ? (
            <PayButton
              reference={paymentIntent.reference}
              amountKobo={paymentIntent.amountKobo}
              email={paymentIntent.email}
              metadata={paymentIntent.metadata}
              onSuccess={handlePaymentSuccess}
              disabled={preparingPayment}
              processing={processingPayment}
            />
          ) : (
            <p className="border border-dashed border-[#d8d0c4] px-4 py-4 text-center text-xs leading-5 text-[#71675d]">
              Confirm your delivery details to create a secure payment session.
            </p>
          )}
          <p className="mt-4 text-center text-[11px] leading-5 text-[#84796d]">
            Payments are processed securely by Paystack. Your card details are
            never stored by Bilma Scents.
          </p>
        </aside>
      </div>
    </main>
  );
};

export default Checkout;

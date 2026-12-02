import Button from "../components/Button";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useNavigate } from "react-router";
import { useCart } from "../contexts/CartContext";
import { useAuth } from "../contexts/AuthContext";

const CartPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const {
    cartItems,
    removeFromCart,
    addQuantity,
    decreaseQuantity,
    shippingFee,
    total,
    subtotal,
  } = useCart();

  const proceedToCheckout = () => {
    if (cartItems.length > 0) {
      navigate("/checkout");
    }
  };

  if (!cartItems) return <p>Loading cart...</p>;

  return (
    <main
      className="mx-auto max-w-6xl px-5 pb-20 pt-32 text-[#35291f] sm:px-8"
      data-aos="fade-up">
      <header className="mb-10 border-b border-[#ded6ca] pb-7">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#92744f]">
          Bilma Scents · Your selection
        </p>
        <h1 className="font-display text-4xl sm:text-5xl">Shopping bag</h1>
      </header>
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-20">
        {/* Cart Items */}

        {cartItems.length !== 0 ? (
          <div className="divide-y divide-[#e7e0d6]">
            {cartItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-5 py-5 min400:flex-row min400:items-center min400:justify-between sm:gap-8">
                <div className="flex min-w-0 items-center gap-4">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="size-20 shrink-0 bg-[#f0ece5] object-contain sm:size-24"
                  />
                  <div className="min-w-0">
                    <h2 className="break-words font-semibold text-base sm:text-lg">
                      {item.name}
                    </h2>
                    <p className="mt-1 text-sm text-[#71675d]">
                      ₦{item.price.toLocaleString()} each
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-5 min400:justify-end">
                  <div className="flex items-center border border-[#d8d0c4]">
                    <button
                      type="button"
                      aria-label={`Decrease ${item.name} quantity`}
                      className="grid size-10 place-items-center transition hover:bg-[#f0ece5]"
                      onClick={() => decreaseQuantity(item.id)}>
                      <Minus className="w-4 h-4 text-[#9c6a24]" />
                    </button>
                    <span
                      className="min-w-8 text-center text-sm"
                      aria-live="polite">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase ${item.name} quantity`}
                      className="grid size-10 place-items-center transition hover:bg-[#f0ece5]"
                      onClick={() => addQuantity(item.id)}>
                      <Plus className="w-4 h-4 text-[#9c6a24]" />
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${item.name} from cart`}
                    className="grid size-10 place-items-center text-[#8b5548] transition hover:bg-[#f4ece9]"
                    onClick={() => removeFromCart(item.id)}>
                    <Trash2 />
                  </button>
                  <p className="min-w-24 text-right text-sm font-semibold">
                    ₦{(item.price * item.quantity).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid min-h-60 place-items-center text-center">
            <div>
              <h2 className="font-display text-3xl">Your bag is empty</h2>
              <p className="mt-3 text-sm text-[#71675d]">
                Find a fragrance that feels like you.
              </p>
              <a
                href="/store"
                className="mt-5 inline-block border-b border-[#35291f] pb-1 text-sm font-semibold">
                Explore the collection
              </a>
            </div>
          </div>
        )}
        {/* Summary */}
        <aside className="h-max border-t border-[#35291f] pt-5 lg:sticky lg:top-32">
          <h2 className="mb-6 font-display text-2xl">Order summary</h2>
          <div className="flex justify-between gap-4 text-sm text-[#71675d]">
            <span>Subtotal</span>
            <span>₦{total.toLocaleString()}</span>
          </div>
          <div className="mt-3 flex justify-between gap-4 text-sm text-[#71675d]">
            <span>Delivery</span>
            <span>₦{shippingFee.toLocaleString()}</span>
          </div>
          <div className="mt-5 flex justify-between gap-4 border-t border-[#ded6ca] pt-4 text-base font-semibold">
            <span>Total</span>
            <span>₦{subtotal.toLocaleString()}</span>
          </div>
          <Button
            style="mt-6 w-full py-3 text-white transition disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!user || cartItems.length === 0}
            onClick={proceedToCheckout}>
            {user ? "Continue to checkout" : "Sign in to checkout"}
          </Button>
          <a
            href="/store"
            className="mt-4 block text-center text-sm text-[#71675d] hover:underline">
            Continue shopping
          </a>
        </aside>
      </div>
    </main>
  );
};

export default CartPage;

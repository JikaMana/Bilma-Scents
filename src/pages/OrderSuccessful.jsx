import { ArrowLeft, CircleCheck } from "lucide-react";
import { useNavigate } from "react-router";
import { Fragment } from "react";
import { useOrder } from "../contexts/OrderContext";
import { ClipLoader } from "react-spinners";

const OrderSuccessful = () => {
  const navigate = useNavigate();
  const { orderNumber, orderSummary } = useOrder();

  return (
    <main className="mx-auto max-w-3xl px-5 pb-20 pt-32 text-[#35291f] sm:px-8">
      <header className="mb-10 text-center">
        {orderNumber ? (
          <CircleCheck
            className="mx-auto mb-5 size-14 text-[#64806a]"
            strokeWidth={1.4}
            aria-hidden="true"
          />
        ) : null}
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#92744f]">
          Bilma Scents · Order confirmation
        </p>
        <h1 className="font-display text-4xl sm:text-5xl">
          {orderNumber ? "Thank you for your order" : "Order confirmation"}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-[#71675d]">
          {orderNumber
            ? "Your payment has been verified and your fragrance is being prepared. We’ll use your delivery details to get it to you."
            : "No confirmed order is associated with this session. Please return to the store or contact us if you completed a payment."}
        </p>
        {orderNumber && (
          <p className="mt-4 text-sm font-semibold">
            Order reference <span className="font-mono">{orderNumber}</span>
          </p>
        )}
      </header>

      {orderNumber && (
        <section
          className="border-y border-[#d8d0c4] py-7"
          aria-labelledby="summary-heading">
          <h2
            id="summary-heading"
            className="mb-6 font-display text-2xl">
            Order summary
          </h2>
          {orderSummary ? (
            <Fragment>
              <div className="divide-y divide-[#e7e0d6]">
                {orderSummary.items.map((item, index) => (
                  <div
                    key={`${item.id}-${index}`}
                    className="flex items-center gap-4 py-4">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="size-16 shrink-0 bg-[#f0ece5] object-contain sm:size-20"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-semibold">{item.name}</p>
                      <p className="mt-1 text-sm text-[#71675d]">
                        {item.size ? `${item.size} · ` : ""}Qty{" "}
                        {item.quantity || 1}
                      </p>
                    </div>
                    <p className="shrink-0 text-right text-sm font-medium">
                      ₦{(item.price * (item.quantity || 1)).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
              <div className="ml-auto mt-6 max-w-sm space-y-3 text-sm">
                <div className="flex justify-between gap-4 text-[#71675d]">
                  <span>Subtotal</span>
                  <span>
                    ₦
                    {(
                      orderSummary.subtotal ??
                      orderSummary.total - orderSummary.shippingFee
                    ).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between gap-4 text-[#71675d]">
                  <span>Delivery</span>
                  <span>₦{orderSummary.shippingFee.toLocaleString()}</span>
                </div>
                <div className="flex justify-between gap-4 border-t border-[#d8d0c4] pt-4 text-base font-semibold">
                  <span>Total paid</span>
                  <span>₦{orderSummary.total.toLocaleString()}</span>
                </div>
              </div>
            </Fragment>
          ) : (
            <div
              className="flex min-h-28 items-center justify-center"
              role="status"
              aria-label="Loading order details">
              <ClipLoader
                color="#92744f"
                loading
                size={36}
              />
            </div>
          )}
        </section>
      )}

      <div className="mt-8 flex justify-center">
        <button
          type="button"
          onClick={() => navigate(orderNumber ? "/" : "/store")}
          className="inline-flex items-center gap-2 border-b border-[#35291f] pb-2 text-sm font-semibold transition hover:text-[#92744f]">
          <ArrowLeft
            size={17}
            aria-hidden="true"
          />
          {orderNumber ? "Continue browsing" : "Explore the collection"}
        </button>
      </div>
    </main>
  );
};

export default OrderSuccessful;

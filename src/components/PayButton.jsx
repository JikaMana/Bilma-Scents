import { usePaystackPayment } from "react-paystack";

const PayButton = ({
  amountKobo,
  reference,
  email,
  metadata = {},
  onSuccess,
  onClose,
  disabled = false,
  processing = false,
}) => {
  const config = {
    reference,
    email,
    amount: amountKobo,
    publicKey: import.meta.env.VITE_PAYSTACK_PUBLIC_KEY,
    metadata,
  };

  const initializePayment = usePaystackPayment(config);

  return (
    <button
      type="button"
      disabled={disabled || processing || !reference || !config.publicKey}
      onClick={() => initializePayment({ onSuccess, onClose })}
      className="w-full rounded-sm bg-[#35291f] px-5 py-4 font-semibold text-white transition hover:bg-[#59452f] disabled:cursor-not-allowed disabled:opacity-45">
      {processing ? "Verifying payment..." : "Pay securely with Paystack"}
    </button>
  );
};

export default PayButton;

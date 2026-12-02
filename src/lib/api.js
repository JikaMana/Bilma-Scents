export const readApiResponse = async (response) => {
  const body = await response.text();
  let result;

  try {
    result = body ? JSON.parse(body) : {};
  } catch {
    if (import.meta.env.DEV && [404, 500, 502, 503].includes(response.status)) {
      throw new Error(
        "The local payment API is not responding. Start both services with `npm run dev` and use the Vite URL printed in your terminal.",
      );
    }
    throw new Error(
      `The payment service returned an invalid response (HTTP ${response.status}). Please try again or contact support.`,
    );
  }

  if (!response.ok) {
    throw new Error(
      result.error || `The payment service returned HTTP ${response.status}.`,
    );
  }

  return result;
};

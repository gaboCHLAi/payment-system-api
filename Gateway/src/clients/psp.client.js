import axios from "axios";
/**
 * @param {Object} config
 * @param {number} retries
 */
export async function axiosWithRetry(config, retries = 2) {
  try {
    return await axios(config);
  } catch (error) {
    if (retries <= 0) throw error;
    console.log(`PSP connection retry... (${retries} left)`);
    // Short delay to mitigate transient network issues
    await new Promise((resolve) => setTimeout(resolve, 500));
    return axiosWithRetry(config, retries - 1);
  }
}

export async function callPspSimulator(data) {
  return await axiosWithRetry({
    method: "post",
    url: `${process.env.SIMULATOR_URL}/psp/transactions`,
    data: {
      ...data,
      callbackUrl: `${process.env.GATEWAY_PUBLIC_URL}/webhooks/psp`,
      failureUrl: `${process.env.GATEWAY_PUBLIC_URL}/failure/psp`,
    },
  });
}

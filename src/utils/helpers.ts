import { v4 as uuidv4 } from "uuid";
import crypto from "crypto";

export const generateLicenseKey = (): string => {
  // Generate a key like "XXXX-XXXX-XXXX-XXXX" using uuid
  const uuid = uuidv4().replace(/-/g, "").toUpperCase();
  return `${uuid.slice(0, 4)}-${uuid.slice(4, 8)}-${uuid.slice(8, 12)}-${uuid.slice(12, 16)}`;
};

export const verifyWebhookSignature = (
  payload: string,
  signature: string,
  secret: string
): boolean => {
  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");
  
  return expectedSignature === signature;
};

import apiHandler from "@/app/libs/apiHandler";
import Professional from "@/app/models/Professional";
import { verifyProvider } from "@/app/libs/providerVerification";

export const PATCH = apiHandler((req, { params }) =>
  verifyProvider(req, params, Professional, "professional", "professional"),
);

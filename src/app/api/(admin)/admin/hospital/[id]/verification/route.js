import apiHandler from "@/app/libs/apiHandler";
import Hospital from "@/app/models/Hospital";
import { verifyProvider } from "@/app/libs/providerVerification";

export const PATCH = apiHandler((req, { params }) =>
  verifyProvider(req, params, Hospital, "hospital", "hospital"),
);

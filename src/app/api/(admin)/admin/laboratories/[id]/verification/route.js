import apiHandler from "@/app/libs/apiHandler";
import Laboratory from "@/app/models/Laboratory";
import { verifyProvider } from "@/app/libs/providerVerification";

export const PATCH = apiHandler((req, { params }) =>
  verifyProvider(req, params, Laboratory, "laboratory", "laboratory"),
);

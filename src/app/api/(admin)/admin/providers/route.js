import apiHandler from "@/app/libs/apiHandler";
import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import { getCurrentUser } from "@/app/libs/auth";
import { populateProfessional } from "@/app/libs/professionalQuaries";
import Professional from "@/app/models/Professional";
import Hospital from "@/app/models/Hospital";
import Laboratory from "@/app/models/Laboratory";

const ALLOWED_STATUSES = ["pending", "approved", "rejected", "all"];
const ALLOWED_TYPES = ["professionals", "hospitals", "laboratories", "all"];

export const GET = apiHandler(async (req) => {
  const currentUser = await getCurrentUser(req);

  if (!currentUser) {
    return errorResponse("You are not authenticated.", 401);
  }

  if (currentUser.role !== "admin") {
    return errorResponse("You are not authorized.", 403);
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "pending";
  const type = searchParams.get("type") || "all";

  if (!ALLOWED_STATUSES.includes(status)) {
    return errorResponse(
      "Invalid type filter. Use professionals, hospitals, laboratories, or all.",
      400,
    );
  }

  const filter = status === "all" ? {} : { verificationStaus: status };
  const data = {};

  if (type === "all" || type === "professionals") {
    data.professionals = await populateProfessional(Professional.find(filter))
      .sort({ createdAt: -1 })
      .lean();
  }

  if (type === "all" || type === "hospitals") {
    data.hospitals = await Hospital.find(filter)
      .populate({
        path: "user",
        select: "name email",
      })
      .sort({ createdAt: -1 })
      .lean();
  }

  if (type === "all" || type === "laboratories") {
    data.laboratories = await Laboratory.find(filter)
      .populate({ path: "user", select: "name email" })
      .sort({ createdAt: -1 });
  }

  return successResponse({
    status,
    type,
    ...data,
  });
});

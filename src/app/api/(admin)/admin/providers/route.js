import apiHandler from "@/app/libs/apiHandler";
import "@/app/models/Service";
import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import { getCurrentUser } from "@/app/libs/auth";
import { populateProfessional } from "@/app/libs/professionalQuaries";
import Professional from "@/app/models/Professional";
import Hospital from "@/app/models/Hospital";
import Laboratory from "@/app/models/Laboratory";
import {
  escapeRegex,
  parsePagination,
  parseSort,
} from "@/app/libs/queryOptions";
import { enforceModelRateLimit } from "@/app/libs/rateLimit";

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

  const limited = enforceModelRateLimit(
    req,
    "admin",
    currentUser._id.toString(),
  );
  if (limited) return limited;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "pending";
  const type = searchParams.get("type") || "all";
  const search = searchParams.get("search")?.trim();

  if (!ALLOWED_STATUSES.includes(status)) {
    return errorResponse(
      "Invalid status filter. Use pending, approved, rejected, or all.",
      400,
    );
  }

  if (!ALLOWED_TYPES.includes(type)) {
    return errorResponse(
      "Invalid type filter. Use professionals, hospitals, laboratories, or all.",
      400,
    );
  }

  const filter = status === "all" ? {} : { verificationStatus: status };
  const { page, limit, skip } = parsePagination(searchParams, {
    defaultLimit: 20,
    maxLimit: 100,
  });
  const sort = parseSort(searchParams, ["createdAt", "name"], "-createdAt");

  const data = {};

  if (type === "all" || type === "professionals") {
    const profFilter = { ...filter };
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      profFilter.$or = [{ specialization: rx }, { qualification: rx }];
    }
    const profSort = sort.name ? { createdAt: -1 } : sort;
    data.professionals = await populateProfessional(
      Professional.find(profFilter).sort(profSort).skip(skip).limit(limit),
    ).lean();
  }

  if (type === "all" || type === "hospitals") {
    const hospFilter = { ...filter };
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      hospFilter.$or = [{ name: rx }, { address: rx }];
    }
    data.hospitals = await Hospital.find(hospFilter)
      .populate({ path: "user", select: "name email" })
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean();
  }

  if (type === "all" || type === "laboratories") {
    const labFilter = { ...filter };
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      labFilter.$or = [{ name: rx }, { address: rx }];
    }
    data.laboratories = await Laboratory.find(labFilter)
      .populate({ path: "user", select: "name email" })
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean();
  }

  return successResponse({
    status,
    type,
    page,
    limit,
    ...data,
  });
});

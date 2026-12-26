import apiHandler from "@/app/libs/apiHandler";
import "@/app/models/Service";
import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import { populateProfessional } from "@/app/libs/professionalQuaries";
import Professional from "@/app/models/Professional";
import Hospital from "@/app/models/Hospital";
import Laboratory from "@/app/models/Laboratory";
import { isValidObjectId } from "@/app/libs/validators";
import {
  escapeRegex,
  parsePagination,
  parseSort,
} from "@/app/libs/queryOptions";

const TYPE_MAP = {
  all: "all",
  professional: "professionals",
  professionals: "professionals",
  hospital: "hospitals",
  hospitals: "hospitals",
  laboratory: "laboratories",
  laboratories: "laboratories",
};

export const GET = apiHandler(async (req) => {
  const { searchParams } = new URL(req.url);
  const rawType = (searchParams.get("type") || "all").trim().toLowerCase();
  const type = TYPE_MAP[rawType];

  if (!type) {
    return errorResponse(
      "Invalid type filter. Use professionals, hospitals, laboratories, or all.",
      400,
    );
  }

  const service =
    searchParams.get("service")?.trim() ||
    searchParams.get("serviceId")?.trim() ||
    "";
  const search = searchParams.get("search")?.trim() || "";

  const baseFilter = { verificationStatus: "approved" };

  if (service) {
    if (!isValidObjectId(service)) {
      return errorResponse("Invalid service ID.", 400);
    }
    baseFilter.services = service;
  }

  const { page, limit, skip } = parsePagination(searchParams, {
    defaultLimit: 20,
    maxLimit: 100,
  });
  const sort = parseSort(searchParams, ["createdAt", "name"], "-createdAt");

  const data = {};
  let total = 0;

  if (type === "all" || type === "professionals") {
    const profFilter = { ...baseFilter };
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      profFilter.$or = [{ specialization: rx }, { qualification: rx }];
    }
    const profSort = sort.name ? { createdAt: -1 } : sort;

    const [professionals, count] = await Promise.all([
      populateProfessional(
        Professional.find(profFilter).sort(profSort).skip(skip).limit(limit),
      ).lean(),
      Professional.countDocuments(profFilter),
    ]);

    data.professionals = professionals;
    total += count;
  }

  if (type === "all" || type === "hospitals") {
    const hospFilter = { ...baseFilter };
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      hospFilter.$or = [{ name: rx }, { address: rx }];
    }

    const [hospitals, count] = await Promise.all([
      Hospital.find(hospFilter)
        .populate({ path: "user", select: "name" })
        .populate({ path: "services", select: "name" })
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Hospital.countDocuments(hospFilter),
    ]);

    data.hospitals = hospitals;
    total += count;
  }

  if (type === "all" || type === "laboratories") {
    const labFilter = { ...baseFilter };
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      labFilter.$or = [{ name: rx }, { address: rx }];
    }

    const [laboratories, count] = await Promise.all([
      Laboratory.find(labFilter)
        .populate({ path: "user", select: "name" })
        .populate({ path: "services", select: "name" })
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Laboratory.countDocuments(labFilter),
    ]);

    data.laboratories = laboratories;
    total += count;
  }

  return successResponse({
    type,
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    ...data,
  });
});

import apiHandler from "@/app/libs/apiHandler";
import "@/app/models/Service";
import Hospital from "@/app/models/Hospital";
import { successResponse, errorResponse } from "@/app/libs/apiResponse";
import { isValidObjectId } from "@/app/libs/validators";
import { escapeRegex } from "@/app/libs/queryOptions";
import { parsePagination } from "@/app/libs/queryOptions";
import { parseSort } from "@/app/libs/queryOptions";

export const GET = apiHandler(async (req) => {
  const { searchParams } = new URL(req.url);
  const service = searchParams.get("service");
  const search = searchParams.get("search")?.trim();

  const filter = { verificationStatus: "approved" };

  if (service) {
    if (!isValidObjectId(service)) {
      return errorResponse("Invalid service ID.", 400);
    }
    filter.services = service;
  }

  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: rx }, { address: rx }];
  }

  const { page, limit, skip } = parsePagination(searchParams);
  const sort = parseSort(
    searchParams,
    ["createdAt", "name", "address"],
    "-createdAt",
  );

  const [total, hospitals] = await Promise.all([
    Hospital.countDocuments(filter),
    Hospital.find(filter)
      .populate({ path: "services", select: "name category" })
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
  ]);

  return successResponse({
    results: hospitals.length,
    total,
    page,
    totalPages: Math.ceil(total / limit) || 1,
    hospitals,
  });
});

import apiHandler from "@/app/libs/apiHandler";
import "@/app/models/User";
import "@/app/models/Service";
import { errorResponse, successResponse } from "@/app/libs/apiResponse";
import { getCurrentUser } from "@/app/libs/auth";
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
const MAX_SEARCH_LENGTH = 100;

const PROF_SELECT =
  "user specialization qualification experience services verificationStatus createdAt updatedAt";
const FACILITY_SELECT =
  "user name address services verificationStatus createdAt updatedAt";
const ADMIN_POPULATE = [
  { path: "user", select: "name email" },
  { path: "services", select: "name category isActive" },
];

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
  const status = searchParams.get("status")?.trim() || "pending";
  const type = searchParams.get("type")?.trim() || "all";
  const search = searchParams.get("search")?.trim() || "";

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

  if (search.length > MAX_SEARCH_LENGTH) {
    return errorResponse(
      `Search query cannot exceed ${MAX_SEARCH_LENGTH} characters.`,
      400,
    );
  }

  const filter = status === "all" ? {} : { verificationStatus: status };
  const { page, limit, skip } = parsePagination(searchParams, {
    defaultLimit: 20,
    maxLimit: 100,
  });
  const sort = parseSort(searchParams, ["createdAt", "name"], "-createdAt");
  const isNameSort =
    (typeof sort === "object" && sort !== null && "name" in sort) ||
    (typeof sort === "string" && sort.includes("name"));

  const rx = search ? new RegExp(escapeRegex(search), "i") : null;

  const data = {};
  const totals = {};
  const totalPages = {};
  const tasks = [];

  if (type === "all" || type === "professionals") {
    const profFilter = rx
      ? { ...filter, $or: [{ specialization: rx }, { qualification: rx }] }
      : { ...filter };
    const profSort = isNameSort ? { createdAt: -1 } : sort;

    tasks.push(
      Promise.all([
        Professional.countDocuments(profFilter),
        Professional.find(profFilter)
          .select(PROF_SELECT)
          .populate(ADMIN_POPULATE)
          .sort(profSort)
          .skip(skip)
          .limit(limit)
          .lean(),
      ]).then(([count, docs]) => {
        data.professionals = docs;
        totals.professionals = count;
        totalPages.professionals = Math.ceil(count / limit) || 1;
      }),
    );
  }

  if (type === "all" || type === "hospitals") {
    const hospFilter = rx
      ? { ...filter, $or: [{ name: rx }, { address: rx }] }
      : { ...filter };

    tasks.push(
      Promise.all([
        Hospital.countDocuments(hospFilter),
        Hospital.find(hospFilter)
          .select(FACILITY_SELECT)
          .populate(ADMIN_POPULATE)
          .sort(sort)
          .skip(skip)
          .limit(limit)
          .lean(),
      ]).then(([count, docs]) => {
        data.hospitals = docs;
        totals.hospitals = count;
        totalPages.hospitals = Math.ceil(count / limit) || 1;
      }),
    );
  }

  if (type === "all" || type === "laboratories") {
    const labFilter = rx
      ? { ...filter, $or: [{ name: rx }, { address: rx }] }
      : { ...filter };

    tasks.push(
      Promise.all([
        Laboratory.countDocuments(labFilter),
        Laboratory.find(labFilter)
          .select(FACILITY_SELECT)
          .populate(ADMIN_POPULATE)
          .sort(sort)
          .skip(skip)
          .limit(limit)
          .lean(),
      ]).then(([count, docs]) => {
        data.laboratories = docs;
        totals.laboratories = count;
        totalPages.laboratories = Math.ceil(count / limit) || 1;
      }),
    );
  }

  await Promise.all(tasks);

  const response = successResponse({
    status,
    type,
    page,
    limit,
    totals,
    totalPages,
    ...data,
  });

  response.headers.set("Cache-Control", "no-store");

  return response;
});

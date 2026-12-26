import "@/app/models/User";
import "@/app/models/Professional";
import "@/app/models/Service";
import "@/app/models/Booking";

export const reviewPopulateFields = [
  {
    path: "patient",
    select: "name",
  },
  {
    path: "professional",
    select: "specialization qualification experience user services",
    populate: [
      {
        path: "user",
        select: "name -_id",
      },
      {
        path: "services",
        select: "name category",
        match: { isActive: true },
      },
    ],
  },
  {
    path: "booking",
    select: "bookingDate status",
  },
];

export const populateReview = (query) => {
  return query.populate(reviewPopulateFields);
};

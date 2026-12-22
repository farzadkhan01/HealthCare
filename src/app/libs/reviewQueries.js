export const reviewPopulateFields = [
  {
    path: "patient",
    select: "name",
  },
  {
    path: "professional",
    select: "qualification experience user services",
    populate: [
      {
        path: "user",
        select: "name",
      },
      {
        path: "services",
        select: "name category",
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

export const reviewPopulateFields = [
  // {
  //   path: "patient",
  //   select: "name email",
  // },
  // {
  //   path: "professional",
  //   select: "qualification experience user services",
  //   populate: [
  //     {
  //       path: "patient",
  //       select: "name email",
  //     },
  //     {
  //       path: "services",
  //       select: "name category",
  //     },
  //   ],
  // },
  // {
  //   path: "booking",
  // },
];

export const populateReview = (query) => {
  return query.populate(reviewPopulateFields);
};

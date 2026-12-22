export const bookingPopulateFields = [
  {
    path: "patient",
    select: "name",
  },
  {
    path: "professional",
    populate: {
      path: "user",
      select: "name",
    },
  },
  {
    path: "hospital",
    select: "name address",
  },
  {
    path: "laboratory",
    select: "name address",
  },
  {
    path: "service",
    select: "name category",
  },
];

export const populateBooking = (query) => {
  return query.populate(bookingPopulateFields);
};

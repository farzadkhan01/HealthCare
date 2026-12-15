export const bookingPopulateFields = [
  {
    path: "patient",
    select: "name email",
  },
  {
    path: "professional",
    populate: {
      path: "user",
      select: "name email",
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

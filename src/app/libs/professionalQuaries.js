export const populateProfessional = (query) => {
  return query
    .populate({ path: "user", select: "name" })
    .populate({ path: "services", select: "name category" });
};

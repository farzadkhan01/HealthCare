export const populateProfessional = (query) => {
  return query
    .populate({ path: "user", select: "name email" })
    .populate({ path: "services", select: "name category" });
};

export const populateProfessional = (query) => {
  return query.populate({ path: "user", select: "name -_id" }).populate({
    path: "services",
    select: "name category",
    match: { isActive: true },
  });
};

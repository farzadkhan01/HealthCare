import mongoose from "mongoose";

// Check whether a value is a valid MongoDB Object Id
export const isValidObjectId = (id) => {
  return mongoose.isObjectIdOrHexString(id);
};

export const pickAllowedFields = (data, allowedFields) => {
  return Object.fromEntries(
    Object.entries(data).filter(([key, value]) => {
      return allowedFields.includes(key) && value !== undefined;
    }),
  );
};

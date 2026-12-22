import ApiError from './ApiError.js';

// Throws 400 if any of the given ids does not exist in the collection
export const assertIdsExist = async (Model, ids, label) => {
  const unique = [...new Set(ids.filter(Boolean).map(String))];
  if (!unique.length) return;
  const count = await Model.countDocuments({ _id: { $in: unique } });
  if (count !== unique.length) throw new ApiError(400, `One or more ${label} do not exist`);
};

export const idOf = (value) => (value && value._id ? value._id : value);

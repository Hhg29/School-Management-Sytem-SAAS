// Whitelist fields from an object (mass-assignment protection)
const pick = (source, fields) =>
  fields.reduce((acc, field) => {
    if (source && source[field] !== undefined) acc[field] = source[field];
    return acc;
  }, {});

export default pick;

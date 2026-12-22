// Strips keys starting with "$" or containing "." from req.body / req.query / req.params
// to block NoSQL operator injection such as { "email": { "$gt": "" } }.
const clean = (value) => {
  if (!value || typeof value !== 'object') return value;
  for (const key of Object.keys(value)) {
    if (key.startsWith('$') || key.includes('.')) {
      delete value[key];
    } else {
      clean(value[key]);
    }
  }
  return value;
};

const sanitize = (req, _res, next) => {
  clean(req.body);
  clean(req.query);
  clean(req.params);
  next();
};

export default sanitize;

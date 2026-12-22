import { validationResult } from 'express-validator';
import ApiError from '../utils/ApiError.js';

// Place after express-validator rule chains: router.post('/', rules, validate, handler)
const validate = (req, _res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array({ onlyFirstError: true }).map((e) => ({
    field: e.path,
    message: e.msg,
  }));
  next(new ApiError(400, errors[0].message, errors));
};

export default validate;

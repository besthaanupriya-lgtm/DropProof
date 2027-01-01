const ApiError = require('../utils/ApiError');

/**
 * Validates req[source] against a Zod schema and replaces it with parsed/sanitized data.
 */
function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }));
      const message = details[0]?.message || 'Validation failed.';
      return next(new ApiError(400, message, details));
    }
    req[source] = result.data;
    return next();
  };
}

module.exports = validate;

/**
 * Wraps an async Express route handler so rejected promises
 * automatically flow into the centralized error middleware.
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;

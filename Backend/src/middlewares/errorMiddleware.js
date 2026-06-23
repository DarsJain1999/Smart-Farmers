const errorMiddleware = (err, req, res, next) => {
  console.error('Unhandled Server Exception:', {
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    path: req.path,
    method: req.method
  });

  const statusCode = err.statusCode || 500;
  let responsePayload = {
    success: false,
    message: err.message || 'An unexpected enterprise system exception occurred. Please try again.',
  };

  if (process.env.NODE_ENV === 'development') {
    responsePayload.stack = err.stack;
  }

  res.status(statusCode).json(responsePayload);
};

module.exports = errorMiddleware;

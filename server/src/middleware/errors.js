export function notFound(req, res) {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'The requested resource was not found.' } });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error?.name === 'ValidationError') {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted information.' } });
  }
  if (error?.name === 'CastError') return res.status(400).json({ error: { code: 'INVALID_IDENTIFIER', message: 'One or more identifiers or values are invalid.' } });
  console.error(error);
  return res.status(error.status || 500).json({ error: { code: error.code || 'SERVER_ERROR', message: error.status ? error.message : 'An unexpected server error occurred.' } });
}

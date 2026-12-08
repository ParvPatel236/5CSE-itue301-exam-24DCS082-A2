function formatDatabaseError(err) {
  if (!err) {
    return { statusCode: 500, body: { success: false, message: 'Internal server error' } };
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((item) => item.message);
    return {
      statusCode: 400,
      body: {
        success: false,
        message: messages[0] || 'Validation error',
        errors: messages,
      },
    };
  }

  // MongoDB duplicate key error (e.g. email or appointmentNo already exists)
  if (err.code === 11000) {
    const duplicateFields = Object.keys(err.keyValue || {});
    const fieldName = duplicateFields[0] || 'record';
    return {
      statusCode: 409,
      body: {
        success: false,
        message: `Duplicate value for ${fieldName}: already exists`,
      },
    };
  }

  // Invalid ObjectId or type cast error
  if (err.name === 'CastError') {
    return {
      statusCode: 400,
      body: {
        success: false,
        message: `Invalid ${err.path || 'identifier'} format`,
      },
    };
  }

  // Malformed JSON request body
  if (err.type === 'entity.parse.failed') {
    return {
      statusCode: 400,
      body: {
        success: false,
        message: 'Invalid JSON request body',
      },
    };
  }

  // Explicit application error
  if (err.statusCode) {
    return {
      statusCode: err.statusCode,
      body: {
        success: false,
        message: err.message || 'Request failed',
      },
    };
  }

  // Fallback without exposing raw database details or stack traces
  return {
    statusCode: 500,
    body: {
      success: false,
      message: 'Internal server error',
    },
  };
}

function errorHandler(err, req, res, _next) {
  const { statusCode, body } = formatDatabaseError(err);
  return res.status(statusCode).json(body);
}

module.exports = {
  formatDatabaseError,
  errorHandler,
};

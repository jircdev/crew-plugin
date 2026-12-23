class PermissionError extends Error {}
class ValidationError extends Error {}
class NotFoundError extends Error {}
class ConflictError extends Error {}

module.exports = { PermissionError, ValidationError, NotFoundError, ConflictError };

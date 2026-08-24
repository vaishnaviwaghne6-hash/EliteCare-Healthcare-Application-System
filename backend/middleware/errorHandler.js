// Centralized error handler. Any `next(err)` call in a route lands here.
function errorHandler(err, req, res, next) {
  console.error("❌", err.message);
  if (err.code === "ER_DUP_ENTRY") {
    return res.status(409).json({ error: "That record already exists." });
  }
  res.status(err.status || 500).json({ error: err.message || "Internal server error." });
}

function notFound(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

module.exports = { errorHandler, notFound };

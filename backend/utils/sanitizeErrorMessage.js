const sanitizeErrorMessage = (error) => {
  let message = String(error?.message || "Unknown error");
  const uri = process.env.MONGODB_URI;

  if (uri) {
    message = message.split(uri).join("[REDACTED_MONGODB_URI]");
  }

  return message.replace(
    /mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi,
    "[REDACTED_MONGODB_URI]"
  );
};

export default sanitizeErrorMessage;

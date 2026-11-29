import assert from "node:assert/strict";
import test from "node:test";
import sanitizeErrorMessage from "../utils/sanitizeErrorMessage.js";

test("redacts the configured MongoDB URI from errors", () => {
  const previousUri = process.env.MONGODB_URI;
  const testUri = "mongodb+srv://test-user:test-password@cluster.example/db";

  process.env.MONGODB_URI = testUri;
  try {
    assert.equal(
      sanitizeErrorMessage(new Error(`Connection failed for ${testUri}`)),
      "Connection failed for [REDACTED_MONGODB_URI]"
    );
  } finally {
    if (previousUri === undefined) {
      delete process.env.MONGODB_URI;
    } else {
      process.env.MONGODB_URI = previousUri;
    }
  }
});

test("redacts MongoDB URIs even when they are not the configured value", () => {
  const message = sanitizeErrorMessage(
    new Error("Rejected mongodb://someone:secret@database.example/test")
  );

  assert.equal(message, "Rejected [REDACTED_MONGODB_URI]");
});

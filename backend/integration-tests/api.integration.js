import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import mongoose from "mongoose";
import Coffee from "../models/Coffee.js";
import User from "../models/User.js";
import sanitizeErrorMessage from "../utils/sanitizeErrorMessage.js";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "..", ".env"), quiet: true });

const apiBaseUrl = process.env.API_BASE_URL || "http://127.0.0.1:5000/api";
const testId = randomUUID();
const email = `brewvote-${testId}@example.invalid`;
const password = `BrewVote-${testId}`;
let userId;
let coffeeId;

const request = async (route, options = {}) => {
  const response = await fetch(`${apiBaseUrl}${route}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  return {
    status: response.status,
    body: await response.json()
  };
};

const post = (route, body, token) => request(route, {
  method: "POST",
  body: JSON.stringify(body),
  headers: token ? { Authorization: `Bearer ${token}` } : {}
});

const run = async () => {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured for integration tests");
  }

  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000
  });

  const health = await request("/health");
  assert.equal(health.status, 200);
  assert.equal(health.body.database, "connected");

  const invalidRegistration = await post("/auth/register", {
    name: "Test User",
    email,
    password: "short"
  });
  assert.equal(invalidRegistration.status, 400);

  const registration = await post("/auth/register", {
    name: "BREWVote Integration",
    email,
    password
  });
  assert.equal(registration.status, 201);
  assert.ok(registration.body.token);
  userId = registration.body.user?.id;
  assert.ok(userId);

  const storedUser = await User.findById(userId).select("+password");
  assert.ok(storedUser);
  assert.notEqual(storedUser.password, password);
  assert.equal(await bcrypt.compare(password, storedUser.password), true);

  const duplicateRegistration = await post("/auth/register", {
    name: "BREWVote Integration",
    email: email.toUpperCase(),
    password
  });
  assert.equal(duplicateRegistration.status, 409);

  const invalidLogin = await post("/auth/login", {
    email,
    password: `${password}-wrong`
  });
  assert.equal(invalidLogin.status, 401);

  const login = await post("/auth/login", { email, password });
  assert.equal(login.status, 200);
  assert.ok(login.body.token);

  const profile = await request("/auth/me", {
    headers: { Authorization: `Bearer ${login.body.token}` }
  });
  assert.equal(profile.status, 200);
  assert.equal(profile.body.user.id, userId);

  const invalidCoffeeId = await request("/coffees/not-a-mongo-id");
  assert.equal(invalidCoffeeId.status, 400);

  const coffee = await Coffee.create({
    name: `BREWVote integration ${testId}`,
    description: "Temporary integration test coffee",
    category: "Test",
    image: ""
  });
  coffeeId = coffee._id.toString();

  const coffeeList = await request("/coffees");
  assert.equal(coffeeList.status, 200);
  const listedCoffee = coffeeList.body.coffees.find(
    (item) => item._id === coffeeId
  );
  assert.ok(listedCoffee);
  assert.equal(listedCoffee.averageRating, 0);
  assert.equal(listedCoffee.voteCount, 0);
  assert.equal("votes" in listedCoffee, false);

  const coffeeDetails = await request(`/coffees/${coffeeId}`);
  assert.equal(coffeeDetails.status, 200);
  assert.equal(coffeeDetails.body.coffee._id, coffeeId);

  const unauthenticatedVote = await post(`/coffees/${coffeeId}/vote`, {
    rating: 5
  });
  assert.equal(unauthenticatedVote.status, 401);

  const invalidVote = await post(
    `/coffees/${coffeeId}/vote`,
    { rating: 6 },
    login.body.token
  );
  assert.equal(invalidVote.status, 400);

  const submittedVote = await post(
    `/coffees/${coffeeId}/vote`,
    { rating: 4 },
    login.body.token
  );
  assert.equal(submittedVote.status, 200);
  assert.equal(submittedVote.body.averageRating, 4);
  assert.equal(submittedVote.body.voteCount, 1);

  const duplicateVote = await post(
    `/coffees/${coffeeId}/vote`,
    { rating: 5 },
    login.body.token
  );
  assert.equal(duplicateVote.status, 409);

  const persistedCoffee = await Coffee.findById(coffeeId);
  assert.equal(persistedCoffee.votes.length, 1);
  assert.equal(persistedCoffee.votes[0].user.toString(), userId);
  assert.equal(persistedCoffee.votes[0].rating, 4);

  console.log("API integration checks passed: health, auth, coffee listing, voting, duplicate prevention, persistence.");
};

try {
  await run();
} catch (error) {
  console.error("API integration checks failed:", sanitizeErrorMessage(error));
  process.exitCode = 1;
} finally {
  if (coffeeId) {
    try {
      await Coffee.deleteOne({ _id: coffeeId });
    } catch (error) {
      console.error("Could not remove integration-test coffee:", sanitizeErrorMessage(error));
      process.exitCode = 1;
    }
  }
  if (userId) {
    try {
      await User.deleteOne({ _id: userId });
    } catch (error) {
      console.error("Could not remove integration-test user:", sanitizeErrorMessage(error));
      process.exitCode = 1;
    }
  }
  try {
    await mongoose.disconnect();
  } catch (error) {
    console.error("Could not close integration-test MongoDB connection:", sanitizeErrorMessage(error));
    process.exitCode = 1;
  }
}

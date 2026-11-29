
import express from "express";
import mongoose from "mongoose";
import Coffee from "../models/Coffee.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const coffees = await Coffee.find().sort({ createdAt: -1 });

    const result = coffees.map((coffee) => {
      const ratings = coffee.votes.map((vote) => vote.rating);

      const averageRating = ratings.length
        ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
        : 0;

      const publicCoffee = coffee.toObject();
      delete publicCoffee.votes;
      return {
        ...publicCoffee,
        averageRating: Number(averageRating.toFixed(1)),
        voteCount: ratings.length
      };
    });

    res.json({
      success: true,
      coffees: result
    });
  } catch (error) {
    console.error("List coffees error:", error.message);
    res.status(500).json({
      success: false,
      message: "Could not load coffees"
    });
  }
});

router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid coffee ID"
      });
    }

    const coffee = await Coffee.findById(req.params.id);

    if (!coffee) {
      return res.status(404).json({
        success: false,
        message: "Coffee not found"
      });
    }

    const ratings = coffee.votes.map((vote) => vote.rating);
    const averageRating = ratings.length
      ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
      : 0;

    const publicCoffee = coffee.toObject();
    delete publicCoffee.votes;
    res.json({
      success: true,
      coffee: {
        ...publicCoffee,
        averageRating: Number(averageRating.toFixed(1)),
        voteCount: ratings.length
      }
    });
  } catch (error) {
    console.error("Get coffee error:", error.message);
    res.status(500).json({
      success: false,
      message: "Could not load coffee"
    });
  }
});

router.post("/:id/vote", authMiddleware, async (req, res) => {
  try {
    const { rating } = req.body || {};

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid coffee ID"
      });
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be a whole number from 1 to 5"
      });
    }

    const coffee = await Coffee.findOneAndUpdate(
      {
        _id: req.params.id,
        votes: { $not: { $elemMatch: { user: req.user.id } } }
      },
      { $push: { votes: { user: req.user.id, rating } } },
      { new: true, runValidators: true }
    );

    if (!coffee) {
      const exists = await Coffee.exists({ _id: req.params.id });
      return res.status(exists ? 409 : 404).json({
        success: false,
        message: exists
          ? "You have already rated this coffee"
          : "Coffee not found"
      });
    }

    const ratings = coffee.votes.map((vote) => vote.rating);
    const averageRating =
      ratings.reduce((sum, value) => sum + value, 0) / ratings.length;

    res.json({
      success: true,
      message: "Your vote was submitted successfully!",
      averageRating: Number(averageRating.toFixed(1)),
      voteCount: ratings.length
    });
  } catch (error) {
    console.error("Submit vote error:", error.message);
    res.status(500).json({
      success: false,
      message: "Could not submit your vote"
    });
  }
});

export default router;

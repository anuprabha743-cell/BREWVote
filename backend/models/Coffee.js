
import mongoose from "mongoose";

const coffeeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: ""
    },
    category: {
      type: String,
      required: true
    },
    image: {
      type: String,
      default: ""
    },
    votes: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true
        },
        rating: {
          type: Number,
          required: true,
          min: 1,
          max: 5
        }
      }
    ]
  },
  { timestamps: true }
);

coffeeSchema.index({ createdAt: -1 });

const Coffee = mongoose.model("Coffee", coffeeSchema);

export default Coffee;

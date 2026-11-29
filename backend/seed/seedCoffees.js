
import mongoose from "mongoose";
import dotenv from "dotenv";
import Coffee from "../models/Coffee.js";
import sanitizeErrorMessage from "../utils/sanitizeErrorMessage.js";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "..", ".env"), quiet: true });

const coffees = [
  {
    name: "Classic Cappuccino",
    description: "Rich espresso topped with steamed milk and silky foam.",
    category: "Espresso",
    image: "https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=600"
  },
  {
    name: "Caramel Macchiato",
    description: "Smooth espresso blended with milk and sweet caramel.",
    category: "Specialty",
    image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600"
  },
  {
    name: "Iced Americano",
    description: "Bold espresso poured over ice with refreshing water.",
    category: "Iced Coffee",
    image: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=600"
  },
  {
    name: "Classic Latte",
    description: "A smooth combination of espresso and steamed milk.",
    category: "Espresso",
    image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600"
  },
  {
    name: "Mocha Delight",
    description: "A delicious blend of espresso, chocolate and milk.",
    category: "Specialty",
    image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=600"
  },
  {
    name: "Cold Brew",
    description: "Slow-steeped coffee with a smooth and refreshing taste.",
    category: "Iced Coffee",
    image: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=600"
  }
];

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const operations = coffees.map((coffee) => ({
      updateOne: {
        filter: { name: coffee.name },
        update: { $setOnInsert: coffee },
        upsert: true
      }
    }));

    await Coffee.bulkWrite(operations);

    console.log("Coffee seed data is available");

  } catch (error) {
    console.error("Seeding failed:", sanitizeErrorMessage(error));
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedDatabase();

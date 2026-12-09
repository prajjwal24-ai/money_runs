
import { betterAuth } from "better-auth";
import { pool } from "./database.js";

export const auth = betterAuth({
  // Use the existing PostgreSQL connection
  database: pool,

  secret: process.env.BETTER_AUTH_SECRET!,
  baseURL: process.env.BETTER_AUTH_URL!,

  trustedOrigins: ["http://localhost:5173"],

  emailAndPassword: {
    enabled: true,
  },
});

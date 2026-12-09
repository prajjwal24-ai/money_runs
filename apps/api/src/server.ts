import express from "express";
import cors from "cors";
import { pool } from "./config/database.js";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./config/auth.js";
import { requireAuth } from "./middleware/auth.middleware.js";
import productRoutes from "./modules/products/product.routes.js";
import businessRoutes from "./modules/businesses/business.routes.js";
import saleRoutes from "./modules/sales/sale.routes.js";
import paymentRoutes from "./modules/payments/payment.routes.js";
import dashboardRoutes from "./modules/dashboard/dashboard.routes.js";
import recentSalesRoutes from "./modules/dashboard/recent-sales.routes.js";
import packageRoutes from "./modules/packages/package.routes.js";
import inventoryRoutes from "./modules/inventory/inventory.routes.js";
import supplierRoutes from "./modules/suppliers/supplier.routes.js";
import purchaseRoutes from "./modules/purchases/purchase.routes.js";
import supplierPaymentRoutes from "./modules/supplier-payment/supplier-payment.routes.js";
import customerRoutes from "./modules/customers/customer.routes.js";
import expenseRoutes from "./modules/expenses/expense.routes.js";
import reportRoutes from "./modules/reports/report.routes.js";

const app = express();
// Better Auth handles signup, login, logout and sessions
app.all("/api/auth/*splat", toNodeHandler(auth));
app.use(cors());
app.use(express.json());
app.use("/api/expenses", expenseRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/supplier-payment", supplierPaymentRoutes);
app.use("/api/purchases", purchaseRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/businesses", businessRoutes);
app.use("/api/sales", saleRoutes);
app.use("/api/products", productRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/dashboard/recent-sales", recentSalesRoutes);
app.use("/api/packages", packageRoutes);
app.use("/api/inventory", inventoryRoutes);
// Supplier API routes
app.use("/api/suppliers", supplierRoutes);
app.use("/api/customers", customerRoutes);


// Backend health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Money Runs API is running!",
    timestamp: new Date().toISOString(),
  });
});

// Test protected route
app.get("/api/auth-test", requireAuth, (req, res) => {
  return res.json({
    success: true,
    message: "You are authenticated!",
    user: res.locals.user,
  });
});

// Database health check
app.get("/api/health/db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS current_time");

    res.status(200).json({
      success: true,
      message: "PostgreSQL connected successfully!",
      timestamp: result.rows[0].current_time,
    });
  } catch (error) {
    console.error("Database connection failed:", error);

    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

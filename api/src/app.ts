import cookieParser from "cookie-parser";
import express from "express";
import { adminWrites, requireAdmin, requireAuth } from "./middleware/auth";
import { errorHandler, notFoundHandler } from "./middleware/error-handler";
import { authRouter } from "./modules/auth/auth.routes";
import { bookingsRouter } from "./modules/bookings/bookings.routes";
import { citiesRouter } from "./modules/cities/cities.routes";
import { customersRouter } from "./modules/customers/customers.routes";
import { dashboardRouter } from "./modules/dashboard/dashboard.routes";
import { dayTemplatesRouter } from "./modules/day-templates/day-templates.routes";
import { enquiriesRouter } from "./modules/enquiries/enquiries.routes";
import { hotelRatesRouter } from "./modules/hotel-rates/hotel-rates.routes";
import { hotelsRouter } from "./modules/hotels/hotels.routes";
import { packagesRouter } from "./modules/packages/packages.routes";
import { placesRouter } from "./modules/places/places.routes";
import { quotesRouter } from "./modules/quotes/quotes.routes";
import { settingsRouter } from "./modules/settings/settings.routes";
import { usersRouter } from "./modules/users/users.routes";
import { vehiclesRouter } from "./modules/vehicles/vehicles.routes";

export const app = express();

app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRouter);

// Every route below this line needs a login
app.use("/api", requireAuth);

// Admin setup: everyone reads, only an admin changes
app.use("/api/cities", adminWrites, citiesRouter);
app.use("/api/places", adminWrites, placesRouter);
app.use("/api/day-templates", adminWrites, dayTemplatesRouter);
app.use("/api/hotels/:hotelId/rates", requireAdmin, hotelRatesRouter); // must stay above hotels
app.use("/api/hotels", adminWrites, hotelsRouter);
app.use("/api/vehicles", adminWrites, vehiclesRouter);
app.use("/api/packages", adminWrites, packagesRouter);

// Admin only
app.use("/api/settings", requireAdmin, settingsRouter);
app.use("/api/users", requireAdmin, usersRouter);

// Admin and sales
app.use("/api/dashboard", dashboardRouter);
app.use("/api/customers", customersRouter);
app.use("/api/enquiries", enquiriesRouter);
app.use("/api/quotes", quotesRouter);
app.use("/api/bookings", bookingsRouter);

app.use(notFoundHandler); // after all routes
app.use(errorHandler); // always last

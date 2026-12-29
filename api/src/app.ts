import express from "express";
import { errorHandler, notFoundHandler } from "./middleware/error-handler";
import { citiesRouter } from "./modules/cities/cities.routes";
import { dayTemplatesRouter } from "./modules/day-templates/day-templates.routes";
import { hotelRatesRouter } from "./modules/hotel-rates/hotel-rates.routes";
import { hotelsRouter } from "./modules/hotels/hotels.routes";
import { placesRouter } from "./modules/places/places.routes";
import { settingsRouter } from "./modules/settings/settings.routes";
import { vehiclesRouter } from "./modules/vehicles/vehicles.routes";

export const app = express();

app.use(express.json());

app.use("/api/cities", citiesRouter);
app.use("/api/places", placesRouter);
app.use("/api/day-templates", dayTemplatesRouter);
app.use("/api/hotels", hotelsRouter);
app.use("/api/hotels/:hotelId/rates", hotelRatesRouter);
app.use("/api/vehicles", vehiclesRouter);
app.use("/api/settings", settingsRouter);

app.use(notFoundHandler); // after all routes
app.use(errorHandler); // always last

import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { auth } from "../../middlewares/auth";
import { adminController } from "./admin.controller";

const router = Router();

router.use(auth(Role.ADMIN));

router.get("/users", adminController.getAllUsers);

router.patch("/users/:id", adminController.updateUserStatus);

router.get("/bookings", adminController.getAllBookings);

router.get("/categories", adminController.getAllCategories);

router.post("/categories", adminController.createCategory);

export const adminRoutes = router;
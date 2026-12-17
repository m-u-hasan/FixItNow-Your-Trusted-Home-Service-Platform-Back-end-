import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { auth } from "../../middlewares/auth";
import { userController } from "./user.controller";

const router = Router();

router.put(
    "/my-profile",
    auth(Role.CUSTOMER, Role.TECHNICIAN, Role.ADMIN),
    userController.updateMyProfile
);

export const userRoutes = router;
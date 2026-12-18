import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { auth } from "../../middlewares/auth";
import { serviceController } from "../service/service.controller";
import { technicianController } from "./technician.controller";

const router = Router();

router.put(
    "/profile",
    auth(Role.TECHNICIAN),
    technicianController.updateProfile
);

router.put(
    "/availability",
    auth(Role.TECHNICIAN),
    technicianController.updateAvailability
);

router.post(
    "/services",
    auth(Role.TECHNICIAN),
    serviceController.createService
);

router.get(
    "/services",
    auth(Role.TECHNICIAN),
    serviceController.getMyServices
);

router.patch(
    "/services/:id",
    auth(Role.TECHNICIAN),
    serviceController.updateService
);

router.delete(
    "/services/:id",
    auth(Role.TECHNICIAN),
    serviceController.deleteService
);

export const technicianManageRoutes = router;
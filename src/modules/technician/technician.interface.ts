export interface IUpdateTechnicianProfile {
    bio?: string;
    experienceYears?: number;
    skills?: string[];
    location?: string;
}

export interface IAvailabilitySlot {
    dayOfWeek: number;
    startTime: string;
    endTime: string;
}

export interface IUpdateAvailability {
    slots: IAvailabilitySlot[];
}
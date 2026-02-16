export interface Technology {
    id?: number;
    nom: string;
    categorie: string;
    version: string;
    description: string;
    photo: string;
    disponible: boolean;
    nbuser: string; // Moved from Subscription
    createdAt?: Date;
    rootId?: number;
}

export interface SubscriptionPlan {
    id?: number;
    name: string;
    description: string;
    price: number;
    duration: number; // in days usually
    active: boolean;
    features: string[]; // JSON in backend
    version?: string; // Changed to string to match varchar(50)
    technologies: Technology[]; // Changed from single techId/technology to list
    createdAt?: Date;
    rootId?: number; // Added for grouping versions

    // Commercial dates (Admin side)
    commercialStartDate?: Date;
    commercialEndDate?: Date;

    // Snapshot dates (Subscription side)
    benefitStartDate?: Date;
    benefitEndDate?: Date;
}

export interface Client {
    id?: number;
    nom: string;
    adresse: string;
    secteur: string;
    photo: string;
    email: string;
    tel: string;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface Subscription {
    id?: number;
    price?: number; // Total price (sum of plans)
    clientId: number;
    startDate: Date;
    endDate: Date;
    status: 'ACTIVE' | 'CANCELLED' | 'EXPIRED' | 'SUSPENDED';
    autoRenew: boolean;
    plans: SubscriptionPlan[];
    createdAt?: Date;
    updatedAt?: Date;
}

export interface Payment {
    id?: number;
    subscriptionId: number;
    amount: number;
    currency: string;
    paymentDate: Date;
    paymentMethod: string;
    status: 'COMPLETED' | 'FAILED' | 'PENDING' | 'REFUNDED';
    transactionId: string;
    createdAt?: Date;
}

export interface AuditLog {
    id?: number;
    entityType: string;
    entityId: number;
    entityLabel: string;
    action: 'INSERT' | 'UPDATE' | 'DELETE';
    data: string; // JSON string
    changedBy: number;
    roleId?: number;
    roleName?: string;
    changeDate: Date;
    comment: string;
}

export interface UserProfile {
    id?: number;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    // role: 'ADMIN' | 'CLIENT'; // Uncommented
    role?: string;
    photo?: string;
    enabled: boolean;
    emailVerified: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

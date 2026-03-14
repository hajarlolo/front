export interface Technology {
    id?: number;
    nom: string;
    categorie: string;
    description: string;
    photo: string;
    disponible: boolean;
    nbuser: string; // Moved from Subscription
    createdAt?: Date;
    apiUrl?: string;
}

export interface SubscriptionPlan {
    id?: number;
    name: string;
    description: string;
    price: number;
    duration: number; // in days usually
    active: boolean;
    nbuser: number;
    type: string;
    technology: Technology; // Changed from technologies: Technology[] to single technology
    createdAt?: Date;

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
    statut?: string | boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface Subscription {
    id?: number;
    price?: number; // Total price (sum of plans)
    clientId: number;
    startDate: Date;
    endDate: Date;
    status: 'ACTIVE' | 'CANCELLED' | 'EXPIRED' ;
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
    changedBy: string;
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
    role?: string;
    photo?: string;
    enabled: boolean;
    emailVerified: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

export type PropertyKind = 'BOYS' | 'GIRLS' | 'COLIVING';
export type Gender = 'MALE' | 'FEMALE';


export type Property = {
    id: number;
    name: string;
    kind: PropertyKind;
    coupleRoomRent: number | null
};

export type RentPlan = {
    propertyId: number;
    sharing: number;
    monthlyRent: number;
};

export type Room = {
    id: number;
    propertyId: number;
    roomNo: string;
    capacity: number;
};

export type RoomOccupancy = Room & {
    occupants: number;
    freeBeds: number;
    hasMale: boolean;
    hasFemale: boolean;
    hasCouple: boolean;
};

export type Tenant = {
    id: string;
    firstName: string;
    lastName:string;
    email:string;
    phone: string;
    gender: Gender;
    coupleId: string|null;
    createdAt: Date;
};

export type NewTenant = {
    firstName: string;
    lastName: string;
    email:string;
    phone: string;
    gender: Gender;
    coupleId?: string|null;
};

export type Stay = {
    id: string;
    tenantId: string;
    roomId: number;
    joinedOn: string;
    noticeGivenOn: string|null;
    leftOn: string|null;
    depositPaid: number;
    refundableDeposit: number;
};

export type NewStay = {
    tenantId: string;
    roomId: number;
    joinedOn: string;
    depositPaid: number;
    refundableDeposit: number;
};

export type DepositRefund = {
    stayId: string;
    tenantId: string;
    noticeGivenOn: string|null;
    leftOn: string;
    refundEligible: boolean;
    refundAmount: number;
};

export type TenantRent = {
    tenantId: string;
    stayId: string;
    monthlyRent: number;
}
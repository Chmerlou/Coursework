export type UserRole = 'crew' | 'captain' | 'admin';
export type VesselStatus = 'in_port' | 'at_sea' | 'maintenance';
export type TripStatus = 'active' | 'completed' | 'cancelled';
export type FishQuality = 'excellent' | 'good' | 'poor';

export interface User {
  id: number;
  email: string;
  phone: string | null;
  fullName: string;
  role: UserRole;
  isBlocked: boolean;
  avatarUrl: string | null;
  address: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Vessel {
  id: number;
  name: string;
  type: string;
  registrationNo: string | null;
  displacementTons: number;
  builtYear: number;
  lengthMeters: number | null;
  homePort: string | null;
  engineModel: string | null;
  enginePower: number | null;
  crewCapacity: number | null;
  photoUrl: string | null;
  status: VesselStatus;
  tripsCount?: number;
  currentCaptain?: string | null;
  stats?: { tripsCount: number; totalCatchKg: number };
  trips?: TripSummary[];
}

export interface TripSummary {
  id: number;
  code: string;
  status: TripStatus;
  departureDate: string;
  returnDate: string | null;
  plannedReturn?: string | null;
  banksCount: number;
  totalCatchKg: number;
  vessel?: { id: number; name: string; type: string };
}

export interface Trip extends TripSummary {
  vessel: { id: number; name: string; type: string };
  notes: string | null;
  crew: Array<{
    crewMemberId: number;
    crewMember: { id: number; fullName: string; user?: User | null };
    positionId: number;
    position: { id: number; name: string };
  }>;
  bankVisits: BankVisit[];
  catches: CatchRow[];
  totalCatchKg: number;
  catchesBySpecies: Record<string, number>;
  catchesByBank: Record<string, number>;
}

export interface FishingBank {
  id: number;
  name: string;
  sea: string | null;
  latitude: number | null;
  longitude: number | null;
  depth: number | null;
  description: string | null;
  visitsCount?: number;
}

export interface BankVisit {
  id: number;
  tripId: number;
  bankId: number;
  bank: FishingBank;
  arrivalDate: string;
  departureDate: string | null;
  fishQuality: FishQuality;
  notes: string | null;
}

export interface FishSpecies {
  id: number;
  name: string;
  latinName: string | null;
  description: string | null;
}

export interface Position {
  id: number;
  name: string;
}

export interface CrewMember {
  id: number;
  userId: number | null;
  fullName: string;
  address: string | null;
  phone: string | null;
  user?: User | null;
  tripsCount?: number;
}

export interface CatchRow {
  id: number;
  tripId: number;
  bankId: number | null;
  speciesId: number;
  species: FishSpecies;
  bank?: FishingBank | null;
  weightKg: string | number;
}

export interface ProfileStats {
  tripsCount: number;
  totalCatchKg: number;
  avgCatchKg: number;
  banksCount: number;
  monthlyCatch: Array<{ month: string; kg: number }>;
  recentTrips: Array<{
    id: number;
    code: string;
    vessel: string;
    position: string;
    status: TripStatus;
    departureDate: string;
    returnDate: string | null;
    totalCatchKg: number;
    banksCount: number;
  }>;
}

export interface FleetSummary {
  total: number;
  atSea: number;
  inPort: number;
  maintenance: number;
  monthCatchKg: number;
}

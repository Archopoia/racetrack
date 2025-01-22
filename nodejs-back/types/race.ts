export interface RaceSession {
    id: string;
    name: string;
    status: 'upcoming' | 'ongoing' | 'completed';
    createdAt: Date;
    drivers: { id: string; name: string; carNumber: number }[]; // Add driver details
}
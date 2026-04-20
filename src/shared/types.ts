export type DeviceType = 'mobile' | 'tablet' | 'desktop';

export enum CellState {
    Hidden,
    Revealed,
    Flagged,
}

export type ResultType =
    | 'mine'
    | 'distortion'
    | 'safe'
    | 'win'
    | 'already'
    | 'shield'
    | 'shielded'
    | 'magnet'
    | 'magnetPulse'
    | 'insightSafe'
    | 'insightMine'
    | 'nomadMove'
    | 'nomadTeleport'
    | 'nomadTunnel'
    | 'noStamina'
    | 'tooFar';

export const hudHints = (movingMines: number, touch = false) => ({
    shield: 'Shield: absorbs one mine hit. During countdown, collecting gives +15s.',
    distortionMine: 'Distortion Mine: starts a 30s countdown & confuses nearby cells. Second trigger: -5s. Correct moves: +3s (+5s in confused area).',
    magnet: touch ? 'Choose Reveal and touch a covered cell to preview the 3×3 area. Release to pin a hidden mine.'
        : 'Magnetic Pulse: scans a 3×3 area and pins a hidden mine. Pauses the countdown until the next valid reveal or chord.',
    insight: touch ? 'Select Insight, then tap a covered cell to reveal it or flag a mine. Each use adds a new mine to the board.'
        : 'Insight: middle-click to reveal a hidden cell. If it\'s a mine, it gets auto-flagged. Each use adds +1 random mine to the board.',
    movingMine: `Moving Mines: up to ${movingMines} per turn. Flags stay put, but mines can move in or out.`,
    mutationZone: 'Mutation Zone: activates after 15 moves. Numbers inside show safe neighbor count instead of mine count in 3x3 area. Grows every 5 moves. Maximum: 9x9.',
    teleport: 'Teleport: press T to enter teleport mode, then click any revealed cell to warp there. Limited charges. Also works via minimap click.',
    stamina: 'Check your route for walking costs. Reveals and retracing are free. Recover stamina with chords, crystals and campfires. At zero you are exhausted.',
});

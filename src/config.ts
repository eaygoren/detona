export const REFERENCE_RESOLUTION = {
    width: 1920, // Reference width for the game, used for scaling and positioning
    height: 1080 // Reference height for the game, used for scaling and positioning
}

export const SAFE_AREA = {
    landscape: { // Safe area dimensions for landscape orientation
        width: 800,
        height: 1200
    },
    portrait: { // Safe area dimensions for portrait orientation
        width: 500,
        height: 1080
    }
}

export class GameConfig {
    /**
     * @description Get the application version injected at build time from package.json.
     */
    public static get VERSION() {
        return __APP_VERSION__;
    }

    /**
     * @description Get the reference resolution for the game.
     * @return An object containing the width and height of the reference resolution.
     */
    public static get REFERENCE_RESOLUTION() {
        return REFERENCE_RESOLUTION;
    }

    /**
     * @description Get the safe area dimensions for different orientations.
     * @return An object containing the safe area dimensions for landscape and portrait orientations.
     */
    public static get SAFE_AREA() {
        return SAFE_AREA;
    }
}
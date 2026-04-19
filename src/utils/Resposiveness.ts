import { Application } from "pixi.js";
import { DeviceType } from "../shared/types";
import { ResponsiveConfig } from "../shared/interfaces";
import { EVENTS, ORIENTATION } from "../shared/constants";
import { GameConfig } from "../config";
import { Broadcast } from "./Broadcast";

export class Responsiveness {
    private static _instance: Responsiveness;
    private _app: Application;
    private _broadcast: Broadcast;
    private _resizeTimeOut: number = 100; // timeout for resize event
    private _resizeTimer: number | undefined;
    private _orientation: string; // default orientation
    private _boundOnResize: () => void;

    /**
     *
     * @description Singleton instance of Responsiveness.
     * @param app Pixi Application instance
     * @returns {Responsiveness} The instance of Responsiveness.
     * @private
     */
    private constructor(app: Application) {
        this._app = app;
        this._broadcast = Broadcast.getInstance();
        this._orientation = ORIENTATION.landscape; // default orientation
        this._boundOnResize = this.onResize.bind(this);
        this.init();
    }

    /**
     * @description Get the singleton instance of Responsiveness.
     * @param app Pixi Application instance
     * @returns {Responsiveness} The instance of Responsiveness.
     */
    public static getInstance(app: Application): Responsiveness {
        if (!Responsiveness._instance) {
            Responsiveness._instance = new Responsiveness(app);
        }
        return Responsiveness._instance;
    }

    private init(): void {
        window.addEventListener("resize", this.debouncedResize.bind(this));
        // resize game
        this.onResize();
    }

    /**
     * @description Delayed resize handler to prevent excessive calls during rapid resize events.
     */
    private debouncedResize(): void {
        clearTimeout(this._resizeTimer);
        this._resizeTimer = window.setTimeout(() => {
            this._boundOnResize();
        }, this._resizeTimeOut);
    }

    /**
     * @description Handle the resize event and adjust the game viewport accordingly.
     */
    public onResize() {
        // viewport width and height
        const viewportWidth: number = window.innerWidth;
        const viewportHeight: number = window.innerHeight;

        // set orientation
        this._orientation = viewportWidth >= viewportHeight ? ORIENTATION.landscape : ORIENTATION.portrait;

        // reference width/height
        const refWidth: number = GameConfig.REFERENCE_RESOLUTION.width;
        const refHeight: number = GameConfig.REFERENCE_RESOLUTION.height;

        // safe width/height
        const safeWidth: number = this._orientation === ORIENTATION.landscape ? GameConfig.SAFE_AREA.landscape.width : GameConfig.SAFE_AREA.portrait.width;
        const safeHeight: number = this._orientation === ORIENTATION.landscape ? GameConfig.SAFE_AREA.landscape.height : GameConfig.SAFE_AREA.portrait.height;
        // effective width/height (clamped between reference and safe area)
        const effectiveWidth = Math.min(Math.max(viewportWidth, Math.max(refWidth, safeWidth)), safeWidth);
        const effectiveHeight = Math.min(Math.max(viewportHeight, Math.max(refHeight, safeHeight)), safeHeight);

        // calculated width/height
        let calculatedWidth: number;
        let calculatedHeight: number;

        if (effectiveHeight / effectiveWidth > viewportHeight / viewportWidth) {
            calculatedHeight = viewportHeight;
            calculatedWidth = (calculatedHeight * effectiveWidth) / effectiveHeight;
        } else {
            calculatedWidth = viewportWidth;
            calculatedHeight = (calculatedWidth * effectiveHeight) / effectiveWidth;
        }

        // scale
        const scale: number = Math.round((this._orientation === ORIENTATION.landscape ? calculatedHeight / effectiveHeight : calculatedWidth / effectiveWidth) * 10000) / 10000;

        this._app.stage.scale.set(scale);

        // final stage width/height (reference size scaled)
        const stageWidth = refWidth * scale;
        const stageHeight = refHeight * scale;

        // alignment
        const padding = this.resolveAlignment({ width: viewportWidth, height: viewportHeight }, { width: stageWidth, height: stageHeight });

        // resize + position
        this._app.renderer.resize(viewportWidth, viewportHeight);
        this._app.stage.position.set(padding.x, padding.y);

        const deviceType: DeviceType = this.detectDeviceType();

        // send the payload:
        // isMobile, viewportWidth, viewportHeight, orientation, scale
        const responsiveConfig: ResponsiveConfig = {
            isMobile: deviceType === 'mobile' || deviceType === 'tablet',
            deviceType: deviceType,
            viewportWidth: viewportWidth,
            viewportHeight: viewportHeight,
            safeWidth: safeWidth,
            safeHeight: safeHeight,
            orientation: this._orientation,
            scale: scale
        };

        this._broadcast.emit(EVENTS.SCREEN_RESIZED, responsiveConfig);
    }

    /**
     * @description Resolve alignment based on the specified alignment setting.
     * @param viewport The current viewport dimensions.
     * @param calculated The calculated stage dimensions.
     * @returns {number} The x and y coordinates for the stage position.
     */
    private resolveAlignment(viewport: { width: number; height: number }, calculated: { width: number; height: number }): { x: number; y: number } {
        const left = Math.round((viewport.width - calculated.width) / 2);
        const top = Math.round((viewport.height - calculated.height) / 2);

        return { x: left, y: top };
    }

    public detectDeviceType(): 'mobile' | 'tablet' | 'desktop' {
        const width = window.innerWidth;
        const height = window.innerHeight;

        const shortSide = Math.min(width, height);
        const longSide = Math.max(width, height);

        const isTouch =
            navigator.maxTouchPoints > 0 ||
            window.matchMedia('(pointer: coarse)').matches;

        if (isTouch && shortSide < 600) {
            return 'mobile';
        }

        if (
            isTouch &&
            shortSide >= 600 &&
            longSide <= 1366 &&
            height > width // portrait
        ) {
            return 'tablet';
        }

        return 'desktop';
    }

    public get orientation(): string {
        return this._orientation;
    }

    public destroy(): void {
        clearTimeout(this._resizeTimeOut);
        window.removeEventListener("resize", this._boundOnResize);
    }
}
interface Size {
    width: number;
    height: number;
}

export interface Viewport extends Size {
    name: string;
}

export const resolutions: readonly Viewport[] = [
    { name: 'HD', width: 1280, height: 720 },
    { name: 'Full HD', width: 1920, height: 1080 },
    { name: 'QHD', width: 2560, height: 1440 },
    { name: '16:10', width: 1920, height: 1200 },
    { name: '4:3', width: 1600, height: 1200 },
    { name: 'Ultrawide', width: 2560, height: 1080 },
    { name: '32:9', width: 3840, height: 1080 },
];

export const devices: readonly Viewport[] = [
    { name: 'iPhone SE', width: 375, height: 667 },
    { name: 'iPhone 15', width: 393, height: 852 },
    { name: 'iPhone 15 Pro Max', width: 430, height: 932 },
    { name: 'Samsung Galaxy S24', width: 360, height: 780 },
    { name: 'Google Pixel 8', width: 412, height: 915 },
    { name: 'iPad Mini', width: 744, height: 1133 },
    { name: 'iPad Air', width: 820, height: 1180 },
];

// Preserve the actual CSS viewport inside the frame. Scale only its presentation.
export function fitViewport(viewport: Size, stage: Size, rotate: boolean) {
    const width = rotate ? viewport.height : viewport.width;
    const height = rotate ? viewport.width : viewport.height;
    const scale = Math.min(1, stage.width / width, stage.height / height);
    return { width, height, scale };
}

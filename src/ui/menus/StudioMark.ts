import { element } from '../dom';
import studioLogo from '../splash/black-hope.svg';

const displayWidth = 396;
let cachedMark: Promise<Blob | null> | undefined;

// The menu scales by fractional amounts. Sample the original paths once at
// 4x so the browser can filter the fine diagonals down to the actual size.
async function supersample(image: HTMLImageElement) {
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = displayWidth * 4;
    canvas.height = Math.round(canvas.width * image.naturalHeight / image.naturalWidth);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return new Promise<Blob | null>(resolve => canvas.toBlob(resolve));
}

export function studioMark() {
    const image = element('img', 'studio-logo');
    image.alt = 'Black Hope';
    image.width = displayWidth;
    image.draggable = false;
    image.src = studioLogo;
    cachedMark ??= supersample(image).catch(() => null);
    void cachedMark.then(blob => {
        if (!blob || !image.isConnected) return;
        const url = URL.createObjectURL(blob);
        image.src = url;
        void image.decode().catch(() => { image.src = studioLogo; }).finally(() => URL.revokeObjectURL(url));
    });
    return image;
}

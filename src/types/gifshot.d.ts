declare module "gifshot" {
  interface GifOptions {
    images: string[];
    gifWidth?: number;
    gifHeight?: number;
    interval?: number;
    numFrames?: number;
  }
  interface GifResult {
    error: boolean;
    image: string;
  }
  export function createGIF(options: GifOptions, callback: (result: GifResult) => void): void;
}

// hls.js ships its "light" build (no subtitles / alt-audio / EME, but with
// AES-128 decryption) without a matching type entry; it has the same API.
declare module 'hls.js/light' {
    export * from 'hls.js';
    export { default } from 'hls.js';
}

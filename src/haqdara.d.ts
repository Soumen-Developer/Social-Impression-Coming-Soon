declare module '*/Haqdara_Website/src/App.jsx' {
    import type { ComponentType } from 'react';
    const HaqdaraApp: ComponentType;
    export default HaqdaraApp;
}

declare module '*/Haqdara_Website/src/lib/player.js' {
    export const player: {
        toggle: () => Promise<void>;
        stop: () => void;
        readonly playing: boolean;
        tune: (era: number) => void;
        level: () => number | null;
    };
    export const usePlayer: () => 'on' | 'off' | 'failed';
}

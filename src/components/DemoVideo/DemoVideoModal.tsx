import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import type Hls from 'hls.js';
import './DemoVideoModal.css';

/**
 * Popup player for the encrypted demo video.
 *
 * Flow: ask video.php for a short-lived signed token -> load the tokenized
 * HLS master playlist. Safari/iOS play it natively; other browsers load
 * hls.js on demand (separate chunk, so it never slows down the first page load).
 * The segments are AES-128 encrypted; only video.php hands out the key, and
 * only with a valid, unexpired token.
 */

interface DemoVideoModalProps {
    onClose: () => void;
}

type Status = 'loading' | 'ready' | 'error';

const API_URL = import.meta.env.VITE_API_URL || '';
const POSTER_URL = `${API_URL}/demo/v1/poster.jpg`;

const DemoVideoModal = ({ onClose }: DemoVideoModalProps) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const [status, setStatus] = useState<Status>('loading');
    const [attempt, setAttempt] = useState(0);

    // Load the encrypted stream (re-runs on "Try again")
    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;

        let hls: Hls | null = null;
        let cancelled = false;

        (async () => {
            try {
                const res = await fetch(`${API_URL}/video.php?a=token`, { cache: 'no-store' });
                if (!res.ok) throw new Error(`Token request failed (${res.status})`);
                const { t, e } = (await res.json()) as { t: string; e: number };
                if (cancelled) return;

                const src = `${API_URL}/video.php?a=pl&t=${encodeURIComponent(t)}&e=${e}`;

                // Safari / iOS: native HLS (handles AES-128 itself)
                if (video.canPlayType('application/vnd.apple.mpegurl')) {
                    video.src = src;
                    return;
                }

                const { default: HlsPlayer } = await import('hls.js/light');
                if (cancelled) return;
                if (!HlsPlayer.isSupported()) throw new Error('HLS is not supported in this browser');

                hls = new HlsPlayer({ capLevelToPlayerSize: true });
                hls.on(HlsPlayer.Events.ERROR, (_event, data) => {
                    if (data.fatal) setStatus('error');
                });
                hls.loadSource(src);
                hls.attachMedia(video);
            } catch {
                if (!cancelled) setStatus('error');
            }
        })();

        return () => {
            cancelled = true;
            hls?.destroy();
            video.pause();
            video.removeAttribute('src');
            video.load();
        };
    }, [attempt]);

    // Move keyboard focus into the dialog when it opens
    useEffect(() => {
        closeRef.current?.focus();
    }, []);

    // Close on Escape
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    // Lock page scroll while open. Uses <html> so it doesn't fight the
    // sidebar's own lock on <body> (the sidebar closes as this opens).
    useEffect(() => {
        const root = document.documentElement;
        const previous = root.style.overflow;
        root.style.overflow = 'hidden';
        return () => { root.style.overflow = previous; };
    }, []);

    const handleRetry = () => {
        setStatus('loading');
        setAttempt((n) => n + 1);
    };

    const handleLoaded = () => {
        setStatus('ready');
        // Opened by a click, so most browsers allow playback with sound;
        // if one blocks it, the poster + play button stay visible.
        videoRef.current?.play().catch(() => { });
    };

    return (
        <motion.div
            className="demo-modal-backdrop"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
        >
            <motion.div
                className="demo-modal-panel"
                role="dialog"
                aria-modal="true"
                aria-label="Introduction & Course Overview video"
                onClick={(e) => e.stopPropagation()}
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            >
                <div className="demo-modal-header">
                    <h2 className="demo-modal-title">Introduction &amp; Course Overview</h2>
                    <button
                        ref={closeRef}
                        className="demo-modal-close"
                        onClick={onClose}
                        aria-label="Close video"
                    >
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>

                <div className="demo-video-frame" onContextMenu={(e) => e.preventDefault()}>
                    <video
                        ref={videoRef}
                        className="demo-video"
                        poster={POSTER_URL}
                        controls
                        playsInline
                        preload="metadata"
                        controlsList="nodownload noremoteplayback"
                        disablePictureInPicture
                        disableRemotePlayback
                        onLoadedMetadata={handleLoaded}
                        onError={() => {
                            if (videoRef.current?.getAttribute('src')) setStatus('error');
                        }}
                    />

                    {status === 'loading' && (
                        <div className="demo-video-overlay" aria-live="polite">
                            <div className="demo-spinner" aria-hidden="true" />
                            <span className="demo-overlay-text">Loading demo…</span>
                        </div>
                    )}

                    {status === 'error' && (
                        <div className="demo-video-overlay" role="alert">
                            <span className="demo-overlay-text">Couldn't load the demo right now.</span>
                            <button className="demo-retry-btn" onClick={handleRetry}>
                                Try again
                            </button>
                        </div>
                    )}
                </div>
            </motion.div>
        </motion.div>
    );
};

export default DemoVideoModal;

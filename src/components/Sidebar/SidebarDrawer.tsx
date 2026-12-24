import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './SidebarDrawer.css';

export type ActiveTab = 'home' | 'haqdara';

interface SidebarDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    activeTab: ActiveTab;
    onSelectTab: (tab: ActiveTab) => void;
    onDiscoveryCall: () => void;
    onWatchDemo: () => void;
    contactUrl: string;
}

const ArrowIcon = () => (
    <svg className="sidebar-link-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="9 18 15 12 9 6" />
    </svg>
);

/**
 * Shared slide-over navigation drawer used across both Home and Haqdara views.
 */
const SidebarDrawer = ({
    isOpen,
    onClose,
    activeTab,
    onSelectTab,
    onDiscoveryCall,
    onWatchDemo,
    contactUrl,
}: SidebarDrawerProps) => {
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        className="sidebar-overlay"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        onClick={onClose}
                    />
                    <motion.div
                        className="sidebar-panel"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Menu"
                        initial={{ x: '100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '100%' }}
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    >
                        <div className="sidebar-content">
                            <div className="sidebar-header">
                                <h2 className="sidebar-title">Menu</h2>
                                <button
                                    type="button"
                                    className="sidebar-close"
                                    onClick={onClose}
                                    aria-label="Close menu"
                                >
                                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <line x1="18" y1="6" x2="6" y2="18" />
                                        <line x1="6" y1="6" x2="18" y2="18" />
                                    </svg>
                                </button>
                            </div>

                            <nav className="sidebar-nav">
                                <button
                                    type="button"
                                    className={`sidebar-link${activeTab === 'home' ? ' active' : ''}`}
                                    aria-current={activeTab === 'home' ? 'page' : undefined}
                                    onClick={() => onSelectTab('home')}
                                >
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                                        <polyline points="9 22 9 12 15 12 15 22" />
                                    </svg>
                                    <span>Home</span>
                                    <ArrowIcon />
                                </button>

                                <button
                                    type="button"
                                    className={`sidebar-link${activeTab === 'haqdara' ? ' active' : ''}`}
                                    aria-current={activeTab === 'haqdara' ? 'page' : undefined}
                                    onClick={() => onSelectTab('haqdara')}
                                >
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M9 18V5l12-2v13" />
                                        <circle cx="6" cy="18" r="3" />
                                        <circle cx="18" cy="16" r="3" />
                                    </svg>
                                    <span>Haqdara</span>
                                    <ArrowIcon />
                                </button>

                                <button
                                    type="button"
                                    className="sidebar-link discovery-call-link"
                                    onClick={onDiscoveryCall}
                                >
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                                        <line x1="16" y1="2" x2="16" y2="6" />
                                        <line x1="8" y1="2" x2="8" y2="6" />
                                        <line x1="3" y1="10" x2="21" y2="10" />
                                    </svg>
                                    <span>Book a Discovery Call</span>
                                    <ArrowIcon />
                                </button>

                                <button
                                    type="button"
                                    className="sidebar-link"
                                    onClick={onWatchDemo}
                                >
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                        <circle cx="12" cy="12" r="10" />
                                        <polygon points="10 8 16 12 10 16 10 8" />
                                    </svg>
                                    <span>Watch the Demo</span>
                                    <ArrowIcon />
                                </button>

                                <a
                                    href={contactUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="sidebar-link"
                                >
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                                    </svg>
                                    <span>Contact Us</span>
                                    <ArrowIcon />
                                </a>
                            </nav>
                        </div>

                        <div className="sidebar-footer">
                            <div className="sidebar-footer-divider" />
                            <a href="mailto:connect@socialimpression.co" className="sidebar-email">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M4 4H20C21.1 4 22 4.9 22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z" />
                                    <polyline points="22,6 12,13 2,6" />
                                </svg>
                                connect@socialimpression.co
                            </a>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default SidebarDrawer;

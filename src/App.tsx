import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import './App.css';
import IntroAnimation from './components/Intro/IntroAnimation';
import ComingSoonContent, {
    type WaitlistErrors,
    type WaitlistFormData,
    type WaitlistStatus,
} from './components/ComingSoon/ComingSoonContent';
import DemoVideoModal from './components/DemoVideo/DemoVideoModal';
import HaqdaraPage from './components/Haqdara/HaqdaraPage';
import SidebarDrawer, { type ActiveTab } from './components/Sidebar/SidebarDrawer';
import { detectGeo, type GeoData } from './utils/geoDetect';
import { applyRouteSeo } from './utils/seo';

const GOOGLE_FORM_URL = import.meta.env.VITE_GOOGLE_FORM_URL || '';
const DISCOVERY_CALL_URL = import.meta.env.VITE_DISCOVERY_CALL_URL || '';
const GOOGLE_SHEET_URL = import.meta.env.VITE_GOOGLE_SHEET_URL || '';

const HAQDARA_HASH_RE = /^#(l-[0-9a-f]{32}-[0-9a-f]{32}|w-[0-9A-Za-z]{8,3000})$/;
const HAQDARA_SECTION_HASH_RE = /^#(film|gift|khat|haq|quiz)$/;

function isHaqdaraPath(pathname: string): boolean {
    return /^\/haqdara(?:\.html|\/)?$/.test(pathname);
}

function resolveTabFromLocation(): ActiveTab {
    if (isHaqdaraPath(window.location.pathname) || HAQDARA_HASH_RE.test(window.location.hash)) {
        return 'haqdara';
    }
    return 'home';
}

function App() {
    const [activeTab, setActiveTab] = useState<ActiveTab>(resolveTabFromLocation);

    // Initialize intro/splash flags from session storage; skip splash when deep-linking to Haqdara
    const [introComplete, setIntroComplete] = useState(() => {
        return resolveTabFromLocation() === 'haqdara' || !!sessionStorage.getItem('social_impression_intro_shown');
    });
    const [moveLogoToHeader, setMoveLogoToHeader] = useState(() => {
        return resolveTabFromLocation() === 'haqdara' || !!sessionStorage.getItem('social_impression_content_shown');
    });
    const [stage, setStage] = useState<'coming-soon' | 'content'>(() => {
        return resolveTabFromLocation() === 'haqdara' || sessionStorage.getItem('social_impression_content_shown')
            ? 'content'
            : 'coming-soon';
    });

    // Shared waitlist, drawer, toast, and demo modal state preserved across tab switches
    const [formData, setFormData] = useState<WaitlistFormData>({ name: '', email: '', phone: '' });
    const [errors, setErrors] = useState<WaitlistErrors>({ name: false, email: false, phone: false });
    const [status, setStatus] = useState<WaitlistStatus>('idle');
    const [showSubmitAnother, setShowSubmitAnother] = useState(false);
    const [geoData, setGeoData] = useState<GeoData | null>(null);
    const [errorMessage, setErrorMessage] = useState('');
    const [showToast, setShowToast] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [demoOpen, setDemoOpen] = useState(false);

    const formRef = useRef<HTMLDivElement>(null);
    const pendingFormScrollRef = useRef(false);
    const isFirstTabRender = useRef(true);

    const closeDemo = useCallback(() => setDemoOpen(false), []);
    const closeSidebar = useCallback(() => setSidebarOpen(false), []);

    // Sync document title, canonical URL, Open Graph, Twitter, and JSON-LD per active tab
    useLayoutEffect(() => {
        applyRouteSeo(activeTab);
    }, [activeTab]);

    // Silently detect geo once on mount
    useEffect(() => {
        detectGeo().then(setGeoData);
    }, []);

    // Show "Submit Another Response" 5 seconds after waitlist success
    useEffect(() => {
        if (status !== 'success') return;
        const timer = setTimeout(() => setShowSubmitAnother(true), 5000);
        return () => clearTimeout(timer);
    }, [status]);

    // Advance the Coming Soon splash after 4 seconds on the Home tab
    useEffect(() => {
        if (activeTab !== 'home' || !introComplete || stage === 'content') return;
        const timer = setTimeout(() => {
            setStage('content');
            sessionStorage.setItem('social_impression_content_shown', 'true');
            setMoveLogoToHeader(true);
        }, 4000);
        return () => clearTimeout(timer);
    }, [activeTab, introComplete, stage]);

    // Auto-dismiss toast after 4 seconds
    useEffect(() => {
        if (!showToast) return;
        const t = setTimeout(() => setShowToast(false), 4000);
        return () => clearTimeout(t);
    }, [showToast]);

    // Sync browser back/forward and Haqdara deep-link hashes (#l-... / #w-...)
    useEffect(() => {
        const syncFromLocation = () => {
            const { pathname, hash } = window.location;
            setSidebarOpen(false);
            if (isHaqdaraPath(pathname) || HAQDARA_HASH_RE.test(hash)) {
                setIntroComplete(true);
                setMoveLogoToHeader(true);
                setStage('content');
                setActiveTab('haqdara');
                return;
            }
            setActiveTab((prev) => {
                // Keep Haqdara mounted when following internal section links (#khat, #haq, #quiz, etc.)
                if (prev === 'haqdara' && HAQDARA_SECTION_HASH_RE.test(hash)) {
                    return prev;
                }
                return 'home';
            });
        };

        window.addEventListener('popstate', syncFromLocation);
        window.addEventListener('hashchange', syncFromLocation);
        return () => {
            window.removeEventListener('popstate', syncFromLocation);
            window.removeEventListener('hashchange', syncFromLocation);
        };
    }, []);

    // Reset viewport scroll on tab switches unless a Haqdara deep-link/section hash is active
    useLayoutEffect(() => {
        if (isFirstTabRender.current) {
            isFirstTabRender.current = false;
            return;
        }
        if (activeTab === 'home' && pendingFormScrollRef.current) {
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
            const t = setTimeout(() => {
                pendingFormScrollRef.current = false;
                formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 300);
            return () => clearTimeout(t);
        }
        const { hash } = window.location;
        if (activeTab === 'haqdara' && (HAQDARA_HASH_RE.test(hash) || HAQDARA_SECTION_HASH_RE.test(hash))) {
            return;
        }
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }, [activeTab]);

    const handleSelectTab = useCallback((nextTab: ActiveTab) => {
        setSidebarOpen(false);
        if (nextTab === activeTab) return;

        const targetPath = nextTab === 'haqdara' ? '/haqdara' : '/';
        if (window.location.pathname !== targetPath || window.location.hash) {
            window.history.pushState({ tab: nextTab }, '', targetPath);
        }

        setIntroComplete(true);
        setMoveLogoToHeader(true);
        setStage('content');
        setActiveTab(nextTab);
    }, [activeTab]);

    const handleDiscoveryCall = useCallback(() => {
        if (status === 'success') {
            window.open(DISCOVERY_CALL_URL, '_blank');
            fetch(GOOGLE_SHEET_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: formData.name || 'Returning User',
                    email: formData.email || '-',
                    phone: formData.phone || '-',
                    country: geoData?.country || '',
                    meeting: 'Discovery Call Booked',
                    source: 'Sidebar - Discovery Call',
                    ip: geoData?.ip || '',
                    city: geoData?.city || '',
                    userAgent: navigator.userAgent,
                    referrer: document.referrer,
                }),
            }).catch(() => {});
            setSidebarOpen(false);
            return;
        }

        setSidebarOpen(false);
        setErrorMessage('Please fill in your details in the waitlist form first to schedule a call.');
        setShowToast(true);

        if (activeTab === 'home') {
            setTimeout(() => {
                formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 300);
        } else {
            pendingFormScrollRef.current = true;
            handleSelectTab('home');
        }
    }, [activeTab, formData, geoData, handleSelectTab, status]);

    const handleWatchDemo = useCallback(() => {
        setSidebarOpen(false);
        setDemoOpen(true);
    }, []);

    const handleSubmit = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();

        const newErrors: WaitlistErrors = { name: false, email: false, phone: false };
        let hasError = false;

        if (!formData.name.trim()) { newErrors.name = true; hasError = true; }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) { newErrors.email = true; hasError = true; }

        const phoneRegex = /^\+?[0-9\s\-().]{10,20}$/;
        if (!phoneRegex.test(formData.phone)) { newErrors.phone = true; hasError = true; }

        setErrors(newErrors);

        if (hasError) {
            setStatus('error');
            setErrorMessage('Please fix the highlighted fields.');
            setShowToast(true);
            return;
        }

        setStatus('loading');
        setErrorMessage('');

        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 3000);

            const apiUrl = import.meta.env.VITE_API_URL || '';
            const response = await fetch(`${apiUrl}/submit_contact.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    country: geoData?.country || '',
                    city: geoData?.city || '',
                    region: geoData?.region || '',
                    ip: geoData?.ip || '',
                    geoRaw: geoData?.raw || {},
                }),
                signal: controller.signal,
            });

            clearTimeout(timeoutId);

            const text = await response.text();
            let result: { success: boolean; message?: string };
            try { result = JSON.parse(text); }
            catch { throw new Error('Invalid server response'); }

            if (result.success) {
                setStatus('success');
            } else {
                setStatus('error');
                setErrorMessage(result.message || 'Something went wrong.');
                setShowToast(true);
            }
        } catch (error) {
            if (error instanceof DOMException && error.name === 'AbortError') {
                setStatus('success');
            } else {
                console.error('Submission error:', error);
                setStatus('error');
                setErrorMessage('Failed to connect. Please try again.');
                setShowToast(true);
            }
        }
    }, [formData, geoData]);

    const handleResetWaitlist = useCallback(() => {
        setStatus('idle');
        setShowSubmitAnother(false);
        setFormData({ name: '', email: '', phone: '' });
        setErrors({ name: false, email: false, phone: false });
    }, []);

    return (
        <>
            <AnimatePresence>
                {activeTab === 'home' && !moveLogoToHeader && (
                    <IntroAnimation
                        onComplete={() => setIntroComplete(true)}
                        moveToHeader={moveLogoToHeader}
                    />
                )}
            </AnimatePresence>

            {activeTab === 'home' && introComplete && (
                <ComingSoonContent
                    stage={stage}
                    formData={formData}
                    onFormDataChange={setFormData}
                    errors={errors}
                    onErrorsChange={setErrors}
                    status={status}
                    showSubmitAnother={showSubmitAnother}
                    onResetWaitlist={handleResetWaitlist}
                    onSubmit={handleSubmit}
                    sidebarOpen={sidebarOpen}
                    onToggleSidebar={() => setSidebarOpen((open) => !open)}
                    onOpenSidebar={() => setSidebarOpen(true)}
                    formRef={formRef}
                    contactUrl={GOOGLE_FORM_URL}
                />
            )}

            {activeTab === 'haqdara' && (
                <>
                    <div className="haqdara-menu-anchor">
                        <button
                            type="button"
                            className={`hamburger-menu haqdara-menu-trigger ${sidebarOpen ? 'open' : ''}`}
                            aria-label="Toggle menu"
                            aria-expanded={sidebarOpen}
                            onClick={() => setSidebarOpen((open) => !open)}
                        >
                            <span></span>
                            <span></span>
                        </button>
                    </div>
                    <HaqdaraPage pauseAudio={demoOpen} />
                </>
            )}

            {/* Shared Toast Notification */}
            <AnimatePresence>
                {showToast && (
                    <motion.div
                        className="error-toast"
                        initial={{ opacity: 0, y: -20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -20, scale: 0.95 }}
                        transition={{ duration: 0.3 }}
                    >
                        <span className="error-toast-icon">⚠️</span>
                        <span>{errorMessage}</span>
                        <button
                            type="button"
                            className="error-toast-close"
                            onClick={() => setShowToast(false)}
                        >
                            ✕
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Shared Sidebar Drawer */}
            <SidebarDrawer
                isOpen={sidebarOpen}
                onClose={closeSidebar}
                activeTab={activeTab}
                onSelectTab={handleSelectTab}
                onDiscoveryCall={handleDiscoveryCall}
                onWatchDemo={handleWatchDemo}
                contactUrl={GOOGLE_FORM_URL}
            />

            {/* Shared Encrypted Demo Video Modal */}
            <AnimatePresence>
                {demoOpen && <DemoVideoModal key="demo-video" onClose={closeDemo} />}
            </AnimatePresence>
        </>
    );
}

export default App;

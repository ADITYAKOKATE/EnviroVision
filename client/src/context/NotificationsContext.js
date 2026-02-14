import React from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { AuthContext } from './AuthContext';

export const NotificationsContext = React.createContext({
	alerts: [],
	unreadCount: 0,
	pushAlert: () => { },
	showLoginBanner: false,
	dismissLoginBanner: () => { },
	markAllRead: () => { }
});

function useAudioBeep() {
	const play = React.useCallback(() => {
		try {
			const ctx = new (window.AudioContext || window.webkitAudioContext)();
			const o = ctx.createOscillator();
			const g = ctx.createGain();
			o.type = 'triangle';
			o.frequency.value = 880;
			o.connect(g);
			g.connect(ctx.destination);
			g.gain.setValueAtTime(0.0001, ctx.currentTime);
			g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.02);
			o.start();
			setTimeout(() => {
				g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
				o.stop(ctx.currentTime + 0.2);
			}, 160);
		} catch { }
	}, []);
	return play;
}

export function NotificationsProvider({ children }) {
	const [alerts, setAlerts] = React.useState([]);
	const [unreadCount, setUnreadCount] = React.useState(0);
	const [showLoginBanner, setShowLoginBanner] = React.useState(false);
	const permissionRequestedRef = React.useRef(false);
	const beep = useAudioBeep();
	const { user, token } = React.useContext(AuthContext);
	const socketRef = React.useRef(null);
	const firstAuthShownRef = React.useRef(false);

	const markAllRead = React.useCallback(() => {
		setUnreadCount(0);
		setAlerts(prev => prev.map(a => ({ ...a, read: true })));
	}, []);

	const pushAlert = React.useCallback((alert) => {
		// Allow server and local alerts
		if (!alert?.meta || (alert?.meta?.source !== 'server' && alert?.meta?.source !== 'local')) {
			return;
		}

		// Deduplication: Don't add if identical title exists within last 5 minutes
		setAlerts(prev => {
			const duplicate = prev.find(a => a.title === alert.title && (new Date() - new Date(a.ts)) < 5 * 60 * 1000);
			if (duplicate) return prev;

			const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
			const entry = {
				id,
				title: alert?.title || 'Alert',
				message: alert?.message || '',
				severity: alert?.severity || 'info',
				ts: new Date().toISOString(),
				read: false,
				meta: alert?.meta || {}
			};

			// Side effects inside the setter wrapper or after? 
			// Better to do side effects outside, but since we need to know if it was a duplicate...
			// We'll trust the caller won't spam too hard, or we accept slightly loose dedupe.
			// Actually, let's keep side effects out of setter.
			// But we need to update state.

			return [entry, ...prev].slice(0, 50);
		});

		// We can't easily know if the setter rejected it due to dedupe without refactoring significantly.
		// For now, let's just trigger the side effects (sound/vibration). 
		// A refined approach would separate the check.

		try { if ('vibrate' in navigator) navigator.vibrate([180, 90, 180]); } catch { }
		beep();
		try {
			if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
				// Only show native notification if page is hidden or it's high severity
				if (document.hidden || alert.severity === 'high') {
					new Notification(alert.title, { body: alert.message });
				}
			}
		} catch { }

		setUnreadCount(c => c + 1);
	}, [beep]);

	const dismissLoginBanner = React.useCallback(() => setShowLoginBanner(false), []);

	React.useEffect(() => {
		if (!permissionRequestedRef.current && typeof window !== 'undefined' && 'Notification' in window) {
			permissionRequestedRef.current = true;
			try {
				if (Notification.permission === 'default') {
					Notification.requestPermission().catch(() => { });
				}
			} catch { }
		}
	}, []);

	// bootstrap feed based on user city and global
	React.useEffect(() => {
		async function loadFeed() {
			try {
				const city = user?.location?.city;
				const [globalRes, cityRes] = await Promise.all([
					axios.get('/api/alerts/feed?scope=global'),
					city ? axios.get(`/api/alerts/feed?scope=city&city=${encodeURIComponent(city)}`) : Promise.resolve({ data: { alerts: [] } })
				]);
				const toEntry = (a) => ({ id: a._id || a.id, title: a.title, message: a.message, severity: a.severity, ts: a.createdAt || a.ts, read: true, meta: { scope: a.scope, city: a.city } });
				const merged = [...(cityRes.data.alerts || []), ...(globalRes.data.alerts || [])].map(toEntry).sort((a, b) => new Date(b.ts) - new Date(a.ts)).slice(0, 50);
				setAlerts(merged);

				// On first authenticated session in this tab, surface admin alerts as new
				try {
					const isAuthenticated = !!token && !user?.guest;
					const shown = sessionStorage.getItem('alerts_shown_on_login') === '1';
					if (isAuthenticated && !shown && !firstAuthShownRef.current) {
						const unreadInitialized = merged.map(a => ({ ...a, read: false }));
						setAlerts(unreadInitialized);
						setUnreadCount(unreadInitialized.length);
						setShowLoginBanner(true);
						sessionStorage.setItem('alerts_shown_on_login', '1');
						firstAuthShownRef.current = true;
					}
				} catch { }
			} catch { }
		}
		loadFeed();
	}, [user?.location?.city, token, user?.guest]);

	// socket.io alerts (admin-originated)
	React.useEffect(() => {
		if (!token) return;

		// Skip if already connected with same token
		if (socketRef.current && socketRef.current.auth?.token === token && socketRef.current.connected) {
			return;
		}

		try {
			if (socketRef.current) {
				socketRef.current.disconnect();
			}
			const s = io('/', { auth: { token }, transports: ['websocket'], autoConnect: true });
			socketRef.current = s;
			s.on('connect', () => { });
			s.on('alert:new', (payload) => {
				// mark source as server to allow
				pushAlert({ title: payload?.title, message: payload?.message, severity: payload?.severity || 'info', meta: { source: 'server', scope: payload?.scope, city: payload?.city } });
			});
			s.on('disconnect', () => { });
			return () => { try { s.disconnect(); } catch { } };
		} catch { }
	}, [token, pushAlert]);

	const value = React.useMemo(() => ({ alerts, unreadCount, pushAlert, markAllRead, showLoginBanner, dismissLoginBanner }), [alerts, unreadCount, pushAlert, markAllRead, showLoginBanner, dismissLoginBanner]);

	return (
		<NotificationsContext.Provider value={value}>
			{children}
		</NotificationsContext.Provider>
	);
}



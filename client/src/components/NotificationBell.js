import React from 'react';
import { Bell } from 'lucide-react';
import { NotificationsContext } from '../context/NotificationsContext';
import { useTranslation } from 'react-i18next';

const severityColor = (s) => (
	s === 'high' ? 'bg-red-100 text-red-700 border-red-200' :
	s === 'medium' ? 'bg-amber-100 text-amber-700 border-amber-200' :
	'bg-gray-100 text-gray-700 border-gray-200'
);

const NotificationBell = () => {
	const { t } = useTranslation();
	const { alerts, unreadCount, markAllRead } = React.useContext(NotificationsContext);
	const [open, setOpen] = React.useState(false);

	React.useEffect(() => {
		if (unreadCount > 0) {
			// brief bell wiggle
			const el = document.getElementById('notif-bell');
			if (el) {
				el.classList.add('animate-[wiggle_0.6s_ease-in-out_1]');
				setTimeout(() => el.classList.remove('animate-[wiggle_0.6s_ease-in-out_1]'), 650);
			}
		}
	}, [unreadCount]);

    return (
        <div className="relative">
            <button
                id="notif-bell"
                type="button"
                onClick={() => { const n = !open; setOpen(n); if (n) markAllRead(); }}
                className="relative p-3 rounded-full border border-teal-200 bg-white/70 backdrop-blur hover:bg-white shadow-[0_8px_24px_rgba(13,148,136,0.15)] transition-all"
					title={t('common.alerts')}
            >
                <div className={`absolute inset-0 rounded-full ${unreadCount>0 ? 'ring-2 ring-teal-400/60 animate-pulse' : ''}`}></div>
                <Bell className={`w-6 h-6 ${unreadCount>0 ? 'text-teal-700' : 'text-gray-600'}`} />
                {unreadCount>0 && (
                    <span className="absolute -top-1 -right-1 inline-flex items-center justify-center w-5 h-5 text-[10px] font-bold bg-teal-600 text-white rounded-full shadow">
                        {unreadCount}
                    </span>
                )}
            </button>
            {open && (
                <div className="absolute right-0 mt-3 w-80 max-w-[90vw] bg-white/90 backdrop-blur border border-teal-100 rounded-2xl shadow-2xl z-50 overflow-hidden">
					<div className="flex items-center justify-between px-3 py-2 border-b bg-gradient-to-r from-white to-teal-50">
						<div className="text-sm font-semibold text-gray-800">{t('common.alerts')}</div>
						<button className="text-xs text-teal-700 hover:underline" onClick={() => setOpen(false)}>{t('common.close')}</button>
                    </div>
                    <div className="max-h-80 overflow-auto">
						{alerts.length === 0 && (
							<div className="px-4 py-6 text-sm text-gray-500">{t('common.noAlerts')}</div>
						)}
                        {alerts.map(a => (
                            <div key={a.id} className={`m-2 px-3 py-2 rounded-lg border ${severityColor(a.severity)}`}>
                                <div className="text-sm font-semibold truncate">{a.title}</div>
                                <div className="text-xs truncate">{a.message}</div>
                                <div className="text-[10px] text-gray-500 mt-1">{new Date(a.ts).toLocaleString()}</div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
            <style>{`
            @keyframes wiggle { 0%,100%{ transform: rotate(0deg);} 25%{ transform: rotate(-12deg);} 75%{ transform: rotate(12deg);} }
            `}</style>
        </div>
    );
};

export default NotificationBell;



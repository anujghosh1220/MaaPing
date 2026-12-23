import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePollingAlerts } from '../hooks/usePollingAlerts';
import { useNotifications } from '../hooks/useNotifications';
import { useAlarm } from '../hooks/useAlarm';
import { useVibration } from '../hooks/useVibration';
import { useAuth } from '../hooks/useAuth';
import { Bell, LogOut, Ban } from 'lucide-react';
import { AlertCard } from '../components/AlertCard';
import { AlertOverlay } from '../components/AlertOverlay';
import { ConnectionStatus } from '../components/ConnectionStatus';
import { updateAlert } from '../services/api';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [activeAlert, setActiveAlert] = useState<any>(null);
  const [showOverlay, setShowOverlay] = useState(false);
  const [isSetupDone, setIsSetupDone] = useState(false);

  const { alerts, connectionStatus } = usePollingAlerts();
  const { requestPermission, showNotification, isGranted } = useNotifications();
  const { startAlarm, stopAlarm } = useAlarm();
  const { vibrateAlert } = useVibration();

  useEffect(() => {
    const checkSetup = localStorage.getItem('maaping_setup_done');
    setIsSetupDone(!!checkSetup);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleSetup = async () => {
    await requestPermission();
    setIsSetupDone(true);
    localStorage.setItem('maaping_setup_done', 'true');
  };

  useEffect(() => {
    const latestAlert = alerts[0];
    if (latestAlert && latestAlert.status === 'PENDING' && !activeAlert) {
      setActiveAlert(latestAlert);
      setShowOverlay(true);
      startAlarm();
      vibrateAlert();
      if (isGranted) {
        showNotification({
          title: 'MaaPing - Mom Needs You',
          body: latestAlert.message,
        });
      }
    }
  }, [alerts, startAlarm, vibrateAlert, showNotification, isGranted, activeAlert]);

  const handleResponse = async (response: string) => {
    if (!activeAlert) return;

    stopAlarm();
    setShowOverlay(false);

    let status = 'ACKNOWLEDGED';
    let responseMessage = '';

    switch (response) {
      case "I'M_COMING":
        status = 'RESPONDING';
        responseMessage = 'I am on my way.';
        break;
      case 'CALLING_YOU_NOW':
        status = 'RESPONDING';
        responseMessage = 'I am calling you now.';
        break;
      case "I'VE_SEEN_THIS":
        status = 'ACKNOWLEDGED';
        responseMessage = 'I have seen your alert.';
        break;
      default:
        status = 'ACKNOWLEDGED';
        responseMessage = 'I acknowledge your alert.';
    }

    try {
      await updateAlert(activeAlert.id, { response, status, response_message: responseMessage });
    } catch {
      // Error handled by API
    }

    setActiveAlert(null);
  };

  const greeting = useCallback(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning, Anuj';
    if (hour < 18) return 'Good afternoon, Anuj';
    return 'Good evening, Anuj';
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <AlertOverlay
        isOpen={showOverlay}
        onClose={() => setShowOverlay(false)}
        type={activeAlert?.type || ''}
        message={activeAlert?.message || ''}
      />

      <header className="bg-white shadow-sm border-b border-border p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center">
              <span className="text-lg">💖</span>
            </div>
            <div>
              <h1 className="font-bold text-foreground">MaaPing</h1>
              <p className="text-xs text-muted-foreground">{greeting()}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground hidden sm:block">Connection:</span>
              <ConnectionStatus status={connectionStatus} />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground hidden sm:block">Notifications:</span>
              {isGranted ? (
                <span className="flex items-center gap-1 text-xs text-green-600">
                  <span className="w-2 h-2 rounded-full bg-green-500" /> Enabled
                </span>
              ) : (
                <span className="flex items-center gap-1 text-xs text-amber-600">
                  <Ban size={16} /> Not enabled
                </span>
              )}
            </div>
            <button
              onClick={handleLogout}
              className="text-sm text-muted-foreground hover:text-red-600 flex items-center gap-1"
            >
              <LogOut size={16} /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="p-4">
        {!isSetupDone && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 mb-6">
            <h3 className="font-bold text-amber-800 mb-2">Enable sound and notifications</h3>
            <p className="text-amber-700 text-sm mb-4">
              To receive alerts reliably, please enable sound and browser notifications.
            </p>
            <button
              onClick={handleSetup}
              className="bg-amber-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-amber-700 transition-colors"
            >
              Enable Sound & Notifications
            </button>
          </div>
        )}

        <div className="mb-6">
          <h2 className="text-xl font-bold text-foreground mb-2">Live Alert Panel</h2>
          <p className="text-muted-foreground text-sm">
            When your mom sends an alert, it will appear here immediately.
          </p>
        </div>

        <div className="space-y-4">
          {alerts.length > 0 ? (
            alerts.map((alert) => (
              <AlertCard
                key={alert.id}
                type={alert.type}
                message={alert.message}
                status={alert.status}
                response={alert.response}
                response_message={alert.response_message}
                acknowledged_at={alert.acknowledged_at}
                created_at={alert.created_at}
                onAcknowledge={() => handleResponse('ACKNOWLEDGE')}
                onComing={() => handleResponse("I'M_COMING")}
                onCalling={() => handleResponse('CALLING_YOU_NOW')}
                onSeen={() => handleResponse("I'VE_SEEN_THIS")}
              />
            ))
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-border p-8 text-center">
              <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-4">
                <Bell size={32} className="text-green-600" />
              </div>
              <h3 className="font-bold text-foreground mb-2">No active alerts</h3>
              <p className="text-muted-foreground text-sm">
                Your mom's alerts will appear here when she needs you.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

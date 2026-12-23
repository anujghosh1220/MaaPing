import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { LogOut, Bell, Volume2, Copy, Phone } from 'lucide-react';
import { useAlarm } from '../hooks/useAlarm';
import { useNotifications } from '../hooks/useNotifications';
import { useVibration } from '../hooks/useVibration';

export default function SettingsPage() {
  const { logout, authenticated } = useAuth();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [volume, setVolume] = useState(0.7);
  const [momLink, setMomLink] = useState('');
  const [momToken, setMomToken] = useState(localStorage.getItem('mom_access_token') || '');
  const navigate = useNavigate();

  const { requestPermission, isGranted, showNotification } = useNotifications();
  const { testSound } = useAlarm();
  const { vibrateSuccess } = useVibration();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleRequestNotifications = async () => {
    await requestPermission();
  };

  const handleTestAlarm = () => {
    testSound();
    vibrateSuccess();
  };

  const handleTestNotification = () => {
    showNotification({ title: 'MaaPing Test', body: 'This is a test notification.' });
  };

  const handleTestVibration = () => {
    vibrateSuccess();
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(momLink);
    vibrateSuccess();
  };

  useEffect(() => {
    if (!authenticated) {
      navigate('/login');
      return;
    }
    const url = new URL(window.location.origin);
    if (momToken) {
      localStorage.setItem('mom_access_token', momToken);
      setMomLink(`${url.origin}/mom#${momToken}`);
    }
  }, [authenticated, momToken, navigate]);

  const handleSaveToken = () => {
    if (momToken.trim()) {
      localStorage.setItem('mom_access_token', momToken.trim());
      const url = new URL(window.location.origin);
      setMomLink(`${url.origin}/mom#${momToken.trim()}`);
      vibrateSuccess();
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-white shadow-sm border-b border-border p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center">
            <span className="text-lg">💖</span>
          </div>
          <div>
            <h1 className="font-bold text-foreground">MaaPing</h1>
            <p className="text-xs text-muted-foreground">Settings</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="text-sm text-muted-foreground hover:text-red-600 flex items-center gap-1"
        >
          <LogOut size={16} /> Logout
        </button>
      </header>

      <main className="p-4">
        {loadingState(authenticated) ? (
          <div className="h-8 w-24 bg-gradient-to-r from-primary via-secondary to-primary rounded-full animate-pulse mx-auto mt-10" />
        ) : (
          <>
            <h2 className="text-xl font-bold text-foreground mb-6">Settings</h2>

            <div className="bg-white rounded-2xl shadow-sm border border-border p-6 mb-6">
              <h3 className="font-bold text-lg mb-4">Notifications</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">Browser notifications</p>
                    <p className="text-xs text-muted-foreground">
                      {isGranted ? 'Enabled' : 'Not enabled'}
                    </p>
                  </div>
                  <button
                    onClick={handleRequestNotifications}
                    disabled={isGranted}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isGranted ? 'bg-muted text-muted-foreground' : 'bg-primary text-white hover:bg-primary/90'
                    }`}
                  >
                    {isGranted ? 'Enabled' : 'Enable'}
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">Sound alerts</p>
                    <p className="text-xs text-muted-foreground">Play alarm sound for urgent alerts</p>
                  </div>
                  <button
                    onClick={() => setSoundEnabled(!soundEnabled)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      soundEnabled ? 'bg-primary text-white hover:bg-primary/90' : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {soundEnabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">Volume</p>
                    <p className="text-xs text-muted-foreground">Alert sound volume</p>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={volume}
                    onChange={(e) => setVolume(parseFloat(e.target.value))}
                    className="w-24 accent-primary"
                  />
                </div>

                <div className="pt-4 border-t border-border">
                  <button
                    onClick={handleTestAlarm}
                    className="w-full py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold hover:bg-red-100 transition-colors flex items-center justify-center gap-2"
                  >
                    <Volume2 size={18} className="mr-2" />
                    Test Alarm
                  </button>
                  <button
                    onClick={handleTestNotification}
                    className="w-full py-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 font-semibold hover:bg-blue-100 transition-colors flex items-center justify-center gap-2 mt-2"
                  >
                    <Bell size={18} className="mr-2" />
                    Test Notification
                  </button>
                  <button
                    onClick={handleTestVibration}
                    className="w-full py-3 rounded-xl bg-purple-50 border border-purple-200 text-purple-700 font-semibold hover:bg-purple-100 transition-colors flex items-center justify-center gap-2 mt-2"
                  >
                    <Phone size={18} className="mr-2" />
                    Test Vibration
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-border p-6">
              <h3 className="font-bold text-lg mb-4">Mom's Private Link</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Share this link with your mom. She can open it on her phone to send alerts.
              </p>
              <div className="mb-4">
                <label className="block text-xs font-medium text-muted-foreground mb-1 uppercase">
                  Mom's Access Token
                </label>
                <input
                  type="text"
                  value={momToken}
                  onChange={(e) => setMomToken(e.target.value)}
                  placeholder="Enter mom's access token"
                  className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm focus:ring-2 focus:ring-primary outline-none"
                />
                <button
                  onClick={handleSaveToken}
                  className="mt-2 w-full px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors"
                >
                  Save Token
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={momLink}
                  readOnly
                  className="flex-1 px-4 py-3 rounded-xl border border-border bg-background text-sm"
                />
                <button
                  onClick={handleCopyLink}
                  className="px-4 py-3 rounded-xl bg-primary text-white font-semibold hover:bg-primary/90 transition-colors"
                >
                  <Copy size={18} className="mr-2" />
                  Copy
                </button>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                The link contains a secret token in the URL fragment (#). It is not sent to the server.
              </p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function loadingState(authenticated: boolean): boolean {
  return !authenticated;
}

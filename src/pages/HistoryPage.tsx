import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { LogOut } from 'lucide-react';
import { formatTime, formatDate } from '../utils/format';
import { updateAlert, getAlertHistory } from '../services/api';
import { cn } from '../utils/cn';

type FilterType = 'all' | 'unacknowledged' | 'acknowledged' | 'resolved';

export default function HistoryPage() {
  const { logout, authenticated } = useAuth();
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>('all');
  const navigate = useNavigate();

  useEffect(() => {
    if (!authenticated) {
      navigate('/login');
      return;
    }
    loadAlerts();
  }, [authenticated, navigate]);

  const loadAlerts = async () => {
    try {
      setLoading(true);
      const data = await getAlertHistory();
      setAlerts(data.alerts || []);
    } catch {
      // Error handled silently
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const filteredAlerts = alerts.filter((a) => {
    if (filter === 'unacknowledged') return a.status === 'PENDING';
    if (filter === 'acknowledged')
      return a.status === 'ACKNOWLEDGED' || a.status === 'RESPONDING';
    if (filter === 'resolved') return a.status === 'RESOLVED';
    return true;
  });

  const handleResponse = async (alertId: string, response: string) => {
    const alert = alerts.find((a) => a.id === alertId);
    if (!alert) return;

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
    }

    try {
      await updateAlert(alertId, { response, status, response_message: responseMessage });
      await loadAlerts();
    } catch {
      // Error handled by API
    }
  };

  const statusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return 'bg-yellow-100 text-yellow-800';
      case 'ACKNOWLEDGED': return 'bg-blue-100 text-blue-800';
      case 'RESPONDING': return 'bg-blue-100 text-blue-800';
      case 'RESOLVED': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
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
            <p className="text-xs text-muted-foreground">Alert History</p>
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
        {loading ? (
          <div className="h-8 w-24 bg-gradient-to-r from-primary via-secondary to-primary rounded-full animate-pulse mx-auto mt-10" />
        ) : (
          <>
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <h2 className="text-xl font-bold text-foreground">Alert History</h2>
              <div className="flex gap-2">
                {['all', 'unacknowledged', 'acknowledged', 'resolved'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f as FilterType)}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors',
                      filter === f
                        ? 'bg-primary text-white border-primary'
                        : 'bg-background text-muted-foreground border-border hover:bg-muted'
                    )}
                  >
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-border overflow-hidden">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-muted/50 border-b border-border">
                    <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Type</th>
                    <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Date</th>
                    <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Time</th>
                    <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Status</th>
                    <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">Response</th>
                    <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAlerts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                        No alerts found.
                      </td>
                    </tr>
                  ) : (
                    filteredAlerts.map((alert) => (
                      <tr key={alert.id} className="border-b border-border hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <span className="text-xs font-medium text-foreground">{alert.type}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm text-muted-foreground">{formatDate(alert.created_at)}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm text-muted-foreground monospace">{formatTime(alert.created_at)}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${statusColor(alert.status)}`}>
                            {alert.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm text-muted-foreground">
                            {alert.response || '—'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {alert.status === 'PENDING' && (
                            <div className="flex gap-1 justify-end">
                              <button
                                onClick={() => handleResponse(alert.id, 'ACKNOWLEDGE')}
                                className="px-2 py-1 text-xs bg-primary text-white rounded hover:bg-primary/90"
                              >
                                Acknowledge
                              </button>
                              <button
                                onClick={() => handleResponse(alert.id, "I'M_COMING")}
                                className="px-2 py-1 text-xs bg-secondary text-white rounded hover:bg-secondary/90"
                              >
                                Coming
                              </button>
                            </div>
                          )}
                          {alert.status === 'ACKNOWLEDGED' && (
                            <button
                              onClick={() => handleResponse(alert.id, 'RESOLVED')}
                              className="px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700"
                            >
                              Resolve
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

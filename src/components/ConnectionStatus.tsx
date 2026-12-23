export interface ConnectionStatusProps {
  status: 'connected' | 'reconnecting' | 'disconnected';
}

export function ConnectionStatus({ status }: ConnectionStatusProps) {
  const configs: Record<string, { label: string; color: string; dot: string }> = {
    connected: { label: 'Connected', color: 'bg-green-100 text-green-800', dot: 'bg-green-500' },
    reconnecting: { label: 'Reconnecting...', color: 'bg-yellow-100 text-yellow-800', dot: 'bg-yellow-500' },
    disconnected: { label: 'Disconnected', color: 'bg-red-100 text-red-800', dot: 'bg-red-500' },
  };

  const config = configs[status] || configs.disconnected;

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium">
      <span className={`w-2 h-2 rounded-full animate-pulse ${config.dot}`} aria-hidden="true" />
      <span className={config.color}>{config.label}</span>
    </div>
  );
}

import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-16 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-amber-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-lg lg:bottom-4"
    >
      <WifiOff className="h-3.5 w-3.5" />
      Offline mode — saved chats available
    </div>
  );
}

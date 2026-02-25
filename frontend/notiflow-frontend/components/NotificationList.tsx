import { Notification } from '@/types/notification';
import NotificationItem from './NotificationItem';

interface NotificationListProps {
  notifications: Notification[];
  isLoading: boolean;
  error: string | null;
}

export default function NotificationList({ notifications, isLoading, error }: NotificationListProps) {
  if (isLoading) {
    return (
      <div className="text-sm text-gray-600 py-8 text-center">
        Loading notifications...
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-sm text-red-600 py-8 text-center">
        {error}
      </div>
    );
  }

  if (notifications.length === 0) {
    return (
      <div className="text-sm text-gray-600 py-8 text-center">
        No notifications yet.
      </div>
    );
  }

  return (
    <div className="divide-y divide-gray-200">
      {notifications.map((notification) => (
        <NotificationItem 
          key={notification.id} 
          notification={notification} 
        />
      ))}
    </div>
  );
}
import { Notification } from '@/types/notification';

interface NotificationItemProps {
  notification: Notification;
}

const getTypeColor = (type: string): string => {
  switch (type) {
    case 'SYSTEM_ALERT':
      return '#cf222e';
    case 'FEATURE_ANNOUNCEMENT':
      return '#0969da';
    case 'MAINTENANCE_NOTICE':
      return '#d97706';
    case 'SERVICE_OUTAGE':
      return '#cf222e';
    default:
      return '#57606a';
  }
};

const getTypeLabel = (type: string): string => {
  switch (type) {
    case 'SYSTEM_ALERT':
      return 'System Alert';
    case 'FEATURE_ANNOUNCEMENT':
      return 'Feature Announcement';
    case 'MAINTENANCE_NOTICE':
      return 'Maintenance Notice';
    case 'SERVICE_OUTAGE':
      return 'Service Outage';
    default:
      return type.replace('_', ' ');
  }
};

const formatTimestamp = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
  
  if (diffInHours < 1) {
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    return `${diffInMinutes}m ago`;
  } else if (diffInHours < 24) {
    return `${diffInHours}h ago`;
  } else {
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  }
};

export default function NotificationItem({ notification }: NotificationItemProps) {
  return (
    <div className="flex items-start py-3.5 border-b border-gray-200 last:border-b-0">
      {/* Left Icon */}
      <div className="flex-shrink-0 mt-0.5 mr-3">
        <svg 
          className="w-4 h-4 text-gray-400" 
          fill="currentColor" 
          viewBox="0 0 16 16"
        >
          <path d="M8 16a2 2 0 0 0 1.985-1.75c.017-.137-.097-.25-.235-.25h-3.5c-.138 0-.252.113-.235.25A2 2 0 0 0 8 16ZM3 5a5 5 0 0 1 10 0v2.947c0 .05.015.098.042.139l1.703 2.555A.5.5 0 0 1 14.5 11h-13a.5.5 0 0 1-.245-.69L2.958 7.86A.25.25 0 0 0 3 7.947V5Z"/>
        </svg>
      </div>

      {/* Content Area */}
      <div className="flex-1 min-w-0">
        {/* Type Label */}
        <div 
          className="text-xs font-semibold mb-1 tracking-wide"
          style={{ color: getTypeColor(notification.type) }}
        >
          {getTypeLabel(notification.type).toUpperCase()}
        </div>

        {/* Main Message */}
        <div className="text-sm font-medium text-gray-900 mb-1">
          {notification.payload.title || notification.payload.message}
        </div>

        {/* Subtext/Description */}
        {notification.payload.title && notification.payload.message && (
          <div className="text-xs text-gray-600 leading-relaxed max-w-xl">
            {notification.payload.message}
          </div>
        )}
      </div>

      {/* Right Timestamp */}
      <div className="flex-shrink-0 ml-4 text-xs text-gray-500 whitespace-nowrap">
        {formatTimestamp(notification.createdAt)}
      </div>
    </div>
  );
}
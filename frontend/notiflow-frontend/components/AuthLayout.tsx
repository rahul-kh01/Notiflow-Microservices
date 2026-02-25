interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
}

export default function AuthLayout({ children, title, subtitle }: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex">
      {/* Left Column - Form */}
      <div className="flex-1 flex items-center justify-center px-8 py-12 lg:px-12">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <h1 className="text-3xl font-semibold text-gray-900 mb-3">
              {title}
            </h1>
            <p className="text-sm text-gray-600 max-w-xs leading-relaxed">
              {subtitle}
            </p>
          </div>
          
          {children}
        </div>
      </div>

      {/* Right Column - Illustration */}
      <div className="hidden lg:flex flex-1 bg-gray-50 items-center justify-center p-12">
        <div className="max-w-lg">
          {/* System Illustration */}
          <svg viewBox="0 0 400 300" className="w-full h-auto">
            {/* Background */}
            <rect width="400" height="300" fill="#f8fafc"/>
            
            {/* Central Hub */}
            <circle cx="200" cy="150" r="20" fill="#94a3b8" opacity="0.8"/>
            
            {/* Event Sources */}
            <circle cx="80" cy="80" r="12" fill="#64748b"/>
            <circle cx="80" cy="150" r="12" fill="#64748b"/>
            <circle cx="80" cy="220" r="12" fill="#64748b"/>
            
            {/* Connection Lines */}
            <line x1="92" y1="80" x2="180" y2="140" stroke="#cbd5e1" strokeWidth="2"/>
            <line x1="92" y1="150" x2="180" y2="150" stroke="#cbd5e1" strokeWidth="2"/>
            <line x1="92" y1="220" x2="180" y2="160" stroke="#cbd5e1" strokeWidth="2"/>
            
            {/* Notification Recipients */}
            <circle cx="320" cy="60" r="10" fill="#7dd3fc"/>
            <circle cx="320" cy="100" r="10" fill="#7dd3fc"/>
            <circle cx="320" cy="140" r="10" fill="#7dd3fc"/>
            <circle cx="320" cy="180" r="10" fill="#7dd3fc"/>
            <circle cx="320" cy="220" r="10" fill="#7dd3fc"/>
            <circle cx="320" cy="260" r="10" fill="#7dd3fc"/>
            
            {/* Fan-out Lines */}
            <line x1="220" y1="140" x2="310" y2="60" stroke="#bae6fd" strokeWidth="2"/>
            <line x1="220" y1="145" x2="310" y2="100" stroke="#bae6fd" strokeWidth="2"/>
            <line x1="220" y1="150" x2="310" y2="140" stroke="#bae6fd" strokeWidth="2"/>
            <line x1="220" y1="155" x2="310" y2="180" stroke="#bae6fd" strokeWidth="2"/>
            <line x1="220" y1="160" x2="310" y2="220" stroke="#bae6fd" strokeWidth="2"/>
            <line x1="220" y1="165" x2="310" y2="260" stroke="#bae6fd" strokeWidth="2"/>
            
            {/* Bell Icons */}
            <g transform="translate(315, 55)">
              <path d="M5 7c0-2.8-2.2-5-5-5s-5 2.2-5 5v1.5c0 .3-.2.5-.5.5s-.5-.2-.5-.5V7c0-3.3 2.7-6 6-6s6 2.7 6 6v1.5c0 .3-.2.5-.5.5s-.5-.2-.5-.5V7z" fill="#38bdf8" opacity="0.6"/>
            </g>
            
            {/* Message Indicators */}
            <rect x="315" y="135" width="10" height="6" rx="1" fill="#38bdf8" opacity="0.4"/>
            <rect x="315" y="175" width="10" height="6" rx="1" fill="#38bdf8" opacity="0.4"/>
            <rect x="315" y="215" width="10" height="6" rx="1" fill="#38bdf8" opacity="0.4"/>
          </svg>
          
          <div className="mt-8 text-center">
            <h3 className="text-lg font-medium text-gray-700 mb-2">
              Event-Driven Notifications
            </h3>
            <p className="text-sm text-gray-500 leading-relaxed">
              Seamlessly distribute system events and alerts to all connected users in real-time
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
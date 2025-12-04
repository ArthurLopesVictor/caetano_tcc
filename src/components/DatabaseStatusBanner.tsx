import { Alert, AlertDescription } from './ui/alert';
import { CheckCircle, AlertCircle, XCircle } from 'lucide-react';

interface DatabaseStatusBannerProps {
  connected: boolean;
  tablesExist: boolean;
  message: string;
  details?: string;
}

export function DatabaseStatusBanner({ connected, tablesExist, message, details }: DatabaseStatusBannerProps) {
  // Se tudo está OK, não mostrar nada (banner discreto)
  if (connected && tablesExist) {
    return null;
  }

  // Determinar variante e ícone baseado no status
  let variant: 'default' | 'destructive' = 'default';
  let Icon = AlertCircle;
  let bgClass = 'bg-yellow-50 border-yellow-300';
  let iconColor = 'text-yellow-600';

  if (!connected) {
    variant = 'destructive';
    Icon = XCircle;
    bgClass = 'bg-red-50 border-red-300';
    iconColor = 'text-red-600';
  } else if (connected && !tablesExist) {
    variant = 'destructive';
    Icon = AlertCircle;
    bgClass = 'bg-orange-50 border-orange-300';
    iconColor = 'text-orange-600';
  }

  return (
    <Alert variant={variant} className={`mb-4 ${bgClass}`}>
      <Icon className={`h-4 w-4 ${iconColor}`} />
      <AlertDescription>
        <div className="space-y-1">
          <p className="font-semibold">{message}</p>
          {details && (
            <p className="text-xs opacity-80">{details}</p>
          )}
        </div>
      </AlertDescription>
    </Alert>
  );
}

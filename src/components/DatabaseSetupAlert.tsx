import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { AlertCircle, ExternalLink } from 'lucide-react';
import { Button } from './ui/button';

export function DatabaseSetupAlert() {
  return (
    <Alert variant="destructive" className="border-red-300 bg-red-50">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>Banco de Dados não configurado</AlertTitle>
      <AlertDescription>
        <div className="space-y-3 mt-2">
          <p className="text-sm">
            As tabelas do banco de dados não foram criadas. Siga os passos abaixo:
          </p>
          <ol className="list-decimal list-inside space-y-1 text-sm ml-2">
            <li>Acesse o painel do Supabase</li>
            <li>Vá em SQL Editor</li>
            <li>Execute o arquivo <code className="bg-red-100 px-1 py-0.5 rounded">schema.sql</code></li>
            <li>Recarregue esta página</li>
          </ol>
          <div className="pt-2">
            <Button
              size="sm"
              variant="outline"
              className="text-xs"
              onClick={() => window.open('https://supabase.com/dashboard', '_blank')}
            >
              <ExternalLink className="w-3 h-3 mr-1" />
              Abrir Supabase Dashboard
            </Button>
          </div>
        </div>
      </AlertDescription>
    </Alert>
  );
}

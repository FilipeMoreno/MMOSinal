import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Code, Copy, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function APIDocumentation() {
  const { toast } = useToast();

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copiado!",
      description: "Código copiado para a área de transferência"
    });
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Documentação da API</h1>
          <p className="text-muted-foreground">
            Integre o sistema de licenças em seus aplicativos
          </p>
        </div>
        <Button variant="outline" className="gap-2">
          <ExternalLink className="w-4 h-4" />
          Ver no Postman
        </Button>
      </div>

      <Tabs defaultValue="verification" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="verification">Verificação</TabsTrigger>
          <TabsTrigger value="activation">Ativação</TabsTrigger>
          <TabsTrigger value="examples">Exemplos</TabsTrigger>
        </TabsList>

        <TabsContent value="verification" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Code className="w-5 h-5" />
                Verificar Licença
              </CardTitle>
              <CardDescription>
                Endpoint para verificar se uma licença é válida
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge variant="outline">POST</Badge>
                <code className="bg-muted px-2 py-1 rounded">/functions/v1/verify-license</code>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToClipboard("https://uenrhtrgwhkrrqfwgfav.supabase.co/functions/v1/verify-license")}
                >
                  <Copy className="w-3 h-3" />
                </Button>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Parâmetros</h4>
                <div className="bg-muted/50 p-4 rounded-lg">
                  <pre className="text-sm">{`{
  "license_key": "XXXX-XXXX-XXXX-XXXX",
  "device_fingerprint": "unique_device_id"
}`}</pre>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Resposta de Sucesso</h4>
                <div className="bg-muted/50 p-4 rounded-lg">
                  <pre className="text-sm">{`{
  "valid": true,
  "license": {
    "id": "uuid",
    "customer_name": "João Silva",
    "expires_at": "2024-12-31T00:00:00Z",
    "max_activations": 5,
    "current_activations": 2
  },
  "message": "Licença válida"
}`}</pre>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activation" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Ativação de Dispositivo</CardTitle>
              <CardDescription>
                Como ativar uma licença em um novo dispositivo
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Fluxo de Ativação</h4>
                <ol className="list-decimal list-inside space-y-2 text-sm">
                  <li>Verificar se a licença é válida</li>
                  <li>Checar limite de ativações</li>
                  <li>Registrar novo dispositivo</li>
                  <li>Retornar confirmação</li>
                </ol>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Exemplo de Implementação</h4>
                <div className="bg-muted/50 p-4 rounded-lg">
                  <pre className="text-sm">{`// JavaScript
async function activateLicense(licenseKey, deviceId) {
  const response = await fetch('/functions/v1/verify-license', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      license_key: licenseKey,
      device_fingerprint: deviceId
    })
  });
  
  return await response.json();
}`}</pre>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="examples" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Exemplos de Integração</CardTitle>
              <CardDescription>
                Código pronto para diferentes linguagens
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h4 className="font-semibold mb-2">C# / .NET</h4>
                <div className="bg-muted/50 p-4 rounded-lg">
                  <pre className="text-xs">{`using System.Text.Json;

public class LicenseValidator 
{
    private readonly HttpClient _httpClient;
    
    public async Task<bool> ValidateLicenseAsync(string licenseKey, string deviceId)
    {
        var payload = new { license_key = licenseKey, device_fingerprint = deviceId };
        var json = JsonSerializer.Serialize(payload);
        var content = new StringContent(json, Encoding.UTF8, "application/json");
        
        var response = await _httpClient.PostAsync("/functions/v1/verify-license", content);
        var result = await JsonSerializer.DeserializeAsync<LicenseResponse>(
            await response.Content.ReadAsStreamAsync());
            
        return result.Valid;
    }
}`}</pre>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Python</h4>
                <div className="bg-muted/50 p-4 rounded-lg">
                  <pre className="text-xs">{`import requests

def validate_license(license_key, device_id):
    url = "https://your-project.supabase.co/functions/v1/verify-license"
    payload = {
        "license_key": license_key,
        "device_fingerprint": device_id
    }
    
    response = requests.post(url, json=payload)
    return response.json().get("valid", False)`}</pre>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
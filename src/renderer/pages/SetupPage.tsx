import React from 'react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../components/ui/card';

interface SetupPageProps {
  onStart: () => void;
  onRestore: () => void;
}

const SetupPage: React.FC<SetupPageProps> = ({ onStart, onRestore }) => {
  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <Card className="w-[450px]">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Bem-vindo ao MMOSinal!</CardTitle>
          <CardDescription>
            Para começar, escolha uma das opções abaixo.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Se esta é a sua primeira vez a usar o MMOSinal, clique em "Começar a Usar" para uma configuração limpa.
          </p>
           <p className="text-sm text-muted-foreground">
            Se você tem um backup de uma instalação anterior, pode restaurá-lo.
          </p>
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button variant="outline" onClick={onRestore}>Restaurar a partir de um Backup</Button>
          <Button onClick={onStart}>Começar a Usar</Button>
        </CardFooter>
      </Card>
    </div>
  );
};

export default SetupPage;
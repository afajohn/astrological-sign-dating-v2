import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Compass } from 'lucide-react';

export const ExploreScreen: React.FC = () => {
  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Compass className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Explore</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Find Your Cosmic Match</CardTitle>
          <CardDescription>
            Swipe through profiles and discover your astrological compatibility
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <p>Explore screen coming soon...</p>
            <p className="text-sm mt-2">Profile discovery with compatibility scoring</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};


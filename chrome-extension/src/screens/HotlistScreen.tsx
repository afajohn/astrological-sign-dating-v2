import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Heart } from 'lucide-react';

export const HotlistScreen: React.FC = () => {
  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Heart className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Hotlist</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your Liked Profiles</CardTitle>
          <CardDescription>People you've expressed interest in</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <p>Your hotlist is empty</p>
            <p className="text-sm mt-2">Start exploring to find matches!</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};


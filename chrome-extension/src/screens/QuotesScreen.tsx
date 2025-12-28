import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BookOpen } from 'lucide-react';

export const QuotesScreen: React.FC = () => {
  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <BookOpen className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Daily Quotes</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your Daily Guidance</CardTitle>
          <CardDescription>Personalized astrological insights</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <p>Daily quotes coming soon...</p>
            <p className="text-sm mt-2">Get personalized astrological guidance</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};


import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from '@/navigation/RootNavigator';
import { AuthProvider } from '@/state/AuthContext';
import { ReviewsProvider } from '@/state/ReviewsContext';
import { DiaryProvider } from '@/state/DiaryContext';
import { AlbumsProvider } from '@/state/AlbumsContext';
import { FeedbackProvider } from '@/feedback/FeedbackContext';

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AlbumsProvider>
          <ReviewsProvider>
            <DiaryProvider>
              <FeedbackProvider>
                <StatusBar style="dark" />
                <RootNavigator />
              </FeedbackProvider>
            </DiaryProvider>
          </ReviewsProvider>
        </AlbumsProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

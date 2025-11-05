import 'react-native-gesture-handler';
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { UserProvider } from './src/contexts/UserContext';
import { FirebaseProvider } from './src/contexts/FirebaseContext';

// Import screens
import HomeScreen from './src/screens/HomeScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import MemberDashboardScreen from './src/screens/MemberDashboardScreen';
import TrainingSelectionScreen from './src/screens/TrainingSelectionScreen';
import TrainingHistoryScreen from './src/screens/TrainingHistoryScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';
import MemberNotificationsScreen from './src/screens/MemberNotificationsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ChangePasswordScreen from './src/screens/ChangePasswordScreen';

// Import Admin screens
import AdminDashboard from './src/screens/AdminDashboard';
import MemberManagement from './src/screens/MemberManagement';
import TrainingManagement from './src/screens/TrainingManagement';
import NotificationManagement from './src/screens/NotificationManagement';
import DataAnalytics from './src/screens/DataAnalytics';

// Import Staff Coach screens
import StaffCoachDashboard from './src/screens/StaffCoachDashboard';
import StaffCoachPlayers from './src/screens/StaffCoachPlayers';
import StaffCoachTraining from './src/screens/StaffCoachTraining';
import StaffCoachNotifications from './src/screens/StaffCoachNotifications';
import StaffCoachResults from './src/screens/StaffCoachResults';
import StaffCoachAnalytics from './src/screens/StaffCoachAnalytics';

const Stack = createNativeStackNavigator();

const App = () => {
  return (
    <FirebaseProvider>
      <UserProvider>
        <NavigationContainer>
          <Stack.Navigator 
            initialRouteName="Home"
            screenOptions={{ headerShown: false }}
          >
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
            <Stack.Screen name="MemberDashboard" component={MemberDashboardScreen} />
            <Stack.Screen name="TrainingSelection" component={TrainingSelectionScreen} />
            <Stack.Screen name="TrainingHistory" component={TrainingHistoryScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
            <Stack.Screen name="MemberNotifications" component={MemberNotificationsScreen} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
            <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
            
            {/* Admin Screens */}
            <Stack.Screen name="AdminDashboard" component={AdminDashboard} />
            <Stack.Screen name="MemberManagement" component={MemberManagement} />
            <Stack.Screen name="TrainingManagement" component={TrainingManagement} />
            <Stack.Screen name="NotificationManagement" component={NotificationManagement} />
            <Stack.Screen name="DataAnalytics" component={DataAnalytics} />
            
            {/* Staff Coach Screens */}
            <Stack.Screen name="StaffCoachDashboard" component={StaffCoachDashboard} />
            <Stack.Screen name="StaffCoachPlayers" component={StaffCoachPlayers} />
            <Stack.Screen name="StaffCoachTraining" component={StaffCoachTraining} />
            <Stack.Screen name="StaffCoachNotifications" component={StaffCoachNotifications} />
            <Stack.Screen name="StaffCoachResults" component={StaffCoachResults} />
            <Stack.Screen name="StaffCoachAnalytics" component={StaffCoachAnalytics} />
          </Stack.Navigator>
        </NavigationContainer>
      </UserProvider>
    </FirebaseProvider>
  );
};

export default App;

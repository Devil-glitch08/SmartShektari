
import React, { useState, useEffect } from 'react';
import { FarmerProfile, OwnerProfile, AppState, Season, SoilColor, Language } from './types';
import LoginForm from './components/LoginForm';
import Dashboard from './components/Dashboard';
import OwnerDashboard from './components/OwnerDashboard';
import Header from './components/Header';
import LanguageSelector from './components/LanguageSelector';

const STORAGE_KEY_FARMER = 'smartshetkari_farmer';
const STORAGE_KEY_OWNER = 'smartshetkari_owner';
const STORAGE_KEY_STATE = 'smartshetkari_state';
const STORAGE_KEY_REGISTRY = 'smartshetkari_central_registry';

const App: React.FC = () => {
  const [farmer, setFarmer] = useState<FarmerProfile | null>(null);
  const [owner, setOwner] = useState<OwnerProfile | null>(null);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [appState, setAppState] = useState<AppState>({
    language: null,
    advice: null,
    diagnosisHistory: [],
    marketListings: [],
    shipments: [],
    lastWeather: null,
    lastSeason: Season.SUMMER,
    lastSoil: SoilColor.BLACK
  });

  // Load everything from local storage on mount
  useEffect(() => {
    const savedFarmer = localStorage.getItem(STORAGE_KEY_FARMER);
    const savedOwner = localStorage.getItem(STORAGE_KEY_OWNER);
    const savedState = localStorage.getItem(STORAGE_KEY_STATE);
    
    if (savedOwner) setOwner(JSON.parse(savedOwner));
    else if (savedFarmer) setFarmer(JSON.parse(savedFarmer));
    
    if (savedState) setAppState(JSON.parse(savedState));
  }, []);

  // Save appState whenever it changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_STATE, JSON.stringify(appState));
    
    // If a farmer is logged in, sync their data to the central registry for the Owner
    if (farmer) {
      syncToCentralRegistry(farmer, appState);
    }
  }, [appState, farmer]);

  const syncToCentralRegistry = (profile: FarmerProfile, state: AppState) => {
    const registryStr = localStorage.getItem(STORAGE_KEY_REGISTRY) || '[]';
    const registry: any[] = JSON.parse(registryStr);
    
    const existingIndex = registry.findIndex(entry => entry.farmer.id === profile.id);
    const entry = { farmer: profile, state: state, lastUpdated: Date.now() };
    
    if (existingIndex > -1) {
      registry[existingIndex] = entry;
    } else {
      registry.push(entry);
    }
    
    localStorage.setItem(STORAGE_KEY_REGISTRY, JSON.stringify(registry));
  };

  const handleLanguageSelect = (lang: Language) => {
    updateAppState({ language: lang });
  };

  const handleLogin = (details: { name: string; email: string; mobile: string; isOwner?: boolean }) => {
    if (details.isOwner) {
      const newOwner: OwnerProfile = {
        id: 'OWNER-001',
        name: details.name || 'Application Owner',
        role: 'OWNER'
      };
      setOwner(newOwner);
      localStorage.setItem(STORAGE_KEY_OWNER, JSON.stringify(newOwner));
      return;
    }

    const year = new Date().getFullYear();
    const suffix = details.mobile.slice(-4);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    const id = `SHET-${year}-${suffix}-${random}`;
    
    const newFarmer: FarmerProfile = { 
      id, 
      name: details.name,
      email: details.email,
      mobile: details.mobile,
      language: appState.language || Language.ENGLISH,
      lastActivity: Date.now()
    };
    
    setLoadingLocation(true);
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          newFarmer.location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          };
          finalizeLogin(newFarmer);
        },
        (error) => {
          console.warn("Location access denied:", error);
          finalizeLogin(newFarmer);
        }
      );
    } else {
      finalizeLogin(newFarmer);
    }
  };

  const finalizeLogin = (profile: FarmerProfile) => {
    setFarmer(profile);
    localStorage.setItem(STORAGE_KEY_FARMER, JSON.stringify(profile));
    setLoadingLocation(false);
  };

  const handleLogout = () => {
    setFarmer(null);
    setOwner(null);
    localStorage.removeItem(STORAGE_KEY_FARMER);
    localStorage.removeItem(STORAGE_KEY_OWNER);
  };

  const updateAppState = (newState: Partial<AppState>) => {
    setAppState(prev => ({ ...prev, ...newState }));
  };

  const loginBackgroundStyle = {
    backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.4)), url('https://images.unsplash.com/photo-1500382017468-9049fed747ef?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80')`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundAttachment: 'fixed'
  };

  return (
    <div className={`min-h-screen transition-all duration-500 ${!(farmer || owner) ? 'flex flex-col' : 'bg-gray-50'}`} style={!(farmer || owner) ? loginBackgroundStyle : {}}>
      <Header farmer={farmer} owner={owner} onLogout={handleLogout} />
      
      <main className={`container mx-auto px-4 py-8 flex-grow flex flex-col ${owner ? 'max-w-7xl' : ''}`}>
        {owner ? (
          <OwnerDashboard />
        ) : !appState.language && !farmer ? (
          <div className="flex-grow flex justify-center items-center py-12">
            <LanguageSelector selectedLanguage={appState.language} onSelect={handleLanguageSelect} />
          </div>
        ) : !farmer ? (
          <div className="flex-grow flex justify-center items-center py-12">
            <LoginForm onLogin={handleLogin} loading={loadingLocation} />
          </div>
        ) : (
          <Dashboard 
            farmer={farmer} 
            appState={appState} 
            onUpdateState={updateAppState}
          />
        )}
      </main>
      
      <footer className={`${!(farmer || owner) ? 'bg-black bg-opacity-30' : 'bg-slate-900'} text-white py-6 mt-auto transition-colors duration-500`}>
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm opacity-75">© 2024 SmartShetkari Command Center. Empowering Agricultural Owners.</p>
        </div>
      </footer>
    </div>
  );
};

export default App;

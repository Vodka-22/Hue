
import React, { useState, useRef, useEffect } from 'react';
import { ColorOption, BrandAd, AppState, BrandCategory, UserProfile, MoodEntry, MembershipTier, Badge, ColorStory } from './types';
import { ColorBoard } from './components/PixelPalette'; 
import { MoodChat } from './components/MoodChat';
import { AdViewer } from './components/AdViewer';
import { CollectionGallery } from './components/CollectionGallery';
import { Onboarding } from './components/Onboarding';
import { ProfileSettings } from './components/ProfileSettings';
import { CategoryBoard } from './components/CategoryBoard';
import { GlobalTicker } from './components/GlobalTicker';
import { ListingForm } from './components/ListingForm';
import { PremiumStore } from './components/PremiumStore';
import { DailyRitual } from './components/DailyRitual';
import { AuraCard } from './components/AuraCard';
import { ColorStories } from './components/ColorStories';
import { MoodSummary } from './components/MoodSummary';
import { generateBrandAds } from './services/geminiService';
import { sortAdsByColorProximity } from './services/colorUtils';
import { connectCasperWallet } from './services/casperService';
import { ChevronLeft, Layers, User, Plus, Crown, Volume2, VolumeX, Moon, Sun, Wallet } from 'lucide-react';

type FlowStage = 'ONBOARDING' | 'SECTOR' | 'PALETTE' | 'CURATION';

const MOCK_REGISTRY: BrandAd[] = [
    { id: 'sys-1', brandName: 'Neon Dreams', industry: 'Digital', category: 'Technology', slogan: 'Future is Bright', adCopy: 'Cyberpunk aesthetics for the modern web.', websiteDescription: 'A collection of neon assets.', products: ['Neon UI', 'Glow Icons'], hexColor: '#ff00ff', cta: 'View', isUserListing: true, ownerName: 'System', views: 1205, clicks: 340, heatScore: 88, affiliateUrl: '#' },
    { id: 'sys-2', brandName: 'Midnight Silk', industry: 'Fashion', category: 'Fashion', slogan: 'Wear the Night', adCopy: 'Dark fabrics for elite gatherings.', websiteDescription: 'Luxury evening wear.', products: ['Silk Gown', 'Velvet Suit'], hexColor: '#1a1a2e', cta: 'Shop', isUserListing: true, ownerName: 'System', views: 900, clicks: 150, heatScore: 72, affiliateUrl: '#' },
    { id: 'sys-3', brandName: 'Golden Hour', industry: 'Travel', category: 'Travel', slogan: 'Chasing Sunsets', adCopy: 'Exclusive resorts in the Mediterranean.', websiteDescription: 'Travel agency for luxury.', products: ['Santorini Trip', 'Yacht Rental'], hexColor: '#d4af37', cta: 'Book', isUserListing: true, ownerName: 'System', views: 2100, clicks: 600, heatScore: 95, affiliateUrl: '#' },
];

const MOCK_STORIES: ColorStory[] = [
    { id: 's1', title: 'Sage Aesthetics', hex: '#8A9A5B', type: 'VIBE', expiresAt: Date.now() + 86400000 },
    { id: 's2', title: 'Midnight Drop', hex: '#191970', type: 'DROP', expiresAt: Date.now() + 86400000 },
    { id: 's3', title: 'Gilded Age', hex: '#D4AF37', type: 'COMMUNITY', expiresAt: Date.now() + 86400000 },
    { id: 's4', title: 'Rose Velvet', hex: '#E0B0FF', type: 'VIBE', expiresAt: Date.now() + 86400000 },
];

const INITIAL_BADGES: Badge[] = [
    { id: 'b1', name: 'First Vibe', icon: '✨', description: 'Completed your first mood curation.', unlockedAt: new Date() },
];

const App: React.FC = () => {
  const [stage, setStage] = useState<FlowStage>('ONBOARDING');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  
  const [selectedColor, setSelectedColor] = useState<ColorOption | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<BrandCategory | null>(null);
  
  const [isCollectionOpen, setIsCollectionOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isListingOpen, setIsListingOpen] = useState(false);
  const [isStoreOpen, setIsStoreOpen] = useState(false);
  const [isDailyRitualOpen, setIsDailyRitualOpen] = useState(false);
  const [showAuraCard, setShowAuraCard] = useState(false);
  const [showMoodSummary, setShowMoodSummary] = useState(false);
  
  const [globalRegistry, setGlobalRegistry] = useState<BrandAd[]>(MOCK_REGISTRY);
  const [adQueue, setAdQueue] = useState<BrandAd[]>([]);
  const [matches, setMatches] = useState<BrandAd[]>([]);
  const [sessionMatches, setSessionMatches] = useState<BrandAd[]>([]); 
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  
  const [isMuted, setIsMuted] = useState(false);
  const [isNightMode, setIsNightMode] = useState(false);
  const [isWalletConnecting, setIsWalletConnecting] = useState(false);
  
  const isFetching = useRef(false);

  useEffect(() => {
      const checkTime = () => {
          const hour = new Date().getHours();
          setIsNightMode(hour >= 18 || hour < 6);
      };
      checkTime();
      const interval = setInterval(checkTime, 60000);
      return () => clearInterval(interval);
  }, []);

  const handleConnectWallet = async () => {
      setIsWalletConnecting(true);
      try {
          const connection = await connectCasperWallet();
          if (userProfile && connection.isConnected) {
              setUserProfile({
                  ...userProfile,
                  walletAddress: connection.publicKey,
                  isWalletConnected: true
              });
          }
      } catch (err) {
          console.error("Wallet connection failed");
      } finally {
          setIsWalletConnecting(false);
      }
  };

  const appStyle = {
      '--theme-color': selectedColor?.hex || (isNightMode ? '#bfa145' : '#d4af37'),
      '--bg-color': isNightMode ? '#050505' : '#0a0a0a',
      '--accent-glow': isNightMode ? 'rgba(212, 175, 55, 0.1)' : 'rgba(212, 175, 55, 0.05)'
  } as React.CSSProperties;

  const handleListingSubmit = (newAds: BrandAd | BrandAd[]) => {
    const adsToAdd = Array.isArray(newAds) ? newAds : [newAds];
    setGlobalRegistry(prev => [...prev, ...adsToAdd]);
    setIsListingOpen(false);
  };

  const handleUpgrade = (tier: MembershipTier) => {
      if (userProfile) {
          setUserProfile({ ...userProfile, tier });
          setIsStoreOpen(false);
      }
  };

  const handleBuyCredits = (amount: number) => {
      if (userProfile) {
          setUserProfile({ ...userProfile, credits: userProfile.credits + amount });
      }
  };

  const fetchAds = async (color: ColorOption, category: BrandCategory) => {
    if (isFetching.current) return;
    isFetching.current = true;
    if (adQueue.length === 0) setAppState(AppState.LOADING);
    try {
      const aiAds = await generateBrandAds(color.name, color.hex, category);
      const combinedPool = [...aiAds, ...globalRegistry.filter(ad => ad.category === category)];
      const sortedQueue = sortAdsByColorProximity(combinedPool, color.hex);
      setAdQueue(Array.from(new Map(sortedQueue.map(item => [item.id, item])).values()));
      setAppState(AppState.SUCCESS);
      if (userProfile) {
          const newEntry: MoodEntry = { date: new Date().toISOString(), hex: color.hex, category, moodName: color.name };
          setUserProfile({ ...userProfile, moodHistory: [newEntry, ...userProfile.moodHistory], dominantHex: color.hex });
      }
    } catch (error) {
      setAppState(AppState.ERROR);
    } finally {
      isFetching.current = false;
    }
  };

  const handleOnboardingComplete = (profile: UserProfile) => {
      setUserProfile({ 
          ...profile, 
          tier: 'MEMBER', 
          credits: 50, 
          streakDays: 1, 
          lastVisit: new Date().toISOString(), 
          badges: INITIAL_BADGES, 
          dailySwipes: 0, 
          dailyGoal: 10, 
          topColors: ['#000000', '#D4AF37'], 
          moodHistory: [],
          isWalletConnected: false
      });
      setStage('SECTOR');
      setIsDailyRitualOpen(true);
  };

  const handleMoodSubmit = (input: string) => {
    const text = input.toLowerCase();
    const category: BrandCategory = text.includes('tech') ? 'Technology' : text.includes('fashion') ? 'Fashion' : text.includes('food') ? 'Food & Drink' : text.includes('travel') ? 'Travel' : 'Luxury';
    setSelectedCategory(category);
    setStage('PALETTE');
  };

  const handleColorSelect = (color: ColorOption) => {
    if (stage === 'ONBOARDING' || stage === 'SECTOR') return;
    setSelectedColor(color);
    if (selectedCategory) {
        setStage('CURATION'); 
        setAdQueue([]); 
        setSessionMatches([]);
        fetchAds(color, selectedCategory);
    }
  };

  const handleMatch = () => {
    if (userProfile) setUserProfile({ ...userProfile, dailySwipes: userProfile.dailySwipes + 1 });
    const ad = adQueue[0];
    if (ad) {
      setMatches(prev => [ad, ...prev]);
      setSessionMatches(prev => [ad, ...prev]);
      setAdQueue(prev => prev.slice(1));
    }
  };

  const handleObsessed = (ad: BrandAd) => {
    if (userProfile) {
        setUserProfile({ 
            ...userProfile, 
            dailySwipes: userProfile.dailySwipes + 1,
            colorCrush: { hex: ad.hexColor, name: ad.brandName, setAt: new Date().toISOString() }
        });
    }
    setMatches(prev => [ad, ...prev]);
    setSessionMatches(prev => [ad, ...prev]);
    setAdQueue(prev => prev.slice(1));
    setShowAuraCard(true);
  };

  const handlePass = () => {
    if (userProfile) setUserProfile({ ...userProfile, dailySwipes: userProfile.dailySwipes + 1 });
    setAdQueue(prev => prev.slice(1));
  };

  const handleBack = () => {
      if (stage === 'CURATION') {
          if (sessionMatches.length > 0) setShowMoodSummary(true);
          else { setStage('PALETTE'); setAppState(AppState.IDLE); }
      } else if (stage === 'PALETTE') { setStage('SECTOR'); setSelectedCategory(null); }
  };

  const handleGenerateAuraFromSummary = () => {
      setShowMoodSummary(false);
      setShowAuraCard(true);
  };

  return (
    <div className="min-h-screen flex flex-col overflow-hidden relative font-sans text-gray-200 transition-colors duration-1000 bg-[#050505]" style={appStyle}>
      <div className="absolute inset-0 z-0 pointer-events-none opacity-20 transition-all duration-1000" style={{ background: `radial-gradient(circle at 50% 50%, var(--theme-color), transparent 80%)` }}></div>
      <div className={`absolute inset-0 z-0 transition-all duration-1000 ease-in-out ${stage === 'ONBOARDING' ? 'blur-xl opacity-30 pointer-events-none' : stage === 'SECTOR' ? 'blur-md pointer-events-none' : stage === 'PALETTE' ? 'blur-0' : 'blur-2xl opacity-40 pointer-events-none'}`}>
           <ColorBoard onSelectColor={handleColorSelect} selectedColor={selectedColor} />
      </div>
      <div className={`absolute inset-0 z-0 bg-black/80 transition-opacity duration-1000 pointer-events-none ${stage === 'SECTOR' || stage === 'ONBOARDING' ? 'opacity-100' : 'opacity-0'}`}></div>

      <DailyRitual isOpen={isDailyRitualOpen} onClose={() => setIsDailyRitualOpen(false)} streak={userProfile?.streakDays || 0} userName={userProfile?.name || 'Guest'} />
      {showMoodSummary && <MoodSummary matches={sessionMatches} dominantHex={selectedColor?.hex || '#d4af37'} onClose={() => { setShowMoodSummary(false); setStage('PALETTE'); setAdQueue([]); }} onGenerateAura={handleGenerateAuraFromSummary} />}
      {showAuraCard && selectedColor && selectedCategory && <AuraCard color={selectedColor} category={selectedCategory} userProfile={userProfile} onClose={() => setShowAuraCard(false)} />}
      <CollectionGallery isOpen={isCollectionOpen} matches={matches} onClose={() => setIsCollectionOpen(false)} onClear={() => setMatches([])} />
      <ProfileSettings isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} profile={userProfile} />
      {isListingOpen && userProfile && <ListingForm onClose={() => setIsListingOpen(false)} onSubmit={handleListingSubmit} ownerName={userProfile.name} />}
      <PremiumStore isOpen={isStoreOpen} onClose={() => setIsStoreOpen(false)} userProfile={userProfile} onUpgrade={handleUpgrade} onBuyCredits={handleBuyCredits} />
      
      <header className="fixed top-0 left-0 w-full z-40 px-6 py-4 flex flex-col gap-2 pointer-events-none bg-gradient-to-b from-black/80 to-transparent">
        <div className="flex items-center justify-between w-full">
            <div className="pointer-events-auto flex items-center gap-4">
                {stage !== 'ONBOARDING' && stage !== 'SECTOR' && <button onClick={handleBack} className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/5 transition-all"><ChevronLeft size={20} className="text-gray-400" /></button>}
                <div>
                    <h1 className="text-5xl font-display font-medium tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-[#d4af37] to-[#f3e5ab]">HUE</h1>
                    <div className="flex items-center gap-1 text-[8px] text-gray-500 uppercase tracking-widest">{isNightMode ? <Moon size={8} /> : <Sun size={8} />} {isNightMode ? 'Midnight Edition' : 'Daylight Edition'}</div>
                </div>
            </div>
            <div className="pointer-events-auto flex items-center gap-6">
                {userProfile && (
                    <button 
                        onClick={handleConnectWallet}
                        disabled={isWalletConnecting}
                        className={`hidden md:flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-widest transition-all border ${userProfile.isWalletConnected ? 'border-[#d4af37] text-[#d4af37] bg-[#d4af37]/5' : 'border-white/10 text-gray-400 hover:text-white'}`}
                    >
                        <Wallet size={12} />
                        {isWalletConnecting ? 'Connecting...' : userProfile.isWalletConnected ? `${userProfile.walletAddress?.slice(0, 6)}...${userProfile.walletAddress?.slice(-4)}` : 'Link Casper'}
                    </button>
                )}
                <button onClick={() => setIsMuted(!isMuted)} className="hidden md:flex text-gray-500 hover:text-[#d4af37] transition-colors">{isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
                {stage !== 'ONBOARDING' && <button onClick={() => setIsStoreOpen(true)} className="hidden md:flex items-center gap-2 px-4 py-2 bg-white/5 backdrop-blur-md text-[#d4af37] rounded-full text-xs uppercase font-medium tracking-widest hover:bg-white/10 transition-colors border border-white/10"><Crown size={12} fill="currentColor" /> Atelier</button>}
                {stage !== 'ONBOARDING' && <button onClick={() => setIsListingOpen(true)} className="w-10 h-10 rounded-full border border-white/10 text-gray-400 flex items-center justify-center hover:text-[#d4af37] transition-all"><Plus size={20} /></button>}
                {userProfile && <button onClick={() => setIsProfileOpen(true)} className="w-10 h-10 rounded-full border border-white/10 text-gray-400 flex items-center justify-center hover:bg-white/5 transition-all relative overflow-hidden">{userProfile.badges.length > INITIAL_BADGES.length && <div className="absolute top-2 right-2 w-1.5 h-1.5 bg-[#d4af37] rounded-full"></div>}<User size={20} /></button>}
                {stage !== 'ONBOARDING' && <button onClick={() => setIsCollectionOpen(true)} className="relative group w-10 h-10 flex items-center justify-center"><Layers size={20} className="text-gray-400 group-hover:text-[#d4af37] transition-colors" />{matches.length > 0 && <span className="absolute top-0 right-0 w-3 h-3 bg-[#d4af37] text-black text-[8px] font-medium flex items-center justify-center rounded-full">{matches.length}</span>}</button>}
            </div>
        </div>
        {(stage === 'SECTOR' || stage === 'PALETTE') && <div className="w-full mt-2 animate-in fade-in slide-in-from-top-4 duration-1000"><ColorStories stories={MOCK_STORIES} /></div>}
      </header>

      <main className="flex-1 relative z-10 flex flex-col pointer-events-none">
        {stage === 'ONBOARDING' && <div className="flex-1 flex items-center justify-center pointer-events-auto"><Onboarding onComplete={handleOnboardingComplete} /></div>}
        {stage === 'SECTOR' && <div className="flex-1 flex flex-col relative pt-32">
             <GlobalTicker />
             <div className="flex-1 flex flex-col items-center justify-center pointer-events-auto pb-32 animate-in fade-in duration-1000">
                <h2 className="text-4xl md:text-5xl font-display text-white mb-12 tracking-tight text-center">Select Your <span className="text-gold-gradient italic">Domain</span></h2>
                <div className="w-full max-w-6xl"><CategoryBoard selectedCategory={selectedCategory} onSelectCategory={(cat) => { setSelectedCategory(cat); setStage('PALETTE'); }} /></div>
             </div>
             <div className="absolute bottom-12 left-0 right-0 flex justify-center pointer-events-auto"><MoodChat onSubmit={handleMoodSubmit} /></div>
          </div>}
        {stage === 'PALETTE' && <div className="flex-1 flex flex-col items-center justify-center pointer-events-none"><div className="bg-black/40 backdrop-blur-md px-12 py-8 border border-white/10 rounded-2xl mb-10 text-center animate-in fade-in zoom-in duration-700 pointer-events-auto shadow-luxury"><h2 className="text-4xl font-display text-white mb-2">What's your hue today?</h2><p className="text-sm font-sans text-gray-400 uppercase tracking-widest">Select a hue to begin curation</p></div></div>}
        {stage === 'CURATION' && <div className="flex-1 flex flex-col items-center justify-center pointer-events-auto p-4 md:p-8 animate-in fade-in slide-in-from-bottom-8 duration-1000">
             <AdViewer currentAd={adQueue[0]} state={appState} onMatch={handleMatch} onPass={handlePass} onObsessed={handleObsessed} dailySwipes={userProfile?.dailySwipes} dailyGoal={userProfile?.dailyGoal} />
          </div>}
      </main>
      <div className="fixed bottom-6 left-8 z-40 text-[10px] text-gray-600 uppercase tracking-[0.2em] pointer-events-none">Hue • Est. 2024</div>
    </div>
  );
};

export default App;

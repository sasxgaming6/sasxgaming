/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AboutSection } from './components/AboutSection';
import { AdminPage } from './components/AdminPage';
import { BookingSection } from './components/BookingSection';
import { ContactSection } from './components/ContactSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FacilitiesSection } from './components/FacilitiesSection';
import { Footer } from './components/Footer';
import { GallerySection } from './components/GallerySection';
import { HeroSection } from './components/HeroSection';
import { LocationSection } from './components/LocationSection';
import { Navbar } from './components/Navbar';
import { WhyChooseUsSection } from './components/WhyChooseUsSection';
import {
  DEFAULT_CONSOLES,
  getTodayDateString,
  type PlayStationConsole,
} from './data/businessContent';
import { auth, OWNER_EMAIL } from './lib/firebase';
import {
  subscribeConsoles,
  subscribeSlotLocksForDate,
  type SlotLockRecord,
} from './services/bookingService';

export default function App() {
  const [consoles, setConsoles] = useState<PlayStationConsole[]>(DEFAULT_CONSOLES);
  const [isSeededInDb, setIsSeededInDb] = useState(false);
  const [slotLocksToday, setSlotLocksToday] = useState<SlotLockRecord[]>([]);
  const [selectedConsoleId, setSelectedConsoleId] = useState<string>(DEFAULT_CONSOLES[0].id);
  const [user, setUser] = useState<User | null>(null);
  const [viewMode, setViewMode] = useState<'public' | 'admin'>(() =>
    typeof window !== 'undefined' && window.location.hash === '#admin' ? 'admin' : 'public'
  );

  const isAdminUser = Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === OWNER_EMAIL.toLowerCase()
  );

  useEffect(() => {
    const onHashChange = () => {
      setViewMode(window.location.hash === '#admin' ? 'admin' : 'public');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    const unsubConsoles = subscribeConsoles((list, seeded) => {
      setConsoles(list);
      setIsSeededInDb(seeded);
      setSelectedConsoleId((prev) =>
        list.some((item) => item.id === prev) ? prev : list[0]?.id ?? prev
      );
    });

    const unsubLocksToday = subscribeSlotLocksForDate(getTodayDateString(), (locks) => {
      setSlotLocksToday(locks);
    });

    return () => {
      unsubConsoles();
      unsubLocksToday();
    };
  }, []);

  const handleSelectConsoleToBook = (consoleId: string) => {
    setSelectedConsoleId(consoleId);
    const bookingEl = document.getElementById('booking');
    if (bookingEl) {
      bookingEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const openAdminPage = () => {
    window.location.hash = 'admin';
    setViewMode('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exitAdminPage = () => {
    window.location.hash = 'home';
    setViewMode('public');
  };

  if (viewMode === 'admin') {
    return (
      <ErrorBoundary>
        <AdminPage
          consoles={consoles}
          isSeededInDb={isSeededInDb}
          user={user}
          isAdminUser={isAdminUser}
          onExitAdmin={exitAdminPage}
        />
      </ErrorBoundary>
    );
  }

  return (
    <div className="min-h-screen bg-[#07090F] text-slate-100">
      <a
        href="#home"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#00D4FF] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#05080F]"
      >
        Skip to main content
      </a>

      <Navbar />

      <main>
        <HeroSection />
        <AboutSection />
        <ErrorBoundary>
          <FacilitiesSection
            consoles={consoles}
            slotLocksToday={slotLocksToday}
            isSeededInDb={isSeededInDb}
            onSelectConsoleToBook={handleSelectConsoleToBook}
          />
          <BookingSection
            consoles={consoles}
            selectedConsoleId={selectedConsoleId}
            onSelectConsoleId={setSelectedConsoleId}
            isSeededInDb={isSeededInDb}
            user={user}
            isAdminUser={isAdminUser}
            onOpenAdmin={openAdminPage}
          />
        </ErrorBoundary>
        <GallerySection />
        <WhyChooseUsSection />
        <LocationSection />
        <ContactSection />
      </main>

      <Footer onOpenAdmin={openAdminPage} />
    </div>
  );
}

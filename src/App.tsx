/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { EraProvider } from './context/EraContext';
import { MascotProvider } from './context/MascotContext';
import { TakeoverProvider } from './context/TakeoverContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { TimeMachineBar } from './components/TimeMachineBar';
import { Footer } from './components/Footer';
import { MascotWidget } from './components/MascotWidget';
import { TakeoverOverlay } from './components/TakeoverOverlay';
import { BouncerGate } from './components/BouncerGate';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { GamesLobbyPage } from './pages/GamesLobbyPage';
import { BlackjackPage } from './pages/BlackjackPage';
import { RoulettePage } from './pages/RoulettePage';
import { DicePage } from './pages/DicePage';
import { CoinFlipPage } from './pages/CoinFlipPage';
import { LiveTablesPage } from './pages/LiveTablesPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { WalletPage } from './pages/WalletPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { InterviewShowdownPage } from './pages/InterviewShowdownPage';
import { FeedbackLedgerPage } from './pages/FeedbackLedgerPage';

export default function App() {
  const [admitted, setAdmitted] = useState(false);

  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <EraProvider>
            <MascotProvider>
              <TakeoverProvider paused={!admitted}>
                <BrowserRouter>
                  {!admitted && <BouncerGate onAdmit={() => setAdmitted(true)} />}
                  <div
                    aria-hidden={!admitted}
                    inert={!admitted}
                    className="min-h-screen flex flex-col bg-[#080810] text-white"
                  >
                    <Navbar />
                    <TimeMachineBar />
                    <main className="flex-1">
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/games" element={<GamesLobbyPage />} />
                    <Route path="/tables" element={<LiveTablesPage />} />
                    <Route path="/leaderboard" element={<LeaderboardPage />} />
                    <Route path="/showdown" element={<InterviewShowdownPage />} />
                    <Route path="/feedback" element={<FeedbackLedgerPage />} />

                    <Route
                      path="/dashboard"
                      element={
                        <ProtectedRoute>
                          <DashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/wallet"
                      element={
                        <ProtectedRoute>
                          <WalletPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/profile"
                      element={
                        <ProtectedRoute>
                          <ProfilePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/games/blackjack"
                      element={
                        <ProtectedRoute>
                          <BlackjackPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/games/roulette"
                      element={
                        <ProtectedRoute>
                          <RoulettePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/games/dice"
                      element={
                        <ProtectedRoute>
                          <DicePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/games/coin-flip"
                      element={
                        <ProtectedRoute>
                          <CoinFlipPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin"
                      element={
                        <ProtectedRoute requireAdmin>
                          <AdminDashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </main>
                <Footer />
                <TakeoverOverlay />
                <MascotWidget />
              </div>
              </BrowserRouter>
              </TakeoverProvider>
            </MascotProvider>
          </EraProvider>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}

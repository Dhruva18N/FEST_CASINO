import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({
  children,
  requireAdmin = false,
}: {
  children: React.ReactNode;
  requireAdmin?: boolean;
}) {
  const { user, profile, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-20">
        <div className="h-8 w-56 bg-white/5 rounded-lg animate-pulse mb-6" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-36 bg-white/5 rounded-xl animate-pulse" />
          <div className="h-36 bg-white/5 rounded-xl animate-pulse" />
          <div className="h-36 bg-white/5 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  if (profile?.status === 'banned' && !requireAdmin) {
    return (
      <div className="max-w-lg mx-auto px-6 py-24 text-center">
        <div className="rounded-2xl bg-[#151020] border border-rose-500/30 p-8">
          <h1 className="font-display text-2xl font-bold text-white mb-2">Account Suspended</h1>
          <p className="text-sm text-slate-300">
            Your festival casino account has been suspended by an event administrator. Contact the festival desk for assistance.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

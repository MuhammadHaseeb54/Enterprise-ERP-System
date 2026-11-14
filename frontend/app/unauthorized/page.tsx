export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="max-w-lg text-center space-y-4">
        <p className="text-sm uppercase tracking-[0.3em] text-emerald-300">Access denied</p>
        <h1 className="text-3xl font-semibold text-white">You do not have permission to view this page.</h1>
        <p className="text-slate-300">
          If you believe this is a mistake, contact your administrator or return to your dashboard.
        </p>
      </div>
    </div>
  );
}

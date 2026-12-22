import Link from "next/link";
import { ArrowLeft, Zap } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
      <div className="text-center max-w-md">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm">
          <Zap className="h-6 w-6 fill-white" />
        </div>
        <p className="mt-5 text-xs font-bold uppercase tracking-widest text-indigo-600">404</p>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900">Page not found</h1>
        <p className="mt-2 text-sm text-slate-500">
          This gig link or portal page does not exist anymore.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-600 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Grab Job
        </Link>
      </div>
    </div>
  );
}

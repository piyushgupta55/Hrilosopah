import React from 'react';
import { Mail } from 'lucide-react';
import { SettingsSubpageLayout } from '@/components/settings/SettingsSubpageLayout';

export default function ContactPage() {
  return (
    <SettingsSubpageLayout title="Contact Us">
      <div className="bg-white dark:bg-[#121722] rounded-xl shadow-sm border border-gray-100 dark:border-white/10 overflow-hidden p-8 flex flex-col items-center justify-center text-center gap-4 min-h-[280px]">
        <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-500/15 text-[#2563EB] flex items-center justify-center">
          <Mail className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Contact Us</h2>
        <p className="text-sm text-gray-500 dark:text-slate-400 max-w-[280px]">
          Have a question or need help with your account? Reach out to our team anytime.
        </p>
        <a
          href="mailto:info@hrilosopah.ai"
          className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold rounded-xl shadow-sm transition-colors"
        >
          info@hrilosopah.ai
        </a>
      </div>
    </SettingsSubpageLayout>
  );
}

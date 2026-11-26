import React, { useEffect, useState } from 'react';
import { ArrowLeft, Phone, ShieldAlert } from 'lucide-react';
import { fetchEmergencyPassByToken } from '../lib/dataService';
import type { EmergencyPass } from '../types';

export const EmergencyPublicView: React.FC<{ token: string }> = ({ token }) => {
  const [pass, setPass] = useState<EmergencyPass | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchEmergencyPassByToken(token).then((res) => {
      if (active) {
        setPass(res);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="min-h-screen bg-[#F7F8F7] flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-lg w-full bg-white border border-[#E4E7E4] rounded-xl overflow-hidden">
        <div className="px-6 py-4 bg-[#141C18] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#86EFAC]" />
            <span className="text-sm font-semibold">LIFEKEY AI · Emergency Medical Pass</span>
          </div>
          <span className="text-xs text-[#CBD5CE]">Authorized View</span>
        </div>

        {loading ? (
          <div className="p-8 text-sm text-[#526058] text-center">
            Verifying emergency access pass...
          </div>
        ) : !pass ? (
          <div className="p-8 text-center">
            <h1 className="text-lg font-semibold text-[#141C18]">
              Emergency Pass Revoked or Unavailable
            </h1>
            <p className="mt-2 text-sm text-[#526058] leading-relaxed">
              This QR token is either inactive, expired, or revoked by its owner. No private data is exposed.
            </p>
            <a
              href="/"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#1F6E4A] hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to LIFEKEY AI
            </a>
          </div>
        ) : (
          <div className="p-6 space-y-5">
            <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#EEF1EE]">
              <div>
                <p className="text-xs text-[#526058]">Individual Name</p>
                <h1 className="mt-0.5 text-xl font-semibold text-[#141C18]">{pass.fullName}</h1>
              </div>
              {pass.bloodType && pass.bloodType !== 'Withheld' && (
                <div className="text-right">
                  <p className="text-xs text-[#526058]">Blood Type</p>
                  <p className="mt-0.5 text-lg font-semibold font-mono text-[#B91C1C]">
                    {pass.bloodType}
                  </p>
                </div>
              )}
            </div>

            <InfoRow label="Allergies" items={pass.allergies} emptyText="None listed or withheld" />
            <InfoRow
              label="Medical Conditions"
              items={pass.conditions}
              emptyText="None listed or withheld"
            />
            <InfoRow
              label="Medications"
              items={pass.medications}
              emptyText="None listed or withheld"
            />

            {pass.emergencyContactName && (
              <div className="pt-4 border-t border-[#EEF1EE]">
                <p className="text-xs text-[#526058]">Authorized Emergency Contact</p>
                <div className="mt-1.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#141C18]">
                      {pass.emergencyContactName}
                    </p>
                    {pass.emergencyContactRelation && (
                      <p className="text-xs text-[#526058]">{pass.emergencyContactRelation}</p>
                    )}
                  </div>
                  {pass.emergencyContactPhone && (
                    <a
                      href={`tel:${pass.emergencyContactPhone}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium text-white bg-[#1F6E4A] rounded-lg hover:bg-[#195A3C]"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {pass.emergencyContactPhone}
                    </a>
                  )}
                </div>
              </div>
            )}

            <p className="pt-3 border-t border-[#EEF1EE] text-xs text-[#64736B]">
              Only medical fields explicitly authorized by the owner are displayed on this pass. Daily activity, sleep logs, and AI insights remain private.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

const InfoRow: React.FC<{ label: string; items: string[]; emptyText: string }> = ({
  label,
  items,
  emptyText,
}) => (
  <div>
    <p className="text-xs text-[#526058]">{label}</p>
    <p className="mt-1 text-sm font-medium text-[#141C18]">
      {items.length > 0 ? items.join(' · ') : emptyText}
    </p>
  </div>
);

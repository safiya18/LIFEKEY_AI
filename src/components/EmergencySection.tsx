import React, { useEffect, useState } from 'react';
import { Copy, ExternalLink, QrCode, RotateCcw, ShieldOff } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  createRandomToken,
  revokeEmergencyQr,
  saveEmergencyProfileAndSyncPass,
} from '../lib/dataService';
import type { BloodType, EmergencyProfile } from '../types';

const BLOOD_TYPES: BloodType[] = ['Unknown', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function parseCommaList(text: string): string[] {
  return text
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 25);
}

export const EmergencySection: React.FC<{
  uid: string;
  userDisplayName: string;
  emergencyProfile: EmergencyProfile | null;
}> = ({ uid, userDisplayName, emergencyProfile }) => {
  const [fullName, setFullName] = useState(userDisplayName || 'LIFEKEY Member');
  const [bloodType, setBloodType] = useState<BloodType>('Unknown');
  const [allergiesText, setAllergiesText] = useState('');
  const [conditionsText, setConditionsText] = useState('');
  const [medicationsText, setMedicationsText] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactRelation, setContactRelation] = useState('');
  const [qrEnabled, setQrEnabled] = useState(false);
  const [allowBloodType, setAllowBloodType] = useState(true);
  const [allowAllergies, setAllowAllergies] = useState(true);
  const [allowConditions, setAllowConditions] = useState(true);
  const [allowMedications, setAllowMedications] = useState(true);
  const [allowContact, setAllowContact] = useState(true);
  const [shareToken, setShareToken] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (emergencyProfile) {
      setFullName(emergencyProfile.fullName);
      setBloodType(emergencyProfile.bloodType);
      setAllergiesText(emergencyProfile.allergies.join(', '));
      setConditionsText(emergencyProfile.conditions.join(', '));
      setMedicationsText(emergencyProfile.medications.join(', '));
      setContactName(emergencyProfile.emergencyContactName);
      setContactPhone(emergencyProfile.emergencyContactPhone);
      setContactRelation(emergencyProfile.emergencyContactRelation);
      setQrEnabled(emergencyProfile.qrEnabled);
      setAllowBloodType(emergencyProfile.allowBloodType);
      setAllowAllergies(emergencyProfile.allowAllergies);
      setAllowConditions(emergencyProfile.allowConditions);
      setAllowMedications(emergencyProfile.allowMedications);
      setAllowContact(emergencyProfile.allowContact);
      setShareToken(emergencyProfile.shareToken);
    } else {
      setShareToken((prev) => prev || createRandomToken(24));
    }
  }, [emergencyProfile]);

  const emergencyUrl = shareToken
    ? `${window.location.origin}/?emergency=${encodeURIComponent(shareToken)}`
    : '';

  const handleSave = async (enableQrOverride?: boolean) => {
    setSaving(true);
    setStatusMessage(null);
    const nextQrEnabled = enableQrOverride !== undefined ? enableQrOverride : qrEnabled;
    const tokenToUse = shareToken || createRandomToken(24);
    try {
      const saved = await saveEmergencyProfileAndSyncPass(uid, {
        fullName: fullName.trim() || 'LIFEKEY Member',
        bloodType,
        allergies: parseCommaList(allergiesText),
        conditions: parseCommaList(conditionsText),
        medications: parseCommaList(medicationsText),
        emergencyContactName: contactName,
        emergencyContactPhone: contactPhone,
        emergencyContactRelation: contactRelation,
        shareToken: tokenToUse,
        qrEnabled: nextQrEnabled,
        allowAllergies,
        allowConditions,
        allowMedications,
        allowBloodType,
        allowContact,
      });
      setQrEnabled(saved.qrEnabled);
      setShareToken(saved.shareToken);
      setStatusMessage(
        saved.qrEnabled
          ? 'Emergency medical identity saved and QR pass updated.'
          : 'Medical identity saved privately (QR sharing is turned off).'
      );
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Unable to save emergency profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleRevoke = async (regenerate: boolean) => {
    if (!emergencyProfile) return;
    setSaving(true);
    setStatusMessage(null);
    try {
      await revokeEmergencyQr(uid, emergencyProfile, regenerate);
      setQrEnabled(false);
      setStatusMessage(
        regenerate
          ? 'Previous QR code revoked and new private token generated.'
          : 'Emergency QR access revoked immediately.'
      );
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Unable to revoke QR pass.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    if (!emergencyUrl) return;
    await navigator.clipboard.writeText(emergencyUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E4E7E4] rounded-xl p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-[#141C18]">Emergency Medical Identity</h2>
        <p className="mt-1 text-sm text-[#526058] max-w-2xl leading-relaxed">
          An optional safety module. Store essential medical context and generate a revocable QR pass that shares only the exact fields you authorize.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Medical Record Form */}
        <div className="lg:col-span-7 bg-white border border-[#E4E7E4] rounded-xl p-5 sm:p-6 space-y-5">
          <h3 className="text-base font-semibold text-[#141C18]">Medical Details & Contact</h3>

          {statusMessage && (
            <div className="p-3 text-xs text-[#141C18] bg-[#F0F4F1] border border-[#DCE5DF] rounded-lg">
              {statusMessage}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#37433D] mb-1.5">Full Name</label>
              <input
                type="text"
                maxLength={100}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#37433D] mb-1.5">Blood Type</label>
              <select
                value={bloodType}
                onChange={(e) => setBloodType(e.target.value as BloodType)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
              >
                {BLOOD_TYPES.map((bt) => (
                  <option key={bt} value={bt}>
                    {bt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#37433D] mb-1.5">
              Allergies (comma-separated)
            </label>
            <input
              type="text"
              value={allergiesText}
              onChange={(e) => setAllergiesText(e.target.value)}
              placeholder="e.g., Penicillin, Peanuts"
              className="w-full px-3 py-2 text-sm bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#37433D] mb-1.5">
              Medical Conditions (comma-separated)
            </label>
            <input
              type="text"
              value={conditionsText}
              onChange={(e) => setConditionsText(e.target.value)}
              placeholder="e.g., Mild Asthma, Type 1 Diabetes"
              className="w-full px-3 py-2 text-sm bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#37433D] mb-1.5">
              Current Medications (comma-separated)
            </label>
            <input
              type="text"
              value={medicationsText}
              onChange={(e) => setMedicationsText(e.target.value)}
              placeholder="e.g., Albuterol inhaler as needed"
              className="w-full px-3 py-2 text-sm bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
            />
          </div>

          <div className="pt-2 border-t border-[#EEF1EE]">
            <h4 className="text-sm font-medium text-[#141C18] mb-3">Emergency Contact</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                maxLength={100}
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Contact name"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
              />
              <input
                type="text"
                maxLength={40}
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="Phone number"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
              />
              <input
                type="text"
                maxLength={50}
                value={contactRelation}
                onChange={(e) => setContactRelation(e.target.value)}
                placeholder="Relationship"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D7DDD8] rounded-lg focus:outline-none focus:border-[#1F6E4A]"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#EEF1EE]">
            <h4 className="text-sm font-medium text-[#141C18] mb-2">
              Fields Authorized for QR Scan
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-[#37433D]">
              <PermissionCheckbox
                label="Share Blood Type"
                checked={allowBloodType}
                onChange={setAllowBloodType}
              />
              <PermissionCheckbox
                label="Share Allergies"
                checked={allowAllergies}
                onChange={setAllowAllergies}
              />
              <PermissionCheckbox
                label="Share Medical Conditions"
                checked={allowConditions}
                onChange={setAllowConditions}
              />
              <PermissionCheckbox
                label="Share Medications"
                checked={allowMedications}
                onChange={setAllowMedications}
              />
              <PermissionCheckbox
                label="Share Emergency Contact"
                checked={allowContact}
                onChange={setAllowContact}
              />
            </div>
          </div>

          <div className="pt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave()}
              className="px-4 py-2.5 text-sm font-medium text-white bg-[#1F6E4A] rounded-lg hover:bg-[#195A3C] disabled:opacity-50 transition-colors"
            >
              {saving ? 'Saving...' : 'Save Medical Identity'}
            </button>
          </div>
        </div>

        {/* QR Pass Card */}
        <div className="lg:col-span-5 bg-white border border-[#E4E7E4] rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-[#141C18]">Emergency QR Access</h3>
              <p className="text-xs text-[#526058]">
                {qrEnabled ? 'Active · Authorized fields visible on scan' : 'Revoked · Not accessible'}
              </p>
            </div>
            <span
              className={`text-xs font-medium ${
                qrEnabled ? 'text-[#1F6E4A]' : 'text-[#B91C1C]'
              }`}
            >
              {qrEnabled ? 'Active' : 'Inactive'}
            </span>
          </div>

          {qrEnabled && emergencyUrl ? (
            <div className="p-6 bg-[#FAFBF9] border border-[#E4E7E4] rounded-xl flex flex-col items-center">
              <div className="p-3 bg-white border border-[#E4E7E4] rounded-lg">
                <QRCodeSVG value={emergencyUrl} size={172} level="M" />
              </div>
              <p className="mt-4 text-xs text-center text-[#526058] leading-relaxed">
                Scanning opens your authorized emergency pass without exposing your personal health trends, habits, or AI insights.
              </p>
              <div className="mt-4 w-full flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#141C18] bg-white border border-[#D7DDD8] rounded-lg hover:bg-[#F2F4F2]"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copied ? 'Copied' : 'Copy Link'}
                </button>
                <a
                  href={emergencyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1F6E4A] bg-[#EAF4EE] rounded-lg hover:bg-[#DDEEE4]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Preview Pass
                </a>
              </div>
            </div>
          ) : (
            <div className="p-8 bg-[#FAFBF9] border border-[#E4E7E4] rounded-xl text-center">
              <QrCode className="w-8 h-8 text-[#64736B] mx-auto" />
              <p className="mt-3 text-sm font-medium text-[#141C18]">QR access is currently off</p>
              <p className="mt-1 text-xs text-[#526058]">
                Enable QR access when you want first responders or trusted contacts to view the selected fields above.
              </p>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(true)}
                className="mt-4 px-4 py-2 text-xs font-medium text-white bg-[#1F6E4A] rounded-lg hover:bg-[#195A3C] disabled:opacity-50"
              >
                Enable Emergency QR Pass
              </button>
            </div>
          )}

          {qrEnabled && (
            <div className="pt-3 border-t border-[#EEF1EE] flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleRevoke(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg hover:bg-[#FEE2E2] transition-colors"
              >
                <ShieldOff className="w-3.5 h-3.5" />
                Revoke Access
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleRevoke(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#37433D] bg-[#F2F4F2] rounded-lg hover:bg-[#E7ECE8] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Revoke & Rotate Token
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const PermissionCheckbox: React.FC<{
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ label, checked, onChange }) => (
  <label className="flex items-center gap-2.5 cursor-pointer select-none">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="w-4 h-4 accent-[#1F6E4A] rounded"
    />
    <span>{label}</span>
  </label>
);

import React, { useState } from 'react';
import { Calendar, CheckCircle2, Coins, Mail, Phone, User } from 'lucide-react';
import { useMascot } from '../context/MascotContext';
import {
  roastAlias,
  roastEmail,
  roastFutureDate,
  roastNumberRange,
  roastPhone,
} from '../lib/formRoasts';
import { playLossSound, playWinSound } from '../lib/sound';

interface FormValues {
  alias: string;
  email: string;
  phone: string;
  wager: string;
  date: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

function validateAll(values: FormValues): FormErrors {
  const errs: FormErrors = {};
  const aliasErr = roastAlias(values.alias);
  if (aliasErr) errs.alias = aliasErr;

  const emailErr = roastEmail(values.email);
  if (emailErr) errs.email = emailErr;

  const phoneErr = roastPhone(values.phone);
  if (phoneErr) errs.phone = phoneErr;

  const wagerErr = roastNumberRange(values.wager, 10, 500, 'opening wager');
  if (wagerErr) errs.wager = wagerErr;

  const dateErr = roastFutureDate(values.date);
  if (dateErr) errs.date = dateErr;

  return errs;
}

export function VipReservationForm() {
  const { announceText, setMood } = useMascot();
  const [values, setValues] = useState<FormValues>({
    alias: '',
    email: '',
    phone: '',
    wager: '100',
    date: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedOnce, setSubmittedOnce] = useState(false);
  const [reservedReceipt, setReservedReceipt] = useState<FormValues | null>(null);

  const updateField = (key: keyof FormValues, nextValue: string) => {
    const nextValues = { ...values, [key]: nextValue };
    setValues(nextValues);

    if (submittedOnce) {
      const nextErrors = validateAll(nextValues);
      setErrors(nextErrors);
      const firstError = Object.values(nextErrors)[0];
      if (firstError) {
        announceText(firstError, 'SMUG', true);
      } else {
        setMood('HAPPY');
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedOnce(true);

    const nextErrors = validateAll(values);
    setErrors(nextErrors);

    const firstError = Object.values(nextErrors)[0];
    if (firstError) {
      playLossSound();
      announceText(firstError, 'SMUG', true);
      return;
    }

    playWinSound();
    setReservedReceipt(values);
    setSubmittedOnce(false);
    setErrors({});
    announceText(
      `Clean pass, ${values.alias.trim()}! That is a genuinely spotless VIP reservation—see you at the velvet tables!`,
      'HAPPY',
      false
    );
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6">
      <div className="rounded-2xl bg-[#151020] border border-white/10 p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-5 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              VIP Festival Seat Pass
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Reserve your virtual high-roller seat. Chipsworth inspects every field personally—and settles into SMUG mode if anything looks crooked.
            </p>
          </div>
          {reservedReceipt && (
            <button
              type="button"
              onClick={() => {
                setReservedReceipt(null);
                setValues({ alias: '', email: '', phone: '', wager: '100', date: '' });
              }}
              className="text-xs font-semibold text-[#F5C451] hover:underline whitespace-nowrap shrink-0"
            >
              Make Another Reservation
            </button>
          )}
        </div>

        {reservedReceipt ? (
          <div className="rounded-xl bg-[#080810] border border-emerald-500/40 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  VIP Seat Reserved for {reservedReceipt.alias}
                </h3>
                <p className="text-sm text-slate-300 mt-1 tabular-nums">
                  {reservedReceipt.email} · {reservedReceipt.phone} · Opening wager{' '}
                  {reservedReceipt.wager} chips on {reservedReceipt.date}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {/* 1. Alias (empty + too short/long) */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="vip-alias">
                  Player Alias (3–30 chars)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    id="vip-alias"
                    type="text"
                    value={values.alias}
                    onChange={(e) => updateField('alias', e.target.value)}
                    placeholder="Lucky Ace"
                    className={`w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#080810] border text-sm text-white placeholder:text-slate-500 focus:outline-none ${
                      errors.alias
                        ? 'border-amber-400 focus:border-amber-300'
                        : 'border-white/15 focus:border-[#F5C451]'
                    }`}
                  />
                </div>
                {errors.alias && (
                  <p className="text-xs text-amber-300 mt-1.5 leading-snug">{errors.alias}</p>
                )}
              </div>

              {/* 2. Email format */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="vip-email">
                  Festival Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    id="vip-email"
                    type="email"
                    value={values.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="name@example.com"
                    className={`w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#080810] border text-sm text-white placeholder:text-slate-500 focus:outline-none ${
                      errors.email
                        ? 'border-amber-400 focus:border-amber-300'
                        : 'border-white/15 focus:border-[#F5C451]'
                    }`}
                  />
                </div>
                {errors.email && (
                  <p className="text-xs text-amber-300 mt-1.5 leading-snug">{errors.email}</p>
                )}
              </div>

              {/* 3. Phone format */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="vip-phone">
                  Mobile Number (10 digits)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    id="vip-phone"
                    type="tel"
                    value={values.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="9876543210"
                    className={`w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#080810] border text-sm text-white placeholder:text-slate-500 focus:outline-none ${
                      errors.phone
                        ? 'border-amber-400 focus:border-amber-300'
                        : 'border-white/15 focus:border-[#F5C451]'
                    }`}
                  />
                </div>
                {errors.phone && (
                  <p className="text-xs text-amber-300 mt-1.5 leading-snug">{errors.phone}</p>
                )}
              </div>

              {/* 4. Number out of range (10-500) */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="vip-wager">
                  Opening Wager Limit (10–500 chips)
                </label>
                <div className="relative">
                  <Coins className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    id="vip-wager"
                    type="number"
                    value={values.wager}
                    onChange={(e) => updateField('wager', e.target.value)}
                    placeholder="100"
                    className={`w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#080810] border text-sm text-white font-mono tabular-nums placeholder:text-slate-500 focus:outline-none ${
                      errors.wager
                        ? 'border-amber-400 focus:border-amber-300'
                        : 'border-white/15 focus:border-[#F5C451]'
                    }`}
                  />
                </div>
                {errors.wager && (
                  <p className="text-xs text-amber-300 mt-1.5 leading-snug">{errors.wager}</p>
                )}
              </div>

              {/* 5. Future date check */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="vip-date">
                  Festival Night Date (Today or Future)
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    id="vip-date"
                    type="date"
                    value={values.date}
                    onChange={(e) => updateField('date', e.target.value)}
                    className={`w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#080810] border text-sm text-white focus:outline-none ${
                      errors.date
                        ? 'border-amber-400 focus:border-amber-300'
                        : 'border-white/15 focus:border-[#F5C451]'
                    }`}
                  />
                </div>
                {errors.date && (
                  <p className="text-xs text-amber-300 mt-1.5 leading-snug">{errors.date}</p>
                )}
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full py-2.5 px-5 rounded-lg bg-[#F5C451] text-[#080810] text-sm font-semibold hover:bg-[#f7cf6d] transition-colors whitespace-nowrap"
                >
                  Confirm VIP Reservation
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

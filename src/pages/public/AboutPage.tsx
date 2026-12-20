import React, { useState } from 'react';
import { PublicLayout } from '../../components/PublicLayout';
import { SafeImage } from '../../components/SafeImage';
import { useApp } from '../../context/AppContext';
import { STITCH_IMAGES } from '../../data/seedData';

export const AboutPage: React.FC = () => {
  const { settings, submitEnquiry } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [purpose, setPurpose] = useState('Buy a Residential Property');
  const [locality, setLocality] = useState('Vashi');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const advisors = [
    {
      initials: 'RK',
      name: 'Rohan Kulkarni',
      role: 'Principal Broker · Vashi & Powai',
      rera: 'A51700001021',
    },
    {
      initials: 'MN',
      name: 'Meera Nair',
      role: 'Senior Advisor · Seawoods & Nerul',
      rera: 'A51700002844',
    },
    {
      initials: 'VJ',
      name: 'Vikram Joshi',
      role: 'Senior Advisor · Kharghar & Commercial',
      rera: 'A51700003190',
    },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setSubmitting(true);
    try {
      await submitEnquiry({
        name,
        phone,
        propertyTitle: `Consultation: ${purpose}`,
        locality,
        purpose,
        source: 'Website',
        message,
      });
      setSubmitted(true);
      setName('');
      setPhone('');
      setMessage('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      {/* Hero Split */}
      <section className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center gap-6">
          <h1 className="font-headline text-4xl sm:text-5xl font-bold text-on-surface tracking-tight leading-tight">
            Local Market Mastery. Institutional Trust.
          </h1>
          <p className="text-base text-on-surface-variant leading-relaxed">
            Founded in Navi Mumbai, {settings.companyName} brings boutique advisory rigor to
            residential and commercial real estate across Vashi, Nerul, Seawoods, Kharghar, Powai,
            and Thane. Every listing is personally inspected and MahaRERA-verified before it reaches
            your shortlist.
          </p>
          <div className="grid grid-cols-3 gap-4 pt-2">
            {[
              { value: '12+ Yrs', label: 'Navi Mumbai & Mumbai' },
              { value: '₹850+ Cr', label: 'Advised Transactions' },
              { value: '100%', label: 'MahaRERA Verified' },
            ].map((stat) => (
              <div key={stat.label} className="pt-4 border-t border-outline-variant">
                <p className="font-headline text-2xl font-bold text-primary tabular-nums">
                  {stat.value}
                </p>
                <p className="text-xs text-on-surface-variant mt-0.5">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-6 rounded-2xl overflow-hidden bg-surface-container min-h-[340px]">
          <SafeImage
            src={STITCH_IMAGES.heroApartment}
            alt="Aurelia Estates residential advisory portfolio"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Advisory Pillars */}
      <section className="bg-surface-container-low border-y border-outline-variant/60 py-14">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: 'verified_user',
              title: 'RERA & Title Due Diligence',
              desc: 'We verify Occupation Certificates, society NOCs, and MahaRERA disclosures upfront so you never face title surprises.',
            },
            {
              icon: 'location_city',
              title: 'Hyperlocal Micro-Markets',
              desc: 'Dedicated sector specialists track real transaction benchmarks across Palm Beach Road, Seawoods, Kharghar, and Powai.',
            },
            {
              icon: 'handshake',
              title: 'End-to-End Closure Desk',
              desc: 'From home loan sanction and stamp duty registration to key handover, one senior advisor stays with you throughout.',
            },
          ].map((p) => (
            <div
              key={p.title}
              className="p-6 rounded-xl bg-surface-container-lowest border border-outline-variant/80 flex flex-col gap-3"
            >
              <span className="w-10 h-10 rounded-lg bg-secondary-container text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">{p.icon}</span>
              </span>
              <h2 className="font-headline text-lg font-semibold text-on-surface">{p.title}</h2>
              <p className="text-sm text-on-surface-variant leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Senior Advisors */}
      <section className="max-w-7xl mx-auto px-6 py-14">
        <div className="mb-8">
          <h2 className="font-headline text-2xl sm:text-3xl font-semibold text-on-surface tracking-tight">
            Meet Our Senior Advisors
          </h2>
          <p className="text-sm text-on-surface-variant mt-1">
            MahaRERA-registered consultants dedicated to your micro-market
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {advisors.map((a) => (
            <div
              key={a.rera}
              className="p-6 rounded-xl bg-surface-container-lowest border border-outline-variant/80 flex items-center gap-4"
            >
              <span className="w-14 h-14 rounded-full bg-primary text-on-primary font-headline text-base font-semibold flex items-center justify-center shrink-0">
                {a.initials}
              </span>
              <div>
                <h3 className="font-headline text-base font-semibold text-on-surface">{a.name}</h3>
                <p className="text-xs text-on-surface-variant mt-0.5">{a.role}</p>
                <p className="text-xs text-primary font-medium mt-1 tabular-nums">
                  RERA: {a.rera}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Office & Consultation Form */}
      <section className="max-w-7xl mx-auto px-6 pb-16 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 p-8 rounded-2xl bg-primary text-on-primary flex flex-col gap-6">
          <div>
            <h2 className="font-headline text-2xl font-semibold">Visit Our Flagship Office</h2>
            <p className="text-sm text-on-primary-container mt-1">
              Walk in for a private portfolio review or schedule a callback
            </p>
          </div>
          <div className="flex flex-col gap-4 text-sm">
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-[20px] text-on-primary-container mt-0.5">
                location_on
              </span>
              <div>
                <p className="font-medium">Office Address</p>
                <p className="text-on-primary-container mt-0.5">{settings.officeAddress}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-[20px] text-on-primary-container mt-0.5">
                call
              </span>
              <div>
                <p className="font-medium">Phone &amp; WhatsApp</p>
                <p className="text-on-primary-container mt-0.5 tabular-nums">
                  {settings.phone} · {settings.whatsapp}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-[20px] text-on-primary-container mt-0.5">
                mail
              </span>
              <div>
                <p className="font-medium">Email</p>
                <p className="text-on-primary-container mt-0.5">{settings.email}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-[20px] text-on-primary-container mt-0.5">
                schedule
              </span>
              <div>
                <p className="font-medium">Advisory Hours</p>
                <p className="text-on-primary-container mt-0.5">
                  Monday – Sunday · 10:00 AM to 7:30 PM
                </p>
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 p-8 rounded-2xl bg-surface-container-lowest border border-outline-variant flex flex-col gap-4"
        >
          <div>
            <h2 className="font-headline text-2xl font-semibold text-on-surface">
              Request a Consultation
            </h2>
            <p className="text-xs text-on-surface-variant mt-1">
              Our senior advisor will respond within 15 minutes during business hours
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-on-surface">Full Name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-on-surface">Phone / WhatsApp</span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-on-surface">I am looking to</span>
              <select
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary"
              >
                <option value="Buy a Residential Property">Buy a Residential Property</option>
                <option value="Rent / Lease a Home">Rent / Lease a Home</option>
                <option value="List My Property for Sale / Rent">
                  List My Property for Sale / Rent
                </option>
                <option value="Lease Commercial Office Space">Lease Commercial Office Space</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-on-surface">Preferred Locality</span>
              <select
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary"
              >
                <option value="Vashi">Vashi</option>
                <option value="Nerul">Nerul</option>
                <option value="Seawoods">Seawoods</option>
                <option value="Kharghar">Kharghar</option>
                <option value="Powai">Powai</option>
                <option value="Thane">Thane</option>
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-1 text-xs">
            <span className="font-medium text-on-surface">Message / Requirements</span>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share configuration, budget range, and timeline..."
              className="rounded-lg bg-surface-container-low border border-outline-variant px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary resize-none"
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <span className="text-xs text-on-surface-variant">
              100% confidential · No spam calls
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors disabled:opacity-60"
            >
              {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </div>
          {submitted && (
            <div className="p-3 rounded-lg bg-secondary-container text-primary text-xs flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px]">check_circle</span>
              Thank you! Your message has been routed to our Vashi advisory desk.
            </div>
          )}
        </form>
      </section>
    </PublicLayout>
  );
};

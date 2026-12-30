import { useRef, useState } from "react";
import { Download, Printer, QrCode, Smartphone } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";

export default function HospitalQRPoster() {
  const [clinicName, setClinicName] = useState("City Care Clinic & OPD");
  const [tagline, setTagline] = useState(
    "Scan to Book Appointment & Track Your Live Token"
  );
  const [bookingUrl, setBookingUrl] = useState(() =>
    typeof window !== "undefined"
      ? `${window.location.origin}/book`
      : "http://localhost:5173/book"
  );
  const qrWrapperRef = useRef(null);

  const handleDownloadPng = () => {
    const canvas = qrWrapperRef.current?.querySelector("canvas");
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${clinicName.toLowerCase().replace(/\s+/g, "-")}-booking-qr.png`;
    a.click();
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="no-print mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            Hospital Reception QR Poster
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Customize your clinic name &amp; live URL, then print this poster for
            the reception desk or download the QR PNG.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-xs hover:bg-slate-50"
          >
            <Download className="h-4 w-4" /> Download QR PNG
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700"
          >
            <Printer className="h-4 w-4" /> Print A4 Poster
          </button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        {/* Controls (hidden when printing) */}
        <div className="no-print lg:col-span-2 space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm h-fit">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <QrCode className="h-5 w-5 text-indigo-600" /> Poster Settings
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Hospital / Clinic Name
            </label>
            <input
              type="text"
              value={clinicName}
              onChange={(e) => setClinicName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Subtitle / Instructions
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mobile Booking URL
            </label>
            <input
              type="url"
              value={bookingUrl}
              onChange={(e) => setBookingUrl(e.target.value)}
              placeholder="https://your-app.vercel.app/book"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono"
            />
            <p className="mt-1.5 text-[11px] text-slate-500 leading-relaxed">
              For clinic Wi-Fi, use your PC&apos;s IP (e.g.{" "}
              <code>http://192.168.1.10:5173/book</code>). For 4G/5G public
              access, paste your deployed Vercel/Render URL.
            </p>
          </div>
        </div>

        {/* Printable A4 Poster Preview */}
        <div className="lg:col-span-3 rounded-3xl border-2 border-indigo-600 bg-white p-8 sm:p-10 text-center shadow-xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700">
            <Smartphone className="h-4 w-4" /> SmartQueue Digital OPD
          </div>

          <h2 className="mt-4 text-3xl font-extrabold text-slate-900">
            {clinicName}
          </h2>
          <p className="mt-2 text-base font-medium text-indigo-600">
            {tagline}
          </p>

          <div
            ref={qrWrapperRef}
            className="my-7 inline-block rounded-3xl border-4 border-slate-900 bg-white p-5 shadow-md"
          >
            <QRCodeCanvas
              value={bookingUrl || "http://localhost:5173/book"}
              size={240}
              level="H"
              includeMargin={true}
            />
          </div>

          <p className="text-xs font-mono text-slate-500 break-all">
            {bookingUrl}
          </p>

          <div className="mt-7 grid grid-cols-3 gap-3 border-t border-slate-200 pt-6 text-left">
            <div className="rounded-2xl bg-slate-50 p-3">
              <p className="text-xs font-extrabold text-indigo-700">1. Scan QR</p>
              <p className="mt-0.5 text-[11px] text-slate-600">
                Open camera &amp; tap the booking link
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3">
              <p className="text-xs font-extrabold text-indigo-700">2. Book Slot</p>
              <p className="mt-0.5 text-[11px] text-slate-600">
                Pick doctor &amp; get instant token
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3">
              <p className="text-xs font-extrabold text-indigo-700">3. Track Live</p>
              <p className="mt-0.5 text-[11px] text-slate-600">
                Get notified when it&apos;s your turn
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

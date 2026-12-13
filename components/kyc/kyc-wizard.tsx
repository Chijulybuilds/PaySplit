"use client";

import { Camera, Check, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Button, buttonStyles } from "@/components/ui/button";
import { FieldError, Hint, Input, Label, Select } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { saveProfileAction, verifyIdentityAction } from "@/server/actions/kyc";

const STEPS = ["Profile basics", "Identity verification", "Biometrics liveness"];

export function KycWizard({ initialPhone, startStep }: { initialPhone: string; startStep: 0 | 1 }) {
  const router = useRouter();
  const [step, setStep] = useState<number>(startStep);
  const [phone, setPhone] = useState(initialPhone);
  // The ID number only ever lives in this component's memory until it is sent.
  const [idType, setIdType] = useState<"Nin" | "Bvn">("Nin");
  const [idNumber, setIdNumber] = useState("");
  const [selfie, setSelfie] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState<null | { ok: true; accountOpened: boolean; accountError?: string } | { ok: false; reason: string }>(null);
  const [pending, start] = useTransition();

  function next1() {
    setError("");
    start(async () => {
      const res = await saveProfileAction({ country: "NG", phone });
      if (!res.ok) return setError(res.error);
      setStep(1);
    });
  }

  function next2() {
    if (!/^\d{11}$/.test(idNumber)) return setError("Enter the 11-digit number.");
    setError("");
    setStep(2);
  }

  function submit() {
    if (!selfie) return setError("Take a photo first.");
    setError("");
    start(async () => {
      const res = await verifyIdentityAction({ idType, idNumber, selfie });
      if (!res.ok) return setError(res.error);
      setIdNumber("");
      setSelfie(null);
      if (res.data.verified) {
        setResult({ ok: true, accountOpened: res.data.accountOpened, accountError: res.data.accountError });
        router.refresh();
      } else setResult({ ok: false, reason: res.data.reason });
    });
  }

  if (result?.ok) {
    return (
      <div className="mx-auto max-w-md rounded-3xl bg-white p-8 text-center">
        <div className="kyc-success-art mx-auto mb-5 h-28 w-28 rounded-3xl bg-brand-50" aria-hidden="true" />
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-green/15 text-green-text"><Check className="size-7" aria-hidden="true" /></span>
        <h2 className="mt-4 text-2xl font-semibold">You&apos;re verified</h2>
        <p className="mt-2 text-sm text-subtle">
          {result.accountOpened
            ? "Your dedicated account is ready. Any waiting salary will be split now."
            : "Your identity is confirmed and waiting salary will be split. We couldn't open your dedicated account yet; you can retry from the account page."}
        </p>
        {result.accountError && <p className="mt-2 text-sm text-subtle">{result.accountError}</p>}
        <Link href="/account" className={buttonStyles("primary", "lg", "mt-6 w-full")}>Go to my account</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[18rem_1fr]">
      <ol className="space-y-2 rounded-3xl bg-white p-4" aria-label="Verification steps">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined} className={cn("flex items-center gap-3 rounded-2xl p-3 text-sm", i === step ? "bg-brand-50 font-medium" : "text-subtle")}>
            <span className={cn("grid size-7 place-items-center rounded-full text-xs", i < step ? "bg-brand-strong text-white" : i === step ? "border-2 border-brand-strong text-brand-strong" : "border border-hair")}>
              {i < step ? <Check className="size-4" aria-hidden="true" /> : i + 1}
            </span>
            {s}
          </li>
        ))}
      </ol>

      <div className="rounded-3xl bg-white p-6 sm:p-8">
        {result && !result.ok && (
          <div role="alert" className="mb-5 rounded-2xl bg-red/10 p-4 text-sm text-red-text">
            <p className="font-medium">We couldn&apos;t verify you</p>
            <p className="mt-1">{result.reason}</p>
          </div>
        )}

        {step === 0 && (
          <div className="max-w-md space-y-4">
            <div className="identity-card-art mb-5 h-28 w-full max-w-[12rem] rounded-2xl bg-brand-50" aria-hidden="true" />
            <h2 className="text-xl font-semibold">Profile basics</h2>
            <div><Label htmlFor="k-country">Country</Label><Select id="k-country" defaultValue="NG" disabled><option value="NG">Nigeria</option></Select></div>
            <div>
              <Label htmlFor="k-phone">Phone number</Label>
              <div className="flex gap-2"><span className="grid h-12 place-items-center rounded-xl border border-hair bg-gray-50 px-3 text-sm">+234</span><Input id="k-phone" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="803 456 7890" /></div>
            </div>
            <FieldError message={error} />
            <Button size="lg" className="w-full" disabled={pending || phone.trim().length < 10} onClick={next1}>{pending ? "Saving…" : "Continue"}</Button>
          </div>
        )}

        {step === 1 && (
          <div className="max-w-md space-y-4">
            <h2 className="text-xl font-semibold">Identity verification</h2>
            <p className="text-sm text-subtle">We check this with our verification partner. We never store the number, only its type and last 4 digits.</p>
            <div><Label htmlFor="k-type">ID type</Label><Select id="k-type" value={idType} onChange={(e) => setIdType(e.target.value as "Nin" | "Bvn")}><option value="Nin">NIN (National Identification Number)</option><option value="Bvn">BVN (Bank Verification Number)</option></Select></div>
            <div><Label htmlFor="k-id">{idType.toUpperCase()}</Label><Input id="k-id" inputMode="numeric" maxLength={11} autoComplete="off" value={idNumber} onChange={(e) => setIdNumber(e.target.value.replace(/\D/g, ""))} placeholder="11 digits" /><Hint>In the sandbox, test NIN 70123456789 or BVN 22222222222 work.</Hint></div>
            <FieldError message={error} />
            <div className="flex gap-3"><Button variant="outline" size="lg" onClick={() => setStep(0)}>Previous</Button><Button size="lg" className="flex-1" onClick={next2}>Continue</Button></div>
          </div>
        )}

        {step === 2 && (
          <div className="max-w-md space-y-4">
            <h2 className="text-xl font-semibold">Biometrics liveness</h2>
            <p className="text-sm text-subtle">Face the camera in good light, with no hat or sunglasses. We match the photo to your ID and check that it&apos;s a live person.</p>
            <SelfieCapture value={selfie} onChange={setSelfie} />
            <FieldError message={error} />
            <div className="flex gap-3"><Button variant="outline" size="lg" onClick={() => setStep(1)} disabled={pending}>Previous</Button><Button size="lg" className="flex-1" onClick={submit} disabled={pending || !selfie}>{pending ? "Verifying…" : "Verify my identity"}</Button></div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Camera capture, downscaled to 640px JPEG so the upload stays small. Returns base64 without the data: prefix. */
function SelfieCapture({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState("");
  const [live, setLive] = useState(false);

  const stop = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setLive(false);
  }, []);
  useEffect(() => stop, [stop]);

  async function start() {
    setCameraError("");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 960 } }, audio: false });
      stream.current = s;
      setLive(true);
      requestAnimationFrame(() => {
        if (video.current) {
          video.current.srcObject = s;
          void video.current.play();
        }
      });
    } catch {
      setCameraError("We couldn't open your camera. Allow camera access in your browser, then try again.");
    }
  }

  function snap() {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const scale = Math.min(1, 640 / v.videoWidth);
    const c = document.createElement("canvas");
    c.width = Math.round(v.videoWidth * scale);
    c.height = Math.round(v.videoHeight * scale);
    c.getContext("2d")?.drawImage(v, 0, 0, c.width, c.height);
    onChange(c.toDataURL("image/jpeg", 0.85).split(",")[1] ?? null);
    stop();
  }

  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-ink-2">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`data:image/jpeg;base64,${value}`} alt="Your captured photo" className="size-full -scale-x-100 object-cover" />
        ) : live ? (
          <video ref={video} muted playsInline className="size-full -scale-x-100 object-cover" aria-label="Camera preview" />
        ) : (
          <div className="grid size-full place-items-center text-mute"><Camera className="size-10" aria-hidden="true" /></div>
        )}
      </div>
      <FieldError message={cameraError} />
      <div className="mt-3 flex gap-3">
        {!live && !value && <Button variant="outline" onClick={start}><Camera className="size-4" aria-hidden="true" /> Open camera</Button>}
        {live && <Button onClick={snap}>Take photo</Button>}
        {value && <Button variant="outline" onClick={() => onChange(null)}><RotateCcw className="size-4" aria-hidden="true" /> Retake</Button>}
      </div>
    </div>
  );
}

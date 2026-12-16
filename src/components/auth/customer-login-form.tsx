"use client";

import { FormEvent, useState, useSyncExternalStore } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { Spinner } from "@/components/ui/spinner";
import { CustomerPasskeyLoginButton } from "@/components/auth/admin-passkey-login-button";
import { useLoginShake } from "@/components/auth/login-card";
import { safeCallbackUrl } from "@/lib/callback-url";
import {
  readLastCustomerCode,
  saveLastCustomerCode,
  subscribeToLastLoginStorage,
} from "@/lib/last-login";

export function CustomerLoginForm() {
  const searchParams = useSearchParams();
  const callbackUrl = safeCallbackUrl(searchParams.get("callbackUrl"), "/");
  const rememberedCode = useSyncExternalStore(
    subscribeToLastLoginStorage,
    readLastCustomerCode,
    () => "",
  );
  const [codeDraft, setCodeDraft] = useState<string | null>(null);
  const code = codeDraft ?? rememberedCode;
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { shake } = useLoginShake();

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const result = await signIn("customer", {
      code,
      password,
      redirect: false,
    });
    if (result?.error) {
      setError("Código o contraseña incorrectos");
      shake();
      setLoading(false);
      return;
    }
    saveLastCustomerCode(code);
    window.location.assign(callbackUrl);
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="code">Código de cliente</Label>
          <Input
            id="code"
            inputMode="numeric"
            maxLength={3}
            placeholder="001"
            autoComplete="username webauthn"
            value={code}
            onChange={(e) =>
              setCodeDraft(e.target.value.replace(/\D/g, "").slice(0, 3))
            }
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Contraseña</Label>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="PIN inicial o tu contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <p className="text-xs text-neutral-500">
            Primer acceso: usá el PIN de 4 dígitos. Después cambiá a una
            contraseña en Configuración.
          </p>
        </div>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <Button
          type="submit"
          disabled={loading || code.length < 1 || password.length < 1}
        >
          {loading ? (
            <>
              <Spinner className="mr-2 text-white" />
              Ingresando…
            </>
          ) : (
            "Ingresar"
          )}
        </Button>
      </form>

      <div className="relative flex items-center gap-3">
        <div className="h-px flex-1 bg-neutral-200" />
        <span className="text-xs text-neutral-500">o</span>
        <div className="h-px flex-1 bg-neutral-200" />
      </div>

      <CustomerPasskeyLoginButton
        audience="customer"
        callbackUrl={callbackUrl}
        code={code}
        onError={(msg) => setError(msg || null)}
      />
    </div>
  );
}

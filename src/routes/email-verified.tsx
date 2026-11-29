import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";

import { useLanguage } from "@/components/providers/LanguageProvider";
import { AuthShell } from "@/features/auth/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/email-verified")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Adresse e-mail confirmée — RFC FINANCE Bank" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: EmailVerifiedPage,
});

/**
 * Landing page after the confirmation link. The link never opens the
 * customer space by itself: the customer must explicitly confirm before
 * continuing to the account-opening steps.
 */
function EmailVerifiedPage() {
  const { language } = useLanguage();
  const en = language === "en";
  const navigate = useNavigate();
  const [email, setEmail] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      if (!data.user) void navigate({ to: "/login", replace: true });
      else setEmail(data.user.email ?? null);
    });
  }, [navigate]);

  const notMe = async () => {
    setLeaving(true);
    await supabase.auth.signOut();
    await navigate({ to: "/login", replace: true });
  };

  return (
    <AuthShell
      eyebrow={en ? "Email confirmation" : "Confirmation de l’e-mail"}
      title={en ? "Your email is confirmed" : "Votre adresse e-mail est confirmée"}
      description={
        en
          ? "Confirm it is you to continue opening your account."
          : "Confirmez qu’il s’agit bien de vous pour poursuivre l’ouverture de votre compte."
      }
    >
      <div className="space-y-5">
        <div
          role="status"
          className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-success/40 bg-success-muted p-4"
        >
          <CheckCircle2 className="size-5 text-success" aria-hidden="true" />
          <p className="min-w-0 truncate text-label font-semibold text-foreground">
            {email ?? "…"}
          </p>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-border p-4">
          <Checkbox
            id="confirm-identity"
            checked={accepted}
            onCheckedChange={(value) => setAccepted(value === true)}
            className="mt-0.5"
          />
          <Label htmlFor="confirm-identity" className="text-body-sm font-normal leading-relaxed">
            {en
              ? "This address is mine and I want to continue opening my account."
              : "Cette adresse m’appartient et je souhaite poursuivre l’ouverture de mon compte."}
          </Label>
        </div>

        <Button
          className="w-full touch-target"
          disabled={!accepted || !email}
          onClick={() => void navigate({ to: "/onboarding" })}
        >
          {en ? "Confirm and continue" : "Valider et continuer"}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>

        <Button
          variant="ghost"
          className="w-full touch-target"
          disabled={leaving}
          onClick={() => void notMe()}
        >
          {en ? "This is not me — sign out" : "Ce n’est pas moi — me déconnecter"}
        </Button>
      </div>
    </AuthShell>
  );
}

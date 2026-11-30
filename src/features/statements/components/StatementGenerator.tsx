import { useMemo, useState } from "react";
import { FileDown, Landmark } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { IsoBankCard } from "@/features/accounts/components/IsoBankCard";
import { usePrivacyMode } from "@/components/providers/PrivacyModeProvider";
import { PRIVACY_PLACEHOLDER } from "@/lib/format/mask";
import { formatMoneyFromMinor } from "@/lib/format/currency";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCustomerAccounts } from "@/features/accounts/hooks/useAccounts";
import { useRequestStatement } from "@/features/statements/hooks/useStatements";
import {
  statementErrorMessage,
  type StatementPeriodKind,
} from "@/features/statements/types/statement";

/**
 * Statement request form (PROMPT 09 §44 – §54).
 *
 * The client only picks an account and a period: every figure, the
 * reconciliation and the PDF are produced server-side.
 */

/**
 * Last 12 months, as UTC boundaries (period_end exclusive).
 * The running month is cut at the current instant (interim statement).
 */
function monthlyOptions(locale: string, count = 12) {
  const now = new Date();
  return Array.from({ length: count }, (_, index) => {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - index, 1));
    const monthEnd = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
    const isRunning = monthEnd.getTime() > now.getTime();
    const label = new Intl.DateTimeFormat(locale, {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(start);
    return {
      value: start.toISOString().slice(0, 10),
      label: isRunning ? `${label} (${locale === "en-GB" ? "in progress" : "en cours"})` : label,
      start: start.toISOString(),
      end: (isRunning ? now : monthEnd).toISOString(),
    };
  });
}

export function StatementGenerator() {
  const { language } = useLanguage();
  const en = language === "en";
  const accounts = useCustomerAccounts();
  const request = useRequestStatement();
  const { privacyMode } = usePrivacyMode();
  const months = useMemo(() => monthlyOptions(en ? "en-GB" : "fr-FR"), [en]);

  const [accountReference, setAccountReference] = useState("");
  const [periodKind, setPeriodKind] = useState<StatementPeriodKind>("MONTHLY");
  const [month, setMonth] = useState(months[1]?.value ?? months[0]?.value ?? "");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const selectableAccounts = accounts.data ?? [];
  const effectiveAccount =
    accountReference ||
    selectableAccounts.find((account) => account.isPrimary)?.reference ||
    selectableAccounts[0]?.reference ||
    "";

  const cardAccount = selectableAccounts.find((account) => account.reference === effectiveAccount);

  const canSubmit =
    effectiveAccount.length > 0 &&
    (periodKind === "MONTHLY" ? month.length > 0 : customStart.length > 0 && customEnd.length > 0);

  const submit = () => {
    const selectedMonth = months.find((option) => option.value === month);
    const periodStart =
      periodKind === "MONTHLY"
        ? (selectedMonth?.start ?? "")
        : new Date(`${customStart}T00:00:00.000Z`).toISOString();
    const periodEnd =
      periodKind === "MONTHLY"
        ? (selectedMonth?.end ?? "")
        : new Date(new Date(`${customEnd}T00:00:00.000Z`).getTime() + 86_400_000).toISOString();

    if (!periodStart || !periodEnd) {
      toast.error(
        en ? "The selected period is not valid." : "La période sélectionnée n'est pas valide.",
      );
      return;
    }
    if (new Date(periodEnd) <= new Date(periodStart)) {
      toast.error(
        en
          ? "The end date must be after the start date."
          : "La date de fin doit être postérieure à la date de début.",
      );
      return;
    }

    request.mutate(
      { accountReference: effectiveAccount, periodStart, periodEnd, periodKind },
      {
        onSuccess: (statement) => {
          if (statement.status === "READY")
            toast.success(en ? "Official statement available" : "Relevé officiel disponible");
          else if (statement.status === "FAILED")
            toast.error(statementErrorMessage(statement.failureCode));
          else
            toast.info(
              en ? "Your statement is being prepared." : "Votre relevé est en préparation.",
            );
        },
        onError: (error) => toast.error(statementErrorMessage(error.message)),
      },
    );
  };

  return (
    <section className="space-y-6" aria-label={en ? "Create a statement" : "Éditer un relevé"}>
      {cardAccount?.balance ? (
        <IsoBankCard
          eyebrow={cardAccount.currency}
          label={en ? "Available balance" : "Solde disponible"}
          value={privacyMode ? PRIVACY_PLACEHOLDER : formatMoneyFromMinor(cardAccount.balance.availableBalanceMinor, {
            currency: cardAccount.currency,
            minorUnitScale: 10 ** cardAccount.minorUnit,
          })}
          caption={cardAccount.displayName}
          maskedNumber={cardAccount.maskedNumber}
          footerRight={en ? "Statements" : "Relevés"}
        />
      ) : null}
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Landmark aria-hidden className="size-5" />
        </span>
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-foreground">
            {en ? "Create an account statement" : "Éditer un relevé de compte"}
          </h2>
          <p className="max-w-2xl text-caption leading-relaxed text-muted-foreground">
            {en
              ? "Choose an account and a period. Your statement is prepared from the official accounting records and remains fixed once issued."
              : "Choisissez un compte et une période. Votre relevé est préparé à partir des écritures comptables officielles et reste figé après son émission."}
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="statement-account">{en ? "Account" : "Compte"}</Label>
          <Select
            value={effectiveAccount}
            onValueChange={setAccountReference}
            disabled={accounts.isPending || selectableAccounts.length === 0}
          >
            <SelectTrigger className="min-h-11 tabular-nums" id="statement-account">
              <SelectValue placeholder={en ? "Select an account" : "Sélectionnez un compte"} />
            </SelectTrigger>
            <SelectContent>
              {selectableAccounts.map((account) => (
                <SelectItem key={account.reference} value={account.reference}>
                  {account.displayName} · •••• {account.maskedNumber}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="statement-period-kind">{en ? "Period type" : "Type de période"}</Label>
          <Select
            value={periodKind}
            onValueChange={(value) => setPeriodKind(value as StatementPeriodKind)}
          >
            <SelectTrigger className="min-h-11 tabular-nums" id="statement-period-kind">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="MONTHLY">{en ? "Monthly statement" : "Relevé mensuel"}</SelectItem>
              <SelectItem value="CUSTOM">
                {en ? "Custom period" : "Période personnalisée"}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {periodKind === "MONTHLY" ? (
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="statement-month">{en ? "Month" : "Mois"}</Label>
            <Select value={month} onValueChange={setMonth}>
              <SelectTrigger className="min-h-11 tabular-nums" id="statement-month">
                <SelectValue placeholder={en ? "Select a month" : "Sélectionnez un mois"} />
              </SelectTrigger>
              <SelectContent>
                {months.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <Label htmlFor="statement-start">{en ? "From" : "Du"}</Label>
              <Input
                id="statement-start"
                type="date"
                className="min-h-11 min-w-0 font-mono tabular-nums"
                value={customStart}
                onChange={(event) => setCustomStart(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="statement-end">{en ? "To (inclusive)" : "Au (inclus)"}</Label>
              <Input
                id="statement-end"
                type="date"
                className="min-h-11 min-w-0 font-mono tabular-nums"
                value={customEnd}
                onChange={(event) => setCustomEnd(event.target.value)}
              />
            </div>
          </>
        )}
      </div>

      <Button
        type="button"
        className="w-full sm:w-auto"
        disabled={!canSubmit || request.isPending}
        onClick={submit}
      >
        <FileDown aria-hidden className="mr-2 size-4" />
        {request.isPending
          ? en
            ? "Preparing statement…"
            : "Édition en cours…"
          : en
            ? "Create statement"
            : "Éditer le relevé"}
      </Button>
    </section>
  );
}
